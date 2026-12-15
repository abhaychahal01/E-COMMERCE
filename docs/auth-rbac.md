# Authentication and roles

The app uses email and password accounts configured through environment variables. Successful sign-in returns a 12-hour, signed bearer token. API routes require that token, and the browser clears it when the session expires. There is no account creation or password reset flow in this assessment build.

| Role | Access |
| --- | --- |
| Admin | Read and write access, including settings, agent controls, and demo reset |
| Inventory Manager | Inventory, product, order, and assistant workflows; no settings or agent administration |
| Analyst | Read-only access |

Configure the three account emails and passwords plus `AUTH_SECRET` before deployment. Production startup requires all passwords to be at least 12 characters and the signing secret to be at least 32 characters. Local development has convenience demo accounts documented in the README; change or remove them before exposing a local server to a network.

## Agent keys

The backend agent JSON API uses `AGENT_READ_KEY` and `AGENT_WRITE_KEY`. The standalone MCP service has its own external client keys, `MCP_READ_KEY` and `MCP_WRITE_KEY`. Each must be at least 32 characters in production. The MCP process uses separate `BACKEND_AGENT_READ_KEY` and `BACKEND_AGENT_WRITE_KEY` credentials to call the backend; set them equal to the corresponding backend keys. Never send backend keys to an external MCP client.

The MCP endpoint is `/mcp` on the MCP service and uses the official MCP Streamable HTTP transport. MCP sessions live in process memory and expire after 30 minutes of inactivity, so run one MCP service instance.
