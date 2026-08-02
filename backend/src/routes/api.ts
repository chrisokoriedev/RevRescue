import express, { Request, Response } from 'express';
import { store } from '../services/recoveryStore.js';
import { calleService } from '../services/calleService.js';
import { getPromptForScenario } from '../services/promptBuilder.js';

const router = express.Router();

// Get overall metrics
router.get('/metrics', async (req: Request, res: Response) => {
  try {
    const metrics = await store.getMetrics();
    res.json(metrics);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get call recovery logs
router.get('/logs', async (req: Request, res: Response) => {
  try {
    const logs = await store.getLogs();
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Check CALL-E status & CLI integration health
router.get('/calle-status', async (req: Request, res: Response) => {
  const status = await calleService.getAuthStatus();
  res.json(status);
});

// Preview Prompt API
router.post('/preview-prompt', (req: Request, res: Response) => {
  const { scenario, customerName, companyName, mrr, planName } = req.body;
  const prompt = getPromptForScenario(scenario, { customerName, companyName, mrr, planName });
  res.json({ prompt });
});

export default router;
