import { useEffect, useState, type FormEvent } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { AppProvider } from './context/AppContext';
import { AgentsPage } from './pages/AgentsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { InventoryPage } from './pages/InventoryPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { OrdersPage } from './pages/OrdersPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProductsPage } from './pages/ProductsPage';
import { SettingsPage } from './pages/SettingsPage';
import { api, clearAuth, getSavedUser, hasAuthToken, saveAuth, type AuthUser } from './api';

function Login({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const session = await api.login(email, password);
      saveAuth(session.token, session.user);
      onLogin(session.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-light-surface dark:bg-dark-surface flex items-center justify-center p-5">
      <form onSubmit={submit} className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant rounded-lg p-7 shadow-sm flex flex-col gap-5">
        <div>
          <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">NOVA Inventory</p>
          <h1 className="mt-2 font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">Admin sign in</h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">Sign in with your assigned workspace account.</p>
        </div>
        <label className="flex flex-col gap-1.5 font-body text-label-md text-light-on-surface">
          Email
          <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest" />
        </label>
        <label className="flex flex-col gap-1.5 font-body text-label-md text-light-on-surface">
          Password
          <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest" />
        </label>
        {error && <p role="alert" className="font-body text-body-sm text-light-error">{error}</p>}
        <button disabled={busy} className="px-4 py-2.5 rounded bg-light-primary-container text-light-on-primary-container font-body text-label-lg disabled:opacity-60">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}

function Workspace({ user }: { user: AuthUser }) {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/ai-assistant" element={<AiAssistantPage />} />
            <Route path="/agents" element={user.role === 'Admin' ? <AgentsPage /> : <Navigate to="/" replace />} />
            <Route path="/integrations" element={user.role === 'Admin' ? <IntegrationsPage /> : <Navigate to="/" replace />} />
            <Route path="/settings" element={user.role === 'Admin' ? <SettingsPage /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </AppProvider>
    </BrowserRouter>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(getSavedUser());
  const [checking, setChecking] = useState(hasAuthToken());

  useEffect(() => {
    const handleAuthCleared = () => setUser(null);
    window.addEventListener('nova-auth-cleared', handleAuthCleared);
    if (hasAuthToken()) {
      api.me().then(setUser).catch(clearAuth).finally(() => setChecking(false));
    }
    return () => window.removeEventListener('nova-auth-cleared', handleAuthCleared);
  }, []);

  if (checking) return <div className="min-h-screen flex items-center justify-center font-body text-light-on-surface-variant">Loading workspace…</div>;
  return user ? <Workspace key={user.email} user={user} /> : <Login onLogin={setUser} />;
}
