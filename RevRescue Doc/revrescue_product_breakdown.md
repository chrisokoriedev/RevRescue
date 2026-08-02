# RevRescue: Product Breakdown & Technical Blueprint

RevRescue is a programmatic voice agent that intercepts high-ticket B2B SaaS churn and failed payments before the revenue is lost. By integrating Stripe with CALL-E, it replaces easily ignored dunning emails with high-empathy, automated voice interventions.

---

## 1. The Core Architecture (How It Works)

The entire MVP can be built with a lightweight Node.js/Express server acting as the bridge between Stripe and the `@call-e/cli`.

```mermaid
sequenceDiagram
    participant Stripe
    participant RevRescue (Node.js)
    participant CALL-E CLI
    participant Customer

    Stripe->>RevRescue (Node.js): Webhook (invoice.payment_failed)
    RevRescue (Node.js)->>RevRescue (Node.js): Wait 2 hours (delay for retry)
    RevRescue (Node.js)->>CALL-E CLI: calle plan_call (Generate Context)
    CALL-E CLI->>RevRescue (Node.js): Return Plan ID
    RevRescue (Node.js)->>CALL-E CLI: calle run_call <Plan ID> <Phone>
    CALL-E CLI->>Customer: Initiates outbound phone call
    Customer-->>CALL-E CLI: Conversation (captures reason/payment intent)
    CALL-E CLI->>RevRescue (Node.js): calle get_call_run (Transcript & Status)
    RevRescue (Node.js)->>Stripe: Send SMS payment link / Update CRM
```

### The 3 Core Tools Required:
1. **Webhook Listener:** Express.js endpoint to catch `customer.subscription.deleted` or `invoice.payment_failed`.
2. **Dynamic Prompting (`plan_call`):** Injecting the customer's name, company, and lost feature set into the CALL-E agent's instructions.
3. **Execution & Extraction (`run_call` & `get_call_run`):** Triggering the call and parsing the transcript via LLM to classify the churn reason (e.g., "Too Expensive", "Missing Feature", "Credit Card Expired").

---

## 2. The Voice Prompts (The "AI Logic")

The magic of RevRescue is in the prompt engineering for `plan_call`. The agent must not sound like a telemarketer; it must sound like an empathetic founder or Customer Success manager.

### Scenario A: Involuntary Churn (Failed Payment)
> **Goal:** Secure a credit card update without causing embarrassment.
> 
> **System Prompt (Injected into `plan_call`):**
> "You are Alex, a customer success associate at [Company Name]. You are calling [Customer Name]. Their most recent payment failed due to an expired card, and their account is scheduled to be paused tonight. Be polite, warm, and highly professional. DO NOT ask for their credit card over the phone. Ask if they are near their computer so you can email them a secure Stripe update link. If they are busy, ask when a good time to text the link would be."

### Scenario B: Voluntary Churn (Clicked "Cancel")
> **Goal:** Extract qualitative feedback and offer a "Save" discount.
> 
> **System Prompt (Injected into `plan_call`):**
> "You are Alex from the product team at [Company Name]. You are calling [Customer Name] who just canceled their $500/mo subscription. Your goal is NOT to aggressively sell them. Your goal is to learn. Say: 'Hi [Name], I saw you decided to cancel. Honestly, I'm just calling to ask where the product fell short for you?' Let them speak. Based on their response, you are authorized to offer them a 3-month pause or a 50% discount for 6 months if they stay."

---

## 3. The Business Model

Because RevRescue produces undeniable, hard-dollar ROI, the pricing model is frictionless. 

**Performance-Based Pricing:**
* **$0 Monthly SaaS Fee.**
* **20% of Recovered Revenue.**
* *Example:* If RevRescue saves a $1,000/month subscription from churning, RevRescue bills the client $200 for that month. 

**Why this works:** It removes all sales friction. The client pays nothing unless RevRescue successfully saves an account that was mathematically proven to be lost.

---

## 4. Go-To-Market & Outbound Sales

We will use the **Cold Outreach Sequence** skill to target our exact ICP: VPs of Customer Success at Series A SaaS companies.

**The Trigger Event:** 
We scrape LinkedIn for SaaS companies that just raised a Series A or B round. Why? They are under immense board pressure to maintain their NRR (Net Retention Rate) metrics.

**The LinkedIn Connection Request (Tier 1 Personalization):**
> "Congrats on the Series A raise for [Company]! Board expectations on NRR usually skyrocket after a raise. Would love to connect."

**The Day-2 Follow Up Message:**
> "Thanks for connecting. Most CS teams at your stage are still relying on Stripe's default emails to recover failed payments, which usually have a dismal 15% success rate. 
> 
> Curious — are you still doing email dunning, or have you moved to automated voice recovery for high-LTV accounts? Happy to share our benchmarks either way."

---

## 5. Next Steps for Development (The MVP)

If we are going to build this, here is the exact execution roadmap:

1. **Setup the Agent Environment:** Install `@call-e/cli` and authenticate.
2. **Build the Stripe Mock:** Create a simple Node.js script that simulates a Stripe webhook payload (a dummy customer with a phone number).
3. **Write the Integration Script:** 
   * A function to parse the webhook.
   * A function to run `calle plan_call` with the dynamic prompt.
   * A function to execute `calle run_call`.
4. **Test the Loop:** Trigger the mock webhook, answer the actual phone call, and verify the agent's behavior.
