import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { formatINR, type Order, type Product } from '../../../backend/shared/types';
import { api, clearAuth, getSavedUser } from '../api';
import { useApp } from '../context/AppContext';

const PAGE_META: Record<string, { breadcrumb: string; title: string }> = {
  '/': { breadcrumb: 'Overview', title: 'Dashboard Overview' },
  '/products': { breadcrumb: 'Products', title: 'Product Catalog' },
  '/inventory': { breadcrumb: 'Inventory', title: 'Inventory Management' },
  '/orders': { breadcrumb: 'Orders', title: 'Orders & Fulfillment' },
  '/analytics': { breadcrumb: 'Sales Analytics', title: 'Sales Analytics' },
  '/ai-assistant': { breadcrumb: 'AI Assistant', title: 'AI Assistant' },
  '/agents': { breadcrumb: 'Agent Management', title: 'Agent Management' },
  '/integrations': { breadcrumb: 'Agent Access', title: 'Agent API & MCP' },
  '/settings': { breadcrumb: 'Settings', title: 'Workspace Settings' },
};

export function AppShell({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    products: Product[];
    orders: Order[];
    warehouses: { id: string; displayName: string; code: string }[];
  } | null>(null);

  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { openAddProductModal, notifications, unreadCount, markAllNotificationsRead, ordersBadgeCount, settings } =
    useApp();

  const meta = PAGE_META[location.pathname] || PAGE_META['/'];
  const currentUser = getSavedUser();

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
    setSearchResults(null);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchResults(null);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.search(q);
        setSearchResults(res);
      } catch {
        setSearchResults(null);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex items-center justify-between px-3 py-2 rounded bg-info-container text-on-info-container font-body text-label-lg transition-colors duration-state-change'
      : 'flex items-center justify-between px-3 py-2 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface font-body text-label-lg transition-colors duration-state-change';

  return (
    <div className="min-h-screen flex bg-light-surface dark:bg-dark-surface">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-light-scrim/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[85vw] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between min-h-screen overflow-y-auto transform transition-transform duration-surface-enter ease-surface-enter lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded bg-light-primary-container flex items-center justify-center shadow-sm">
                <svg
                  className="w-5 h-5 text-light-on-primary-container"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
              </div>
              <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tracking-tight">
                StockPilot
              </span>
            </Link>
            <button
              type="button"
              className="lg:hidden p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary Navigation" className="p-3 flex flex-col gap-1">
            <NavLink to="/" end className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    dashboard
                  </span>
                  <span>Overview</span>
                </span>
              )}
            </NavLink>

            <NavLink to="/products" className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    inventory_2
                  </span>
                  <span>Products</span>
                </span>
              )}
            </NavLink>

            <NavLink to="/inventory" className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    warehouse
                  </span>
                  <span>Inventory</span>
                </span>
              )}
            </NavLink>

            <NavLink to="/orders" className={navItemClass}>
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                      aria-hidden="true"
                    >
                      shopping_bag
                    </span>
                    <span>Orders</span>
                  </span>
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    <span className="font-body text-label-sm">{ordersBadgeCount}</span>
                  </span>
                </>
              )}
            </NavLink>

            <NavLink to="/analytics" className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    monitoring
                  </span>
                  <span>Sales Analytics</span>
                </span>
              )}
            </NavLink>

            <div className="my-2 border-t border-light-outline-variant dark:border-dark-outline-variant" />

            <NavLink to="/ai-assistant" className={navItemClass}>
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <span
                      className={`material-symbols-outlined text-[20px] ${isActive ? '' : 'text-info'}`}
                      style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                      aria-hidden="true"
                    >
                      auto_awesome
                    </span>
                    <span>AI Assistant</span>
                  </span>
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded-full font-body text-label-sm ${
                      isActive
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'bg-info-container text-on-info-container'
                    }`}
                  >
                    Agent
                  </span>
                </>
              )}
            </NavLink>

            {currentUser?.role === 'Admin' && <NavLink to="/agents" className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    smart_toy
                  </span>
                  <span>Agent Management</span>
                </span>
              )}
            </NavLink>}

            {currentUser?.role === 'Admin' && <NavLink to="/integrations" className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px]" style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined} aria-hidden="true">hub</span>
                  <span>Agent API &amp; MCP</span>
                </span>
              )}
            </NavLink>}

            {currentUser?.role === 'Admin' && <NavLink to="/settings" className={navItemClass}>
              {({ isActive }) => (
                <span className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    settings
                  </span>
                  <span>Settings</span>
                </span>
              )}
            </NavLink>}
          </nav>
        </div>

        {/* Profile Section at Bottom */}
        <div className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <Link
            to="/settings"
            className="flex items-center justify-between gap-2 p-2 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/images/avatar_admin.jpg"
                alt={settings?.ownerName || 'Rohan Kapoor'}
                className="w-9 h-9 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
              />
              <div className="min-w-0">
                <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {settings?.ownerName || 'Rohan Kapoor'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {settings?.ownerRole || 'Operations Lead'}
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant" aria-hidden="true">
              unfold_more
            </span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="min-h-16 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-3 sm:px-6 py-2 md:py-0 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 w-full md:w-auto md:flex-1">
            <button
              type="button"
              className="lg:hidden p-2 rounded-md border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
            <div className="flex flex-col min-w-0">
              <nav
                aria-label="Breadcrumb"
                className="hidden sm:flex items-center gap-1.5 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                <span>StockPilot</span>
                <span aria-hidden="true">/</span>
                <span className="text-light-on-surface dark:text-dark-on-surface">{meta.breadcrumb}</span>
              </nav>
              <h1 className="font-headline text-title-md sm:text-title-lg text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                {meta.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 min-w-0 w-full md:w-auto">
            {/* Global Search Bar */}
            <div ref={searchRef} className="relative hidden md:block w-56 lg:w-64 xl:w-80 min-w-0">
              <label className="relative flex items-center w-full">
                <span className="sr-only font-body text-label-md">Global search</span>
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, SKUs, orders..."
                  className="w-full pl-9 pr-3 py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:bg-light-surface-container-lowest dark:focus:bg-dark-surface-container-high focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>

              {searchResults && (
                <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-lg p-3 z-50 flex flex-col gap-3">
                  {searchResults.products.length === 0 &&
                  searchResults.orders.length === 0 &&
                  searchResults.warehouses.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant px-2 py-2">
                      No results for &ldquo;{searchQuery}&rdquo;
                    </p>
                  ) : (
                    <>
                      {searchResults.products.length > 0 && (
                        <div>
                          <p className="text-label-sm text-light-on-surface-variant uppercase px-2 mb-1">Products</p>
                          {searchResults.products.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                setSearchResults(null);
                                navigate('/products');
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-left"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <img src={p.image} alt="" className="w-7 h-7 rounded object-cover" />
                                <div className="min-w-0">
                                  <p className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                                    {p.name}
                                  </p>
                                  <p className="font-mono text-mono-sm text-light-on-surface-variant">{p.sku}</p>
                                </div>
                              </div>
                              <span className="text-body-sm text-light-on-surface tabular-nums">
                                {formatINR(p.price)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.orders.length > 0 && (
                        <div>
                          <p className="text-label-sm text-light-on-surface-variant uppercase px-2 mb-1">Orders</p>
                          {searchResults.orders.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                setSearchResults(null);
                                navigate('/orders');
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-left"
                            >
                              <div>
                                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface mr-2">
                                  {o.id}
                                </span>
                                <span className="text-body-sm text-light-on-surface-variant">{o.customer}</span>
                              </div>
                              <span className="text-body-sm tabular-nums">{formatINR(o.total)}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Notification Icon */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  notifications
                </span>
                {unreadCount > 0 && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-error"
                    aria-label={`${unreadCount} unread notifications`}
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="font-body text-label-md text-light-primary hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors ${
                          !n.read ? 'bg-info-container/25' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {n.title}
                          </p>
                          <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">
                            {n.timestamp}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                          {n.message}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Avatar */}
            <img
              src="/images/avatar_admin.jpg"
              alt="Admin profile"
              className="w-9 h-9 rounded-full object-cover border border-light-outline-variant hidden sm:block shrink-0"
            />

            <button
              type="button"
              onClick={clearAuth}
              className="px-2 py-2 sm:px-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low font-body text-label-md shrink-0"
              aria-label="Sign out"
            >
              <span className="hidden sm:inline">Sign out</span>
              <span className="material-symbols-outlined text-[18px] sm:hidden" aria-hidden="true">logout</span>
            </button>

            {/* Add Product Button */}
            {currentUser?.role !== 'Analyst' && <button
              type="button"
              onClick={() => openAddProductModal(null)}
              className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3.5 py-2 rounded-md bg-light-primary-container text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change shadow-sm shrink-0 whitespace-nowrap"
              aria-label="Add product"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span className="hidden sm:inline font-body text-label-lg whitespace-nowrap">Add product</span>
            </button>
            }
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 max-w-screen-2xl w-full mx-auto flex flex-col gap-5 sm:gap-6">{children}</main>
      </div>
    </div>
  );
}
