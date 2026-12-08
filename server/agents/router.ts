import type { DatabaseState } from '../db/seed.js';
import { runSopAgent, type SopAgentResult } from './sop_agent.js';
import { runStockAgent, type StockAgentResult } from './stock_agent.js';

export type RoutedResult = (SopAgentResult | StockAgentResult) & {
  rute_alasan: string;
};

const STOCK_KEYWORDS = [
  'stok', 'stock', 'sku-', 'reorder', 'pemesanan ulang', 'safety stock',
  'lead time', 'target stok', 'purchase order', 'po berjalan', 'perlu dipesan',
  'usulan pemesanan', 'anomali', 'anomaly', 'cek barang', 'jumlah barang',
  'habis', 'menipis', 'inventory', 'items need', 'reordered',
];

const SOP_OVERRIDE_KEYWORDS = [
  'sop', 'prosedur', 'procedure', 'aturan', 'rule', 'bagaimana cara',
  'toleransi', 'karantina', 'quarantine', 'forklift', 'apd', 'suhu',
  'temperature', 'chiller', 'fifo', 'fefo', 'opname', 'kebakaran', 'fire',
  'fragile', 'surat jalan', 'receiving', 'palet', 'pallet', 'damaged',
];

export function classifyIntent(query: string): {
  target: 'Asisten SOP' | 'Pemantau Stok';
  alasan: string;
} {
  const q = query.toLowerCase();

  if (/sku-\d+/i.test(query)) {
    return {
      target: 'Pemantau Stok',
      alasan: 'Pertanyaan menyebut kode SKU spesifik.',
    };
  }

  // Jika menyebut SOP / prosedur secara eksplisit, prioritaskan Asisten SOP
  const hasSopKeyword = SOP_OVERRIDE_KEYWORDS.some((kw) => q.includes(kw));
  const hasStockKeyword = STOCK_KEYWORDS.some((kw) => q.includes(kw));

  if (hasSopKeyword && !q.includes('cek stok') && !q.includes('berapa stok')) {
    return {
      target: 'Asisten SOP',
      alasan: 'Pertanyaan berkaitan dengan prosedur atau aturan SOP gudang.',
    };
  }

  if (hasStockKeyword) {
    return {
      target: 'Pemantau Stok',
      alasan: 'Pertanyaan berkaitan dengan saldo stok, ROP, atau usulan pemesanan.',
    };
  }

  return {
    target: 'Asisten SOP',
    alasan: 'Pertanyaan umum diarahkan ke Asisten SOP untuk verifikasi dokumen.',
  };
}

export function routeAndAnswer(
  query: string,
  db: DatabaseState,
  lang: 'id' | 'en' = 'id'
): RoutedResult {
  const start = performance.now();
  const { target, alasan } = classifyIntent(query);

  db.agent_logs.unshift({
    id: `log-r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agen: 'Router',
    input: query,
    output: `Diteruskan ke ${target} (${alasan})`,
    waktu: new Date().toISOString(),
    durasi_ms: Math.max(1, Math.round(performance.now() - start)),
  });

  if (target === 'Pemantau Stok') {
    const res = runStockAgent(query, db, lang);
    return { ...res, rute_alasan: alasan };
  }

  const res = runSopAgent(query, db, lang);
  return { ...res, rute_alasan: alasan };
}
