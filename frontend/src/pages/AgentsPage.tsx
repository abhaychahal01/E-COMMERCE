import { useEffect, useState } from 'react';
import type { AgentConfig, AgentLog } from '../../../backend/shared/types';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export function AgentsPage() {
  const [agents, setAgents] = useState<AgentConfig[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [scanning, setScanning] = useState(false);
  const { refreshKey, triggerRefresh } = useApp();

  useEffect(() => {
    api.getAgents().then((res) => {
      setAgents(res.agents);
      setLogs(res.logs);
    });
  }, [refreshKey]);

  async function toggleAgent(agent: AgentConfig) {
    await api.updateAgent(agent.id, { enabled: !agent.enabled });
    triggerRefresh();
  }

  async function runScanNow() {
    setScanning(true);
    try {
      const res = await api.scanAgents();
      setAgents(res.agents);
      setLogs(res.logs);
      triggerRefresh();
    } finally {
      setScanning(false);
    }
  }

  return (
    <>
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Autonomous Operations Agents
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Configure background agents monitoring inventory thresholds, demand velocity, and order triage.
          </p>
        </div>
        <button
          type="button"
          disabled={scanning}
          onClick={runScanNow}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary font-body text-label-lg shadow-sm disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">play_arrow</span>
          <span>{scanning ? 'Scanning...' : 'Run Agent Scan Now'}</span>
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {agents.map((a) => (
          <article
            key={a.id}
            className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col justify-between gap-4"
          >
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-md bg-info-container text-on-info-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                </span>
                <div>
                  <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {a.name}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{a.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleAgent(a)}
                className={`px-3 py-1 rounded-full font-body text-label-sm transition-colors ${
                  a.enabled
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {a.enabled ? 'Active' : 'Paused'}
              </button>
            </header>

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {a.description}
            </p>

            <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-body-sm text-light-on-surface-variant">
              <span>Schedule: {a.schedule}</span>
              <span className="tabular-nums">
                {a.actionsExecuted} actions · Last run {a.lastRun}
              </span>
            </footer>
          </article>
        ))}
      </section>

      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md overflow-hidden shadow-sm">
        <header className="px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Agent Execution Log
          </h3>
        </header>
        <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {logs.map((log) => (
            <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {log.agentName} · <span className="text-info">{log.action}</span>
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{log.detail}</p>
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
