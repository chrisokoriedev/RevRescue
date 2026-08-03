import { Request, Response } from 'express';
import { store } from '../services/recoveryStore.js';
import { calleService } from '../services/calleService.js';
import { getPromptForScenario } from '../services/promptBuilder.js';
import { playbookService } from '../services/playbookService.js';
import { TriggerCallInput } from '../validators/api.schema.js';
import { asyncErrorWrapper } from '../middleware/errorHandler.js';

export const getMetrics = asyncErrorWrapper(async (req: Request, res: Response) => {
  const metrics = await store.getMetrics();
  res.json(metrics);
});

export const getLogs = asyncErrorWrapper(async (req: Request, res: Response) => {
  const logs = await store.getLogs();
  res.json(logs);
});

export const getCalleStatus = asyncErrorWrapper(async (req: Request, res: Response) => {
  const status = await calleService.getAuthStatus();
  res.json(status);
});

export const previewPrompt = asyncErrorWrapper(async (req: Request, res: Response) => {
  const { scenario, customerName, companyName, mrr, planName } = req.body;
  const prompt = getPromptForScenario(scenario, { customerName, companyName, mrr, planName });
  res.json({ prompt });
});

// ── Simulator: Manually trigger a CALL-E call (bypasses Stripe) ──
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

  // Fire-and-forget CALL-E pipeline
  if (process.env.NODE_ENV !== 'test') {
    (async () => {
      try {
        const planRes = await calleService.planCall(finalPrompt);
        await store.updateLog(logRecord.id!, { planId: planRes.planId, status: 'planned' });

        const runRes = await calleService.runCall(planRes.planId, phone);
        await store.updateLog(logRecord.id!, {
          callRunId: runRes.callRunId,
          status: 'in_progress',
          outcome: 'Simulated outbound voice call',
        });
      } catch (err: any) {
        console.error(`[Simulator Pipeline Error]: ${err.message}`);
        await store.updateLog(logRecord.id!, { status: 'failed', outcome: `Error: ${err.message}` });
      }
    })();
  }

  res.status(202).json({
    message: 'Simulation started',
    logId: logRecord.id,
  });
});
