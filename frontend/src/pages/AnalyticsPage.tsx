import { useEffect, useState } from 'react';
import { formatINR } from '../../../backend/shared/types';
import { api, type AnalyticsData } from '../api';
import { StockBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const { refreshKey } = useApp();

  useEffect(() => {
    api.getAnalytics().then(setData);
  }, [refreshKey]);

  if (!data) return null;

  const maxCatRev = Math.max(...data.byCategory.map((c) => c.estRevenue), 1);

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Sales &amp; Velocity Analytics
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Channel attribution, category revenue contribution, and SKU sell-through velocity.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Gross Revenue (30d)</p>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-2">
            {formatINR(data.summary.grossRevenue)}
          </p>
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Average Order Value</p>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-2">
            {formatINR(data.summary.avgOrderValue)}
          </p>
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Fulfillment Rate</p>
          <p className="font-headline text-headline-lg text-success tabular-nums mt-2">
            {data.summary.fulfillmentRate}%
          </p>
        </article>
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Tracked Batch Orders</p>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-2">
            {data.summary.activeOrders}
          </p>
        </article>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <article className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Revenue by Sales Channel
          </h3>
          <div className="flex flex-col gap-4">
            {data.byChannel.map((ch) => (
              <div key={ch.channel} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-body-md">
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface">{ch.channel}</span>
                  <span className="tabular-nums text-light-on-surface-variant">
                    {formatINR(ch.revenue)} ({ch.share}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div className="h-full bg-light-primary-container rounded-full" style={{ width: `${ch.share}%` }} />
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">{ch.orders} orders</p>
              </div>
            ))}
          </div>
        </article>

        <article className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-4">
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Category Run-Rate Performance
          </h3>
          <div className="flex flex-col gap-4">
            {data.byCategory.map((cat) => {
              const pct = Math.round((cat.estRevenue / maxCatRev) * 100);
              return (
                <div key={cat.category} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-body-md">
                    <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                      {cat.category}{' '}
                      <span className="text-body-sm text-light-on-surface-variant">({cat.skuCount} SKUs)</span>
                    </span>
                    <span className="tabular-nums font-medium text-light-on-surface dark:text-dark-on-surface">
                      {formatINR(cat.estRevenue)}/mo
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div className="h-full bg-success rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md overflow-hidden shadow-sm">
        <header className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            SKU Sell-Through Velocity
          </h3>
        </header>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Product</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">SKU</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Velocity
                </th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  7d Run-Rate
                </th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Stock Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.topProducts.slice(0, 8).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-mono-sm text-light-on-surface-variant">{p.sku}</td>
                  <td className="px-4 py-3 font-body text-body-md text-right tabular-nums">
                    {p.velocityPerDay.toFixed(1)} units/day
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-right tabular-nums">
                    {formatINR(p.estWeeklyRevenue)}
                  </td>
                  <td className="px-4 py-3">
                    <StockBadge status={p.status as 'In Stock' | 'Low Stock' | 'Out of Stock'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
