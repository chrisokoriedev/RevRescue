# Frontend Architecture

## Executive Summary
The frontend of RevRescue is a modern, modular web application built with **Next.js (App Router)**. It provides a premium UI/UX utilizing Tailwind CSS and Shadcn UI, strictly separating concerns between data fetching (Server Components) and interactivity (Client Components).

> [!TIP]
> Always prefer React Server Components (RSC) for data fetching to reduce client-side JavaScript bundles and improve SEO/Performance. Use `"use client"` only when hooks (`useState`, `useEffect`) or browser APIs are required.

---

## 1. Tech Stack
- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Component Library:** Shadcn UI (Radix UI primitives)
- **Icons:** `lucide-react`
- **Data Fetching:** Native `fetch` with Next.js caching

## 2. Component Architecture

```mermaid
graph TD
    A[app/layout.tsx] --> B[Sidebar Navigation]
    A --> C[Topbar]
    A --> D{Page Content}
    
    D --> E[app/page.tsx - Dashboard]
    D --> F[app/logs/page.tsx - Live Feed]
    D --> G[app/settings/page.tsx - Configurations]
    D --> H[app/simulator/page.tsx - Simulator]

    E --> I[Server Component: Fetch Metrics]
    I --> J[Client Component: Recharts Graph]
```

## 3. Core Principles

### Separation of Concerns
We have moved away from the monolithic MVP dashboard.
- `/`: High-level metrics and health.
- `/logs`: Detailed auditing and data tables.
- `/settings`: Configuration and API keys.

### Server vs. Client Components
- **Server Components:** Used for `/page.tsx` and layout files to fetch data securely from the backend API without exposing logic to the client.
- **Client Components:** Used for interactive elements (e.g., date pickers, manual trigger buttons, chart tooltips).

### Design System (Shadcn UI & Tailwind)
- We rely on Shadcn UI to provide accessible, unstyled primitives (Radix) that we style using Tailwind utility classes.
- All colors use CSS variables defined in `globals.css` (e.g., `bg-background`, `text-primary`) to seamlessly support Dark/Light modes.

## 4. API Proxying & CORS
To avoid CORS issues during development and production, the Next.js frontend utilizes rewrites in `next.config.ts`:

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
This allows the frontend to safely call `/api/metrics` natively, while Next.js securely proxies the request to the RevRescue Backend.
