import { useEffect, useState, type FormEvent } from 'react';
import type { AppSettings } from '../../../backend/shared/types';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const [form, setForm] = useState<AppSettings | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const { updateTheme, reloadSettings, triggerRefresh } = useApp();

  useEffect(() => {
    api.getSettings().then(setForm);
  }, []);

  if (!form) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    await api.updateSettings(form);
    await reloadSettings();
    triggerRefresh();
    setSavedMsg('Workspace settings saved.');
    setTimeout(() => setSavedMsg(''), 3000);
  }

  async function handleReset() {
    await api.resetDemo();
    const s = await api.getSettings();
    setForm(s);
    await reloadSettings();
    triggerRefresh();
    setSavedMsg('Demo workspace restored to initial state.');
    setTimeout(() => setSavedMsg(''), 3000);
  }

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Workspace Settings
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Configure store defaults, safety thresholds, appearance, and demo data state.
        </p>
      </div>

      {savedMsg && (
        <div className="px-4 py-3 rounded-md bg-success-container text-on-success-container font-body text-label-lg">
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-6 shadow-sm flex flex-col gap-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md">Workspace Name</span>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md">Operations Lead</span>
            <input
              type="text"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md">Default Reorder Point (units)</span>
            <input
              type="number"
              min={1}
              value={form.defaultReorderPoint}
              onChange={(e) => setForm({ ...form, defaultReorderPoint: Number(e.target.value) })}
              className="px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md">Default Restock Batch (units)</span>
            <input
              type="number"
              min={1}
              value={form.defaultRestockQty}
              onChange={(e) => setForm({ ...form, defaultRestockQty: Number(e.target.value) })}
              className="px-3 py-2 rounded border border-light-outline-variant dark:bg-dark-surface-container tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-col gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-body text-label-md">Appearance Theme</span>
          <div className="flex items-center gap-3">
            {(['light', 'dark'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setForm({ ...form, theme: mode });
                  updateTheme(mode);
                }}
                className={`px-4 py-2 rounded border font-body text-label-lg capitalize ${
                  form.theme === mode
                    ? 'bg-light-primary-container text-light-on-primary-container border-light-primary-container'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant'
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded border border-light-outline-variant font-body text-label-lg text-light-error hover:bg-light-error-container"
          >
            Reset Demo Data
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary font-body text-label-lg shadow-sm"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
