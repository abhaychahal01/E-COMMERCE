import { useMemo, useState } from 'react';

const apiPaths = [
  ['GET', '/api/agent/v1/products', 'Search products with ?q=...'],
  ['GET', '/api/agent/v1/inventory/summary', 'SKU count, units, value, and low-stock totals'],
  ['GET', '/api/agent/v1/inventory/low-stock', 'Products at or below their reorder point'],
  ['GET', '/api/agent/v1/sales/summary', 'Revenue and order status totals'],
  ['POST', '/api/agent/v1/inventory/:sku/adjust', 'Adjust stock (write key required)'],
];

const tools = [
  ['products_list', 'Search the catalog by SKU or product name.'],
  ['inventory_low_stock', 'List items below reorder points, optionally by warehouse.'],
  ['inventory_summary', 'Read inventory totals and estimated stock value.'],
  ['sales_summary', 'Read order and revenue totals without customer details.'],
  ['inventory_adjust_stock', 'Add or remove stock with a write scoped key.'],
];

export function IntegrationsPage() {
  const [copied, setCopied] = useState(false);
  const mcpUrl = useMemo(() => {
    if (import.meta.env.VITE_MCP_URL) return import.meta.env.VITE_MCP_URL;
    const url = new URL(window.location.origin);
    url.pathname = '/mcp';
    return url.toString();
  }, []);
  const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

  const config = JSON.stringify({
    mcpServers: {
      'nova-inventory': {
        url: mcpUrl,
        headers: { Authorization: 'Bearer REPLACE_WITH_MCP_READ_KEY' },
      },
    },
  }, null, 2);

  async function copyConfig() {
    await navigator.clipboard.writeText(config);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <section>
        <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">Agent API &amp; MCP</h2>
        <p className="mt-1 font-body text-body-md text-light-on-surface-variant">Connect an agent to live catalog and inventory data with read or write scoped credentials.</p>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-body text-label-md text-light-on-surface-variant">Streamable HTTP MCP endpoint</p>
              <h3 className="mt-1 font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">{mcpUrl}</h3>
            </div>
            <span className="shrink-0 rounded-full px-2.5 py-1 bg-info-container text-on-info-container font-body text-label-sm">Configured URL</span>
          </div>
          <p className="mt-4 font-body text-body-sm text-light-on-surface-variant">Authenticate each MCP request with a Bearer key. Read keys can inspect; write keys also expose the stock adjustment tool.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 font-mono text-mono-sm">MCP_READ_KEY</span>
            <span className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 font-mono text-mono-sm">MCP_WRITE_KEY</span>
          </div>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-body text-label-md text-light-on-surface-variant">Agent JSON API</p>
              <h3 className="mt-1 font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">/api/agent/v1</h3>
            </div>
            <a className="font-body text-label-md text-light-primary hover:underline" href={`${apiBase}/api/agent/v1/openapi.json`} target="_blank" rel="noreferrer">OpenAPI JSON</a>
          </div>
          <p className="mt-4 font-body text-body-sm text-light-on-surface-variant">Send <code>Authorization: Bearer &lt;AGENT_READ_KEY&gt;</code> for reads. Use the backend write key only for inventory adjustment calls.</p>
          <div className="mt-4 overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant">
            <table className="w-full min-w-[560px] text-left">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container"><tr><th className="px-3 py-2 font-body text-label-md">Method</th><th className="px-3 py-2 font-body text-label-md">Path</th><th className="px-3 py-2 font-body text-label-md">Purpose</th></tr></thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">{apiPaths.map(([method, path, summary]) => <tr key={path}><td className="px-3 py-2 font-mono text-mono-sm">{method}</td><td className="px-3 py-2 font-mono text-mono-sm">{path}</td><td className="px-3 py-2 font-body text-body-sm">{summary}</td></tr>)}</tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 sm:p-6 shadow-sm">
          <header className="flex items-start justify-between gap-3"><div><h3 className="font-headline text-title-lg">MCP tools</h3><p className="mt-1 font-body text-body-sm text-light-on-surface-variant">Tools are exposed over the authenticated MCP transport.</p></div><span className="rounded-full px-2.5 py-1 bg-info-container text-on-info-container font-body text-label-sm">Streamable HTTP</span></header>
          <ul className="mt-4 divide-y divide-light-outline-variant dark:divide-dark-outline-variant">{tools.map(([name, description]) => <li key={name} className="py-3 first:pt-0 last:pb-0"><code className="font-mono text-mono-sm text-light-primary">{name}</code><p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{description}</p></li>)}</ul>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-5 sm:p-6 shadow-sm min-w-0">
          <div className="flex items-start justify-between gap-3"><div><h3 className="font-headline text-title-lg">Client configuration</h3><p className="mt-1 font-body text-body-sm text-light-on-surface-variant">Replace the key placeholder with your agent read key.</p></div><button type="button" onClick={() => void copyConfig()} className="shrink-0 rounded-md px-3 py-2 bg-light-primary-container text-light-on-primary-container font-body text-label-md hover:opacity-90">{copied ? 'Copied' : 'Copy config'}</button></div>
          <pre className="mt-4 overflow-x-auto rounded-md bg-light-surface-container-low dark:bg-dark-surface-container p-4 text-xs leading-5"><code>{config}</code></pre>
        </article>
      </section>
    </div>
  );
}
