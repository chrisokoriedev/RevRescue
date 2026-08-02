import express from 'express';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { calleService } from '../services/calleService.js';
import { store } from '../services/recoveryStore.js';

const router = express.Router();

// Stripe Webhook Endpoint
router.post('/stripe', async (req, res) => {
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

  // 1. Build Dynamic Empathy Voice Prompt
  const prompt = getPromptForScenario(scenario, {
    customerName,
    companyName,
    amount: mrr,
    planName: 'Enterprise SaaS',
    mrr
  });

  // 2. Add entry to store
  const logRecord = store.addLog({
    customerName,
    companyName,
    phone,
    scenario,
    mrr,
    prompt
  });

  // 3. Trigger CALL-E Workflow Async
  (async () => {
    try {
      console.log(`[RevRescue Pipeline] Generating CALL-E Plan for log ${logRecord.id}...`);
      const planRes = await calleService.planCall(prompt);
      store.updateLog(logRecord.id, { planId: planRes.planId, status: 'planned' });

      console.log(`[RevRescue Pipeline] Dispatching CALL-E Outbound Call to ${phone}...`);
      const runRes = await calleService.runCall(planRes.planId, phone);
      store.updateLog(logRecord.id, {
        callRunId: runRes.callRunId,
        status: 'in_progress',
        outcome: 'Outbound voice call active'
      });

      // Simulate recovery completion callback after short delay
      setTimeout(() => {
        const isSuccess = Math.random() > 0.3; // 70% simulated conversion
        store.updateLog(logRecord.id, {
          status: isSuccess ? 'recovered' : 'failed',
          outcome: isSuccess 
            ? (scenario === 'payment_failed' ? 'Updated payment method via SMS link' : 'Accepted 50% discount for 3 months')
            : 'Call completed - Customer will review later',
          churnReason: scenario === 'payment_failed' ? 'Expired Card' : 'Pricing & ROI Feedback'
        });
      }, 10000);
    } catch (err) {
      console.error(`[RevRescue Pipeline Error]: ${err.message}`);
      store.updateLog(logRecord.id, { status: 'failed', outcome: `Error: ${err.message}` });
    }
  })();

  // Return fast ACK to Stripe webhook payload
  res.status(200).json({
    received: true,
    message: `RevRescue Voice Agent triggered for ${customerName}`,
    recordId: logRecord.id
  });
});

export default router;
