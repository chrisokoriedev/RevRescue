import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config/index.js';
import { initSentry, setupSentryErrorHandler } from './config/sentry.js';
import { pingDatabase, getPoolStats } from './db/pool.js';
import { createLogger } from './middleware/logger.js';

import apiRoutes from './routes/api.js';
import playbookRoutes from './routes/playbooks.js';
import exportRoutes from './routes/exports.js';
import authRoutes from './routes/auth.js';
import { notFoundHandler, globalErrorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { requestId } from './middleware/requestId.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import { handleStripeWebhook, handleCalleWebhook } from './controllers/webhookController.js';
import { validateBody } from './validators/middleware.js';
import { calleWebhookSchema } from './validators/api.schema.js';

// ── Swagger/OpenAPI (#6) ──
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.js';

const log = createLogger('server');

// ── Initialize Sentry (#13) ──
initSentry();

export const app = express();

// ── Security headers (#15) ──
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Swagger UI needs these
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false, // Swagger UI needs this
}));

// ── Global middleware ──
app.use(cors({
  origin: config.corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
}));
app.use(requestId);
app.use(requestLogger);
app.use(rateLimiter({ windowMs: 60_000, max: 200 }));

// ── JSON body parser with size limit (#23) ──
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ── Swagger UI (#6) ──
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'RevRescue API Docs',
}));
app.get('/api/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ── Auth routes (#3) ──
app.use('/auth', authRoutes);

// ── Stripe Webhook: needs raw body for signature verification ──
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }), handleStripeWebhook);

// ── CALL-E Webhook: standard JSON body ──
app.post('/api/webhooks/calle', validateBody(calleWebhookSchema), handleCalleWebhook);

// ── API v1 routes ──
app.use('/api/v1/playbooks', playbookRoutes);
app.use('/api/v1/exports', exportRoutes);
app.use('/api/v1', apiRoutes);

// ── Backward-compatible aliases ──
app.use('/api/playbooks', playbookRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api', apiRoutes);

// ── Health check with DB ping (#14) ──
app.get('/health', async (req: Request, res: Response) => {
  const dbOk = await pingDatabase();
  const poolStats = getPoolStats();

  const status = dbOk ? 'ok' : 'degraded';
  res.status(dbOk ? 200 : 503).json({
    success: dbOk,
    message: dbOk ? 'Service healthy' : 'Service degraded — database unreachable',
    data: {
      status,
      service: 'RevRescue Voice Concierge Engine',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      db: {
        connected: dbOk,
        ...poolStats,
      },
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
      docs: '/api/docs',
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

// ── 404 catch-all ──
app.use(notFoundHandler);

// ── Sentry error handler (before global handler) ──
setupSentryErrorHandler(app);

// ── Global error handler ──
app.use(globalErrorHandler);

// ── Start server ──
let server: ReturnType<typeof app.listen>;

if (process.env.NODE_ENV !== 'test') {
  server = app.listen(Number(config.port), '0.0.0.0', () => {
    log.info({ port: config.port }, 'RevRescue server started');
    console.log(`
=====================================================
🚨 RevRescue Programmatic Voice Churn Engine Running!
=====================================================
➜ Backend Port:    ${config.port}
➜ API v1:          http://localhost:${config.port}/api/v1
➜ API Docs:        http://localhost:${config.port}/api/docs
➜ Auth:            http://localhost:${config.port}/auth/login
➜ Stripe Webhook:  http://localhost:${config.port}/api/webhooks/stripe
➜ CALL-E Webhook:  http://localhost:${config.port}/api/webhooks/calle
➜ Health Check:    http://localhost:${config.port}/health
➜ CORS Origins:    ${config.corsOrigins.join(', ')}
=====================================================
`);
  });
}

// ── Graceful Shutdown (#8) ──
async function shutdown(signal: string) {
  log.info({ signal }, 'Gracefully shutting down...');
  
  // Close database pool
  try {
    const { pool } = await import('./db/pool.js');
    await pool.end();
    log.info('Database pool closed');
  } catch {
    // Ignore
  }

  if (server) {
    server.close(() => {
      log.info('HTTP server closed');
      process.exit(0);
    });
  }

  setTimeout(() => {
    log.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
