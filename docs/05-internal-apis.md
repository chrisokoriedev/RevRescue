# RevRescue Internal API Documentation

This document outlines the RESTful endpoints exposed by the RevRescue Backend (Node.js/Express) and consumed by the Next.js frontend. All routes are prefixed with `/api` and expect/return JSON payloads unless otherwise specified.

---

## 1. Metrics & Dashboard Data

### `GET /api/metrics`
Retrieves high-level KPIs and aggregated data for the dashboard.
- **Response (200 OK):**
```json
{
  "totalCalls": 142,
  "recoveredRevenue": 4500.0,
  "successfulRecoveries": 85,
  "failedRecoveries": 55,
  "activeCalls": 2,
  "conversionRate": 60
}
```

---

## 2. Recovery Logs

### `GET /api/logs`
Retrieves the list of all recovery attempts, pulling from the Neon database.
- **Response (200 OK):**
```json
[
  {
    "id": "uuid-1234",
    "customerName": "Acme Corp",
    "companyName": "Acme",
    "phone": "+1234567890",
    "scenario": "payment_failed",
    "mrr": 500,
    "status": "planned",
    "outcome": "Call scheduled",
    "timestamp": "2023-10-27T10:00:00Z"
  }
]
```

---

## 3. Playbooks Management

Playbooks define the AI voice agent prompt templates and scenarios used when calling customers.

### `GET /api/playbooks`
Retrieves all playbooks.
- **Response (200 OK):**
```json
[
  {
    "id": "abc-123",
    "name": "Enterprise Payment Failure",
    "scenario": "payment_failed",
    "prompt_template": "Hello {customerName}...",
    "weight": 80,
    "active": true,
    "created_at": "2023-10-27T10:00:00Z"
  }
]
```

### `GET /api/playbooks/:id`
Retrieves a specific playbook by its UUID.
- **Response (200 OK):**
```json
{
  "id": "abc-123",
  "name": "Enterprise Payment Failure",
  "scenario": "payment_failed",
  "prompt_template": "Hello {customerName}...",
  "weight": 80,
  "active": true,
  "created_at": "2023-10-27T10:00:00Z"
}
```

### `POST /api/playbooks`
Creates a new playbook.
- **Request Body:**
```json
{
  "name": "Enterprise Payment Failure",
  "scenario": "payment_failed",
  "prompt_template": "Hello {customerName}, we noticed your payment failed...",
  "weight": 80,
  "active": true
}
```
- **Response (201 Created):**
```json
{
  "id": "new-uuid-456",
  "name": "Enterprise Payment Failure",
  "scenario": "payment_failed",
  "prompt_template": "Hello {customerName}, we noticed your payment failed...",
  "weight": 80,
  "active": true,
  "created_at": "2023-10-28T11:00:00Z"
}
```

### `PUT /api/playbooks/:id`
Updates an existing playbook. All fields in the body are optional.
- **Request Body:**
```json
{
  "active": false,
  "weight": 90
}
```
- **Response (200 OK):**
```json
{
  "id": "abc-123",
  "name": "Enterprise Payment Failure",
  "scenario": "payment_failed",
  "prompt_template": "Hello {customerName}...",
  "weight": 90,
  "active": false,
  "created_at": "2023-10-27T10:00:00Z"
}
```

### `DELETE /api/playbooks/:id`
Deletes a playbook by its UUID.
- **Response (204 No Content):**
*(No body returned)*

---

## 4. Testing & Simulations

### `POST /api/preview-prompt`
Generates a compiled prompt for a specific playbook scenario without initiating a call.
- **Request Body:**
```json
{
  "scenario": "payment_failed",
  "customerName": "John Doe",
  "companyName": "Acme Corp",
  "mrr": 299,
  "planName": "Pro Tier"
}
```
- **Response (200 OK):**
```json
{
  "prompt": "Hello John Doe, we noticed your payment for the Pro Tier plan failed..."
}
```

### `POST /api/mock/trigger-call`
Manually initiates a CALL-E agent workflow for testing from the `/simulator` page, bypassing the Stripe webhook dependency.
- **Request Body:**
```json
{
  "customerName": "John Doe",
  "phone": "+1234567890",
  "mrr": 299,
  "churnType": "involuntary",
  "companyName": "RevRescue Client"
}
```
- **Response (200 OK):**
```json
{
  "message": "Mock call triggered successfully"
}
```

---

## 5. Stripe Webhook Receiver

### `POST /api/webhooks/stripe`
The public endpoint provided to Stripe to receive asynchronous billing events (e.g., `invoice.payment_failed` or `customer.subscription.deleted`).

> [!CAUTION]
> This endpoint requires the `stripe-signature` header for cryptographic validation. The backend uses `express.raw` for this specific route to ensure the signature check doesn't fail due to JSON parsing manipulation.

- **Headers:** `stripe-signature: <signature>`
- **Response (200 OK):**
```json
{
  "received": true,
  "processed": true
}
```
*(Always returns 200 immediately to prevent Stripe retries, processing the voice call generation asynchronously in the background).*

---

## 6. Utilities

### `GET /api/calle-status`
Checks the integration status and CLI path of the Call-E service.
- **Response (200 OK):**
```json
{
  "status": "online",
  "cliPath": "calle"
}
```

### `GET /health`
A simple root-level endpoint to check if the backend service is up and running.
- **Response (200 OK):**
```json
{
  "status": "ok",
  "service": "RevRescue Voice Concierge Engine",
  "version": "1.0.0"
}
```
