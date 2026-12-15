import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { formatINR, type Order, type OrderStatus, type Product } from '../../../backend/shared/types';
import { api } from '../api';
import { OrderStatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [statusTab, setStatusTab] = useState<'all' | OrderStatus>('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [customer, setCustomer] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [channel, setChannel] = useState<Order['channel']>('Web Store');
  const [productId, setProductId] = useState<number>(1);
  const [qty, setQty] = useState<number>(1);

  const { refreshKey, triggerRefresh } = useApp();

  useEffect(() => {
    Promise.all([api.getOrders(), api.getProducts()]).then(([oRes, pRes]) => {
      setOrders(oRes.orders);
      setProducts(pRes.products);
      if (pRes.products.length > 0 && !pRes.products.some((p) => p.id === productId)) {
        setProductId(pRes.products[0].id);
      }
    });
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusTab === 'all' || o.status === statusTab;
      const matchQ =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, statusTab, query]);

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    await api.updateOrderStatus(orderId, status);
    triggerRefresh();
  }

  async function handleCreateOrder(e: FormEvent) {
    e.preventDefault();
    if (!customer.trim()) return;
    await api.createOrder({ customer: customer.trim(), city, channel, productId, qty });
    setCustomer('');
    setQty(1);
    setCreateOpen(false);
    triggerRefresh();
  }

  const totalRev = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
  const processingCount = orders.filter((o) => o.status === 'Processing').length;
  const shippedCount = orders.filter((o) => o.status === 'Shipped').length;
  const fulfilledCount = orders.filter((o) => o.status === 'Fulfilled').length;

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Customer Orders
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage storefront transactions, fulfillment routing, and shipment status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary font-body text-label-lg shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
          <span>Create Order</span>
        </button>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Active Order Value</p>
          <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-2">
            {formatINR(totalRev)}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Processing</p>
          <p className="font-headline text-headline-lg text-warning tabular-nums mt-2">{processingCount}</p>
        </div>
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">In Transit (Shipped)</p>
          <p className="font-headline text-headline-lg text-info tabular-nums mt-2">{shippedCount}</p>
        </div>
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Fulfilled</p>
          <p className="font-headline text-headline-lg text-success tabular-nums mt-2">{fulfilledCount}</p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'Processing', 'Shipped', 'Fulfilled', 'Cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`px-3 py-1.5 rounded-full font-body text-label-md transition-colors duration-state-change ${
                statusTab === tab
                  ? 'bg-light-primary-container text-light-on-primary-container'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab === 'all' ? `All (${orders.length})` : tab}
            </button>
          ))}
        </div>

        <label className="relative flex items-center w-full lg:w-72">
          <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3">
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, customer, city..."
            className="w-full pl-9 pr-3 py-2 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </label>
      </section>

      {/* Orders Table */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md overflow-hidden shadow-sm">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Order ID</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Customer</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Items</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Warehouse</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Channel</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">Status</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">Total</th>
                <th className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container">
                  <td className="px-4 py-3 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {o.id}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">{o.customer}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{o.city}</p>
                  </td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">
                    {o.items.map((i) => `${i.qty}× ${i.productName}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">{o.warehouse}</td>
                  <td className="px-4 py-3 font-body text-body-sm text-light-on-surface-variant">{o.channel}</td>
                  <td className="px-4 py-3">
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums">
                    {formatINR(o.total)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      aria-label={`Status for ${o.id}`}
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                      className="px-2.5 py-1 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-label-md text-light-on-surface dark:text-dark-on-surface"
                    >
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Fulfilled">Fulfilled</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-lg w-full max-w-md p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Create New Order
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="p-1 rounded">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleCreateOrder} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md">Customer Name</span>
                <input
                  type="text"
                  required
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  placeholder="e.g. Kabir Sharma"
                  className="w-full px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md">City</span>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md">Channel</span>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as Order['channel'])}
                    className="w-full px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container"
                  >
                    <option value="Web Store">Web Store</option>
                    <option value="Mobile App">Mobile App</option>
                    <option value="B2B Portal">B2B Portal</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-2 flex flex-col gap-1.5">
                  <span className="font-body text-label-md">Product</span>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatINR(p.price)})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md">Qty</span>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container tabular-nums"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded border border-light-outline-variant font-body text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary-container text-light-on-primary-container font-body text-label-lg"
                >
                  Place Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
