# Tech Stack & Plugins

## Executive Summary
This document catalogs the primary technologies, frameworks, and plugins used to build RevRescue. It serves as a definitive reference for onboarding new developers and understanding the architectural dependency graph.

> [!NOTE]
> All new dependencies must be audited for security and bundle size before being introduced to either the Next.js or Express environments. Bloat is strictly prohibited.

---

## 1. Frontend (Next.js Application)
- **Framework:** Next.js (App Router, React 18+)
- **Language:** TypeScript (Strict Mode)
- **Styling:** Tailwind CSS (Utility-first CSS)
- **Component Library:** Shadcn UI (Radix UI accessible primitives)
- **Icons:** `lucide-react`
- **Charts:** `recharts` (for rendering the Dashboard MRR visualizations)
- **HTTP Client:** Native browser `fetch` API

## 2. Backend (Express Service)
- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript (executed natively via `tsx` in development)
- **Database Client:** `pg` (PostgreSQL native client)
- **Environment Management:** `dotenv`
- **Unique IDs:** `uuid` (v4 for generating deterministic log IDs)
- **Stripe SDK:** `stripe` (Node.js library used strictly for signature verification and API calls)

## 3. Infrastructure & Third-Party Services
- **Database:** **Neon (Serverless PostgreSQL)**. Chosen for its branching capabilities, generous free tier, and serverless architecture, perfectly suited for the scaling needs of the RevRescue MVP.
- **Billing Provider:** **Stripe**. The definitive source of truth for MRR and churn events.
- **Voice Provider:** **CALL-E**. Currently integrated via the `@call-e/cli` tool, executing voice prompts natively over PSTN networks (with a planned migration to their REST API).

## 4. Developer Tools & MCP Servers
To facilitate rapid AI agent development within this repository, we utilize Model Context Protocol (MCP) servers:
- **Neon MCP:** Provides the AI agent with direct, secure access to query the PostgreSQL database, inspect table schemas, and tune query performance without needing manual credentials. 
- **GitHub MCP (Planned):** For PR management, issue tracking, and code review directly from the AI IDE.
