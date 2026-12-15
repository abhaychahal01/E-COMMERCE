# Deployment guide: frontend, backend, and MCP

This project runs as three services. Deploy the backend and MCP service first, then build the frontend using those final HTTPS URLs. The included [`render.yaml`](../render.yaml) defines the three Render services; the steps also work on another host that can run Node services and host static files.

## 1. Prepare production secrets

Create five independent random secrets on your computer:

```bash
openssl rand -hex 32
openssl rand -hex 32
openssl rand -hex 32
openssl rand -hex 32
openssl rand -hex 32
```

Use the first for `AUTH_SECRET`, the next two for `AGENT_READ_KEY` and `AGENT_WRITE_KEY`, and the last two for `MCP_READ_KEY` and `MCP_WRITE_KEY`. Do not reuse keys between purposes. Store them in a password manager while deploying. Do not commit them to Git, paste them into frontend `VITE_*` variables, or put production values in `.env.example`.

Choose three unique login emails and strong passwords (12 characters minimum) for the Admin, Inventory Manager, and Analyst. You set these yourself; the app does not create accounts through an external identity provider. Pick the public website origin, such as `https://nova-frontend.onrender.com`.

## 2. Deploy the backend service

1. Push the project repository to a Git host.
2. In Render, create a Blueprint from the repository and review the `nova-backend` service. If creating services manually, set the repository root as the service root directory.
3. Use build command `npm ci && npm run build`, start command `npm run start:backend`, and health path `/api/health`.
4. Create/attach a persistent disk mounted at `/var/data`. Set `DATABASE_FILE=/var/data/db.json`.
5. Add backend environment values:
   - `NODE_ENV=production`
   - The three account email/password pairs you chose
   - `AUTH_SECRET`, `AGENT_READ_KEY`, and `AGENT_WRITE_KEY`
   - `FRONTEND_ORIGIN` set to the exact final website origin (scheme + hostname, no trailing slash). If you use more than one trusted origin, comma separate them.
6. Deploy and copy the public backend HTTPS URL, for example `https://nova-backend.onrender.com`.
7. Verify `https://<backend-host>/api/health` returns `{"ok":true}`.

The backend requires `AUTH_SECRET` and all production account and agent values. A missing or short secret stops production startup so the service does not silently use demo credentials.

## 3. Deploy the MCP service

1. Create the `nova-mcp` web service from the same repository with the repository root as its service root.
2. Use build command `npm ci && npm run build`, start command `npm run start:mcp`, and health path `/health`.
3. In the Render service, open **Environment → Add Environment Variable**. Set these service variables (or use **Import from .env** only with a service-specific env file that contains no values for the other services):
   - `NODE_ENV=production`
   - `BACKEND_API_URL` to the backend HTTPS URL from step 2, with no `/api` suffix.
   - `BACKEND_AGENT_READ_KEY` exactly equal to the backend's `AGENT_READ_KEY`.
   - `BACKEND_AGENT_WRITE_KEY` exactly equal to the backend's `AGENT_WRITE_KEY`.
   - `MCP_READ_KEY` and `MCP_WRITE_KEY` to the separate MCP keys you generated.
4. Save with **Save, rebuild, and deploy**. Verify `https://<mcp-host>/health` returns `{"ok":true}`. The MCP endpoint is `https://<mcp-host>/mcp`.

MCP keys authenticate external MCP clients. Backend agent keys are private service-to-service credentials used only by the MCP service to call the backend. Keep the two pairs distinct.

## 4. Deploy the frontend static site

1. Create the `nova-frontend` static service (or a static site on Netlify/Vercel) using the repository root as its root directory.
2. Use build command `npm ci && npm run build:frontend` and publish directory `dist`.
3. In the static site's **Environment** settings, set these variables **before** building:
   - `VITE_API_URL` to the backend HTTPS origin, for example `https://nova-backend.onrender.com`.
   - `VITE_MCP_URL` to the MCP endpoint, for example `https://nova-mcp.onrender.com/mcp`.
4. Save with **Save, rebuild, and deploy**. Copy the final frontend origin and update backend `FRONTEND_ORIGIN` with that exact value if it differs from the one entered in step 2. Save and redeploy the backend after changing its origin.
5. Open the website, sign in with the Admin account, and visit **Agent API & MCP**. It should display the configured MCP URL and agent JSON paths.

`VITE_*` values are compiled into browser JavaScript and are visible to every visitor. Put only public service URLs there. Never place login passwords, agent keys, or `AUTH_SECRET` in frontend build settings.

## 5. Connect an MCP client

Use `mcp.json.example` as a template. Replace its URL with the deployed MCP URL and `REPLACE_WITH_MCP_READ_KEY` with the actual `MCP_READ_KEY`. Keep this client config private because it contains a bearer credential. Start with the read key. Only configure `MCP_WRITE_KEY` for an agent that needs to change stock.

The MCP server offers `products_list`, `inventory_low_stock`, `inventory_summary`, `sales_summary`, the `inventory://products` resource, and the `inventory_review` prompt. A write key additionally offers `inventory_adjust_stock`.

## 6. Final smoke checks

- Backend `/api/health` and MCP `/health` both return `ok: true`.
- Frontend loads over HTTPS and all login roles can sign in.
- Product, inventory, order, and analytics screens load.
- A read-only MCP key can list/read but does not advertise `inventory_adjust_stock`.
- The MCP write key advertises the stock tool; verify stock changes only on a disposable test SKU or a deliberate test adjustment.
- Restart the backend and check the product data remains, confirming the persistent disk is mounted.
- Check host logs for startup errors and confirm no `.env` or credentials were committed.

## Local `.env` and how values reach each service

For local development, `cp .env.example .env` puts configuration in the repository root. `.gitignore` excludes `.env`. The backend bootstrap and standalone MCP entry point read it into their server process as `process.env`. For example, backend code reads `process.env.AGENT_READ_KEY`, and the MCP process reads `process.env.BACKEND_API_URL`. The `.env` file itself is not sent to the website or returned by any endpoint.

The frontend does not read `.env` at runtime. Vite reads `VITE_API_URL` and `VITE_MCP_URL` when it builds the website and embeds those public values into its output. The default local values use the Vite proxy and do not require frontend secrets. On hosting, put server values in each service's private environment settings and frontend URL values in the static site's build environment. Editing a deployed service's environment usually requires a redeploy/restart; changing a `VITE_*` value always requires a frontend rebuild.

Never expose backend `process.env` values through an API endpoint, frontend code, logs, or screenshots. The `.env.example` file contains safe local placeholders to document variable names; it is not where you store production secrets.
