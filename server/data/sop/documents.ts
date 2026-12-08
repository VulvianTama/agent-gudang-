import type { SopChunk } from '../../db/models.js';
import { buildTermFrequencyVector } from '../../tools/search_sop.js';

interface RawSopSection {
  id: string;
  dokumen: string;
  bagian: string;
  versi: string;
  teks: string;
}

const RAW_SOP_SECTIONS: RawSopSection[] = [
  // SOP-01: Penerimaan Barang & Karantina
  {
    id: 'sop-01-1',
    dokumen: 'SOP-01 Penerimaan Barang & Karantina',
    bagian: '1.1 Pemeriksaan Dokumen & Fisik di Receiving Dock',
    versi: 'v2.3',
    teks: 'Setiap pengiriman masuk dari pemasok wajib diperiksa di area Receiving Dock sebelum masuk ke rak utama. Staf gudang harus mencocokkan Surat Jalan dengan Purchase Order (PO) aktif di sistem, memeriksa jumlah koli, kondisi segel kemasan, dan tanggal kedaluwarsa (minimal sisa umur simpan 75%).',
  },
  {
    id: 'sop-01-2',
    dokumen: 'SOP-01 Penerimaan Barang & Karantina',
    bagian: '1.2 Penanganan Barang Rusak & Area Karantina',
    versi: 'v2.3',
    teks: 'Jika ditemukan barang rusak, kemasan bocor, segel terbuka, atau tidak sesuai spesifikasi PO, barang dilarang masuk ke rak penyimpanan reguler. Tempelkan label kuning "KARANTINA / HOLD", pindahkan ke Zona Karantina (Rak Q-01), foto kerusakan sebagai bukti, dan laporkan ke Supervisor Gudang maksimal 2 jam setelah bongkar muat untuk pembuatan Berita Acara Retur.',
  },
  {
    id: 'sop-01-3',
    dokumen: 'SOP-01 Penerimaan Barang & Karantina',
    bagian: '1.3 Pencatatan Goods Receipt Note (GRN)',
    versi: 'v2.3',
    teks: 'Setelah pemeriksaan fisik dinyatakan lolos, staf penerima wajib mencatat transaksi barang masuk (GRN) ke sistem maksimal 1x24 jam agar saldo stok tersedia langsung terbarui.',
  },

  // SOP-02: Penyimpanan, FIFO/FEFO & Suhu Gudang
  {
    id: 'sop-02-1',
    dokumen: 'SOP-02 Penyimpanan, FIFO/FEFO & Suhu Gudang',
    bagian: '2.1 Aturan Rotasi Stok FIFO dan FEFO',
    versi: 'v1.8',
    teks: 'Gudang menerapkan metode FEFO (First Expired First Out) untuk seluruh produk pangan, bahan kimia, dan farmasi yang memiliki tanggal kedaluwarsa. Untuk barang kemasan, suku cadang, dan perlengkapan non-kedaluwarsa, wajib menerapkan metode FIFO (First In First Out) sehingga batch terlama selalu ditempatkan di bagian depan rak.',
  },
  {
    id: 'sop-02-2',
    dokumen: 'SOP-02 Penyimpanan, FIFO/FEFO & Suhu Gudang',
    bagian: '2.2 Kontrol Suhu & Kelembaban Zona Penyimpanan',
    versi: 'v1.8',
    teks: 'Zona Chiller (Cold Storage) harus dijaga pada suhu 2°C hingga 8°C dengan pengecekan log suhu setiap 4 jam. Zona Ambient (Gudang Kering) dijaga pada suhu 15°C hingga 25°C dengan kelembaban relatif maksimal 65%. Jika suhu Chiller melewati 8°C selama lebih dari 30 menit, staf wajib mengaktifkan alarm pendingin cadangan dan menghubungi teknisi serta Supervisor.',
  },
  {
    id: 'sop-02-3',
    dokumen: 'SOP-02 Penyimpanan, FIFO/FEFO & Suhu Gudang',
    bagian: '2.3 Aturan Penumpukan Palet & Jarak Dinding',
    versi: 'v1.8',
    teks: 'Semua barang dilarang diletakkan langsung di atas lantai dan wajib menggunakan palet plastik atau kayu dengan tinggi minimal 10 cm. Jarak antar palet dengan dinding gudang minimal 50 cm untuk sirkulasi udara dan jalur inspeksi hama. Tinggi tumpukan karton maksimal 5 lapis atau mengikuti batas beban yang tertera pada kemasan.',
  },

  // SOP-03: Pengeluaran Barang & Packing Pengiriman
  {
    id: 'sop-03-1',
    dokumen: 'SOP-03 Pengeluaran Barang & Packing Pengiriman',
    bagian: '3.1 Verifikasi Picking List & Pemindaian SKU',
    versi: 'v3.0',
    teks: 'Pengeluaran barang hanya boleh dilakukan berdasarkan Picking List resmi yang telah disetujui. Staf picker wajib memindai barcode SKU dan memastikan jumlah serta nomor batch sesuai dengan instruksi FIFO/FEFO sebelum membawa barang ke meja packing.',
  },
  {
    id: 'sop-03-2',
    dokumen: 'SOP-03 Pengeluaran Barang & Packing Pengiriman',
    bagian: '3.2 Standar Packing Barang Pecah Belah & Cairan',
    versi: 'v3.0',
    teks: 'Barang pecah belah (fragile) dan cairan wajib dibungkus bubble wrap minimal 2 lapis, diberi sekat karton di dalam dus, dan ditempel stiker "FRAGILE / JANGAN DIBANTING" serta tanda panah posisi atas di dua sisi kemasan.',
  },
  {
    id: 'sop-03-3',
    dokumen: 'SOP-03 Pengeluaran Barang & Packing Pengiriman',
    bagian: '3.3 Serah Terima Pengiriman & Surat Jalan',
    versi: 'v3.0',
    teks: 'Sebelum armada berangkat, staf outbound dan pengemudi ekspedisi wajib menghitung ulang jumlah koli, menandatangani Surat Jalan rangkap dua, dan mencatat transaksi keluar di sistem secara real-time.',
  },

  // SOP-04: Stock Opname & Penanganan Selisih Stok
  {
    id: 'sop-04-1',
    dokumen: 'SOP-04 Stock Opname & Penanganan Selisih Stok',
    bagian: '4.1 Jadwal Cycle Count & Stock Opname Bulanan',
    versi: 'v2.1',
    teks: 'Cycle count dilakukan setiap minggu pada hari Jumat untuk 20% SKU kategori fast-moving. Stock opname menyeluruh untuk 100% SKU wajib dilaksanakan pada tanggal 28–30 setiap akhir bulan dengan pembekuan transaksi sementara selama proses hitung.',
  },
  {
    id: 'sop-04-2',
    dokumen: 'SOP-04 Stock Opname & Penanganan Selisih Stok',
    bagian: '4.2 Batas Toleransi Selisih & Penanganan Stok Negatif',
    versi: 'v2.1',
    teks: 'Batas toleransi selisih stok adalah 0,5% dari total unit SKU atau maksimal Rp500.000 per item. Jika ditemukan selisih di atas batas toleransi atau terdeteksi stok negatif di sistem, staf dilarang melakukan penyesuaian sepihak. Kasus wajib ditandai untuk diperiksa dan diinvestigasi oleh Supervisor Gudang melalui audit mutasi masuk-keluar.',
  },
  {
    id: 'sop-04-3',
    dokumen: 'SOP-04 Stock Opname & Penanganan Selisih Stok',
    bagian: '4.3 Persetujuan Penyesuaian & Pemesanan Ulang',
    versi: 'v2.1',
    teks: 'Setiap penyesuaian stok (adjustment) dan draf usulan pemesanan ulang (reorder suggestion) dari sistem hanya berstatus usulan. Persetujuan akhir dan perubahan status menjadi disetujui hanya boleh dilakukan oleh Supervisor atau Manajer Gudang.',
  },

  // SOP-05: Keselamatan Kerja (K3) & Keadaan Darurat Gudang
  {
    id: 'sop-05-1',
    dokumen: 'SOP-05 Keselamatan Kerja (K3) & Keadaan Darurat Gudang',
    bagian: '5.1 Alat Pelindung Diri (APD) Wajib di Area Gudang',
    versi: 'v1.5',
    teks: 'Seluruh personel dan tamu yang memasuki area operasional gudang wajib mengenakan sepatu keselamatan (safety shoes) berujung baja dan rompi reflektif visibilitas tinggi. Helm keselamatan (safety helmet) wajib dipakai di zona rak tinggi (>3 meter) dan area bongkar muat.',
  },
  {
    id: 'sop-05-2',
    dokumen: 'SOP-05 Keselamatan Kerja (K3) & Keadaan Darurat Gudang',
    bagian: '5.2 Pengoperasian Forklift & Batas Kecepatan',
    versi: 'v1.5',
    teks: 'Forklift hanya boleh dioperasikan oleh operator bersertifikat SIO yang masih berlaku. Kecepatan maksimal forklift di dalam gudang adalah 10 km/jam, dan wajib membunyikan klakson di setiap persimpangan lorong atau area blind spot.',
  },
  {
    id: 'sop-05-3',
    dokumen: 'SOP-05 Keselamatan Kerja (K3) & Keadaan Darurat Gudang',
    bagian: '5.3 Prosedur Kebakaran & Tumpahan Bahan Kimia',
    versi: 'v1.5',
    teks: 'Jika terjadi kebakaran kecil, gunakan APAR terdekat dengan metode PASS (Pull, Aim, Squeeze, Sweep) jika aman. Jika api membesar, bunyikan alarm evakuasi, hubungi petugas K3, dan arahkan seluruh staf ke Titik Kumpul (Assembly Point) di halaman depan. Untuk tumpahan cairan kimia, gunakan Spill Kit dan pasang pembatas area sebelum membersihkan.',
  },
];

export const INITIAL_SOP_CHUNKS: SopChunk[] = RAW_SOP_SECTIONS.map((s) => ({
  ...s,
  embedding: buildTermFrequencyVector(`${s.dokumen} ${s.bagian} ${s.teks}`),
}));
