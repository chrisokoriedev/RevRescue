import express from 'express';
import { store } from '../services/recoveryStore.js';
import { calleService } from '../services/calleService.js';
import { getPromptForScenario } from '../services/promptBuilder.js';

const router = express.Router();

// Get overall metrics
router.get('/metrics', (req, res) => {
  res.json(store.getMetrics());
});

// Get call recovery logs
router.get('/logs', (req, res) => {
  res.json(store.getLogs());
});

// Check CALL-E status & CLI integration health
router.get('/calle-status', async (req, res) => {
  const status = await calleService.getAuthStatus();
  res.json(status);
});

// Preview Prompt API
router.post('/preview-prompt', (req, res) => {
  const { scenario, customerName, companyName, mrr, planName } = req.body;
  const prompt = getPromptForScenario(scenario, { customerName, companyName, mrr, planName });
  res.json({ prompt });
});

export default router;
