import { useState, useMemo } from 'react';
import {
  Search,
  RefreshCw,
  Plus,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { TRANSLATIONS, type Lang } from '../i18n';
import type { ProductStockStatus, StockSummary } from '../types';

interface Props {
  lang: Lang;
  items: ProductStockStatus[];
  summary: StockSummary;
  lastCheck: string | null;
  onRefresh: () => void;
}

export default function StockMonitorView({
  lang,
  items,
  summary,
  lastCheck,
  onRefresh,
}: Props) {
  const t = TRANSLATIONS[lang];
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'Semua' | 'Perlu Pesan' | 'Anomali' | 'Aman'>('Semua');
  const [selected, setSelected] = useState<ProductStockStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);

  const [moveSku, setMoveSku] = useState('SKU-004');
  const [moveJenis, setMoveJenis] = useState<'masuk' | 'keluar' | 'penyesuaian'>('keluar');
  const [moveJumlah, setMoveJumlah] = useState('10');
  const [moveCatatan, setMoveCatatan] = useState('');
  const [submittingMove, setSubmittingMove] = useState(false);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return items.filter((item) => {
      if (filter !== 'Semua' && item.status_stok !== filter) return false;
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  const handleRunCheck = async () => {
    setChecking(true);
    try {
      await fetch('/api/stock/check', { method: 'POST' });
      onRefresh();
    } finally {
      setChecking(false);
    }
  };

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(moveJumlah);
    if (Number.isNaN(num)) return;
    setSubmittingMove(true);
    try {
      const res = await fetch('/api/stock/movement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku: moveSku,
          jenis: moveJenis,
          jumlah: num,
          catatan: moveCatatan,
        }),
      });
      if (res.ok) {
        setShowMoveModal(false);
        setMoveCatatan('');
        onRefresh();
      }
    } finally {
      setSubmittingMove(false);
    }
  };

  const filterTabs: Array<{ key: 'Semua' | 'Perlu Pesan' | 'Anomali' | 'Aman'; label: string }> = [
    { key: 'Semua', label: t.filterAll },
    { key: 'Perlu Pesan', label: t.filterReorder },
    { key: 'Anomali', label: t.filterAnomaly },
    { key: 'Aman', label: t.filterSafe },
  ];

  return (
    <div className="space-y-6">
      {/* 4 Kartu Metrik Ringkas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-4">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">
            {t.metricTotalSku}
          </div>
          <div className="mt-1 text-[26px] font-semibold text-[var(--text-primary)] tabular-nums">
            {summary.total_sku}
          </div>
          <div className="mt-1 text-[12px] text-[var(--text-secondary)]">
            {t.metricTotalSub}
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-4">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">
            {t.metricSafe}
          </div>
          <div className="mt-1 text-[26px] font-semibold text-[var(--ok-text)] tabular-nums">
            {summary.aman}
          </div>
          <div className="mt-1 text-[12px] text-[var(--text-secondary)]">
            {t.metricSafeSub}
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-4">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">
            {t.metricReorder}
          </div>
          <div className="mt-1 text-[26px] font-semibold text-[var(--warn-text)] tabular-nums">
            {summary.perlu_pesan}
          </div>
          <div className="mt-1 text-[12px] text-[var(--text-secondary)]">
            {t.metricReorderSub}: {summary.menunggu_persetujuan}
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] p-4">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">
            {t.metricAnomaly}
          </div>
          <div className="mt-1 text-[26px] font-semibold text-[var(--err-text)] tabular-nums">
            {summary.anomali}
          </div>
          <div className="mt-1 text-[12px] text-[var(--text-secondary)]">
            {t.metricAnomalySub}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] overflow-hidden">
        <div className="p-4 border-b border-[var(--border-hairline)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="pl-9 pr-3 py-2 rounded-xl border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:bg-[var(--bg-surface)] w-64"
              />
            </div>

            <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1">
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                    filter === tab.key
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMoveModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-input)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.recordMovement}
            </button>

            <button
              type="button"
              onClick={handleRunCheck}
              disabled={checking}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 px-3.5 py-2 text-[13px] font-medium text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              {t.checkStockNow}
            </button>
          </div>
        </div>

        {/* Info Jadwal */}
        <div className="px-4 py-2 bg-[var(--bg-muted)] border-b border-[var(--border-hairline)] flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
          <span>{t.scheduleInfo}</span>
          <span className="tabular-nums">
            {t.lastChecked}{' '}
            {lastCheck
              ? new Date(lastCheck).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')
              : t.neverChecked}
          </span>
        </div>

        {/* Tabel Stok */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-secondary)]">
                <th className="py-3 px-4">{t.colSkuProduct}</th>
                <th className="py-3 px-4 text-right">{t.colAvailable}</th>
                <th className="py-3 px-4 text-right">{t.colInTransit}</th>
                <th className="py-3 px-4 text-right">{t.colRop}</th>
                <th className="py-3 px-4 text-right">{t.colTarget}</th>
                <th className="py-3 px-4">{t.colStatus}</th>
                <th className="py-3 px-4 text-right">{t.colDetail}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
              {filtered.map((item) => (
                <tr
                  key={item.sku}
                  onClick={() => setSelected(item)}
                  className="hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4">
                    <div className="font-medium text-[var(--text-primary)]">
                      {item.nama}
                    </div>
                    <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                      {item.sku} · {item.kategori}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-medium tabular-nums">
                    <span
                      className={
                        item.stok_tersedia < 0
                          ? 'text-[var(--err-text)]'
                          : 'text-[var(--text-primary)]'
                      }
                    >
                      {item.stok_tersedia}
                    </span>{' '}
                    <span className="text-[var(--text-secondary)] font-normal">
                      {item.satuan}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[var(--text-secondary)]">
                    {item.pesanan_berjalan} {item.satuan}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[var(--text-primary)]">
                    {item.titik_pemesanan_ulang !== null
                      ? `${item.titik_pemesanan_ulang} ${item.satuan}`
                      : '—'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[var(--text-secondary)]">
                    {item.target_stok} {item.satuan}
                  </td>
                  <td className="py-3 px-4">
                    {item.status_stok === 'Aman' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--ok-bg)] text-[var(--ok-text)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.filterSafe}
                      </span>
                    )}
                    {item.status_stok === 'Perlu Pesan' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--warn-bg)] text-[var(--warn-text)]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {t.filterReorder} (+{item.jumlah_usulan})
                      </span>
                    )}
                    {item.status_stok === 'Anomali' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--err-bg)] text-[var(--err-text)]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {t.filterAnomaly}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(item);
                      }}
                      aria-label={`${t.formulaBtn} ${item.sku}`}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {t.formulaBtn}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Perhitungan */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.sku}`}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {selected.sku} · {selected.kategori}
                </span>
                <h3 className="text-[18px] font-semibold text-[var(--text-primary)] mt-0.5">
                  {selected.nama}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t.closeBtn}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.anomali && (
              <div className="mt-4 rounded-xl border border-[var(--err-border)] bg-[var(--err-bg)] p-3.5 text-[13px] text-[var(--err-text)]">
                <div className="font-semibold">{t.anomalyDetected}</div>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {selected.alasan_anomali.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 space-y-3 text-[13px]">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
                <div className="font-medium text-[var(--text-primary)]">
                  {t.calcStep1}
                </div>
                <div className="mt-1.5 text-[var(--text-secondary)] tabular-nums">
                  ({selected.total_masuk}) − ({selected.total_keluar}) + (
                  {selected.total_penyesuaian}) ={' '}
                  <strong className="text-[var(--text-primary)]">
                    {selected.stok_tersedia} {selected.satuan}
                  </strong>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
                <div className="font-medium text-[var(--text-primary)]">
                  {t.calcStep2}
                </div>
                <div className="mt-1.5 text-[var(--text-secondary)] tabular-nums">
                  {selected.lead_time_hari !== null ? (
                    <>
                      ({selected.rata_rata_pemakaian_harian}/d) × (
                      {selected.lead_time_hari}d) + ({selected.safety_stock}) ={' '}
                      <strong className="text-[var(--text-primary)]">
                        {selected.titik_pemesanan_ulang} {selected.satuan}
                      </strong>
                    </>
                  ) : (
                    <span className="text-[var(--err-text)]">
                      {t.calcLeadTimeMissing}
                    </span>
                  )}
                </div>
              </div>

              {selected.perlu_reorder && (
                <div className="rounded-xl bg-[var(--warn-bg)] border border-[var(--warn-border)] p-3.5">
                  <div className="font-medium text-[var(--warn-text)]">
                    {t.calcStep3}
                  </div>
                  <div className="mt-1 text-[var(--warn-text)] tabular-nums">
                    Target ({selected.target_stok}) − Stock (
                    {selected.stok_tersedia}) − PO ({selected.pesanan_berjalan}) ={' '}
                    <strong>
                      {selected.jumlah_usulan} {selected.satuan}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Catat Mutasi */}
      {showMoveModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.modalMoveTitle}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowMoveModal(false)}
        >
          <form
            onSubmit={handleAddMovement}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">
                {t.modalMoveTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowMoveModal(false)}
                aria-label={t.closeBtn}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                {t.selectSku}
              </label>
              <select
                value={moveSku}
                onChange={(e) => setMoveSku(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[var(--text-primary)] px-3 py-2 text-[13px]"
              >
                {items.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.sku} — {p.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                  {t.moveType}
                </label>
                <select
                  value={moveJenis}
                  onChange={(e) =>
                    setMoveJenis(e.target.value as 'masuk' | 'keluar' | 'penyesuaian')
                  }
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[var(--text-primary)] px-3 py-2 text-[13px]"
                >
                  <option value="masuk">{t.moveIn}</option>
                  <option value="keluar">{t.moveOut}</option>
                  <option value="penyesuaian">{t.moveAdj}</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                  {t.amount}
                </label>
                <input
                  type="number"
                  value={moveJumlah}
                  onChange={(e) => setMoveJumlah(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[var(--text-primary)] px-3 py-2 text-[13px] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1">
                {t.noteOptional}
              </label>
              <input
                type="text"
                value={moveCatatan}
                onChange={(e) => setMoveCatatan(e.target.value)}
                placeholder={t.notePlaceholder}
                className="w-full rounded-xl border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[var(--text-primary)] px-3 py-2 text-[13px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMoveModal(false)}
                className="px-4 py-2 rounded-xl border border-[var(--border-input)] text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={submittingMove}
                className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer"
              >
                {t.saveMoveBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
