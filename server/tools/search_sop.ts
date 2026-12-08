import type { SopChunk } from '../db/models.js';

const INDONESIAN_STOPWORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'atau',
  'adalah', 'ini', 'itu', 'jika', 'bila', 'kalau', 'apa', 'bagaimana',
  'berapa', 'siapa', 'kapan', 'dimana', 'mengapa', 'kenapa', 'apakah',
  'harus', 'wajib', 'boleh', 'tidak', 'ada', 'dalam', 'oleh', 'sebagai',
  'akan', 'sudah', 'telah', 'dapat', 'bisa', 'saat', 'ketika', 'agar',
  'supaya', 'serta', 'maupun', 'secara', 'terhadap', 'antara', 'tentang',
  'saja', 'juga', 'lagi', 'lebih', 'kurang', 'paling', 'sangat', 'kami',
  'kita', 'anda', 'mereka', 'saya', 'nya', 'lah', 'kah', 'pun',
]);

// Sinonim umum gudang untuk meningkatkan recall pencarian
const SYNONYMS: Record<string, string[]> = {
  rusak: ['cacat', 'pecah', 'bocor', 'karantina'],
  karantina: ['rusak', 'ditahan', 'reject', 'hold'],
  terima: ['penerimaan', 'receiving', 'inbound', 'grn'],
  kirim: ['pengiriman', 'outbound', 'dispatch', 'packing'],
  suhu: ['temperatur', 'dingin', 'chiller', 'cold'],
  opname: ['audit', 'hitung', 'selisih', 'cycle'],
  selisih: ['variance', 'kurang', 'lebih', 'opname'],
  forklift: ['alat', 'angkat', 'kecepatan', 'apd'],
  keselamatan: ['k3', 'apd', 'darurat', 'kebakaran', 'tumpahan'],
  kedaluwarsa: ['expired', 'fefo', 'fifo', 'kadaluarsa'],
  // Padanan Inggris -> Indonesia untuk kueri berbahasa Inggris
  damaged: ['rusak', 'cacat', 'karantina'],
  broken: ['rusak', 'pecah', 'fragile'],
  quarantine: ['karantina', 'rusak', 'hold'],
  receiving: ['penerimaan', 'receiving', 'grn', 'dock'],
  temperature: ['suhu', 'chiller', 'ambient'],
  storage: ['penyimpanan', 'palet', 'rak', 'fifo', 'fefo'],
  shipping: ['pengiriman', 'surat', 'jalan', 'outbound'],
  dispatch: ['pengiriman', 'outbound', 'picking'],
  count: ['opname', 'cycle', 'selisih'],
  variance: ['selisih', 'toleransi', 'opname'],
  negative: ['negatif', 'selisih', 'opname'],
  safety: ['keselamatan', 'k3', 'apd', 'sepatu', 'helm'],
  fire: ['kebakaran', 'apar', 'evakuasi'],
  spill: ['tumpahan', 'kimia', 'spill'],
  pallet: ['palet', 'dinding', 'tumpukan'],
};

export function tokenize(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !INDONESIAN_STOPWORDS.has(w));

  const expanded: string[] = [...raw];
  for (const token of raw) {
    const syns = SYNONYMS[token];
    if (syns) {
      for (const s of syns) {
        expanded.push(s);
      }
    }
  }
  return expanded;
}

export function buildTermFrequencyVector(text: string): Record<string, number> {
  const tokens = tokenize(text);
  const counts: Record<string, number> = {};
  for (const t of tokens) {
    counts[t] = (counts[t] ?? 0) + 1;
  }
  const norm = Math.sqrt(
    Object.values(counts).reduce((acc, val) => acc + val * val, 0)
  );
  if (norm === 0) return {};
  const vec: Record<string, number> = {};
  for (const [k, v] of Object.entries(counts)) {
    vec[k] = Number((v / norm).toFixed(4));
  }
  return vec;
}

export function cosineSimilarity(
  a: Record<string, number>,
  b: Record<string, number>
): number {
  let dot = 0;
  for (const [k, va] of Object.entries(a)) {
    const vb = b[k];
    if (vb !== undefined) {
      dot += va * vb;
    }
  }
  return dot;
}

export interface SopSearchHit {
  chunk: SopChunk;
  score: number;
}

export const SOP_SIMILARITY_THRESHOLD = 0.18;

export function searchSopChunks(
  query: string,
  chunks: SopChunk[],
  topK = 3
): { found: boolean; hits: SopSearchHit[] } {
  const queryVec = buildTermFrequencyVector(query);
  if (Object.keys(queryVec).length === 0) {
    return { found: false, hits: [] };
  }

  const scored: SopSearchHit[] = chunks
    .map((chunk) => {
      const vecScore = cosineSimilarity(queryVec, chunk.embedding);
      // Tambah bobot kecil jika frasa judul dokumen/bagian cocok langsung
      const headerText = `${chunk.dokumen} ${chunk.bagian}`.toLowerCase();
      const rawTokens = query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !INDONESIAN_STOPWORDS.has(w));
      let headerBoost = 0;
      for (const t of rawTokens) {
        if (headerText.includes(t)) headerBoost += 0.06;
      }
      return {
        chunk,
        score: Number(Math.min(1, vecScore + headerBoost).toFixed(4)),
      };
    })
    .filter((hit) => hit.score >= SOP_SIMILARITY_THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return {
    found: scored.length > 0,
    hits: scored,
  };
}
