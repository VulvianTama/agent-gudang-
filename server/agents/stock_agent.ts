import type { DatabaseState } from '../db/seed.js';
import { evaluateAllProducts } from '../tools/stock_query.js';
import { runStockCheckAndCreateDrafts } from '../tools/reorder.js';

export interface StockAgentResult {
  agen: 'Pemantau Stok';
  jawaban: string;
  data_ringkas: {
    total_sku: number;
    aman: number;
    perlu_pesan: number;
    anomali: number;
  };
  durasi_ms: number;
}

export function runStockAgent(
  query: string,
  db: DatabaseState,
  lang: 'id' | 'en' = 'id'
): StockAgentResult {
  const start = performance.now();
  const q = query.toLowerCase();
  const allStatus = evaluateAllProducts(
    db.products,
    db.stock_movements,
    db.purchase_orders
  );

  // Cek apakah pertanyaan menyebut SKU spesifik (mis. SKU-001)
  const skuMatch = query.match(/SKU-\d+/i);
  let jawaban = '';

  if (skuMatch) {
    const targetSku = skuMatch[0].toUpperCase();
    const item = allStatus.find((s) => s.sku === targetSku);
    if (!item) {
      jawaban =
        lang === 'en'
          ? `Product with code **${targetSku}** was not found in the warehouse catalog.`
          : `Produk dengan kode **${targetSku}** tidak ditemukan dalam daftar produk gudang.`;
    } else if (item.anomali) {
      jawaban =
        lang === 'en'
          ? `⚠️ **${item.sku} — ${item.nama}** is flagged as a **Data Anomaly** for Supervisor review:\n` +
            item.alasan_anomali.map((a) => `- ${a}`).join('\n') +
            `\n\nCalculated stock: **${item.stok_tersedia} ${item.satuan}** (Inbound ${item.total_masuk} − Outbound ${item.total_keluar} + Adjustment ${item.total_penyesuaian}).`
          : `⚠️ **${item.sku} — ${item.nama}** ditandai **Anomali Data** untuk diperiksa Supervisor:\n` +
            item.alasan_anomali.map((a) => `- ${a}`).join('\n') +
            `\n\nStok terhitung: **${item.stok_tersedia} ${item.satuan}** (Masuk ${item.total_masuk} − Keluar ${item.total_keluar} + Penyesuaian ${item.total_penyesuaian}).`;
    } else {
      const posisi = item.stok_tersedia + item.pesanan_berjalan;
      jawaban =
        lang === 'en'
          ? `**${item.sku} — ${item.nama}** status is **${item.status_stok === 'Aman' ? 'Healthy' : 'Reorder Needed'}**:\n` +
            `- Available stock: **${item.stok_tersedia} ${item.satuan}** (Inbound ${item.total_masuk} − Outbound ${item.total_keluar} + Adjustment ${item.total_penyesuaian})\n` +
            `- In-transit PO: **${item.pesanan_berjalan} ${item.satuan}**\n` +
            `- Reorder Point (ROP): **${item.titik_pemesanan_ulang} ${item.satuan}** (Usage ${item.rata_rata_pemakaian_harian}/day × Lead time ${item.lead_time_hari} days + Safety stock ${item.safety_stock})\n` +
            (item.perlu_reorder
              ? `- Stock position (${posisi}) ≤ ROP (${item.titik_pemesanan_ulang}) → **Reorder suggestion: ${item.jumlah_usulan} ${item.satuan}** (pending Supervisor approval).`
              : `- Stock position (${posisi}) > ROP (${item.titik_pemesanan_ulang}) → Stock is healthy.`)
          : `**${item.sku} — ${item.nama}** berstatus **${item.status_stok}**:\n` +
            `- Stok tersedia: **${item.stok_tersedia} ${item.satuan}** (Masuk ${item.total_masuk} − Keluar ${item.total_keluar} + Penyesuaian ${item.total_penyesuaian})\n` +
            `- Pesanan berjalan (PO): **${item.pesanan_berjalan} ${item.satuan}**\n` +
            `- Titik pemesanan ulang (ROP): **${item.titik_pemesanan_ulang} ${item.satuan}** (Pemakaian ${item.rata_rata_pemakaian_harian}/hari × Lead time ${item.lead_time_hari} hari + Safety stock ${item.safety_stock})\n` +
            (item.perlu_reorder
              ? `- Posisi stok (${posisi}) ≤ ROP (${item.titik_pemesanan_ulang}) → **Usulan pemesanan: ${item.jumlah_usulan} ${item.satuan}** (menunggu persetujuan Supervisor).`
              : `- Posisi stok (${posisi}) > ROP (${item.titik_pemesanan_ulang}) → Stok aman.`);
    }
  } else if (
    q.includes('anomali') ||
    q.includes('anomaly') ||
    q.includes('negatif') ||
    q.includes('negative') ||
    q.includes('masalah')
  ) {
    const anomalies = allStatus.filter((s) => s.anomali);
    if (anomalies.length === 0) {
      jawaban =
        lang === 'en'
          ? 'No stock data anomalies found. All 30 SKUs are valid.'
          : 'Tidak ada anomali data stok saat ini. Seluruh 30 SKU valid.';
    } else {
      jawaban =
        (lang === 'en'
          ? `Found **${anomalies.length} SKUs with data anomalies** flagged for Supervisor inspection:\n`
          : `Ditemukan **${anomalies.length} SKU dengan anomali data** yang ditandai untuk diperiksa Supervisor:\n`) +
        anomalies
          .map(
            (a) =>
              `- **${a.sku} (${a.nama})**: ${a.alasan_anomali.join('; ')}`
          )
          .join('\n');
    }
  } else if (
    q.includes('cek') ||
    q.includes('check') ||
    q.includes('periksa') ||
    q.includes('jalankan') ||
    q.includes('usulan') ||
    q.includes('pesan') ||
    q.includes('reorder') ||
    q.includes('menipis') ||
    q.includes('rendah') ||
    q.includes('low') ||
    q.includes('need')
  ) {
    const summary = runStockCheckAndCreateDrafts(db);
    const needReorder = allStatus.filter((s) => s.perlu_reorder);
    if (lang === 'en') {
      jawaban =
        `Stock check across **${summary.total_sku} SKUs**: **${summary.aman} Healthy**, **${summary.perlu_pesan} Reorder Needed**, **${summary.anomali} Anomalies**.\n\n` +
        (needReorder.length > 0
          ? `SKUs below reorder point (ROP):\n` +
            needReorder
              .map(
                (n) =>
                  `- **${n.sku} (${n.nama})**: Stock ${n.stok_tersedia} + PO ${n.pesanan_berjalan} ≤ ROP ${n.titik_pemesanan_ulang} → Suggested **${n.jumlah_usulan} ${n.satuan}**`
              )
              .join('\n')
          : 'No SKUs currently require reordering.') +
        `\n\n*Note: All reorder drafts require human Supervisor approval before processing.*`;
    } else {
      jawaban =
        `Hasil pemeriksaan **${summary.total_sku} SKU**: **${summary.aman} Aman**, **${summary.perlu_pesan} Perlu Pesan**, **${summary.anomali} Anomali**.\n\n` +
        (needReorder.length > 0
          ? `Daftar SKU di bawah titik pemesanan ulang:\n` +
            needReorder
              .map(
                (n) =>
                  `- **${n.sku} (${n.nama})**: Stok ${n.stok_tersedia} + PO ${n.pesanan_berjalan} ≤ ROP ${n.titik_pemesanan_ulang} → Usulan **${n.jumlah_usulan} ${n.satuan}**`
              )
              .join('\n')
          : 'Tidak ada SKU yang memerlukan pemesanan ulang saat ini.') +
        `\n\n*Catatan: Semua draf usulan memerlukan persetujuan Supervisor sebelum diproses.*`;
    }
  } else {
    const aman = allStatus.filter((s) => s.status_stok === 'Aman').length;
    const perlu = allStatus.filter((s) => s.status_stok === 'Perlu Pesan').length;
    const anomali = allStatus.filter((s) => s.status_stok === 'Anomali').length;
    jawaban =
      lang === 'en'
        ? `Current warehouse stock summary (**${allStatus.length} SKUs**):\n` +
          `- **Healthy**: ${aman} SKUs\n` +
          `- **Reorder Needed (≤ ROP)**: ${perlu} SKUs\n` +
          `- **Data Anomalies**: ${anomali} SKUs\n\n` +
          `Ask about a specific SKU (e.g. *"check stock SKU-001"*) or ask *"which items need to be reordered"*`
        : `Ringkasan stok gudang saat ini (**${allStatus.length} SKU**):\n` +
          `- **Aman**: ${aman} SKU\n` +
          `- **Perlu Pesan (≤ ROP)**: ${perlu} SKU\n` +
          `- **Anomali Data**: ${anomali} SKU\n\n` +
          `Anda dapat menanyakan detail per SKU (misalnya *"cek stok SKU-001"*) atau meminta *"daftar barang yang perlu dipesan"*.`;
  }

  const durasi_ms = Math.max(1, Math.round(performance.now() - start));
  const data_ringkas = {
    total_sku: allStatus.length,
    aman: allStatus.filter((s) => s.status_stok === 'Aman').length,
    perlu_pesan: allStatus.filter((s) => s.status_stok === 'Perlu Pesan').length,
    anomali: allStatus.filter((s) => s.status_stok === 'Anomali').length,
  };

  db.agent_logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agen: 'Pemantau Stok',
    input: query,
    output: `Ringkasan: ${data_ringkas.aman} Aman, ${data_ringkas.perlu_pesan} Perlu Pesan, ${data_ringkas.anomali} Anomali`,
    waktu: new Date().toISOString(),
    durasi_ms,
  });

  return {
    agen: 'Pemantau Stok',
    jawaban,
    data_ringkas,
    durasi_ms,
  };
}
