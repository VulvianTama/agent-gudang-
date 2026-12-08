import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Activity,
  UserCheck,
} from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n';
import type { AgentLog, ReorderSuggestion } from '../types';

interface Props {
  lang: Lang;
  suggestions: ReorderSuggestion[];
  logs: AgentLog[];
  onRefresh: () => void;
}

export default function ApprovalsLogsView({
  lang,
  suggestions,
  logs,
  onRefresh,
}: Props) {
  const t = TRANSLATIONS[lang];
  const [subTab, setSubTab] = useState<'approvals' | 'logs'>('approvals');
  const [supervisorName, setSupervisorName] = useState('Budi Santoso');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDecision = async (
    id: string,
    decision: 'disetujui' | 'ditolak'
  ) => {
    setErrorMsg(null);
    if (!supervisorName.trim()) {
      setErrorMsg(t.supervisorRequired);
      return;
    }

    setBusyId(id);
    try {
      const res = await fetch(`/api/suggestions/${id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          supervisor_name: supervisorName.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setErrorMsg(err.error ?? 'Error');
      } else {
        onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = suggestions.filter((s) => s.status === 'menunggu').length;
  const locale = lang === 'id' ? 'id-ID' : 'en-US';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 w-fit border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setSubTab('approvals')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
              subTab === 'approvals'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            {t.tabDrafts}
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-[var(--warn-bg)] text-[var(--warn-text)] tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('logs')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
              subTab === 'logs'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Activity className="w-4 h-4" />
            {t.tabLogs} ({logs.length})
          </button>
        </div>

        {subTab === 'approvals' && (
          <div className="flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl px-3 py-1.5">
            <UserCheck className="w-4 h-4 text-[var(--text-secondary)]" />
            <label
              htmlFor="supervisor-input"
              className="text-[12px] text-[var(--text-secondary)]"
            >
              {t.supervisorLabel}
            </label>
            <input
              id="supervisor-input"
              type="text"
              value={supervisorName}
              onChange={(e) => setSupervisorName(e.target.value)}
              className="text-[13px] font-medium text-[var(--text-primary)] bg-transparent border-none focus:outline-none w-36"
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-[var(--err-border)] bg-[var(--err-bg)] px-4 py-3 text-[13px] text-[var(--err-text)]">
          {errorMsg}
        </div>
      )}

      {subTab === 'approvals' ? (
        <div className="space-y-3">
          {suggestions.length === 0 ? (
            <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-8 text-center text-[14px] text-[var(--text-secondary)]">
              {t.noDrafts}
            </div>
          ) : (
            suggestions.map((sug) => (
              <div
                key={sug.id}
                className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-medium px-2.5 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-primary)] tabular-nums">
                      {sug.sku}
                    </span>
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                      {sug.nama_produk}
                    </h3>

                    {sug.status === 'menunggu' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--warn-bg)] text-[var(--warn-text)]">
                        <Clock className="w-3.5 h-3.5" />
                        {t.statusPending}
                      </span>
                    )}
                    {sug.status === 'disetujui' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--ok-bg)] text-[var(--ok-text)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.statusApprovedBy} {sug.disetujui_oleh}
                      </span>
                    )}
                    {sug.status === 'ditolak' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--err-bg)] text-[var(--err-text)]">
                        <XCircle className="w-3.5 h-3.5" />
                        {t.statusRejectedBy} {sug.disetujui_oleh}
                      </span>
                    )}
                  </div>

                  <p className="text-[13px] text-[var(--text-secondary)]">
                    {sug.alasan}
                  </p>

                  <div className="flex flex-wrap gap-4 pt-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                    <span>
                      {t.suggestedQty}{' '}
                      <strong className="text-[var(--text-primary)]">
                        {sug.jumlah_usulan} {sug.satuan}
                      </strong>
                    </span>
                    <span>
                      Target: {sug.target_stok} {sug.satuan}
                    </span>
                    <span>
                      {t.createdAt}{' '}
                      {new Date(sug.dibuat_pada).toLocaleString(locale)}
                    </span>
                  </div>
                </div>

                {sug.status === 'menunggu' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === sug.id}
                      onClick={() => handleDecision(sug.id, 'ditolak')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-input)] bg-[var(--bg-surface)] hover:bg-[var(--err-bg)] hover:border-[var(--err-border)] hover:text-[var(--err-text)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      {t.rejectBtn}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === sug.id}
                      onClick={() => handleDecision(sug.id, 'disetujui')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 text-[13px] font-medium text-white transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {t.approveBtn}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-secondary)]">
                  <th className="py-3 px-4">{t.colTime}</th>
                  <th className="py-3 px-4">{t.colAgent}</th>
                  <th className="py-3 px-4">{t.colInput}</th>
                  <th className="py-3 px-4">{t.colOutput}</th>
                  <th className="py-3 px-4 text-right">{t.colDuration}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-3 px-4 text-[12px] text-[var(--text-secondary)] whitespace-nowrap tabular-nums">
                      {new Date(log.waktu).toLocaleString(locale)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                          log.agen === 'Asisten SOP'
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                            : log.agen === 'Pemantau Stok'
                              ? 'bg-[var(--ok-bg)] text-[var(--ok-text)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        }`}
                      >
                        {log.agen}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[var(--text-primary)] max-w-xs truncate">
                      {log.input}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)] max-w-md">
                      {log.output}
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                      {log.durasi_ms} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
