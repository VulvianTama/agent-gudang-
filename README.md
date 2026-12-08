# GudangOps — Asisten SOP Gudang & Agen Pemantau Stok

Aplikasi web portofolio yang menggabungkan dua agen gudang dengan antarmuka bersih dan persetujuan manusia (*human-in-the-loop*):

1. **Asisten SOP (RAG)**: Menjawab pertanyaan prosedur operasional gudang berdasarkan 5 dokumen SOP resmi beserta sumber dokumen, bagian, dan versi. Pertanyaan di luar cakupan SOP dijawab `"tidak ditemukan di SOP"` dan diarahkan ke Supervisor.
2. **Agen Pemantau Stok**: Menghitung stok tersedia (`total masuk - total keluar ± penyesuaian`), titik pemesanan ulang (`pemakaian harian × lead time + safety stock`), serta membuat draf usulan pemesanan secara deterministik oleh kode (bukan LLM).
3. **Router & Log Aktivitas**: Mengarahkan pertanyaan ke agen yang tepat dan mencatat seluruh keputusan ke `agent_logs` lengkap dengan durasi (`durasi_ms`).

## Menjalankan Proyek

```bash
npm install
npm test        # Menjalankan unit test (perhitungan stok, 10 pertanyaan jebakan, router, persetujuan)
npm run dev     # Menjalankan backend (:3001) + frontend Vite (:5173)
```

Untuk build produksi:

```bash
npm run build
npm start       # Menyajikan API + frontend build di http://localhost:3001
```
