import type { DatabaseState } from '../db/seed.js';
import { searchSopChunks } from '../tools/search_sop.js';

export interface SopCitation {
  id: string;
  dokumen: string;
  bagian: string;
  versi: string;
  kutipan: string;
  skor: number;
}

export interface SopAgentResult {
  agen: 'Asisten SOP';
  jawaban: string;
  ditemukan: boolean;
  eskalasi_supervisor: boolean;
  sumber: SopCitation[];
  durasi_ms: number;
}

export function runSopAgent(
  query: string,
  db: DatabaseState,
  lang: 'id' | 'en' = 'id'
): SopAgentResult {
  const start = performance.now();
  const { found, hits } = searchSopChunks(query, db.sop_chunks, 3);

  let result: Omit<SopAgentResult, 'durasi_ms'>;

  if (!found || hits.length === 0) {
    result = {
      agen: 'Asisten SOP',
      jawaban:
        lang === 'en'
          ? 'The requested information was **not found in the SOP** (tidak ditemukan di SOP) documents available. Please escalate and confirm directly with a **Warehouse Supervisor** to avoid procedural errors.'
          : 'Informasi yang Anda tanyakan **tidak ditemukan di SOP** gudang yang tersedia. Silakan eskalasi dan konfirmasikan langsung kepada **Supervisor Gudang** agar tidak terjadi kesalahan prosedur.',
      ditemukan: false,
      eskalasi_supervisor: true,
      sumber: [],
    };
  } else {
    const primary = hits[0];
    const citations: SopCitation[] = hits.map((h) => ({
      id: h.chunk.id,
      dokumen: h.chunk.dokumen,
      bagian: h.chunk.bagian,
      versi: h.chunk.versi,
      kutipan: h.chunk.teks,
      skor: h.score,
    }));

    const bullets = hits
      .slice(0, 2)
      .map(
        (h) =>
          `- **${h.chunk.dokumen}** (${h.chunk.bagian}, ${h.chunk.versi}): ${h.chunk.teks}`
      )
      .join('\n');

    result = {
      agen: 'Asisten SOP',
      jawaban:
        lang === 'en'
          ? `Based on **${primary.chunk.dokumen}** (${primary.chunk.bagian} · ${primary.chunk.versi}):\n\n${bullets}`
          : `Berdasarkan dokumen **${primary.chunk.dokumen}** (${primary.chunk.bagian} · ${primary.chunk.versi}):\n\n${bullets}`,
      ditemukan: true,
      eskalasi_supervisor: false,
      sumber: citations,
    };
  }

  const durasi_ms = Math.max(1, Math.round(performance.now() - start));

  db.agent_logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agen: 'Asisten SOP',
    input: query,
    output: result.ditemukan
      ? `Ditemukan ${result.sumber.length} referensi (${result.sumber[0].dokumen} ${result.sumber[0].versi})`
      : 'Tidak ditemukan di SOP — diarahkan ke Supervisor',
    waktu: new Date().toISOString(),
    durasi_ms,
  });

  return { ...result, durasi_ms };
}
