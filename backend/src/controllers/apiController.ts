import { Request, Response } from 'express';
import { store } from '../services/recoveryStore.js';
import { calleService } from '../services/calleService.js';
import { getPromptForScenario } from '../services/promptBuilder.js';

export const getMetrics = async (req: Request, res: Response) => {
  try {
    const metrics = await store.getMetrics();
    res.json(metrics);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getLogs = async (req: Request, res: Response) => {
  try {
    const logs = await store.getLogs();
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getCalleStatus = async (req: Request, res: Response) => {
  const status = await calleService.getAuthStatus();
  res.json(status);
};

export const previewPrompt = (req: Request, res: Response) => {
  const { scenario, customerName, companyName, mrr, planName } = req.body;
  const prompt = getPromptForScenario(scenario, { customerName, companyName, mrr, planName });
  res.json({ prompt });
};
