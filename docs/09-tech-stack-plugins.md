# Tech Stack & Plugins

## Executive Summary
This document catalogs the primary technologies, frameworks, and plugins used to build RevRescue. It serves as a reference for onboarding new developers and understanding the dependency graph.

> [!NOTE]
> All new dependencies must be audited for security and bundle size before being introduced to either the Next.js or Express environments.

---

## 1. Frontend (Next.js)
- **Framework:** Next.js (App Router, React 18+)
- **Language:** TypeScript
- **Styling:** Tailwind CSS (utility-first CSS)
- **Component Library:** Shadcn UI (Radix UI accessible primitives)
- **Icons:** `lucide-react`
- **Charts:** `recharts` (for dashboard data visualization)
- **HTTP Client:** Native browser `fetch` API

## 2. Backend (Express)
- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript (executed via `tsx` in development)
- **Database Client:** `pg` (PostgreSQL native client)
- **Environment Management:** `dotenv`
- **Unique IDs:** `uuid` (v4)
- **Stripe SDK:** `stripe` (Node.js library strictly for signature verification and API calls)

## 3. Infrastructure & Services
- **Database:** **Neon (Serverless PostgreSQL)**. Chosen for its branching capabilities and serverless architecture, perfectly suited for the scaling needs of the RevRescue MVP.
- **Billing Provider:** **Stripe**. The definitive source of truth for MRR and churn events.
- **Voice Provider:** **CALL-E**. Currently integrated via the `@call-e/cli` tool, executing voice prompts natively over PSTN networks.

## 4. MCP (Model Context Protocol) Servers
To facilitate AI agent development within this repository, we utilize MCP servers:
- **Neon MCP:** Provides the AI agent with direct access to query the PostgreSQL database, inspect schemas, and tune performance without needing manual credentials. 
- **GitHub MCP (Planned):** For PR management and issue tracking directly from the AI IDE.
