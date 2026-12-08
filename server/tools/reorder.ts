import type { DatabaseState } from '../db/seed.js';
import type { ReorderSuggestion } from '../db/models.js';
import { evaluateAllProducts } from './stock_query.js';

export interface StockCheckSummary {
  total_sku: number;
  aman: number;
  perlu_pesan: number;
  anomali: number;
  usulan_baru: ReorderSuggestion[];
  anomali_list: Array<{ sku: string; nama: string; alasan: string[] }>;
}

/**
 * Menjalankan pemeriksaan stok menyeluruh dan membuat draf usulan pemesanan
 * (status selalu 'menunggu', tidak pernah otomatis 'disetujui').
 */
export function runStockCheckAndCreateDrafts(
  db: DatabaseState
): StockCheckSummary {
  const evaluated = evaluateAllProducts(
    db.products,
    db.stock_movements,
    db.purchase_orders
  );

  const usulan_baru: ReorderSuggestion[] = [];
  const anomali_list: Array<{ sku: string; nama: string; alasan: string[] }> = [];
  const now = new Date().toISOString();

  for (const item of evaluated) {
    if (item.anomali) {
      anomali_list.push({
        sku: item.sku,
        nama: item.nama,
        alasan: item.alasan_anomali,
      });
      continue;
    }

    if (item.perlu_reorder && item.jumlah_usulan > 0 && item.titik_pemesanan_ulang !== null) {
      const alreadyPending = db.reorder_suggestions.some(
        (s) => s.sku === item.sku && s.status === 'menunggu'
      );
      if (!alreadyPending) {
        const draft: ReorderSuggestion = {
          id: `sug-${Date.now()}-${item.sku.toLowerCase()}`,
          sku: item.sku,
          nama_produk: item.nama,
          satuan: item.satuan,
          stok_tersedia: item.stok_tersedia,
          pesanan_berjalan: item.pesanan_berjalan,
          titik_pemesanan_ulang: item.titik_pemesanan_ulang,
          target_stok: item.target_stok,
          jumlah_usulan: item.jumlah_usulan,
          alasan: `Stok tersedia (${item.stok_tersedia}) + pesanan berjalan (${item.pesanan_berjalan}) <= titik pemesanan ulang (${item.titik_pemesanan_ulang}).`,
          status: 'menunggu',
          disetujui_oleh: null,
          dibuat_pada: now,
          diperbarui_pada: null,
        };
        db.reorder_suggestions.unshift(draft);
        usulan_baru.push(draft);
      }
    }
  }

  db.last_scheduled_check = now;

  return {
    total_sku: evaluated.length,
    aman: evaluated.filter((e) => e.status_stok === 'Aman').length,
    perlu_pesan: evaluated.filter((e) => e.status_stok === 'Perlu Pesan').length,
    anomali: anomali_list.length,
    usulan_baru,
    anomali_list,
  };
}

/**
 * Pengaman Human-in-the-Loop:
 * Status 'disetujui' atau 'ditolak' hanya boleh diubah oleh manusia (Supervisor).
 */
export function decideReorderSuggestion(
  db: DatabaseState,
  suggestionId: string,
  decision: 'disetujui' | 'ditolak',
  supervisorName: string
): { ok: true; suggestion: ReorderSuggestion } | { ok: false; error: string } {
  const cleanName = supervisorName.trim();
  if (!cleanName) {
    return { ok: false, error: 'Nama supervisor wajib diisi untuk persetujuan.' };
  }

  const target = db.reorder_suggestions.find((s) => s.id === suggestionId);
  if (!target) {
    return { ok: false, error: 'Draf usulan pemesanan tidak ditemukan.' };
  }
  if (target.status !== 'menunggu') {
    return {
      ok: false,
      error: `Usulan sudah berstatus '${target.status}' dan tidak dapat diubah lagi.`,
    };
  }

  target.status = decision;
  target.disetujui_oleh = cleanName;
  target.diperbarui_pada = new Date().toISOString();

  return { ok: true, suggestion: target };
}
