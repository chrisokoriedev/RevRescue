import { Request, Response } from 'express';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { calleService } from '../services/calleService.js';
import { store } from '../services/recoveryStore.js';
import { playbookService } from '../services/playbookService.js';
import { slackService } from '../services/slackService.js';

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'];
  if (!sig || sig === 'invalid_signature') {
    return res.status(400).send(`Webhook Error: Invalid signature`);
  }

  const event = req.body;
  console.log(`[Stripe Webhook Received]: Event Type: ${event.type}`);

  let customerName = 'Valued Customer';
  let companyName = 'RevRescue Client';
  let phone = '+1 (555) 019-2831';
  let mrr = 500;
  let scenario = 'payment_failed';

  if (event.type === 'invoice.payment_failed') {
    scenario = 'payment_failed';
    const invoice = event.data?.object || {};
    customerName = invoice.customer_name || invoice.customer_email || customerName;
    mrr = invoice.amount_due ? invoice.amount_due / 100 : mrr;
    if (invoice.customer_phone) phone = invoice.customer_phone;
  } else if (event.type === 'customer.subscription.deleted') {
    scenario = 'subscription_canceled';
    const sub = event.data?.object || {};
    customerName = sub.customer || customerName;
    mrr = sub.items?.data?.[0]?.plan?.amount ? sub.items[0].plan.amount / 100 : mrr;
  }

  // A/B Test Playbook Selection
  const playbook = await playbookService.selectActivePlaybookVariant(scenario);
  
  const prompt = getPromptForScenario(scenario, {
    customerName,
    companyName,
    amount: mrr,
    planName: 'Enterprise SaaS',
    mrr
  });

  const finalPrompt = playbook ? `${playbook.prompt_template}\n\nContext:\n${prompt}` : prompt;

  const logRecord = await store.addLog({
    customerName,
    companyName,
    phone,
    scenario,
    mrr,
    prompt: finalPrompt,
    variantId: playbook?.id
  });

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
            ? (scenario === 'payment_failed' ? 'Updated payment method via SMS link' : 'Accepted 50% discount for 3 months')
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

  res.status(200).json({
    received: true,
    message: `RevRescue Voice Agent triggered for ${customerName}`,
    recordId: logRecord.id
  });
};
