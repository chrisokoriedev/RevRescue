# Internal APIs Documentation

## Executive Summary
This document outlines the REST endpoints exposed by the RevRescue Backend (Node.js/Express) and consumed by the Next.js frontend. All routes are prefixed with `/api`.

> [!CAUTION]
> The `/api/webhooks/stripe` endpoint uses raw body parsing (`express.raw`) to validate signatures. Do not apply global `express.json()` middleware to this specific route, or Stripe signature verification will fail.

---

## 1. Metrics & Dashboard Data
**Endpoint:** `GET /api/metrics`
**Description:** Retrieves high-level KPIs for the `/` dashboard page.

**Response (200 OK):**
```json
{
  "totalRecovered": 4500,
  "successRate": 65.5,
  "activeCalls": 2,
  "recentActivity": [
    {
      "id": "c9284j-...",
      "customerName": "Acme Corp",
      "status": "completed",
      "outcome": "Saved"
    }
  ]
}
```

## 2. Recovery Logs
**Endpoint:** `GET /api/logs`
**Description:** Retrieves the paginated list of all recovery attempts for the `/logs` page.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50)
- `status` (optional): Filter by 'completed', 'failed', 'planned'

**Response (200 OK):**
```json
{
  "logs": [
    {
      "id": "uuid-1234",
      "customerName": "Acme Corp",
      "mrr": 500,
      "churnType": "involuntary",
      "status": "completed",
      "outcome": "Saved - Card Updated",
      "timestamp": "2023-10-27T10:00:00Z"
    }
  ],
  "total": 142
}
```

## 3. Simulator Trigger
**Endpoint:** `POST /api/mock/trigger-call`
**Description:** Manually initiates a CALL-E agent workflow for testing from the `/simulator` page.

**Request Body (`application/json`):**
```json
{
  "customerName": "John Doe",
  "phone": "+1234567890",
  "mrr": 299,
  "churnType": "voluntary"
}
```

**Response (202 Accepted):**
```json
{
  "message": "Simulation started",
  "logId": "uuid-5678"
}
```

## 4. Stripe Webhook Receiver
**Endpoint:** `POST /api/webhooks/stripe`
**Description:** The public endpoint provided to Stripe to receive billing events.

**Headers:**
- `stripe-signature`: Required for payload verification.

**Expected Events:**
- `invoice.payment_failed`
- `customer.subscription.deleted`

**Response (200 OK):**
```json
{
  "received": true,
  "processed": true
}
```
*(Note: Always return 200 immediately, even if processing the webhook fails internally, to prevent Stripe from aggressively retrying and locking up the queue).*
