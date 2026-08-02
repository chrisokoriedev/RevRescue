# MCP (Model Context Protocol) Checklist

## Executive Summary
Model Context Protocol (MCP) servers allow AI assistants (like the one building this project) to interface directly with external tools, APIs, and databases securely. This checklist tracks the configuration status of necessary MCPs for the RevRescue repository.

> [!TIP]
> To verify which MCP tools are currently active and available in your environment, use the AI agent to run:
> `list_resources` and `call_mcp_tool` checks on the desired server names (e.g., `Neon`).

---

## 1. Neon Database MCP
**Purpose:** Allows the AI to natively query the `recovery_logs` table, verify PostgreSQL schemas, and troubleshoot DB connections without needing the developer to manually copy/paste SQL schemas into the chat.
- `[x]` Server Installed
- `[x]` Environment Variables Configured (`NEON_API_KEY`, `DATABASE_URL`)
- `[x]` Agent Connection Verified
- **Status:** **Active**. The AI agent can successfully run `run_sql` and `describe_table_schema` against the Neon Postgres instance.

## 2. CALL-E MCP (Future/Planned)
**Purpose:** Once CALL-E releases an official MCP server, it will allow the AI agent to directly construct prompts, trigger test calls, and pull call transcripts from within the IDE without writing intermediate Node.js scripts.
- `[ ]` Server Installed
- `[ ]` Environment Variables Configured
- `[ ]` Agent Connection Verified
- **Status:** **Pending Release**. Awaiting official MCP support from the CALL-E engineering team.

## 3. GitHub MCP (Optional/Planned)
**Purpose:** Allows the AI to read/write Pull Requests, manage GitHub issues, and review code diffs across the broader RevRescue organization directly from the editor.
- `[ ]` Server Installed
- `[ ]` Personal Access Token (PAT) Configured
- `[ ]` Agent Connection Verified
- **Status:** **Not Configured**. Slated for implementation as the developer team scales.
