# Stripe Webhook Integration

## Executive Summary
RevRescue relies entirely on real-time billing events to trigger voice recovery campaigns. Stripe Webhooks are the primary mechanism for receiving these events. This document outlines the security, processing logic, and idempotency guarantees for the Stripe integration.

> [!WARNING]
> Webhook endpoints are publicly accessible by definition. You must enforce Stripe Signature Verification on every single incoming request to ensure malicious actors cannot spoof billing events and trigger unauthorized phone calls.

---

## 1. Webhook Configuration & Secrets
To connect Stripe to RevRescue, the user must configure a webhook endpoint in their Stripe Developer Dashboard pointing to:
`https://<revrescue-domain>/api/webhooks/stripe`

### Required Environment Secrets
- `STRIPE_SECRET_KEY`: Used to fetch additional customer details (like phone numbers) via the Stripe REST API if they are missing from the raw webhook payload.
- `STRIPE_WEBHOOK_SECRET`: Used to cryptographically verify that incoming webhook requests genuinely originated from Stripe.

## 2. Event Handling & Workflows

### `invoice.payment_failed`
**Trigger:** When a recurring subscription payment fails (e.g., expired card, insufficient funds).
**Action:** Triggers the "Involuntary Churn" workflow.
**Business Logic:** 
1. **Delay execution** by a configurable amount (e.g., 12 to 24 hours). This allows Stripe's built-in "Smart Retries" to attempt automated recovery before we spend capital on an AI voice call.
2. Extract the customer's phone number, name, and MRR from the invoice payload.
3. Queue the CALL-E agent to secure a payment method update verbally.

### `customer.subscription.deleted`
**Trigger:** When a customer explicitly cancels their subscription, or when all Stripe retries fail and the subscription is permanently dropped.
**Action:** Triggers the "Voluntary Churn" workflow.
**Business Logic:**
1. **Execute immediately**. The customer is already gone; speed is essential to gather exit feedback while the context is fresh.
2. Queue the CALL-E agent to conduct an exit interview and optionally offer a "Save" discount.

## 3. Strict Security & Idempotency Rules

### Cryptographic Signature Verification
The Express route must parse the raw body buffer (not JSON) to validate the signature using the official Stripe SDK. Attempting to parse the body as JSON before verification will corrupt the stream and fail the signature check.

```typescript
// Correct Express configuration for Stripe Webhooks
import express from 'express';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

app.post('/api/webhooks/stripe', express.raw({type: 'application/json'}), (req, res) => {
  const sig = req.headers['stripe-signature'];
  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
    // Process event...
  } catch (err) {
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});
```

### Idempotency Guarantee
Stripe guarantees "at least once" delivery, meaning the same webhook may be sent multiple times due to network blips. RevRescue ensures strict idempotency by:
1. Extracting the unique Stripe `event.id` from the payload.
2. Querying the `recovery_logs` PostgreSQL table (or in-memory store) to see if that `event.id` has already been successfully processed.
3. If it exists, the system gracefully returns a `200 OK` and halts execution, guaranteeing a customer is never called twice for the exact same billing failure.
