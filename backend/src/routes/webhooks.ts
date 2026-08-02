import express from 'express';
import { handleStripeWebhook } from '../controllers/webhookController.js';

const router = express.Router();

// Stripe Webhook Endpoint
router.post('/stripe', handleStripeWebhook);

export default router;
