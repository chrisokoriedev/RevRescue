# UI/UX Blueprint & Page Definitions

## Executive Summary
To provide a premium SaaS experience, RevRescue transitions from a single cluttered dashboard to a clean, multi-page layout. The interface focuses on progressive disclosure—showing high-level ROI first, and detailed logs/settings only when requested.

> [!NOTE]
> All UI components must adhere to the central design system defined in `globals.css` and use Shadcn UI primitives to ensure consistent spacing, typography, and accessibility.

---

## 1. Global Layout
**Component:** `app/layout.tsx`
- **Sidebar:** Persistent left-hand navigation menu containing links to Dashboard, Logs, Simulator, and Settings.
- **Header:** Sticky top bar displaying the current active workspace/user profile and a theme toggle (Dark/Light).

## 2. Main Dashboard (`/`)
**Purpose:** Executive overview of system health, MRR recovered, and ROI.
**Target Audience:** Founders, VP of Customer Success.

**Key Components:**
- **Hero KPI Metrics:** 4 large cards displaying: Total MRR Saved, Rescue Success Rate, Active Campaigns, and Calls in Progress.
- **MRR Trend Chart (Recharts):** A bar or line chart showing MRR saved over the last 30 days.
- **Recent Activity Mini-Feed:** A compact list showing the 3-5 most recent recovery attempts. Clicking a row routes to the detailed `/logs` page.

## 3. Live Feed & Logs (`/logs`)
**Purpose:** Detailed auditing of every RevRescue intervention.
**Target Audience:** CS Managers, Operations.

**Key Components:**
- **Filterable Data Table:** A comprehensive table of `recovery_logs`.
- **Columns:** 
  - Customer Name
  - MRR at Risk
  - Churn Type (Voluntary vs. Involuntary)
  - Status (Planned, Calling, Completed, Failed)
  - Outcome (Saved, Lost)
  - Timestamp
- **Pagination & Search:** Essential for navigating large datasets.

## 4. Settings (`/settings`)
**Purpose:** System configuration, onboarding, and API key management.

**Key Components:**
- **Stripe Integration Card:** Inputs for `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
- **Webhook Configuration:** Clearly displays the RevRescue Webhook URL that the user must copy/paste into their Stripe dashboard.
- **CALL-E Voice Preferences:** Dropdowns to select the AI agent's voice persona (e.g., empathetic female, professional male).

## 5. Campaign Simulator (`/simulator`)
**Purpose:** A safe playground to test the voice agent without waiting for a real Stripe billing event.

**Key Components:**
- **Trigger Form:** Inputs for Customer Name, Test Phone Number, Mock MRR, and Churn Reason.
- **Execution Button:** Posts to `/api/mock/trigger-call`.
- **Live Status Tracker:** A stepper component showing the progress: *Planning Call -> Agent Dialing -> Call Finished -> Parsing Transcript*.
