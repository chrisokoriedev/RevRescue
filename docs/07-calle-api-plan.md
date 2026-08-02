# CALL-E API Integration Plan

## Executive Summary
Currently, the RevRescue MVP relies on the `@call-e/cli`, executed via Node.js `child_process`. This approach is unscalable and brittle. This document outlines the planned architectural migration to the native **CALL-E REST API**.

> [!TIP]
> Moving to a REST API removes the latency of OS process spawning and allows for granular HTTP error handling (e.g., catching 429 Rate Limits from CALL-E).

---

## 1. Current Architecture (CLI-based)

```javascript
// Fragile, synchronous, and blocks the event loop
const { execSync } = require('child_process');
const planId = execSync(`calle plan_call "You are calling ${name}..."`).toString().trim();
execSync(`calle run_call ${planId} ${phone}`);
```
**Drawbacks:** Difficult to capture logs, scales poorly under concurrent load, security risks with string interpolation in shell execution.

## 2. Planned Architecture (API-based)

We will implement an HTTP client (e.g., Axios or native `fetch`) to interact directly with CALL-E's servers.

### Step A: Generate Context (Plan Call)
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

### Step B: Execute Call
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

### Step C: Webhook for Transcript Results
Instead of running `calle get_call_run` synchronously and blocking the backend, we will expose a webhook endpoint (`/api/webhooks/calle`) for CALL-E to POST the transcript and call status back to us when the call finishes.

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
