import express, { Request, Response } from 'express';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { calleService } from '../services/calleService.js';
import { store } from '../services/recoveryStore.js';

const router = express.Router();

// Trigger a mock webhook call directly from UI or CLI test
router.post('/trigger-call', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      customerName = 'Alex Mercer',
      companyName = 'Apex Dynamics',
      phone = '+1 (555) 789-0123',
      scenario = 'payment_failed',
      mrr = 750,
      planName = 'Scale Pro'
    } = req.body;

    const prompt = getPromptForScenario(scenario, {
      customerName,
      companyName,
      phone,
      amount: mrr,
      mrr,
      planName
    });

    const logRecord = await store.addLog({
      customerName,
      companyName,
      phone,
      scenario,
      mrr: Number(mrr),
      prompt
    });

    // Execute CALL-E planning and execution
    const planRes = await calleService.planCall(prompt);
    await store.updateLog(logRecord.id!, { planId: planRes.planId, status: 'planned' });

    const runRes = await calleService.runCall(planRes.planId, phone);
    await store.updateLog(logRecord.id!, {
      callRunId: runRes.callRunId,
      status: 'in_progress',
      outcome: `Outbound call initiated to ${phone}`
    });

    // Simulate outcome update after 8 seconds
    setTimeout(async () => {
      const isSuccess = Math.random() > 0.25;
      await store.updateLog(logRecord.id!, {
        status: isSuccess ? 'recovered' : 'failed',
        outcome: isSuccess
          ? (scenario === 'payment_failed' ? 'Sent SMS Stripe Link - Account Saved' : 'Accepted 50% discount save offer')
          : 'Voicemail left - queued for email follow-up',
        churnReason: scenario === 'payment_failed' ? 'Card expired' : 'Competitor evaluation'
      });
    }, 8000);

    const updatedLogs = await store.getLogs();
    res.json({
      success: true,
      message: 'Mock Voice Recovery Call Triggered Successfully!',
      logRecord: updatedLogs.find(l => l.id === logRecord.id)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
