# Backend Architecture

## Executive Summary
The RevRescue Backend is a high-performance, asynchronous **Node.js/Express** service acting as the orchestration layer between Stripe, CALL-E, and the Next.js frontend. It is engineered for extreme resilience, featuring a graceful database fallback pattern and asynchronous webhook processing queues.

> [!IMPORTANT]
> The backend operates on an asynchronous, event-driven model. Stripe webhooks must return a `200 OK` immediately upon receipt. Heavy processing (like LLM context generation and API calls) must be pushed to background tasks or handled asynchronously to prevent webhook timeouts.

---

## 1. Core Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** Neon (Serverless PostgreSQL)
- **Database Client:** `pg` (Node Postgres Native Client)
- **Language:** TypeScript

## 2. System Design & Asynchronous Data Flow

```mermaid
graph TD
    A((Stripe Webhooks)) -->|POST /api/webhooks/stripe| B[Express Router]
    B -->|Verify Cryptographic Signature| C{Event Type Router}
    
    C -->|invoice.payment_failed| D[Involuntary Churn Workflow]
    C -->|customer.subscription.deleted| E[Voluntary Churn Workflow]
    
    D --> F[CALL-E Service Layer]
    E --> F
    
    F -->|HTTP POST (Async)| G((CALL-E API))
    
    F --> H[RecoveryStore Abstraction]
    H -->|Try Insert| I[(Neon PostgreSQL)]
    H -.->|Catch Connection Error| J[(In-Memory Fallback Array)]
```

## 3. Directory Structure Deep-Dive
- `src/server.ts`: Bootstraps the Express application, registers global middleware (CORS, JSON parsing), and mounts functional routes.
- `src/routes/webhooks.ts`: Uses raw body parsing (`express.raw`) specifically for Stripe signature verification to prevent stream corruption.
- `src/services/recoveryStore.ts`: The central abstraction layer for all database operations, insulating business logic from database engine specifics.
- `src/services/calleService.ts`: Handles the HTTP logic for communicating with the CALL-E API (currently wrapping CLI commands, scheduled for REST migration).

## 4. The RecoveryStore Fallback Pattern
To guarantee high availability—especially during the MVP phase or when the Neon database spins down to zero—the `RecoveryStore` utilizes a graceful degradation pattern.

1. **Attempt Database Write/Read:** The system tries to execute standard `pg` queries.
2. **Catch Connection Errors:** If `pg` throws an error (e.g., timeout, invalid credentials, database paused).
3. **Fallback Execution:** The system logs a critical warning and silently falls back to an in-memory `LogRecord[]` array.

> [!WARNING]
> While the in-memory fallback prevents 500 errors and keeps webhooks ingesting, data stored in memory will be lost on server restart. Production deployments must ensure Neon database persistent connections and robust connection pooling.

## 5. Webhook Idempotency Strategy
Stripe guarantees "at least once" delivery, meaning the same webhook may be sent multiple times due to network blips. The backend ensures idempotency by:
1. Extracting the unique Stripe `event.id` from the payload.
2. Querying the `recovery_logs` table (or in-memory store) to see if that `event.id` has already been successfully processed.
3. If it exists, the system gracefully returns a `200 OK` and halts execution, guaranteeing a customer is never called twice for the same billing failure.
