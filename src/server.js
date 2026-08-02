import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './config/index.js';
import webhookRoutes from './routes/webhooks.js';
import mockRoutes from './routes/mock.js';
import apiRoutes from './routes/api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve Static Frontend Dashboard
app.use(express.static(path.join(__dirname, '../public')));

// Mount API & Webhook Routes
app.use('/api/webhooks', webhookRoutes);
app.use('/api/mock', mockRoutes);
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'RevRescue Voice Concierge Engine', version: '1.0.0' });
});

// Start Server
app.listen(config.port, () => {
  console.log(`
=====================================================
🚨 RevRescue Programmatic Voice Churn Engine Running!
=====================================================
➜ Dashboard:       http://localhost:${config.port}
➜ Stripe Webhook:  http://localhost:${config.port}/api/webhooks/stripe
➜ Mock Trigger:    http://localhost:${config.port}/api/mock/trigger-call
=====================================================
`);
});
