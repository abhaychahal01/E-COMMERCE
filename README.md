# NOVA Inventory Management

NOVA is an e-commerce admin website with a separately deployable API backend and MCP service. It provides product/inventory/order pages, analytics, prompt workflows, CSV tools, human roles, an agent JSON API, and an MCP interface.

## Folder map

```text
frontend/       React + Vite website, pages, styles, and public images
backend/        Express JSON API, authentication, shared types, and JSON store
mcp-server/     Standalone MCP Streamable HTTP service; calls the backend API
backend/shared/ Types shared by the website and backend
docs/           Architecture, access control, and deployment instructions
```

The root `package.json` orchestrates all three processes for local development. `backend/shared` contains shared types and is not a deployable service.

## Prerequisites

- Node.js 20 or later
- npm
- Git (to clone the repository)

## Run all three parts locally

```bash
npm ci
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. The backend API runs on port `3001`; the MCP server runs on port `3002`. Vite proxies `/api` to the backend and `/mcp` to the MCP server.

Demo sign-in accounts (local development only):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@nova.local` | `admin12345` |
| Inventory Manager | `manager@nova.local` | `manager12345` |
| Analyst | `analyst@nova.local` | `analyst12345` |

The Admin-only **Agent API & MCP** page shows the API paths and MCP client configuration. The website never reads or displays server secrets.

## Environment variables and secrets

Copy `.env.example` to `.env`. The backend and MCP process load this file from the repository root in local development. Hosting services do not read the repository's `.env`; add each value in the hosting provider's service environment settings.

| Variable | Used by | What to enter / where to get it |
| --- | --- | --- |
| `NODE_ENV` | Backend and MCP | Keep `development` locally; hosting sets `production`. |
| `PORT` | Backend | Local backend port `3001`; the host normally supplies this in production. |
| `MCP_PORT` | MCP | Local MCP port `3002`; Render supplies `PORT` for the MCP service in production. |
| `AUTH_SECRET` | Backend | Generate a private signing secret: `openssl rand -hex 32`. Keep it stable across restarts. |
| `ADMIN_EMAIL` | Backend | Choose the administrator login email. |
| `ADMIN_PASSWORD` | Backend | Choose a unique password of at least 12 characters for production. |
| `MANAGER_EMAIL` / `MANAGER_PASSWORD` | Backend | Choose the inventory manager login. Production password: at least 12 characters. |
| `ANALYST_EMAIL` / `ANALYST_PASSWORD` | Backend | Choose the analyst login. Production password: at least 12 characters. |
| `AGENT_READ_KEY` | Backend | Generate with `openssl rand -hex 32`; grants read access to the agent JSON API. |
| `AGENT_WRITE_KEY` | Backend | Generate a different `openssl rand -hex 32`; grants inventory adjustment to the agent JSON API. |
| `MCP_READ_KEY` | MCP | Generate a separate `openssl rand -hex 32`; MCP clients use this to read. |
| `MCP_WRITE_KEY` | MCP | Generate a different `openssl rand -hex 32`; MCP clients use this to read and adjust stock. |
| `BACKEND_API_URL` | MCP | Backend's base URL, locally `http://localhost:3001`; in production use the deployed backend HTTPS URL without `/api`. |
| `BACKEND_AGENT_READ_KEY` | MCP | Copy the backend's `AGENT_READ_KEY` exactly. MCP uses it for backend read requests. |
| `BACKEND_AGENT_WRITE_KEY` | MCP | Copy the backend's `AGENT_WRITE_KEY` exactly. MCP uses it for stock updates. |
| `FRONTEND_ORIGIN` | Backend | Exact website origin allowed to call the backend, e.g. `http://localhost:5173` or `https://your-site.example`; comma separate multiple origins. |
| `VITE_API_URL` | Frontend build | Backend base URL, locally leave blank to use Vite proxy; in production set the backend HTTPS URL, no trailing slash. This is public configuration, not a secret. |
| `VITE_MCP_URL` | Frontend build | MCP endpoint, locally `http://localhost:5173/mcp` (Vite proxy); in production `https://your-mcp-host/mcp`. This is public configuration, not a secret. |
| `DATABASE_FILE` | Backend | Optional writable JSON file path. Local default is `backend/data/db.json`; production should point at the host's persistent disk. |

Generate four independent keys (the backend and MCP key pairs must be distinct):

```bash
openssl rand -hex 32  # AUTH_SECRET
openssl rand -hex 32  # AGENT_READ_KEY
openssl rand -hex 32  # AGENT_WRITE_KEY
openssl rand -hex 32  # MCP_READ_KEY
openssl rand -hex 32  # MCP_WRITE_KEY
```

Put each generated value in `.env` locally, then paste it into the matching hosting service's secret/environment settings. The MCP service's `BACKEND_AGENT_*` values must exactly match the backend service's `AGENT_*` values. Never put passwords, signing secrets, or agent keys in `VITE_*` variables: Vite embeds those values in public browser files. The web app cannot read a deployed backend's `.env` file; it can only use public `VITE_*` settings compiled into the frontend. Keep `.env` private and do not commit it.

## Deploy the three services

Use three services on a host such as Render, Railway, Fly.io, or equivalent. Detailed steps and variable setup are in [`docs/deployment.md`](docs/deployment.md). In brief:

1. Deploy `backend/` as a Node web service. Set auth, agent keys, CORS website origin, and persistent `DATABASE_FILE`.
2. Deploy `mcp-server/` as a Node web service. Set its MCP keys, backend HTTPS URL, and matching backend agent keys.
3. Build and deploy `frontend/` as a static site. Set `VITE_API_URL` and `VITE_MCP_URL` before the static build, and set the backend's `FRONTEND_ORIGIN` to the final site origin.
4. Configure an MCP client with the deployed MCP URL and its `MCP_READ_KEY` or `MCP_WRITE_KEY`.
5. Check backend `/api/health`, MCP `/health`, sign into the website, and test read-only MCP access before enabling a write key for an agent.

Deploy the backend and MCP services before the frontend so you know their final URLs. Add secrets only in the host's private environment settings. Do not publish a test password or agent key in a public README.

## Build and run individual services

```bash
npm run build                 # Build the website and type-check all TypeScript
npm run build:frontend        # Build only frontend into root dist/
npm run start:backend         # Start backend API (PORT, defaults to 3001)
npm run start:mcp             # Start MCP service (MCP_PORT locally; host PORT in production)
```

Both server commands run from the repository root so they can load `.env`. `npm start` is an alias for the backend. For separate deployment, use the root package scripts and set the service's root directory to the repository root; do not set the service root to a subfolder because shared lockfile and scripts live at the root.

## Interfaces

Agent JSON API: `GET /api/agent/v1/openapi.json`, authenticated with backend agent keys. MCP endpoint: `/mcp`, authenticated with separate MCP keys. MCP read keys expose product search, low stock, inventory summary, sales summary, inventory resource, and inventory review prompt. Write keys additionally expose stock adjustment.

CSV inventory upload accepts SKU and stock columns and updates existing products. Product, inventory, and sales CSV downloads are available in the website. The local JSON store is intended for this single-instance assessment/demo; use one backend instance with persistent storage.

## Current limits

The catalog is sample data. The project does not scrape brand websites or create a live store automatically. No public deployment or demo recording is created by these local project commands.
