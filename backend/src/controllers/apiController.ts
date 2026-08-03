import { Request, Response } from 'express';
import { store } from '../services/recoveryStore.js';
import { calleService } from '../services/calleService.js';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { playbookService } from '../services/playbookService.js';
import { slackService } from '../services/slackService.js';
import { TriggerCallInput } from '../validators/api.schema.js';
import { asyncErrorWrapper, AppError } from '../middleware/errorHandler.js';

export const getMetrics = asyncErrorWrapper(async (req: Request, res: Response) => {
  const metrics = await store.getMetrics();
  res.status(200).json({ code: 200, data: metrics, error: null });
});

export const getLogs = asyncErrorWrapper(async (req: Request, res: Response) => {
  const logs = await store.getLogs();
  res.status(200).json({ code: 200, data: logs, error: null });
});

export const getCalleStatus = asyncErrorWrapper(async (req: Request, res: Response) => {
  const status = await calleService.getAuthStatus();
  res.status(200).json({ code: 200, data: status, error: null });
});

export const previewPrompt = asyncErrorWrapper(async (req: Request, res: Response) => {
  const { scenario, customerName, companyName, mrr, planName } = req.body;
  const prompt = getPromptForScenario(scenario, { customerName, companyName, mrr, planName });
  res.status(200).json({ code: 200, data: { prompt }, error: null });
});

// ── Simulator: Manually trigger a real CALL-E call (bypasses Stripe) ──
export const triggerCall = asyncErrorWrapper(async (req: Request, res: Response) => {
  const { customerName, phone, mrr, churnType, companyName } = req.body as TriggerCallInput;

  // Map churnType to scenario
  const scenario = churnType === 'voluntary' ? 'subscription_canceled' : 'payment_failed';

  // Select A/B test playbook
  const playbook = await playbookService.selectActivePlaybookVariant(scenario);

  const prompt = getPromptForScenario(scenario, {
    customerName,
    companyName,
    amount: mrr,
    mrr,
    planName: 'Enterprise SaaS',
  });

  const finalPrompt = playbook
    ? `${playbook.prompt_template}\n\nContext:\n${prompt}`
    : prompt;

  // Persist log
  const logRecord = await store.addLog({
    customerName,
    companyName,
    phone,
    scenario,
    mrr,
    prompt: finalPrompt,
    variantId: playbook?.id,
  } as any);

  // Fire-and-forget: start real CALL-E call, then poll for completion
  if (process.env.NODE_ENV !== 'test') {
    (async () => {
      try {
        console.log(`[Simulator] Starting real CALL-E call to ${phone}...`);

        // Start the call (includes planning + execution)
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

        console.log(`[Simulator] Call started: ${startResult.runId}. Polling for completion...`);

        // Poll until terminal status (max 5 minutes)
        const finalStatus = await calleService.waitForCompletion(startResult.runId, {
          pollIntervalMs: 10000,
          maxWaitMs: 300000,
          timezone: 'Africa/Lagos',
        });

        // Update log with final result
        const outcomeText = finalStatus.summary || finalStatus.message || finalStatus.status;
        const callCompleted = finalStatus.status === 'COMPLETED';
        await store.updateLog(logRecord.id!, {
          status: callCompleted ? 'completed' : 'failed',
          outcome: outcomeText,
          ...(finalStatus.transcript ? { prompt: finalStatus.transcript } : {}),
        });

        // Send Slack notification
        await slackService.sendCallNotification({
          customerName,
          companyName,
          phone,
          scenario,
          mrr,
          outcome: callCompleted ? 'recovered' : 'failed',
          transcript: finalStatus.transcript || undefined,
          callId: finalStatus.runId,
        });

        console.log(`[Simulator] Call ${finalStatus.status}: ${outcomeText}`);
      } catch (err: any) {
        console.error(`[Simulator Pipeline Error]: ${err.message}`);
        await store.updateLog(logRecord.id!, { status: 'failed', outcome: `Error: ${err.message}` });
      }
    })();
  }

  res.status(202).json({
    code: 202,
    data: {
      message: 'Simulation started — real CALL-E call in progress',
      logId: logRecord.id,
    },
    error: null
  });
});
