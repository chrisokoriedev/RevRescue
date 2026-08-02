import express from 'express';
import { getMetrics, getLogs, getCalleStatus, previewPrompt } from '../controllers/apiController.js';

const router = express.Router();

router.get('/metrics', getMetrics);
router.get('/logs', getLogs);
router.get('/calle-status', getCalleStatus);
router.post('/preview-prompt', previewPrompt);

export default router;
