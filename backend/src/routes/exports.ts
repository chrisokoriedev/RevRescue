import express, { Request, Response } from 'express';
import { exportService } from '../services/exportService.js';

const router = express.Router();

router.get('/csv', async (req: Request, res: Response) => {
  try {
    const csvData = await exportService.generateRecoveryLogsCSV();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=recovery-logs.csv');
    res.status(200).send(csvData);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
