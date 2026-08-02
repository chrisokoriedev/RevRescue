# Frontend Architecture

## Executive Summary
The frontend of RevRescue is a modern, modular web application built with **Next.js (App Router)**. It provides a premium, industrial-grade UI/UX utilizing Tailwind CSS and Shadcn UI. The architecture enforces strict separation of concerns between data fetching (Server Components) and interactivity (Client Components) to maximize SEO and minimize client bundle sizes.

> [!TIP]
> Always prefer React Server Components (RSC) for data fetching. Only use `"use client"` directives at the lowest possible leaf node when React hooks (`useState`, `useEffect`) or native browser APIs are absolutely required.

---

## 1. Tech Stack
- **Framework:** Next.js (App Router, React 18+)
- **Language:** TypeScript (Strict Mode)
- **Styling:** Tailwind CSS (Utility-first CSS)
- **Component Library:** Shadcn UI (Accessible Radix UI primitives)
- **Icons:** `lucide-react`
- **Data Fetching:** Native `fetch` with Next.js caching algorithms

## 2. Component Architecture & Data Flow

```mermaid
graph TD
    A[app/layout.tsx - Server] --> B[Sidebar Navigation - Client]
    A --> C[Topbar - Client]
    A --> D{Page Content Routes}
    
    D --> E[app/page.tsx - Dashboard (Server)]
    D --> F[app/logs/page.tsx - Live Feed (Server)]
    D --> G[app/settings/page.tsx - Configs (Client)]
    D --> H[app/simulator/page.tsx - Simulator (Client)]

    E --> I[Server Component: Fetch Metrics API]
    I --> J[Client Component: Recharts Graph]
```

## 3. Core Architectural Principles

### 3.1. Route Segregation
We have dismantled the monolithic MVP dashboard into distinct, purpose-driven routes:
- `/` **(Dashboard):** High-level metrics, health, and ROI overview.
- `/logs` **(Live Feed):** Detailed, filterable auditing data tables.
- `/settings` **(Configuration):** API keys, webhook URLs, and agent persona selection.

### 3.2. Server vs. Client Components (RSC)
- **Server Components:** Used in `page.tsx` and layout files to securely fetch data from the RevRescue Express backend. This prevents exposing API endpoints or logic to the client browser.
- **Client Components:** Used strictly for interactive elements (e.g., date pickers, manual trigger buttons, chart tooltips).

### 3.3. Design System (Shadcn UI & Tailwind)
- RevRescue relies on **Shadcn UI** to provide highly accessible, unstyled primitives (Radix) that are styled uniformly using Tailwind utility classes.
- All colors are mapped to CSS variables defined in `globals.css` (e.g., `bg-background`, `text-primary`), enabling flawless Dark/Light mode toggling without codebase bloat.

## 4. API Proxying & CORS Resolution
To avoid Cross-Origin Resource Sharing (CORS) errors between the Next.js frontend (port 3000) and the Express backend (port 3001), the frontend utilizes rewrites in `next.config.ts`:

```typescript
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/:path*",
      },
    ];
  },
};
```
This elegant architecture allows Server Components to safely call `/api/metrics` natively, while Next.js securely proxies the request to the backend.
