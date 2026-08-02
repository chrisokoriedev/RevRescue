import express, { Request, Response } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { config } from './config/index.js';
import webhookRoutes from './routes/webhooks.js';
import mockRoutes from './routes/mock.js';
import apiRoutes from './routes/api.js';

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use('/api/webhooks', webhookRoutes);
app.use('/api/mock', mockRoutes);
app.use('/api', apiRoutes);

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'RevRescue Voice Concierge Engine', version: '1.0.0' });
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`
=====================================================
🚨 RevRescue Programmatic Voice Churn Engine Running!
=====================================================
➜ Backend Port:    ${config.port}
➜ Stripe Webhook:  http://localhost:${config.port}/api/webhooks/stripe
➜ Mock Trigger:    http://localhost:${config.port}/api/mock/trigger-call
=====================================================
`);
});
