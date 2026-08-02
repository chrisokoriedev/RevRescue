# Backend Architecture

## Executive Summary
The RevRescue Backend is a robust **Node.js/Express** service acting as the orchestration layer between Stripe, CALL-E, and the frontend. It features a resilient database fallback pattern and asynchronous webhook processing.

> [!IMPORTANT]
> The backend operates on an asynchronous, event-driven model. Stripe webhooks must return a `200 OK` immediately upon receipt, with heavy processing (like LLM context generation and API calls) pushed to background tasks or handled asynchronously.

---

## 1. Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** Neon (Serverless PostgreSQL)
- **Database Client:** `pg` (Node Postgres)
- **Language:** TypeScript

## 2. System Design & Data Flow

```mermaid
graph TD
    A((Stripe Webhooks)) -->|POST /api/webhooks/stripe| B[Express Router]
    B -->|Verify Signature| C{Event Type}
    
    C -->|invoice.payment_failed| D[Involuntary Churn Workflow]
    C -->|customer.subscription.deleted| E[Voluntary Churn Workflow]
    
    D --> F[CALL-E Service Layer]
    E --> F
    
    F -->|HTTP POST| G((CALL-E API))
    
    F --> H[RecoveryStore]
    H -->|Try Insert| I[(Neon PostgreSQL)]
    H -.->|Catch Error| J[(In-Memory Fallback)]
```

## 3. Directory Structure Deep-Dive
- `src/server.ts`: Bootstraps Express, registers middleware (CORS, JSON parsing), and mounts routes.
- `src/routes/webhooks.ts`: Uses raw body parsing specifically for Stripe signature verification.
- `src/services/recoveryStore.ts`: The abstraction layer for database operations.
- `src/services/calleService.ts`: Handles the HTTP logic for communicating with the CALL-E API (currently wrapping CLI commands).

## 4. The RecoveryStore Fallback Pattern
To guarantee high availability—especially during the MVP phase or when the Neon database spins down to zero—the `RecoveryStore` utilizes a graceful degradation pattern.

1. **Attempt Database Write/Read:** The system tries to execute standard `pg` queries.
2. **Catch Connection Errors:** If `pg` throws an error (e.g., timeout, invalid credentials, database paused).
3. **Fallback:** The system silently falls back to an in-memory `LogRecord[]` array.

> [!WARNING]
> While the in-memory fallback prevents crashes, data stored in memory will be lost on server restart. Production deployments must ensure Neon database persistent connections.

## 5. Idempotency
Stripe may send the same webhook multiple times. The backend ensures idempotency by:
1. Extracting the Stripe `event.id`.
2. Querying the `recovery_logs` table (or in-memory store) to see if that `event.id` has already been processed.
3. If it exists, gracefully skip execution.
