import { useState, useRef, useEffect } from 'react';
import {
  Send,
  FileText,
  PackageSearch,
  AlertTriangle,
  BookOpen,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n';
import type { ChatMessage, ChatResponse, SopChunk } from '../types';

interface Props {
  lang: Lang;
  sopChunks: SopChunk[];
  onDataMutated: () => void;
}

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function ChatAssistantView({
  lang,
  sopChunks,
  onDataMutated,
}: Props) {
  const t = TRANSLATIONS[lang];
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: t.welcomeMsg,
      timestamp: new Date().toLocaleTimeString(lang === 'id' ? 'id-ID' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSopList, setShowSopList] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Perbarui pesan sambutan jika bahasa diganti dan belum ada percakapan lain
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [{ ...prev[0], text: TRANSLATIONS[lang].welcomeMsg }];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const locale = lang === 'id' ? 'id-ID' : 'en-US';
    const nowTime = new Date().toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: nowTime,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, lang }),
      });
      const data = (await res.json()) as ChatResponse;

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.jawaban,
        timestamp: new Date().toLocaleTimeString(locale, {
          hour: '2-digit',
          minute: '2-digit',
        }),
        meta: data,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      onDataMutated();
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            lang === 'en'
              ? 'Failed to reach agent server. Make sure backend is running on port 3001.'
              : 'Gagal menghubungi server agen. Pastikan backend berjalan di port 3001.',
          timestamp: nowTime,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const uniqueDocs = Array.from(
    new Map(sopChunks.map((c) => [c.dokumen, c.versi])).entries()
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Chat Utama */}
      <section
        aria-label={t.chatTitle}
        className="lg:col-span-8 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] flex flex-col h-[calc(100vh-11.5rem)] min-h-[520px] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
              {t.chatTitle}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              {t.chatSubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] shrink-0">
            <span className="w-2 h-2 rounded-full bg-[var(--ok-text)]" />
            {t.agentsActive}
          </span>
        </div>

        {/* Area Pesan */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              {msg.role === 'assistant' && msg.meta && (
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                      msg.meta.agen === 'Asisten SOP'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                        : 'bg-[var(--ok-bg)] text-[var(--ok-text)]'
                    }`}
                  >
                    {msg.meta.agen === 'Asisten SOP' ? (
                      <FileText className="w-3.5 h-3.5" />
                    ) : (
                      <PackageSearch className="w-3.5 h-3.5" />
                    )}
                    {msg.meta.agen === 'Asisten SOP'
                      ? lang === 'en'
                        ? 'SOP Assistant'
                        : 'Asisten SOP'
                      : lang === 'en'
                        ? 'Stock Monitor'
                        : 'Pemantau Stok'}
                  </span>
                  <span className="text-[12px] text-[var(--text-secondary)] inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {msg.meta.durasi_ms} ms
                  </span>
                </div>
              )}

              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                }`}
              >
                {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}
              </div>

              {msg.meta?.eskalasi_supervisor && (
                <div className="mt-2 max-w-[88%] rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3.5 py-2.5 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[var(--warn-text)] shrink-0 mt-0.5" />
                  <div className="text-[13px] text-[var(--warn-text)]">
                    <span className="font-semibold">{t.escalateTitle}</span>{' '}
                    {t.escalateBody}
                  </div>
                </div>
              )}

              {msg.meta?.sumber && msg.meta.sumber.length > 0 && (
                <div className="mt-2 max-w-[88%] space-y-1.5">
                  {msg.meta.sumber.map((src) => (
                    <div
                      key={src.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[12px]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[var(--text-primary)] font-medium">
                        <span>
                          {src.dokumen} · {src.bagian}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] tabular-nums shrink-0">
                          {src.versi}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--text-secondary)] line-clamp-2">
                        “{src.kutipan}”
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <span className="mt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                {msg.timestamp}
              </span>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              {t.routingLoading}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Form Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="p-4 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.inputPlaceholder}
            aria-label={t.inputPlaceholder}
            className="flex-1 rounded-xl border border-[var(--border-input)] bg-[var(--bg-subtle)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:bg-[var(--bg-surface)] transition-colors"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white px-4 py-2.5 text-[14px] font-medium transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{t.sendBtn}</span>
          </button>
        </form>
      </section>

      {/* Kolom Samping */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-5">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
            {t.quickPromptsTitle}
          </h3>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            {t.quickPromptsSub}
          </p>
          <div className="mt-3.5 space-y-2">
            {t.samplePrompts.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => sendQuery(item.query)}
                className="w-full text-left rounded-xl border border-[var(--border-hairline)] hover:border-[var(--accent)] hover:bg-[var(--bg-hover)] px-3.5 py-2.5 transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  {item.label}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] shrink-0">
                  {item.tag}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {t.sopDocsTitle} ({uniqueDocs.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowSopList((v) => !v)}
              className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              {showSopList ? t.closeBtn : t.viewBtn}
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {uniqueDocs.map(([docName, version]) => (
              <li
                key={docName}
                className="flex items-center justify-between text-[13px] text-[var(--text-primary)] py-1 border-b border-[var(--border-hairline)] last:border-0"
              >
                <span className="truncate pr-2">{docName}</span>
                <span className="text-[11px] text-[var(--text-secondary)] bg-[var(--bg-subtle)] px-2 py-0.5 rounded-md shrink-0">
                  {version}
                </span>
              </li>
            ))}
          </ul>

          {showSopList && (
            <div className="mt-3 pt-3 border-t border-[var(--border-hairline)] max-h-60 overflow-y-auto space-y-2.5">
              {sopChunks.map((chunk) => (
                <div
                  key={chunk.id}
                  className="text-[12px] bg-[var(--bg-subtle)] rounded-xl p-3"
                >
                  <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1">
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    {chunk.bagian}
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                    {chunk.teks}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
