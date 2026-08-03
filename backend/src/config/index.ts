import dotenv from 'dotenv';
dotenv.config();

// ── Required environment variables (fail fast if missing in production) ──
const REQUIRED_IN_PRODUCTION = [
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_SECRET_KEY',
  'DATABASE_URL',
] as const;

const REQUIRED_ALWAYS = [
  'DATABASE_URL',
] as const;

function validateEnv() {
  const isProd = process.env.NODE_ENV === 'production';
  const missing: string[] = [];

  for (const key of REQUIRED_ALWAYS) {
    if (!process.env[key]) missing.push(key);
  }

  if (isProd) {
    for (const key of REQUIRED_IN_PRODUCTION) {
      if (!process.env[key]) missing.push(key);
    }
  }

  if (missing.length > 0) {
    const msg = `[FATAL] Missing required environment variables: ${missing.join(', ')}`;
    if (isProd) {
      console.error(msg);
      process.exit(1);
    } else {
      console.warn(`[Config Warning] ${msg}. Server will start but features may fail.`);
    }
  }
}

validateEnv();

export const config = {
  port: process.env.PORT || 3001,

  // ── CORS ──
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001')
    .split(',')
    .map(s => s.trim()),

  // ── CALL-E ──
  calleCliPath: process.env.CALLE_CLI_PATH || 'calle',
  calleEnv: {
    CALLE_SOURCE: process.env.CALLE_SOURCE || 'skills_sh',
    CALLE_INTEGRATION: process.env.CALLE_INTEGRATION || 'skills_sh_skill',
    CALLE_INTEGRATION_VERSION: process.env.CALLE_INTEGRATION_VERSION || '0.1.0'
  },

  // ── Stripe ──
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',

  // ── JWT ──
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',

  // ── Churn delay (hours) — NaN-safe fallback to 12 ──
  paymentFailedDelayHours: parseInt(process.env.PAYMENT_FAILED_DELAY_HOURS || '12') || 12,

  // ── Sentry ──
  sentryDsn: process.env.SENTRY_DSN || '',
};
