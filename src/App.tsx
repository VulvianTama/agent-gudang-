import { useState, useEffect, useCallback } from 'react';
import {
  MessageSquareText,
  Boxes,
  ClipboardCheck,
  RotateCcw,
  Sun,
  Moon,
} from 'lucide-react';
import ChatAssistantView from './components/ChatAssistantView';
import StockMonitorView from './components/StockMonitorView';
import ApprovalsLogsView from './components/ApprovalsLogsView';
import { TRANSLATIONS, type Lang, type Theme } from './i18n';
import type {
  AgentLog,
  ProductStockStatus,
  ReorderSuggestion,
  SopChunk,
  StockSummary,
  TabId,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('chat');
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('gudangops_lang');
    return saved === 'en' ? 'en' : 'id';
  });
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('gudangops_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [stockItems, setStockItems] = useState<ProductStockStatus[]>([]);
  const [summary, setSummary] = useState<StockSummary>({
    total_sku: 0,
    aman: 0,
    perlu_pesan: 0,
    anomali: 0,
    menunggu_persetujuan: 0,
  });
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<ReorderSuggestion[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [sopChunks, setSopChunks] = useState<SopChunk[]>([]);
  const [resetting, setResetting] = useState(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    localStorage.setItem('gudangops_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('gudangops_theme', theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const fetchAll = useCallback(async () => {
    try {
      const [stockRes, sugRes, logRes, sopRes] = await Promise.all([
        fetch('/api/stock'),
        fetch('/api/suggestions'),
        fetch('/api/logs'),
        fetch('/api/sop'),
      ]);
      if (stockRes.ok) {
        const sData = await stockRes.json();
        setStockItems(sData.items);
        setSummary(sData.summary);
        setLastCheck(sData.last_scheduled_check);
      }
      if (sugRes.ok) {
        const gData = await sugRes.json();
        setSuggestions(gData.items);
      }
      if (logRes.ok) {
        const lData = await logRes.json();
        setLogs(lData.items);
      }
      if (sopRes.ok) {
        const pData = await sopRes.json();
        setSopChunks(pData.chunks);
      }
    } catch {
      // Abaikan sementara saat startup
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleReset = async () => {
    setResetting(true);
    try {
      await fetch('/api/reset', { method: 'POST' });
      await fetchAll();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Header Bersih */}
      <header className="sticky top-0 z-30 bg-[var(--bg-header)] backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center font-semibold text-[15px]">
              G
            </div>
            <div>
              <h1 className="text-[15px] font-semibold leading-tight text-[var(--text-primary)]">
                GudangOps
              </h1>
              <p className="text-[12px] text-[var(--text-secondary)] leading-tight hidden md:block">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          {/* Navigasi Utama (3 Tab) */}
          <nav
            aria-label="Main navigation"
            className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <MessageSquareText className="w-4 h-4" />
              <span>{t.navChat}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('stock')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                activeTab === 'stock'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Boxes className="w-4 h-4" />
              <span>{t.navStock}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('approvals')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                activeTab === 'approvals'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>{t.navApprovals}</span>
              {summary.menunggu_persetujuan > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] bg-[var(--accent)] text-white tabular-nums">
                  {summary.menunggu_persetujuan}
                </span>
              )}
            </button>
          </nav>

          {/* Kontrol Bahasa, Tema & Reset */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Switcher Bahasa ID | EN */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]"
            >
              <button
                type="button"
                onClick={() => setLang('id')}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  lang === 'id'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Toggle Tema Terang / Gelap */}
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? t.themeToDark : t.themeToLight}
              title={theme === 'light' ? t.themeToDark : t.themeToLight}
              className="p-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              title={t.resetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              <span className="hidden lg:inline">{t.resetDemo}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'chat' && (
          <ChatAssistantView
            lang={lang}
            sopChunks={sopChunks}
            onDataMutated={fetchAll}
          />
        )}
        {activeTab === 'stock' && (
          <StockMonitorView
            lang={lang}
            items={stockItems}
            summary={summary}
            lastCheck={lastCheck}
            onRefresh={fetchAll}
          />
        )}
        {activeTab === 'approvals' && (
          <ApprovalsLogsView
            lang={lang}
            suggestions={suggestions}
            logs={logs}
            onRefresh={fetchAll}
          />
        )}
      </main>
    </div>
  );
}
