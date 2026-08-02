# Product Overview & Core Flow

## Executive Summary
RevRescue is a programmatic voice concierge that intercepts high-ticket B2B SaaS churn and failed payments before the revenue is lost. By integrating Stripe with the CALL-E voice AI, it replaces easily ignored dunning emails with high-empathy, automated voice interventions.

> [!NOTE]
> This document serves as the high-level primer for the RevRescue platform, outlining the problem statement, the mathematical justification (LTV), and the core system flow.

---

## 1. The Problem: Silent Churn
B2B SaaS companies lose **5-10%** of their Monthly Recurring Revenue (MRR) to "silent churn"—involuntary churn caused by failed credit cards. When a payment fails, billing systems like Stripe send automated "Dunning" emails. However, humans are biologically wired to ignore automated emails, leading to unnecessarily lost revenue.

## 2. The Solution: RevRescue
RevRescue bridges the digital-to-analog gap by creating an AI "Customer Success Agent" that calls high-value clients at the exact moment of churn risk. It leverages the psychological principle of *reciprocity*, making it incredibly difficult to ignore a polite, empathetic voice on the phone compared to a templated email.

## 3. The Mathematical Inspiration
Consider the formula for Customer Lifetime Value (LTV):

$$ LTV = \frac{ARPU}{c} $$

Where:
- $ARPU$ = Average Revenue Per User
- $c$ = Churn Rate

If a SaaS company can decrease $c$ by even 2% using voice recovery, the LTV of the entire customer base grows exponentially, proving that recovering lost accounts is mathematically more profitable than acquiring new ones.

## 4. The Core Flow (High-Level Architecture)

```mermaid
sequenceDiagram
    participant Stripe
    participant RevRescue Backend
    participant CALL-E API
    participant Customer

    Stripe->>RevRescue Backend: Webhook (invoice.payment_failed)
    Note over RevRescue Backend: Delay execution to allow Stripe retries
    RevRescue Backend->>CALL-E API: plan_call (Generate Context)
    CALL-E API-->>RevRescue Backend: Return Plan ID
    RevRescue Backend->>CALL-E API: run_call <Plan ID> <Phone>
    CALL-E API->>Customer: Initiates outbound phone call
    Customer-->>CALL-E API: Conversation (captures payment intent)
    CALL-E API->>RevRescue Backend: Webhook / polling (Transcript & Status)
    RevRescue Backend->>Stripe: Send secure SMS payment link
```

### Flow Breakdown
1. **Trigger Event:** A payment fails (`invoice.payment_failed`) or a subscription is canceled (`customer.subscription.deleted`) in Stripe.
2. **Webhook Interception:** The RevRescue Backend receives the Stripe webhook, verifies the signature, and checks for idempotency.
3. **Delay & Plan:** The system waits a predetermined time, then generates dynamic context (injecting the customer's name, company, and MRR).
4. **Agent Execution:** The CALL-E API initiates the outbound phone call.
5. **Conversation & Resolution:** The agent acts as an empathetic founder to gather feedback or secure a card update via SMS/Email.
6. **Data Extraction:** The transcript is parsed, the reason for churn is classified, and the recovery status is updated in the Neon DB.
