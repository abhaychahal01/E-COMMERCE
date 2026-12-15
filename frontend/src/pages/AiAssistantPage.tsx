import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatMessage } from '../../../backend/shared/types';
import { api } from '../api';
import { useApp } from '../context/AppContext';

const SUGGESTED_PROMPTS = [
  { label: 'Show products with low stock', icon: 'warning', color: 'text-warning' },
  { label: 'Add 50 units to Nike Air Max', icon: 'add_box', color: 'text-info' },
  { label: 'Generate monthly sales report', icon: 'bar_chart', color: 'text-success' },
  { label: 'Which products are selling fastest?', icon: 'trending_up', color: 'text-info' },
];

export function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const { triggerRefresh } = useApp();

  useEffect(() => {
    api.getChat().then((res) => setMessages(res.messages));
  }, []);

  async function sendPrompt(promptText: string) {
    if (!promptText.trim() || sending) return;
    setSending(true);
    try {
      const res = await api.sendChat(promptText.trim());
      setMessages(res.messages);
      triggerRefresh();
      setTimeout(() => {
        feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } finally {
      setSending(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const val = input.trim();
    if (!val) return;
    setInput('');
    await sendPrompt(val);
  }

  async function handleClear() {
    await api.clearChat();
    setMessages([]);
  }

  function badgeStyle(variant?: ChatMessage['badgeVariant']) {
    if (variant === 'success') return 'bg-success-container text-on-success-container';
    if (variant === 'warning') return 'bg-warning-container text-on-warning-container';
    if (variant === 'error') return 'bg-light-error-container text-light-on-error-container';
    return 'bg-info-container text-on-info-container';
  }

  return (
    <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-between gap-6">
      <div className="flex flex-col gap-6">
        {/* Hero Heading & Suggested Prompts */}
        <section className="flex flex-col gap-4">
          <div className="flex items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-info-container text-on-info-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  auto_awesome
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Manage your inventory with AI
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Ask StockPilot Agent to inspect stock levels, update SKU counts, or summarize sales velocity.
                </p>
              </div>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-body text-label-md text-light-on-surface-variant hover:text-light-on-surface shrink-0"
              >
                Clear chat
              </button>
            )}
          </div>

          {/* Suggested Prompts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {SUGGESTED_PROMPTS.map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => sendPrompt(sp.label)}
                className="text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-3.5 hover:border-light-primary hover:bg-info-container/25 transition-colors duration-state-change shadow-sm flex flex-col gap-1.5"
              >
                <span className={`material-symbols-outlined text-[18px] ${sp.color}`} aria-hidden="true">
                  {sp.icon}
                </span>
                <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {sp.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Conversation Feed */}
        <section aria-label="AI Conversation" className="flex flex-col gap-5">
          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="flex justify-end">
                <div className="bg-light-primary-container text-light-on-primary-container rounded-md px-4 py-2.5 max-w-lg shadow-sm">
                  <p className="font-body text-body-md">{m.text}</p>
                </div>
              </div>
            ) : (
              <article
                key={m.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-5 shadow-sm flex flex-col gap-4"
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded bg-info-container text-on-info-container flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        auto_awesome
                      </span>
                    </span>
                    <div>
                      <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {m.title}
                      </h3>
                      {m.subtitle && (
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {m.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  {m.badge && (
                    <span className={`px-2.5 py-0.5 rounded-full font-body text-label-sm ${badgeStyle(m.badgeVariant)}`}>
                      {m.badge}
                    </span>
                  )}
                </header>

                {m.body && (
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {m.body}
                  </p>
                )}

                {m.tableRows && m.tableHeaders && (
                  <div className="border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                        <tr>
                          {m.tableHeaders.map((h, idx) => (
                            <th
                              key={h}
                              scope="col"
                              className={`px-3.5 py-2.5 font-body text-label-md text-light-on-surface-variant ${
                                idx >= 2 ? 'text-right' : ''
                              }`}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                        {m.tableRows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            <td className="px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                              {row.product}
                            </td>
                            <td className="px-3.5 py-2.5 font-body text-body-sm text-light-on-surface-variant">
                              {row.warehouse}
                            </td>
                            <td
                              className={`px-3.5 py-2.5 font-body text-body-md font-medium text-right tabular-nums ${
                                row.remainingTone === 'error'
                                  ? 'text-light-error'
                                  : row.remainingTone === 'warning'
                                  ? 'text-warning'
                                  : 'text-success'
                              }`}
                            >
                              {row.remaining}
                            </td>
                            <td className="px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right tabular-nums">
                              {row.suggestedOrder}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {(m.footerNote || m.action) && (
                  <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="font-body text-body-sm text-light-on-surface-variant">{m.footerNote}</span>
                    {m.action && (
                      <button
                        type="button"
                        onClick={() => sendPrompt(m.action!.prompt)}
                        className="px-3.5 py-1.5 rounded bg-light-primary-container text-light-on-primary-container font-body text-label-md hover:bg-light-primary transition-colors duration-state-change"
                      >
                        {m.action.label}
                      </button>
                    )}
                  </footer>
                )}
              </article>
            )
          )}
          <div ref={feedEndRef} />
        </section>
      </div>

      {/* Chat Input Bar */}
      <section className="sticky bottom-4 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-3 shadow-md">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <span className="material-symbols-outlined text-[20px] text-info ml-1 shrink-0" aria-hidden="true">
            auto_awesome
          </span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask StockPilot AI to update stock, analyze sales, or draft a PO..."
            className="flex-1 bg-transparent border-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:ring-0"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change shadow-sm shrink-0 disabled:opacity-60"
          >
            <span className="font-body text-label-lg">{sending ? 'Thinking...' : 'Send'}</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              send
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
