import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../../backend/shared/types';
import { api, type WarehouseSummary } from '../api';
import { StockBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

export function InventoryPage() {
  const [warehouses, setWarehouses] = useState<WarehouseSummary[]>([]);
  const [items, setItems] = useState<Product[]>([]);
  const [lowStockTotal, setLowStockTotal] = useState(0);
  const [whFilter, setWhFilter] = useState('all');
  const { refreshKey, triggerRefresh } = useApp();

  useEffect(() => {
    api.getInventory().then((res) => {
      setWarehouses(res.warehouses);
      setItems(res.items);
      setLowStockTotal(res.lowStockTotal);
    });
  }, [refreshKey]);

  async function adjustStock(id: number, delta: number) {
    await api.adjustInventory(id, { delta });
    triggerRefresh();
  }

  const visibleItems = items.filter((i) => whFilter === 'all' || i.warehouse === whFilter);

  return (
    <>
      {/* Warehouse Summary Cards */}
      <section aria-label="Warehouse Locations" className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {warehouses.map((w) => (
          <article
            key={w.id}
            onClick={() => setWhFilter((prev) => (prev === w.name ? 'all' : w.name))}
            className={`cursor-pointer bg-light-surface-container-lowest dark:bg-dark-surface-container-low border rounded-md p-5 shadow-sm flex flex-col justify-between gap-4 h-full transition-colors duration-state-change ${
              whFilter === w.name
                ? 'border-light-primary ring-1 ring-light-primary'
                : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/60'
            }`}
          >
            <header className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {w.displayName}
                </h2>
                <p className="font-mono text-mono-sm text-light-on-surface-variant">
                  {w.code} · {w.role}
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm">
                {w.status}
              </span>
            </header>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-light-on-surface-variant">Capacity Used</span>
                <span className="font-medium text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {w.capacityPct}% ({w.totalUnits} units · {w.skuCount} SKUs)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                <div
                  className="h-full bg-light-primary-container rounded-full transition-all duration-300"
                  style={{ width: `${w.capacityPct}%` }}
                />
              </div>
            </div>

            <p className={`font-body text-body-sm ${w.lowCount > 0 ? 'text-warning' : 'text-success'}`}>
              {w.lowCount > 0
                ? `${w.lowCount} ${w.lowCount === 1 ? 'SKU' : 'SKUs'} below reorder threshold`
                : 'All SKUs above reorder threshold'}
            </p>
          </article>
        ))}
      </section>

      {/* Low-Stock Warning Banner */}
      {lowStockTotal > 0 && (
        <section className="bg-warning-container border border-light-outline-variant rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <span className="material-symbols-outlined text-[22px] text-on-warning-container shrink-0" aria-hidden="true">
              warning
            </span>
            <div>
              <h3 className="font-body text-title-md text-on-warning-container">
                {lowStockTotal} {lowStockTotal === 1 ? 'SKU requires' : 'SKUs require'} immediate restocking
              </h3>
              <p className="font-body text-body-sm text-on-warning-container">
                StockPilot AI can draft purchase orders for Mumbai, Bengaluru, and Delhi NCR hubs.
              </p>
            </div>
          </div>
          <Link
            to="/ai-assistant"
            className="px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-md text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change shrink-0 text-center"
          >
            Review with AI Agent
          </Link>
        </section>
      )}

      {/* Stock Levels & Quick Update Table */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md overflow-hidden shadow-sm">
        <header className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Warehouse Stock Levels
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Adjust live unit counts or trigger instant restock orders
            </p>
          </div>
          <select
            value={whFilter}
            onChange={(e) => setWhFilter(e.target.value)}
            aria-label="Filter by warehouse"
            className="px-3 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="all">All Warehouses</option>
            <option value="Mumbai Central">Mumbai Central Hub</option>
            <option value="Bengaluru Tech Park">Bengaluru Tech Park</option>
            <option value="Delhi NCR">Delhi NCR Fulfillment</option>
          </select>
        </header>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  Product
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  SKU
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  Warehouse
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Available
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Reorder Pt
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Update Stock
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {visibleItems.map((i) => {
                const badgeStatus =
                  i.stock === 0 ? 'Out of Stock' : i.stock <= i.reorderPoint ? 'Low Stock' : 'Healthy';
                return (
                  <tr
                    key={i.id}
                    className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={i.image}
                          alt={i.name}
                          className="w-9 h-9 rounded object-cover border border-light-outline-variant shrink-0"
                        />
                        <span className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {i.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-light-on-surface-variant">{i.sku}</td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant">{i.warehouse}</td>
                    <td className="px-4 py-3 font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface text-right tabular-nums">
                      {i.stock}
                    </td>
                    <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant text-right tabular-nums">
                      {i.reorderPoint}
                    </td>
                    <td className="px-4 py-3">
                      <StockBadge status={badgeStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustStock(i.id, -1)}
                          aria-label={`Decrease stock for ${i.name}`}
                          className="w-7 h-7 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStock(i.id, 1)}
                          aria-label={`Increase stock for ${i.name}`}
                          className="w-7 h-7 rounded border border-light-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStock(i.id, 25)}
                          className="px-2.5 py-1 rounded bg-info-container text-on-info-container font-body text-label-sm hover:bg-light-primary-container hover:text-light-on-primary-container transition-colors duration-state-change"
                        >
                          +25
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
