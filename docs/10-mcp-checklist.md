# MCP (Model Context Protocol) Checklist

## Executive Summary
Model Context Protocol (MCP) servers allow AI assistants (like the one building this project) to interface directly with external tools and databases. This checklist tracks the configuration status of necessary MCPs for RevRescue.

> [!TIP]
> To check which MCP tools are currently active in your environment, use the AI agent to run:
> `list_resources` and `call_mcp_tool` checks on the desired server names (e.g., `Neon`).

---

## 1. Neon Database MCP
**Purpose:** Allows the AI to natively query the `recovery_logs` table, verify PostgreSQL schemas, and troubleshoot DB connections.
- `[x]` Server Installed
- `[x]` Environment Variables Configured (`NEON_API_KEY`, `DATABASE_URL`)
- `[x]` Agent Connection Verified
- **Status:** **Active**. The AI agent can successfully run `run_sql` and `describe_table_schema` against the Neon instance.

## 2. CALL-E MCP (Future)
**Purpose:** Once CALL-E releases an MCP server, it will allow the AI agent to directly construct prompts, trigger test calls, and pull call transcripts from within the IDE without writing intermediate scripts.
- `[ ]` Server Installed
- `[ ]` Environment Variables Configured
- `[ ]` Agent Connection Verified
- **Status:** **Pending Release**. Awaiting official MCP support from the CALL-E team.

## 3. GitHub MCP (Optional)
**Purpose:** Allows the AI to read/write PRs, manage issues, and review code diffs across the broader RevRescue organization.
- `[ ]` Server Installed
- `[ ]` Personal Access Token Configured
- `[ ]` Agent Connection Verified
- **Status:** **Not Configured**. Can be added as the team scales.
