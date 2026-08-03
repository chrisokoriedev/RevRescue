import { Request, Response } from 'express';
import Stripe from 'stripe';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { calleService } from '../services/calleService.js';
import { store } from '../services/recoveryStore.js';
import { playbookService } from '../services/playbookService.js';
import { slackService } from '../services/slackService.js';
import { config } from '../config/index.js';
import { asyncErrorWrapper, AppError } from '../middleware/errorHandler.js';
import { CalleWebhookInput } from '../validators/api.schema.js';

// Lazy-init Stripe client — overridable for tests via _overrideStripeClient
let stripeClient: Stripe | null = null;
function getStripe(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(config.stripeSecretKey);
  }
  return stripeClient;
}

/** Allow tests to inject a mock Stripe client */
export function _overrideStripeClient(client: Stripe) {
  stripeClient = client;
}

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'];

  if (!sig) {
    return res.status(400).json({ success: false, message: 'Webhook Error: Missing stripe-signature header' });
  }

  // ── Step 1: Cryptographic signature verification ──
  let event: Stripe.Event;
  try {
    // req.body is a raw Buffer thanks to express.raw() middleware.
    // Stripe SDK accepts both Buffer and string.
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    event = getStripe().webhooks.constructEvent(
      rawBody,
      sig,
      config.stripeWebhookSecret
    );
  } catch (err: any) {
    console.error(`[Webhook Signature Verification FAILED]: ${err.message}`);
    return res.status(400).json({ success: false, message: `Webhook Error: ${err.message}` });
  }

  console.log(`[Stripe Webhook Verified]: Event ID: ${event.id} | Type: ${event.type}`);

  // ── Step 2: Idempotency check — skip if this event was already processed ──
  const alreadyProcessed = await store.hasEventBeenProcessed(event.id);
  if (alreadyProcessed) {
    console.log(`[Idempotency] Event ${event.id} already processed. Returning 200 OK.`);
    return res.status(200).json({ success: true, message: 'Event already processed', data: { received: true } });
  }

  // ── Step 3: Route to the correct churn workflow ──
  let customerName = 'Valued Customer';
  let companyName = 'RevRescue Client';
  let phone = '+1 (555) 019-2831';
  let mrr = 500;
  let scenario = 'payment_failed';

  if (event.type === 'invoice.payment_failed') {
    scenario = 'payment_failed';
    const invoice = event.data?.object as Stripe.Invoice;
    customerName = invoice.customer_name || invoice.customer_email || customerName;
    mrr = invoice.amount_due ? invoice.amount_due / 100 : mrr;
    if (invoice.customer_phone) phone = invoice.customer_phone;
  } else if (event.type === 'customer.subscription.deleted') {
    scenario = 'subscription_canceled';
    const sub = event.data?.object as Stripe.Subscription;
    customerName = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id || customerName;
    const firstItem = sub.items?.data?.[0];
    mrr = firstItem?.plan?.amount ? firstItem.plan.amount / 100 : mrr;
  }

  // ── Step 4: A/B Test Playbook Selection ──
  const playbook = await playbookService.selectActivePlaybookVariant(scenario);

  const prompt = getPromptForScenario(scenario, {
    customerName,
    companyName,
    amount: mrr,
    planName: 'Enterprise SaaS',
    mrr
  });

  const finalPrompt = playbook
    ? `${playbook.prompt_template}\n\nContext:\n${prompt}`
    : prompt;

  // ── Step 5: Persist log with the Stripe event ID for idempotency ──
  const logRecord = await store.addLog({
    customerName,
    companyName,
    phone,
    scenario,
    mrr,
    prompt: finalPrompt,
    variantId: playbook?.id,
    stripeEventId: event.id
  } as any);

  // ── Step 6: Fire-and-forget CALL-E pipeline (async, non-blocking) ──
  if (process.env.NODE_ENV !== 'test') {
    (async () => {
      try {
        console.log(`[RevRescue Pipeline] Starting real CALL-E call to ${phone}...`);

        const startResult = await calleService.startCall({
          goal: finalPrompt,
          phone,
          language: 'English',
          region: 'NG',
          timezone: 'Africa/Lagos',
        });

        await store.updateLog(logRecord.id!, {
          callRunId: startResult.runId,
          status: 'in_progress',
          outcome: `Call initiated — run_id: ${startResult.runId}`,
        });

        console.log(`[RevRescue Pipeline] Call started: ${startResult.runId}. Polling for completion...`);

        const finalStatus = await calleService.waitForCompletion(startResult.runId, {
          pollIntervalMs: 10000,
          maxWaitMs: 300000,
          timezone: 'Africa/Lagos',
        });

        const isSuccess = finalStatus.status === 'COMPLETED';
        const outcomeText = finalStatus.summary || finalStatus.message || finalStatus.status;

        await store.updateLog(logRecord.id!, {
          status: isSuccess ? 'recovered' : 'failed',
          outcome: outcomeText,
          ...(finalStatus.transcript ? { prompt: finalStatus.transcript } : {}),
        });

        // Send rich Slack notification with full context
        await slackService.sendCallNotification({
          customerName,
          companyName,
          phone,
          scenario,
          mrr,
          outcome: isSuccess ? 'recovered' : 'failed',
          transcript: finalStatus.transcript || undefined,
          callId: finalStatus.runId,
        });

        console.log(`[RevRescue Pipeline] Call ${finalStatus.status}: ${outcomeText}`);
      } catch (err: any) {
        console.error(`[RevRescue Pipeline Error]: ${err.message}`);
        await store.updateLog(logRecord.id!, { status: 'failed', outcome: `Error: ${err.message}` });
      }
    })();
  }

  // ── Always return 200 immediately to prevent Stripe retries ──
  res.status(200).json({
    success: true,
    message: `RevRescue Voice Agent triggered for ${customerName}`,
    data: {
      received: true,
      recordId: logRecord.id
    }
  });
};

