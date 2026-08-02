import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  calleCliPath: process.env.CALLE_CLI_PATH || 'calle',
  calleEnv: {
    CALLE_SOURCE: process.env.CALLE_SOURCE || 'skills_sh',
    CALLE_INTEGRATION: process.env.CALLE_INTEGRATION || 'skills_sh_skill',
    CALLE_INTEGRATION_VERSION: process.env.CALLE_INTEGRATION_VERSION || '0.1.0'
  },
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || 'whsec_mock_secret',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || 'sk_test_mock'
};
