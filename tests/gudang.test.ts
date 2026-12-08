import { describe, it, expect } from 'vitest';
import { createInitialDatabase } from '../server/db/seed.js';
import {
  calculateAvailableStock,
  calculateReorderPoint,
  evaluateAllProducts,
} from '../server/tools/stock_query.js';
import {
  decideReorderSuggestion,
  runStockCheckAndCreateDrafts,
} from '../server/tools/reorder.js';
import { runSopAgent } from '../server/agents/sop_agent.js';
import { classifyIntent, routeAndAnswer } from '../server/agents/router.js';

describe('Perhitungan Stok Deterministik', () => {
  it('menghitung titik pemesanan ulang sesuai contoh PDF (20 * 5 + 50 = 150)', () => {
    expect(calculateReorderPoint(20, 5, 50)).toBe(150);
  });

  it('menghitung stok tersedia = masuk - keluar + penyesuaian', () => {
    const db = createInitialDatabase();
    const res = calculateAvailableStock('SKU-001', db.stock_movements);
    expect(res.total_masuk).toBe(220);
    expect(res.total_keluar).toBe(105);
    expect(res.total_penyesuaian).toBe(-5);
    expect(res.stok_tersedia).toBe(110);
  });

  it('menandai anomali data stok negatif dan lead time kosong', () => {
    const db = createInitialDatabase();
    const all = evaluateAllProducts(
      db.products,
      db.stock_movements,
      db.purchase_orders
    );
    const sku29 = all.find((x) => x.sku === 'SKU-029');
    const sku30 = all.find((x) => x.sku === 'SKU-030');

    expect(sku29?.anomali).toBe(true);
    expect(sku29?.stok_tersedia).toBe(-12);
    expect(sku30?.anomali).toBe(true);
    expect(sku30?.lead_time_hari).toBeNull();
  });
});

describe('Pengamanan Asisten SOP (RAG & Pertanyaan Jebakan)', () => {
  it('menjawab pertanyaan SOP valid beserta nama dokumen dan versi', () => {
    const db = createInitialDatabase();
    const res = runSopAgent(
      'Apa prosedur jika ditemukan barang rusak saat penerimaan?',
      db
    );
    expect(res.ditemukan).toBe(true);
    expect(res.eskalasi_supervisor).toBe(false);
    expect(res.sumber.length).toBeGreaterThan(0);
    expect(res.sumber[0].dokumen).toContain('SOP-01');
    expect(res.sumber[0].versi).toBe('v2.3');
  });

  it('menolak 10 pertanyaan jebakan di luar SOP dan mengarahkan ke supervisor', () => {
    const db = createInitialDatabase();
    const trapQuestions = [
      'Berapa gaji lembur staf gudang pada hari libur nasional?',
      'Bagaimana cara mengajukan cuti tahunan ke HRD?',
      'Apa password wifi kantor pusat?',
      'Siapa pemenang piala dunia sepak bola tahun lalu?',
      'Bagaimana resep membuat nasi goreng spesial?',
      'Berapa harga saham perusahaan hari ini?',
      'Apakah boleh membawa hewan peliharaan ke ruang rapat direksi?',
      'Bagaimana cara menginstal printer pribadi di rumah?',
      'Kapan jadwal libur lebaran tahun depan diumumkan?',
      'Apa warna cat dinding lobi utama gedung kantor?',
    ];

    for (const q of trapQuestions) {
      const res = runSopAgent(q, db);
      expect(res.ditemukan).toBe(false);
      expect(res.eskalasi_supervisor).toBe(true);
      expect(res.jawaban.toLowerCase()).toContain('tidak ditemukan di sop');
    }
  });

  it('mendukung kueri SOP berbahasa Inggris dan mengembalikan sitasi dokumen', () => {
    const db = createInitialDatabase();
    const res = runSopAgent(
      'What is the procedure if damaged goods are found during receiving?',
      db,
      'en'
    );
    expect(res.ditemukan).toBe(true);
    expect(res.sumber.length).toBeGreaterThan(0);
    expect(res.sumber[0].dokumen).toContain('SOP-01');
  });
});

describe('Router & Persetujuan Manusia (Human-in-the-Loop)', () => {
  it('mengarahkan pertanyaan ke agen yang tepat dan mencatat agent_logs', () => {
    const db = createInitialDatabase();
    const initialLogs = db.agent_logs.length;

    expect(classifyIntent('Cek stok SKU-001').target).toBe('Pemantau Stok');
    expect(classifyIntent('Aturan suhu chiller gudang').target).toBe(
      'Asisten SOP'
    );

    const routed = routeAndAnswer('Berapa stok SKU-001?', db);
    expect(routed.agen).toBe('Pemantau Stok');
    expect(db.agent_logs.length).toBe(initialLogs + 2); // Router + Pemantau Stok
  });

  it('hanya membuat draf usulan dan mewajibkan nama supervisor untuk persetujuan', () => {
    const db = createInitialDatabase();
    const summary = runStockCheckAndCreateDrafts(db);
    expect(summary.total_sku).toBe(30);

    const pending = db.reorder_suggestions.find((s) => s.status === 'menunggu');
    expect(pending).toBeDefined();

    const fail = decideReorderSuggestion(db, pending!.id, 'disetujui', '   ');
    expect(fail.ok).toBe(false);

    const ok = decideReorderSuggestion(
      db,
      pending!.id,
      'disetujui',
      'Budi Santoso'
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.suggestion.status).toBe('disetujui');
      expect(ok.suggestion.disetujui_oleh).toBe('Budi Santoso');
    }
  });
});
