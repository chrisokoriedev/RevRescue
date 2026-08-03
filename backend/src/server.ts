import express, { Request, Response } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { config } from './config/index.js';

import apiRoutes from './routes/api.js';
import playbookRoutes from './routes/playbooks.js';
import exportRoutes from './routes/exports.js';
import { notFoundHandler, globalErrorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { requestId } from './middleware/requestId.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import { handleStripeWebhook, handleCalleWebhook } from './controllers/webhookController.js';
import { validateBody } from './validators/middleware.js';
import { calleWebhookSchema } from './validators/api.schema.js';

export const app = express();

// ── Global middleware ──
app.use(cors());
app.use(requestId);
app.use(requestLogger);
app.use(rateLimiter({ windowMs: 60_000, max: 200 }));

// ── JSON body parser (for everything except Stripe webhook) ──
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ── Stripe Webhook: needs raw body for signature verification ──
// Use express.raw() ONLY on this specific route, not globally
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), handleStripeWebhook);

// ── CALL-E Webhook: standard JSON body ──
app.post('/api/webhooks/calle', validateBody(calleWebhookSchema), handleCalleWebhook);

// ── API v1 routes ──
app.use('/api/v1/playbooks', playbookRoutes);
app.use('/api/v1/exports', exportRoutes);
app.use('/api/v1', apiRoutes);

// ── Backward-compatible aliases (no v1 prefix) ──
app.use('/api/playbooks', playbookRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api', apiRoutes);

app.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Service healthy',
    data: {
      status: 'ok',
      service: 'RevRescue Voice Concierge Engine',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    }
  });
});

// ── API info endpoint ──
app.get('/api', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'RevRescue API',
    data: {
      version: 'v1',
      baseUrl: '/api/v1',
      endpoints: {
        metrics: 'GET /api/v1/metrics',
        logs: 'GET /api/v1/logs?page=1&limit=20&sortBy=timestamp&order=desc&status=recovered&search=john',
        playbooks: 'GET /api/v1/playbooks',
        previewPrompt: 'POST /api/v1/preview-prompt',
        triggerCall: 'POST /api/v1/mock/trigger-call',
        calleStatus: 'GET /api/v1/calle-status',
        webhookStripe: 'POST /api/webhooks/stripe',
        webhookCalle: 'POST /api/webhooks/calle',
      },
    }
  });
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
➜ API v1:          http://localhost:${config.port}/api/v1
➜ Stripe Webhook:  http://localhost:${config.port}/api/webhooks/stripe
➜ CALL-E Webhook:  http://localhost:${config.port}/api/webhooks/calle
➜ Health Check:    http://localhost:${config.port}/health
=====================================================
`);
  });
}
