# Architecture

```mermaid
flowchart LR
  Browser[Frontend browser] -->|Human bearer session| API[Backend Express API]
  Browser -->|Agent JSON API requests| API
  Client[External MCP client] -->|MCP read/write key| MCP[Standalone MCP service]
  MCP -->|Backend agent keys| API
  API -->|Read/write| DB[(Persistent JSON file)]
  MCP -->|Streamable HTTP sessions| Client
```

The three deployable applications live in `frontend/`, `backend/`, and `mcp-server/`. Shared TypeScript domain definitions are in `backend/shared/`. Root scripts orchestrate local development and builds.

The frontend makes API calls to `VITE_API_URL` and uses `VITE_MCP_URL` for its MCP connection information. In local development Vite proxies `/api` to port 3001 and `/mcp` to port 3002. In production, the static website calls the independently hosted HTTPS services. The backend permits browser calls only from the configured `FRONTEND_ORIGIN` values.

The MCP service does not read the JSON file. It forwards tool requests to the backend's authenticated `/api/agent/v1` interface. MCP client keys (`MCP_READ_KEY`, `MCP_WRITE_KEY`) are separate from backend credentials (`AGENT_READ_KEY`, `AGENT_WRITE_KEY`). The write MCP key maps to the backend write key; the read key maps to the backend read key.

Backend data is stored at `DATABASE_FILE`; use a persistent disk path in production. MCP sessions are in memory and expire after 30 minutes idle, so run one instance of the MCP service for this assessment build.
