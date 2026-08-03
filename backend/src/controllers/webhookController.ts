import { Request, Response } from 'express';
import Stripe from 'stripe';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { calleService } from '../services/calleService.js';
import { store } from '../services/recoveryStore.js';
import { playbookService } from '../services/playbookService.js';
import { slackService } from '../services/slackService.js';
import { config } from '../config/index.js';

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
    return res.status(400).json({ error: 'Webhook Error: Missing stripe-signature header' });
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
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  console.log(`[Stripe Webhook Verified]: Event ID: ${event.id} | Type: ${event.type}`);

  // ── Step 2: Idempotency check — skip if this event was already processed ──
  const alreadyProcessed = await store.hasEventBeenProcessed(event.id);
  if (alreadyProcessed) {
    console.log(`[Idempotency] Event ${event.id} already processed. Returning 200 OK.`);
    return res.status(200).json({ received: true, message: 'Event already processed' });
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
        console.log(`[RevRescue Pipeline] Generating CALL-E Plan for log ${logRecord.id}...`);
        const planRes = await calleService.planCall(finalPrompt);
        await store.updateLog(logRecord.id!, { planId: planRes.planId, status: 'planned' });

        console.log(`[RevRescue Pipeline] Dispatching CALL-E Outbound Call to ${phone}...`);
        const runRes = await calleService.runCall(planRes.planId, phone);
        await store.updateLog(logRecord.id!, {
          callRunId: runRes.callRunId,
          status: 'in_progress',
          outcome: 'Outbound voice call active'
        });

        // Simulation of a completed call after 10 seconds
        setTimeout(async () => {
          const isSuccess = Math.random() > 0.3;
          await store.updateLog(logRecord.id!, {
            status: isSuccess ? 'recovered' : 'failed',
            outcome: isSuccess
              ? (scenario === 'payment_failed'
                  ? 'Updated payment method via SMS link'
                  : 'Accepted 50% discount for 3 months')
              : 'Call completed - Customer will review later',
            churnReason: scenario === 'payment_failed' ? 'Expired Card' : 'Pricing & ROI Feedback'
          });

          if (isSuccess) {
            await slackService.sendRecoveryAlert(customerName, mrr);
          }
        }, 10000);
      } catch (err: any) {
        console.error(`[RevRescue Pipeline Error]: ${err.message}`);
        await store.updateLog(logRecord.id!, { status: 'failed', outcome: `Error: ${err.message}` });
      }
    })();
  }

  // ── Always return 200 immediately to prevent Stripe retries ──
  res.status(200).json({
    received: true,
    message: `RevRescue Voice Agent triggered for ${customerName}`,
    recordId: logRecord.id
  });
};
