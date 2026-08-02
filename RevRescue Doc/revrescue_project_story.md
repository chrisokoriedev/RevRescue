## Inspiration
It started with a simple, frustrating observation in the B2B SaaS space: **companies lose 5-10% of their Monthly Recurring Revenue (MRR) to "silent churn"**—specifically, involuntary churn caused by failed credit cards. 

When a payment fails, Stripe sends an automated "Dunning" email. The problem? Humans are biologically wired to ignore automated emails. We realized that while it's easy to swipe away an email, the psychological principle of *reciprocity* makes it incredibly difficult to ignore a polite, empathetic voice on the phone. We wanted to bridge the digital-to-analog gap and create an AI "Customer Success Agent" that calls high-value clients at the exact moment of churn risk.

To understand the mathematical inspiration, consider the formula for Customer Lifetime Value (LTV):

$$ LTV = \frac{ARPU}{c} $$

Where $ARPU$ is Average Revenue Per User and $c$ is the churn rate. If a SaaS company can decrease $c$ by even 2% using voice recovery, the LTV of the entire customer base grows exponentially, proving that recovering lost accounts is mathematically more profitable than acquiring new ones.

## What it does
RevRescue is a programmatic voice concierge. When a high-ticket SaaS customer's payment fails, RevRescue waits a predetermined amount of time and then triggers a personalized outbound phone call to the decision-maker to save the account. 

Instead of acting like a telemarketer, the AI plays the role of an empathetic founder. It explains that the account is about to be paused, answers any questions, and—crucially—*does not* ask for credit card details over the phone (which feels scammy). Instead, it asks for permission to instantly text or email a secure Stripe update link.

## How we built it
The architecture is a lightweight, asynchronous bridge between the Stripe API and the **CALL-E CLI** framework.

1. **The Webhook Listener:** We built a Node.js/Express server that listens for Stripe's `invoice.payment_failed` webhook events.
2. **Dynamic Prompt Generation:** Upon receiving a webhook, the server parses the user's name, company, and lost feature set.
3. **CALL-E Integration:** We used Node's `child_process` to execute `@call-e/cli` commands natively.
   - First, we run `calle plan_call` and inject the dynamic prompt context to give the agent its objective.
   - Then, we execute `calle run_call <Plan ID> <Phone>` to initiate the live outbound PSTN call.
4. **Data Extraction:** After the call ends, the server runs `calle get_call_run` to pull the transcript, extract the qualitative reason for churn, and log the rescue status back into the company's CRM.

## Challenges we ran into
Our biggest challenge was **prompt engineering for voice**. Text-based LLMs are verbose, which translates terribly to spoken dialogue. Early iterations of the agent sounded like a robot reading a Terms of Service agreement. We had to relentlessly tune the system prompt to force the agent to use short sentences, pause frequently, and ask soft questions to invite dialogue.

Another major hurdle was **trust**. We quickly realized that if an AI voice calls someone and asks for their credit card number, the user immediately assumes it's a scam. We had to engineer a "secure handoff" flow where the agent only asks for verbal confirmation to trigger a secure SMS link, completely bypassing the need for verbal data entry.

## Accomplishments that we're proud of
We are incredibly proud of seamlessly bridging a purely digital trigger (a Stripe webhook) with an analog, real-world intervention (a phone call) in near real-time. Figuring out how to orchestrate the CALL-E CLI headlessly within our Node environment, while managing the asynchronous state of a live phone call, was a massive technical win for the team. We successfully built an AI agent that doesn't just chat on a screen, but actually takes high-leverage action in the real world to save real revenue.

## What we learned
We learned that **latency is the enemy of conversational AI**. Handling the async nature of phone calls required us to rethink how our backend manages state while waiting for the CALL-E CLI to return a finished call run. 

On the strategic side, we learned that combining high-leverage digital triggers with analog interventions creates a shockingly effective user experience. We also realized that prompt engineering for voice requires an entirely different skill set—focusing on pacing, tone, and empathy rather than just information retrieval.

## What's next for RevRescue
Our next step is building a full dashboard that visualizes the exact dollar amount of MRR saved per month. We also plan to implement "Sentiment Routing"—if the CALL-E agent detects extreme frustration from a churning customer, it will execute a live warm-transfer to a human founder to save the relationship.
