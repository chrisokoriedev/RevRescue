# Stripe Webhook Integration

## Executive Summary
RevRescue relies entirely on real-time billing events to trigger voice recovery campaigns. Stripe Webhooks are the primary mechanism for receiving these events. This document outlines the security and processing logic for the Stripe integration.

> [!WARNING]
> Webhook endpoints are publicly accessible by definition. You must enforce Stripe Signature Verification on every incoming request to ensure malicious actors cannot spoof billing events.

---

## 1. Configuration
To connect Stripe to RevRescue, the user must configure a webhook endpoint in their Stripe Developer Dashboard pointing to:
`https://<revrescue-domain>/api/webhooks/stripe`

### Required Secrets
- `STRIPE_SECRET_KEY`: Used to fetch additional customer details (like phone numbers) if not included in the payload.
- `STRIPE_WEBHOOK_SECRET`: Used to cryptographically verify that incoming webhook requests genuinely originated from Stripe.

## 2. Event Handling

### `invoice.payment_failed`
**Trigger:** When a recurring subscription payment fails (e.g., expired card, insufficient funds).
**Action:** Triggers the "Involuntary Churn" workflow.
**Logic:** 
1. **Delay execution** by a configurable amount (e.g., 2 to 12 hours). This allows Stripe's built-in "Smart Retries" to attempt recovery before we spend money on a voice call.
2. Extract the customer's phone number and MRR from the invoice payload.
3. Queue the CALL-E agent to secure a payment method update.

### `customer.subscription.deleted`
**Trigger:** When a customer explicitly cancels their subscription, or when all Stripe retries fail and the subscription is permanently dropped.
**Action:** Triggers the "Voluntary Churn" workflow (if explicitly canceled).
**Logic:**
1. **Execute immediately**. The customer is already gone; speed is essential to gather exit feedback.
2. Extract the customer's phone number and MRR.
3. Queue the CALL-E agent to conduct an exit interview and offer a "Save" discount.

## 3. Security & Idempotency

### Signature Verification
The Express route must parse the raw body buffer (not JSON) to validate the signature using the official Stripe SDK:
```typescript
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
```

### Idempotency
Stripe guarantees "at least once" delivery, meaning the same webhook may be sent multiple times. RevRescue ensures idempotency by checking the `recovery_logs` table for the Stripe `event.id` before proceeding. If it exists, the system returns `200 OK` and halts execution to ensure a customer is never called twice for the same billing failure.
