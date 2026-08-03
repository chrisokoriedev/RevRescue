import express, { Request, Response } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { config } from './config/index.js';
import webhookRoutes from './routes/webhooks.js';

import apiRoutes from './routes/api.js';
import playbookRoutes from './routes/playbooks.js';
import exportRoutes from './routes/exports.js';
import { notFoundHandler, globalErrorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';

export const app = express();

app.use(cors());
app.use(requestLogger);

// Stripe webhook endpoint requires the raw body for signature verification.
// Use a dedicated sub-router with express.raw() so the buffer is preserved
// before bodyParser.json() can overwrite req.body.
const stripeRawRouter = express.Router();
stripeRawRouter.use(express.raw({ type: 'application/json' }));
stripeRawRouter.use(webhookRoutes);
app.use('/api/webhooks', stripeRawRouter);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


app.use('/api/playbooks', playbookRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api', apiRoutes);

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'RevRescue Voice Concierge Engine', version: '1.0.0' });
});

// ── 404 catch-all for unmatched routes ──
app.use(notFoundHandler);

// ── Global error handler (must be LAST middleware) ──
app.use(globalErrorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(Number(config.port), '0.0.0.0', () => {
    console.log(`
=====================================================
🚨 RevRescue Programmatic Voice Churn Engine Running!
=====================================================
➜ Backend Port:    ${config.port}
➜ Stripe Webhook:  http://localhost:${config.port}/api/webhooks/stripe
=====================================================
`);
  });
}
