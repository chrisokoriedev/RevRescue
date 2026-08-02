# Product Overview & Core Flow

## Executive Summary
RevRescue is an autonomous, programmatic voice concierge that intercepts high-ticket B2B SaaS churn at the exact moment of failure. By fusing Stripe billing events with the CALL-E voice AI platform, RevRescue replaces easily ignored dunning emails with high-empathy, automated voice interventions, fundamentally altering the unit economics of SaaS businesses.

> [!NOTE]
> This document serves as the high-level primer for the RevRescue platform. It outlines the core problem domain ("Silent Churn"), the mathematical justification (LTV Expansion), and the architectural system flow.

---

## 1. The Domain Problem: Silent Churn
B2B SaaS companies lose **5-10%** of their Monthly Recurring Revenue (MRR) to "silent churn"—involuntary churn caused by failed credit cards. When a payment fails, billing systems like Stripe trigger automated "Dunning" emails. However, humans are biologically wired to ignore automated emails. The digital friction required to update a card is often too high, leading to unnecessarily lost revenue.

## 2. The Solution: Analog Reciprocity
RevRescue bridges the digital-to-analog gap by deploying an AI "Customer Success Agent" that calls high-value clients immediately after a churn risk event. It leverages the psychological principle of *reciprocity*, making it incredibly difficult to ignore a polite, empathetic human-sounding voice on the phone compared to a templated, lifeless email.

## 3. High-Value Integrations
To maximize adoption, the system includes powerful features that plug right into a SaaS company's existing workflows:
- **A/B Testing:** Users can pit two voice personas against each other to scientifically prove which prompt recovers more MRR.
- **Slack/Discord Alerts:** Real-time webhooks alert the Customer Success team whenever an account is successfully saved by the AI.
- **CSV Data Exports:** Finance teams can instantly export the recovery logs to calculate exact ROI.

## 4. The Core Architecture Flow

```mermaid
sequenceDiagram
    participant Stripe
    participant Backend as RevRescue Core (Node.js)
    participant Agent as CALL-E API
    participant Customer

    Stripe->>Backend: Webhook (invoice.payment_failed)
    Note over Backend: Validate Signature & Idempotency
    Note over Backend: Select A/B Test Variant
    Backend->>Agent: plan_call (Inject Customer Context & Variant)
    Agent-->>Backend: Return Plan ID
    Backend->>Agent: run_call <Plan ID> <Phone>
    Agent->>Customer: Initiates outbound PSTN phone call
    Customer-->>Agent: Conversation (Agent extracts payment intent)
    Agent->>Backend: Webhook Callback (Transcript, Duration, Status)
    Backend->>Stripe: Trigger custom SMS payment link
    Backend->>Backend: Update DB & Fire Slack Alert
```

### Flow Breakdown
1. **Trigger Event:** A payment fails (`invoice.payment_failed`) or a subscription is explicitly canceled (`customer.subscription.deleted`) in Stripe.
2. **Webhook Interception:** The RevRescue Core receives the Stripe webhook, cryptographically verifies the signature, and checks the database for idempotency.
3. **A/B Test Selection:** The system randomly selects one of the user's active "Playbook" prompts.
4. **Agent Execution:** The CALL-E API initiates the outbound phone call over the PSTN network.
5. **Data Extraction & Alerting:** The transcript is parsed, the Neon PostgreSQL database is updated, and a Slack alert is fired to celebrate the recovered MRR.
