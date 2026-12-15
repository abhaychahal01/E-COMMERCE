import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppSettings, NotificationItem, Product } from '../../../backend/shared/types';
import { api } from '../api';
import { ProductModal } from '../components/ProductModal';

interface AppContextValue {
  refreshKey: number;
  triggerRefresh: () => void;
  openAddProductModal: (product?: Product | null) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => Promise<void>;
  ordersBadgeCount: number;
  settings: AppSettings | null;
  updateTheme: (theme: 'light' | 'dark') => Promise<void>;
  reloadSettings: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [ordersBadgeCount, setOrdersBadgeCount] = useState(12);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const loadMeta = useCallback(async () => {
    try {
      const [notifRes, dashRes, setRes] = await Promise.all([
        api.getNotifications(),
        api.getDashboard('30d'),
        api.getSettings(),
      ]);
      setNotifications(notifRes.notifications);
      setOrdersBadgeCount(dashRes.totalOrdersCount);
      setSettings(setRes);
      if (setRes.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch {
      // Ignore transient load error during startup
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta, refreshKey]);

  const openAddProductModal = useCallback((product: Product | null = null) => {
    setEditingProduct(product);
    setModalOpen(true);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const res = await api.readAllNotifications();
    setNotifications(res.notifications);
  }, []);

  const updateTheme = useCallback(async (theme: 'light' | 'dark') => {
    const updated = await api.updateSettings({ theme });
    setSettings(updated);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const reloadSettings = useCallback(async () => {
    const s = await api.getSettings();
    setSettings(s);
    if (s.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        refreshKey,
        triggerRefresh,
        openAddProductModal,
        notifications,
        unreadCount,
        markAllNotificationsRead,
        ordersBadgeCount,
        settings,
        updateTheme,
        reloadSettings,
      }}
    >
      {children}
      <ProductModal
        open={modalOpen}
        product={editingProduct}
        onClose={() => setModalOpen(false)}
        onSaved={triggerRefresh}
      />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
