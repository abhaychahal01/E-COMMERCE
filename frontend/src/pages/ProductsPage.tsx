import { useEffect, useMemo, useRef, useState } from 'react';
import { formatINR, getStockStatus, type Product } from '../../../backend/shared/types';
import { api, getSavedUser } from '../api';
import { StockBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';

const PAGE_SIZE = 6;

export function ProductsPage() {
  const readOnly = getSavedUser()?.role === 'Analyst';
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCatalogCount, setTotalCatalogCount] = useState(1248);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState<'name' | 'price-desc' | 'stock-asc'>('name');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const importRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState('');

  const { refreshKey, triggerRefresh, openAddProductModal } = useApp();

  useEffect(() => {
    api.getProducts().then((res) => {
      setProducts(res.products);
      setTotalCatalogCount(res.totalCatalogCount);
    });
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchQ = p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      const matchCat = category === 'all' || p.category === category;
      const matchSt = statusFilter === 'all' || getStockStatus(p.stock, p.reorderPoint) === statusFilter;
      return matchQ && matchCat && matchSt;
    });

    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sort === 'stock-asc') list.sort((a, b) => a.stock - b.stock);
    return list;
  }, [products, query, category, statusFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function toggleSelectAll(checked: boolean) {
    if (checked) {
      setSelectedIds(pageItems.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  }

  function toggleSelectOne(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleDelete(id: number) {
    await api.deleteProduct(id);
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    triggerRefresh();
  }

  async function handleBulkRestock() {
    if (selectedIds.length === 0) return;
    await api.bulkRestock(selectedIds, 25);
    setSelectedIds([]);
    triggerRefresh();
  }

  function exportCsv() {
    const headers = ['Product', 'SKU', 'Category', 'Warehouse', 'Price (INR)', 'Stock Qty', 'Status'];
    const rows = filtered.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      p.sku,
      `"${p.category}"`,
      `"${p.warehouse}"`,
      p.price,
      p.stock,
      getStockStatus(p.stock, p.reorderPoint),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stockpilot-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importCsv(file?: File) {
    if (!file) return;
    try {
      const result = await api.importInventoryCsv(await file.text());
      setImportMessage(`${result.updated} inventory row${result.updated === 1 ? '' : 's'} updated${result.errors.length ? `; ${result.errors.length} row(s) need attention` : ''}.`);
      triggerRefresh();
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : 'Could not import CSV.');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  }

  const startNum = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endNum = Math.min(safePage * PAGE_SIZE, filtered.length);

  return (
    <>
      {/* Page Title & Actions Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            All Products
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-label-md tabular-nums">
            {totalCatalogCount.toLocaleString('en-IN')} SKUs
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2">
          {!readOnly && <input ref={importRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void importCsv(event.target.files?.[0])} />}
          {!readOnly && <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-body text-label-lg shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">upload</span>
            <span>Import inventory CSV</span>
          </button>}
          <button type="button" onClick={() => void api.downloadCsv('/api/export/sales.csv')} className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-body text-label-lg shadow-sm">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Sales CSV</span>
          </button>
          <button type="button" onClick={() => void api.downloadCsv('/api/export/inventory.csv')} className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-body text-label-lg shadow-sm">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Inventory CSV</span>
          </button>
          {!readOnly && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkRestock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-info-container text-on-info-container font-body text-label-lg hover:bg-light-primary-container hover:text-light-on-primary-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]">add_box</span>
              <span>Restock Selected (+25)</span>
            </button>
          )}
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low font-body text-label-lg shadow-sm transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {importMessage && <p role="status" className="font-body text-body-sm text-light-on-surface-variant">{importMessage}</p>}

      {/* Search, Filter & Sort Toolbar */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <label className="relative flex items-center w-full sm:w-72">
            <span className="sr-only">Filter products</span>
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
            >
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search product name or SKU..."
              className="w-full pl-9 pr-3 py-2 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="all">All Categories</option>
            <option value="Footwear">Footwear</option>
            <option value="Audio & Tech">Audio &amp; Tech</option>
            <option value="Wearables">Wearables</option>
            <option value="Workspace">Workspace</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by stock status"
            className="px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="all">All Statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sort by:
          </span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'name' | 'price-desc' | 'stock-asc')}
            aria-label="Sort products"
            className="px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="name">Name (A–Z)</option>
            <option value="price-desc">Price (High–Low)</option>
            <option value="stock-asc">Stock (Low–High)</option>
          </select>
        </div>
      </section>

      {/* Product Table */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md overflow-hidden shadow-sm">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={pageItems.length > 0 && pageItems.every((p) => selectedIds.includes(p.id))}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    aria-label="Select all products"
                    className="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary"
                  />
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  Product
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  SKU
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Price
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Stock Qty
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-body text-label-md text-light-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {pageItems.map((p) => {
                const status = getStockStatus(p.stock, p.reorderPoint);
                const checked = selectedIds.includes(p.id);
                return (
                  <tr
                    key={p.id}
                    className={`transition-colors duration-state-change ${
                      checked
                        ? 'bg-info-container/30'
                        : 'hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectOne(p.id)}
                        aria-label={`Select ${p.name}`}
                        className="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-10 rounded object-cover border border-light-outline-variant shrink-0"
                        />
                        <div>
                          <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {p.name}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">{p.warehouse}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-light-on-surface-variant">{p.sku}</td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant">{p.category}</td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums">
                      {formatINR(p.price)}
                    </td>
                    <td className="px-4 py-3 font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums">
                      {p.stock}
                    </td>
                    <td className="px-4 py-3">
                      <StockBadge status={status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!readOnly && <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openAddProductModal(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors duration-state-change"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>}
                    </td>
                  </tr>
                );
              })}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-body-md text-light-on-surface-variant">
                    No matching products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <footer className="px-4 py-3 bg-light-surface-container-low dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            Showing {startNum}–{endNum} of {filtered.length} products
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant font-body text-label-md text-light-on-surface-variant hover:bg-light-surface-container disabled:opacity-50 transition-colors duration-state-change"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                aria-current={num === safePage ? 'page' : undefined}
                onClick={() => setPage(num)}
                className={`w-8 h-8 rounded font-body text-label-md tabular-nums ${
                  num === safePage
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant font-body text-label-md text-light-on-surface hover:bg-light-surface-container disabled:opacity-50 transition-colors duration-state-change"
            >
              Next
            </button>
          </div>
        </footer>
      </section>
    </>
  );
}
