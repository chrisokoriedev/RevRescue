# UI/UX Blueprint & Page Definitions

## Executive Summary
To provide a premium, enterprise-grade SaaS experience, RevRescue has transitioned from a cluttered MVP to a clean, multi-page layout. This layout explicitly supports our newly added "Sub-1 Week" features: A/B Testing, Slack Webhooks, CSV Exports, and Custom SMS Templates.

> [!NOTE]
> All UI components must adhere to the central design system defined in `globals.css` and use Shadcn UI primitives to ensure consistent spacing, typography, motion, and WCAG accessibility compliance.

---

## 1. Global Layout & Navigation
**Component:** `app/layout.tsx`
- **Sidebar (Left):** Persistent navigation menu containing links to Dashboard, Playbooks, Integrations, and Logs. Designed for quick context switching.
- **Header (Top):** Sticky top bar displaying the current active workspace/user profile and a theme toggle (Dark/Light).

## 2. Main Dashboard (`/`)
**Purpose:** Executive overview of system health, MRR recovered, and ROI.
**Target Audience:** Founders, VP of Customer Success.

**Key Components:**
- **Hero KPI Metrics:** 4 large, visually striking cards displaying: Total MRR Saved, Rescue Success Rate, Active Campaigns, and Calls in Progress.
- **MRR Trend Chart (Recharts):** A dynamic area/bar chart showing MRR saved over the last 30 days.
- **A/B Test Winner Widget [NEW]:** A specialized widget showing the real-time performance of the current voice prompt A/B test (e.g., "Variant A: Empathetic is outperforming Variant B: Direct by +12%").
- **Recent Activity Mini-Feed:** A compact list showing the 3-5 most recent recovery attempts.

## 3. Playbooks (`/playbooks`) [NEW]
**Purpose:** Strategy, Prompt Engineering, and Agent Configuration.
**Target Audience:** Customer Success Operations.

**Key Components:**
- **A/B Testing Configuration:** Inputs to define two distinct system prompts for the CALL-E agent. The backend will randomly assign 50% of webhook events to each prompt.
- **Custom SMS Template Builder:** A text area where users can define exactly what the follow-up SMS says (e.g., "Hi {{name}}, here is the link to update your card: {{link}}").
- **Delay Configuration:** Sliders to define how long the system waits after a Stripe `payment_failed` webhook before initiating the call (allowing Stripe Smart Retries to run first).

## 4. Integrations (`/integrations`) [NEW]
**Purpose:** Connecting the RevRescue ecosystem to third-party tools.

**Key Components:**
- **Stripe Connection Card:** Secure, masked inputs for `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Includes a "Copy Webhook URL" button.
- **Slack/Discord Alerts Card:** An input for a Slack or Discord webhook URL. Users can toggle notifications for "Account Saved" and "Account Permanently Lost".

## 5. Recovery Logs (`/logs`)
**Purpose:** Detailed auditing, forensics, and tracking of every RevRescue intervention.
**Target Audience:** CS Managers, RevOps, Finance.

**Key Components:**
- **Filterable Data Table:** A comprehensive, interactive table of `recovery_logs`.
- **CSV Export Button [NEW]:** A 1-click button allowing finance teams to download the logs for reconciliation.
- **Columns:** 
  - Customer Name & Company
  - MRR at Risk ($)
  - A/B Test Variant Used
  - Status & Outcome
  - Timestamp
