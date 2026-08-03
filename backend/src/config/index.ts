import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 3001,
  calleCliPath: process.env.CALLE_CLI_PATH || 'calle',
  calleEnv: {
    CALLE_SOURCE: process.env.CALLE_SOURCE || 'skills_sh',
    CALLE_INTEGRATION: process.env.CALLE_INTEGRATION || 'skills_sh_skill',
    CALLE_INTEGRATION_VERSION: process.env.CALLE_INTEGRATION_VERSION || '0.1.0'
  },
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || ''
};

// Warn once at startup if Stripe secrets are not configured
if (!config.stripeWebhookSecret && process.env.NODE_ENV !== 'test') {
  console.warn('[Config Warning] STRIPE_WEBHOOK_SECRET is not set. Webhook signature verification will fail.');
}
if (!config.stripeSecretKey && process.env.NODE_ENV !== 'test') {
  console.warn('[Config Warning] STRIPE_SECRET_KEY is not set. Stripe API calls will fail.');
}
