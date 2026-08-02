# CALL-E API Integration Plan

## Executive Summary
Currently, the RevRescue MVP relies on the `@call-e/cli`, executed via Node.js `child_process`. This approach is synchronous, unscalable, and brittle. This document outlines the architectural migration plan to transition to the native **CALL-E REST API**.

> [!TIP]
> Moving to a REST API architecture removes the latency of OS process spawning, prevents event loop blocking, and allows for granular HTTP error handling (e.g., catching 429 Rate Limits from CALL-E).

---

## 1. The Bottleneck: Current Architecture (CLI-based)

```javascript
// Fragile, synchronous, and blocks the Node.js event loop
const { execSync } = require('child_process');
const planId = execSync(`calle plan_call "You are calling ${name}..."`).toString().trim();
execSync(`calle run_call ${planId} ${phone}`);
```
**Critical Drawbacks:** 
- Extremely difficult to capture granular logs or errors.
- Scales poorly under concurrent load (spawning multiple shells).
- Security risks associated with string interpolation in shell execution (Command Injection).

## 2. The Migration: Planned Architecture (REST API)

We will implement an HTTP client layer (using native `fetch` or Axios) in `calleService.ts` to interact directly with CALL-E's remote servers asynchronously.

### Phase 1: Generate Context (`plan_call`)
**Endpoint:** `POST https://api.call-e.com/v1/plans`
**Payload:**
```json
{
  "agent_id": "agent-xyz",
  "system_prompt": "You are calling Alex from Acme Corp. Their payment of $500 failed.",
  "objective": "Get them to request an SMS update link."
}
```
**Expected Response (200 OK):**
```json
{
  "plan_id": "plan_123456789"
}
```

### Phase 2: Execute Call (`run_call`)
**Endpoint:** `POST https://api.call-e.com/v1/calls`
**Payload:**
```json
{
  "plan_id": "plan_123456789",
  "to_phone": "+1234567890"
}
```
**Expected Response (202 Accepted):**
```json
{
  "call_id": "call_987654321",
  "status": "queued"
}
```

### Phase 3: Webhook Callbacks (Results & Transcripts)
Instead of running `calle get_call_run` synchronously and blocking the backend while the phone rings, we will expose a webhook endpoint (`/api/webhooks/calle`) for CALL-E to `POST` the transcript and call status back to us the moment the call terminates.

**Example Callback Payload:**
```json
{
  "call_id": "call_987654321",
  "status": "completed",
  "duration_seconds": 124,
  "transcript": "Agent: Hello... Customer: Yes, please send the link...",
  "extracted_data": {
    "outcome": "Saved",
    "churn_reason": "Expired Card"
  }
}
```
*Upon receiving this webhook, the RevRescue backend will instantly update the `recovery_logs` table in Neon DB, and the frontend Dashboard will reflect the saved MRR.*
