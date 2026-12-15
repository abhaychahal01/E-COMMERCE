import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatINR, type DateRangeKey } from '../../../backend/shared/types';
import { api, type DashboardData } from '../api';
import { OrderStatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

const DIST_COLORS: Record<string, { stroke: string; dot: string }> = {
  Footwear: { stroke: '#4F46E5', dot: 'bg-light-primary-container' },
  'Audio & Tech': { stroke: '#8582FF', dot: 'bg-light-secondary-container' },
  Wearables: { stroke: '#047857', dot: 'bg-success' },
  Workspace: { stroke: '#B45309', dot: 'bg-warning' },
};

export function OverviewPage() {
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [data, setData] = useState<DashboardData | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [restockingId, setRestockingId] = useState<number | null>(null);
  const { refreshKey, triggerRefresh } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.getDashboard(range).then((res) => {
      if (active) setData(res);
    });
    return () => {
      active = false;
    };
  }, [range, refreshKey]);

  async function quickRestock(productId: number) {
    setRestockingId(productId);
    try {
      await api.adjustInventory(productId, { delta: 25 });
      triggerRefresh();
    } finally {
      setRestockingId(null);
    }
  }

  if (!data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-36 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
          />
        ))}
      </div>
    );
  }

  // Compute SVG chart points dynamically from data.salesSeries
  const series = data.salesSeries;
  const maxY = Math.max(...series.map((s) => Math.max(s.sales, s.target)), 100000) * 1.12;
  const minY = 0;
  const xs = [80, 196, 312, 428, 544, 645];
  const mapY = (val: number) => {
    const ratio = (val - minY) / (maxY - minY || 1);
    return Math.round(200 - ratio * 175);
  };

  const salesPoints = series.map((s, i) => ({ x: xs[i] ?? 80 + i * 110, y: mapY(s.sales), ...s }));
  const targetPoints = series.map((s, i) => ({ x: xs[i] ?? 80 + i * 110, y: mapY(s.target), ...s }));

  const targetPath = targetPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const salesPath = salesPoints
    .map((p, i, arr) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = arr[i - 1];
      const cx1 = Math.round(prev.x + (p.x - prev.x) * 0.5);
      const cx2 = Math.round(prev.x + (p.x - prev.x) * 0.5);
      return `C ${cx1} ${prev.y}, ${cx2} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(' ');
  const areaPath = `${salesPath} L ${salesPoints[salesPoints.length - 1].x} 200 L ${salesPoints[0].x} 200 Z`;

  const activePointIdx = hoveredIdx !== null ? hoveredIdx : salesPoints.length - 1;
  const activePoint = salesPoints[activePointIdx];

  const yTicks = [1, 0.8, 0.6, 0.4, 0.2].map((frac) => {
    const val = maxY * frac;
    const label = val >= 100000 ? `₹${(val / 100000).toFixed(1)}L` : `₹${Math.round(val / 1000)}K`;
    return { y: mapY(val), label };
  });

  // Donut segments (circumference = 2 * pi * 58 ≈ 364.4)
  const circumference = 364.4;
  let offsetAcc = 0;
  const donutSegments = data.distribution.map((seg) => {
    const len = (seg.percentage / 100) * circumference;
    const item = {
      ...seg,
      dashArray: `${len.toFixed(1)} ${circumference}`,
      dashOffset: (-offsetAcc).toFixed(1),
      color: DIST_COLORS[seg.category]?.stroke || '#4F46E5',
      dot: DIST_COLORS[seg.category]?.dot || 'bg-light-primary-container',
    };
    offsetAcc += len;
    return item;
  });

  return (
    <>
      {/* Welcome Row & Date Selector */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Good morning, Admin!
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Real-time store performance, inventory health, and agentic restock insights.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative inline-flex items-center">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              calendar_today
            </span>
            <select
              aria-label="Select date range"
              value={range}
              onChange={(e) => setRange(e.target.value as DateRangeKey)}
              className="pl-9 pr-8 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-label-lg text-light-on-surface dark:text-dark-on-surface shadow-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              <option value="30d">Last 30 days (Nov 15 – Dec 15)</option>
              <option value="7d">Last 7 days</option>
              <option value="q4">This Quarter (Q4 2026)</option>
              <option value="ytd">Year to Date</option>
            </select>
          </label>
        </div>
      </section>

      {/* Four KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-3 h-full">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Products
            </h3>
            <span className="w-8 h-8 rounded bg-info-container text-on-info-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                inventory_2
              </span>
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {data.kpis.totalProducts.toLocaleString('en-IN')}
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm tabular-nums">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                trending_up
              </span>
              <span>+4.2%</span>
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            34 new SKUs added this month
          </p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-3 h-full">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Inventory Value
            </h3>
            <span className="w-8 h-8 rounded bg-info-container text-on-info-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                account_balance_wallet
              </span>
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatINR(data.kpis.inventoryValue)}
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm tabular-nums">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                trending_up
              </span>
              <span>+6.8%</span>
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Across 3 active warehouses
          </p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-3 h-full">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Total Sales
            </h3>
            <span className="w-8 h-8 rounded bg-success-container text-on-success-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                payments
              </span>
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatINR(data.kpis.totalSales)}
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm tabular-nums">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                trending_up
              </span>
              <span>{data.kpis.salesDelta}</span>
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {data.kpis.salesNote}
          </p>
        </article>

        <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-3 h-full">
          <header className="flex items-center justify-between gap-2">
            <h3 className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Low Stock Products
            </h3>
            <span className="w-8 h-8 rounded bg-warning-container text-on-warning-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                warning
              </span>
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {data.kpis.lowStockCount}
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-body text-label-sm tabular-nums">
              <span>{data.kpis.criticalCount} critical</span>
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Restock recommended within 72h
          </p>
        </article>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Sales Overview Line Chart */}
        <article className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Sales Overview
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Monthly gross revenue trend across all channels
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-light-primary-container" aria-hidden="true" />
                <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Gross Sales
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant" aria-hidden="true" />
                <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Target
                </span>
              </div>
            </div>
          </header>

          <div className="w-full">
            <svg
              viewBox="0 0 680 230"
              className="w-full h-56 overflow-visible"
              role="img"
              aria-label="Sales overview line chart"
            >
              <defs>
                <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <g stroke="#D5D3E2" strokeWidth="1" strokeDasharray="3 3">
                {yTicks.map((t, idx) => (
                  <line key={idx} x1="56" y1={t.y} x2="660" y2={t.y} />
                ))}
              </g>

              <g fill="#464555" fontSize="11" fontFamily="Instrument Sans, sans-serif" textAnchor="end">
                {yTicks.map((t, idx) => (
                  <text key={idx} x="48" y={t.y + 4}>
                    {t.label}
                  </text>
                ))}
              </g>

              <path d={targetPath} fill="none" stroke="#ACAAB6" strokeWidth="2" strokeDasharray="5 5" />
              <path d={areaPath} fill="url(#salesAreaGrad)" />
              <path d={salesPath} fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />

              {salesPoints.map((pt, i) => {
                const isSelected = i === activePointIdx;
                return (
                  <g
                    key={pt.label}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5 : 4}
                      fill={isSelected ? '#4F46E5' : '#FFFFFF'}
                      stroke={isSelected ? '#FFFFFF' : '#4F46E5'}
                      strokeWidth={isSelected ? 2 : 2.5}
                    />
                  </g>
                );
              })}

              {activePoint && (
                <g transform={`translate(${Math.min(570, Math.max(60, activePoint.x - 46))}, ${Math.max(4, activePoint.y - 32)})`}>
                  <rect x="0" y="0" width="92" height="24" rx="6" fill="#1B1B24" />
                  <text
                    x="46"
                    y="16"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="Instrument Sans, sans-serif"
                    textAnchor="middle"
                  >
                    {formatINR(activePoint.sales)}
                  </text>
                </g>
              )}

              <g fill="#464555" fontSize="12" fontFamily="Instrument Sans, sans-serif" textAnchor="middle">
                {salesPoints.map((pt, i) => (
                  <text
                    key={pt.label}
                    x={pt.x}
                    y="222"
                    fontWeight={i === activePointIdx ? '600' : '400'}
                    fill={i === activePointIdx ? '#1B1B24' : '#464555'}
                  >
                    {pt.label}
                  </text>
                ))}
              </g>
            </svg>
          </div>
        </article>

        {/* Inventory Distribution Donut Chart */}
        <article className="lg:col-span-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4">
          <header>
            <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Inventory Distribution
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Stock share across primary categories
            </p>
          </header>

          <div className="flex items-center justify-center py-2">
            <div className="relative w-44 h-44">
              <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" role="img" aria-label="Inventory distribution donut chart">
                <circle cx="80" cy="80" r="58" fill="none" stroke="#ECEBF3" strokeWidth="20" />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.category}
                    cx="80"
                    cy="80"
                    r="58"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="20"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {data.kpis.totalProducts.toLocaleString('en-IN')}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Total SKUs
                </span>
              </div>
            </div>
          </div>

          <ul className="flex flex-col gap-2.5">
            {donutSegments.map((seg) => (
              <li key={seg.category} className="flex items-center justify-between text-body-sm">
                <span className="flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface">
                  <span className={`w-2.5 h-2.5 rounded-full ${seg.dot}`} aria-hidden="true" />
                  <span>{seg.category}</span>
                </span>
                <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {seg.percentage}% ({seg.count})
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* Bottom Row: Recent Orders + Low Stock Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Recent Orders
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Latest customer transactions synced from storefront
              </p>
            </div>
            <Link to="/orders" className="font-body text-label-md text-light-primary hover:underline">
              View all orders
            </Link>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md overflow-x-auto shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                    Order ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                    Items
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {data.recentOrders.map((order) => {
                  const itemCount = order.items.reduce((s, i) => s + i.qty, 0);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => navigate('/orders')}
                      className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container cursor-pointer transition-colors duration-state-change"
                    >
                      <td className="px-4 py-3 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {order.id}
                      </td>
                      <td className="px-4 py-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {order.customer}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums">
                        {formatINR(order.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Low Stock Alerts
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {data.kpis.lowStockCount} SKUs below safety threshold
              </p>
            </div>
            <Link to="/inventory" className="font-body text-label-md text-light-primary hover:underline">
              Manage stock
            </Link>
          </div>

          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md divide-y divide-light-outline-variant dark:divide-dark-outline-variant shadow-sm">
            {data.lowStockAlerts.length === 0 ? (
              <div className="p-6 text-center text-body-md text-light-on-surface-variant">
                All SKUs are above safety thresholds.
              </div>
            ) : (
              data.lowStockAlerts.map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-10 h-10 rounded object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.sku} · {item.stock} left
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={restockingId === item.id}
                      onClick={() => quickRestock(item.id)}
                      className="px-3 py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-info-container hover:text-on-info-container transition-colors duration-state-change"
                    >
                      {restockingId === item.id ? '...' : 'Restock +25'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