// ── CALL-E Webhook: Receives real-time call status updates ──
export const handleCalleWebhook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const payload = req.body as CalleWebhookInput;

  console.log(`[CALL-E Webhook] Received: call_id=${payload.call_id} status=${payload.status}`);

  // Find the log record by callRunId (the run_id or call_id)
  const logs = await store.getLogs();
  const logRecord = logs.find(
    (log) => log.callRunId === payload.call_id || log.callRunId === payload.run_id
  );

  if (!logRecord) {
    console.warn(`[CALL-E Webhook] No log found for call_id=${payload.call_id}. Skipping update.`);
    return res.status(200).json({ success: true, message: 'No matching log found', data: { received: true } });
  }

  // Map terminal status to our internal status
  const terminalStatuses = ['COMPLETED', 'FAILED', 'NO_ANSWER', 'DECLINED', 'CANCELED', 'CANCELLED', 'VOICEMAIL', 'BUSY', 'EXPIRED'];
  const upperStatus = payload.status.toUpperCase();
  const isTerminal = terminalStatuses.includes(upperStatus);

  const isSuccess = upperStatus === 'COMPLETED';
  const outcomeText = payload.summary || payload.extracted_data?.outcome || payload.status;

  // Update the log record
  await store.updateLog(logRecord.id!, {
    status: isSuccess ? 'recovered' : isTerminal ? 'failed' : 'in_progress',
    outcome: outcomeText,
    ...(payload.transcript ? { prompt: payload.transcript } : {}),
  });

  // Send Slack notification on terminal status
  if (isTerminal) {
    const outcome = isSuccess ? 'recovered' : 'failed';
    await slackService.sendCallNotification({
      customerName: logRecord.customerName,
      companyName: logRecord.companyName,
      phone: logRecord.phone,
      scenario: logRecord.scenario,
      mrr: logRecord.mrr,
      outcome,
      transcript: payload.transcript || undefined,
      callDuration: payload.duration_seconds || undefined,
      callId: payload.call_id,
    });

    console.log(`[CALL-E Webhook] Call ${payload.status}: ${outcomeText}`);
  }

  res.status(200).json({
    success: true,
    message: `Call ${payload.status} for ${logRecord.customerName}`,
    data: {
      received: true
    }
  });
});
