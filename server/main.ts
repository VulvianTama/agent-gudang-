import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import fs from 'node:fs';
import path from 'node:path';
import { getDb, resetDb, saveDb } from './db/store.js';
import { evaluateAllProducts } from './tools/stock_query.js';
import {
  decideReorderSuggestion,
  runStockCheckAndCreateDrafts,
} from './tools/reorder.js';
import { routeAndAnswer } from './agents/router.js';
import type { MovementType } from './db/models.js';

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'gudang-agent' });
});

app.post('/api/chat', (req, res) => {
  const query = String(req.body?.query ?? '').trim();
  const lang = req.body?.lang === 'en' ? 'en' : 'id';
  if (!query) {
    res.status(400).json({ error: 'Pertanyaan tidak boleh kosong.' });
    return;
  }
  const db = getDb();
  const result = routeAndAnswer(query, db, lang);
  saveDb(db);
  res.json(result);
});

app.get('/api/stock', (_req, res) => {
  const db = getDb();
  const items = evaluateAllProducts(
    db.products,
    db.stock_movements,
    db.purchase_orders
  );
  res.json({
    items,
    summary: {
      total_sku: items.length,
      aman: items.filter((i) => i.status_stok === 'Aman').length,
      perlu_pesan: items.filter((i) => i.status_stok === 'Perlu Pesan').length,
      anomali: items.filter((i) => i.status_stok === 'Anomali').length,
      menunggu_persetujuan: db.reorder_suggestions.filter(
        (s) => s.status === 'menunggu'
      ).length,
    },
    last_scheduled_check: db.last_scheduled_check,
    purchase_orders: db.purchase_orders,
  });
});

app.post('/api/stock/check', (_req, res) => {
  const start = performance.now();
  const db = getDb();
  const summary = runStockCheckAndCreateDrafts(db);
  const durasi_ms = Math.max(1, Math.round(performance.now() - start));

  db.agent_logs.unshift({
    id: `log-chk-${Date.now()}`,
    agen: 'Pemantau Stok',
    input: 'Pemeriksaan stok manual oleh pengguna',
    output: `${summary.total_sku} SKU diperiksa: ${summary.usulan_baru.length} usulan baru, ${summary.anomali} anomali.`,
    waktu: new Date().toISOString(),
    durasi_ms,
  });

  saveDb(db);
  res.json({ ...summary, durasi_ms });
});

app.post('/api/stock/movement', (req, res) => {
  const sku = String(req.body?.sku ?? '').trim().toUpperCase();
  const jenis = req.body?.jenis as MovementType;
  const jumlah = Number(req.body?.jumlah);
  const catatan = String(req.body?.catatan ?? '').trim();

  if (!sku || !['masuk', 'keluar', 'penyesuaian'].includes(jenis) || Number.isNaN(jumlah)) {
    res.status(400).json({ error: 'Data mutasi stok tidak valid.' });
    return;
  }

  const db = getDb();
  const exists = db.products.some((p) => p.sku === sku);
  if (!exists) {
    res.status(404).json({ error: `SKU ${sku} tidak ditemukan.` });
    return;
  }

  db.stock_movements.unshift({
    id: `mov-${Date.now()}`,
    sku,
    jenis,
    jumlah,
    waktu: new Date().toISOString(),
    catatan: catatan || 'Input manual UI',
  });

  const summary = runStockCheckAndCreateDrafts(db);
  saveDb(db);
  res.json({ ok: true, summary });
});

app.get('/api/suggestions', (_req, res) => {
  const db = getDb();
  res.json({ items: db.reorder_suggestions });
});

app.post('/api/suggestions/:id/decision', (req, res) => {
  const { id } = req.params;
  const decision = req.body?.decision as 'disetujui' | 'ditolak';
  const supervisorName = String(req.body?.supervisor_name ?? '');

  if (decision !== 'disetujui' && decision !== 'ditolak') {
    res.status(400).json({ error: "Keputusan harus 'disetujui' atau 'ditolak'." });
    return;
  }

  const db = getDb();
  const result = decideReorderSuggestion(db, id, decision, supervisorName);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  db.agent_logs.unshift({
    id: `log-sup-${Date.now()}`,
    agen: 'Pemantau Stok',
    input: `Keputusan Supervisor (${supervisorName}) untuk ${result.suggestion.sku}`,
    output: `Usulan ${result.suggestion.jumlah_usulan} ${result.suggestion.satuan} ${decision}.`,
    waktu: new Date().toISOString(),
    durasi_ms: 1,
  });

  saveDb(db);
  res.json(result.suggestion);
});

app.get('/api/sop', (_req, res) => {
  const db = getDb();
  res.json({ chunks: db.sop_chunks });
});

app.get('/api/logs', (_req, res) => {
  const db = getDb();
  res.json({ items: db.agent_logs.slice(0, 100) });
});

app.post('/api/reset', (_req, res) => {
  const fresh = resetDb();
  res.json({ ok: true, total_sku: fresh.products.length });
});

// Penjadwalan pemeriksaan stok otomatis setiap 15 menit (APScheduler equivalent)
cron.schedule('*/15 * * * *', () => {
  const start = performance.now();
  const db = getDb();
  const summary = runStockCheckAndCreateDrafts(db);
  const durasi_ms = Math.max(1, Math.round(performance.now() - start));
  db.agent_logs.unshift({
    id: `log-cron-${Date.now()}`,
    agen: 'Pemantau Stok',
    input: 'Pemeriksaan terjadwal otomatis (15 menit)',
    output: `${summary.total_sku} SKU diperiksa: ${summary.usulan_baru.length} usulan baru, ${summary.anomali} anomali.`,
    waktu: new Date().toISOString(),
    durasi_ms,
  });
  saveDb(db);
});

// Serve frontend build jika tersedia
const clientDist = path.resolve(process.cwd(), 'dist', 'client');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`GudangOps API berjalan di http://localhost:${PORT}`);
});
