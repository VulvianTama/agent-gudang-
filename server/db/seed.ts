import type {
  AgentLog,
  Product,
  PurchaseOrder,
  ReorderSuggestion,
  SopChunk,
  StockMovement,
} from './models.js';
import { INITIAL_SOP_CHUNKS } from '../data/sop/documents.js';

export const SEED_PRODUCTS: Product[] = [
  // Contoh persis dari dokumen PDF: pemakaian 20/hari, lead time 5 hari, safety stock 50 => ROP 150
  { sku: 'SKU-001', nama: 'Karton Box Polos 40x30x30', kategori: 'Kemasan', satuan: 'pcs', lead_time_hari: 5, safety_stock: 50, target_stok: 300, rata_rata_pemakaian_harian: 20 },
  { sku: 'SKU-002', nama: 'Lakban Bening 48mm x 90m', kategori: 'Kemasan', satuan: 'roll', lead_time_hari: 3, safety_stock: 40, target_stok: 220, rata_rata_pemakaian_harian: 25 },
  { sku: 'SKU-003', nama: 'Bubble Wrap 125cm x 50m', kategori: 'Kemasan', satuan: 'roll', lead_time_hari: 4, safety_stock: 15, target_stok: 80, rata_rata_pemakaian_harian: 6 },
  { sku: 'SKU-004', nama: 'Stretch Film Wrapping 50cm', kategori: 'Kemasan', satuan: 'roll', lead_time_hari: 4, safety_stock: 20, target_stok: 100, rata_rata_pemakaian_harian: 8 },
  { sku: 'SKU-005', nama: 'Label Barcode Thermal 100x150', kategori: 'Label & ATK', satuan: 'roll', lead_time_hari: 3, safety_stock: 25, target_stok: 120, rata_rata_pemakaian_harian: 10 },
  { sku: 'SKU-006', nama: 'Stiker Fragile Merah 7x10cm', kategori: 'Label & ATK', satuan: 'pack', lead_time_hari: 2, safety_stock: 20, target_stok: 100, rata_rata_pemakaian_harian: 12 },
  { sku: 'SKU-007', nama: 'Palet Plastik Heavy Duty 120x100', kategori: 'Logistik', satuan: 'unit', lead_time_hari: 7, safety_stock: 15, target_stok: 60, rata_rata_pemakaian_harian: 3 },
  { sku: 'SKU-008', nama: 'Sarung Tangan Kerja Katun', kategori: 'K3 & APD', satuan: 'pasang', lead_time_hari: 3, safety_stock: 30, target_stok: 150, rata_rata_pemakaian_harian: 10 },
  { sku: 'SKU-009', nama: 'Rompi Reflektif Keselamatan', kategori: 'K3 & APD', satuan: 'pcs', lead_time_hari: 5, safety_stock: 10, target_stok: 50, rata_rata_pemakaian_harian: 2 },
  { sku: 'SKU-010', nama: 'Sepatu Safety Steel Toe', kategori: 'K3 & APD', satuan: 'pasang', lead_time_hari: 7, safety_stock: 8, target_stok: 35, rata_rata_pemakaian_harian: 1 },
  { sku: 'SKU-011', nama: 'Helm Safety Kuning Standar K3', kategori: 'K3 & APD', satuan: 'pcs', lead_time_hari: 5, safety_stock: 10, target_stok: 40, rata_rata_pemakaian_harian: 1 },
  { sku: 'SKU-012', nama: 'Masker Debu N95 Box/20', kategori: 'K3 & APD', satuan: 'box', lead_time_hari: 4, safety_stock: 20, target_stok: 90, rata_rata_pemakaian_harian: 5 },
  { sku: 'SKU-013', nama: 'Spill Kit Cairan Kimia 20L', kategori: 'K3 & APD', satuan: 'set', lead_time_hari: 6, safety_stock: 4, target_stok: 15, rata_rata_pemakaian_harian: 1 },
  { sku: 'SKU-014', nama: 'Cairan Pembersih Lantai Gudang 5L', kategori: 'Kebersihan', satuan: 'jerigen', lead_time_hari: 3, safety_stock: 10, target_stok: 45, rata_rata_pemakaian_harian: 4 },
  { sku: 'SKU-015', nama: 'Kertas Surat Jalan NCR 3 Ply', kategori: 'Label & ATK', satuan: 'box', lead_time_hari: 4, safety_stock: 12, target_stok: 50, rata_rata_pemakaian_harian: 3 },
  { sku: 'SKU-016', nama: 'Tinta Ribbon Printer Barcode', kategori: 'Label & ATK', satuan: 'roll', lead_time_hari: 4, safety_stock: 15, target_stok: 60, rata_rata_pemakaian_harian: 4 },
  { sku: 'SKU-017', nama: 'Baterai Scanner Handheld AA', kategori: 'Operasional', satuan: 'pack', lead_time_hari: 2, safety_stock: 15, target_stok: 70, rata_rata_pemakaian_harian: 6 },
  { sku: 'SKU-018', nama: 'Tali Strapping Band PP 15mm', kategori: 'Kemasan', satuan: 'roll', lead_time_hari: 5, safety_stock: 10, target_stok: 45, rata_rata_pemakaian_harian: 3 },
  { sku: 'SKU-019', nama: 'Klip Besi Strapping 15mm', kategori: 'Kemasan', satuan: 'pack', lead_time_hari: 5, safety_stock: 12, target_stok: 55, rata_rata_pemakaian_harian: 4 },
  { sku: 'SKU-020', nama: 'Silica Gel Sachet 10g', kategori: 'Kemasan', satuan: 'pack', lead_time_hari: 4, safety_stock: 30, target_stok: 140, rata_rata_pemakaian_harian: 10 },
  { sku: 'SKU-021', nama: 'Suku Cadang Roda Troli 5 Inch', kategori: 'Logistik', satuan: 'pcs', lead_time_hari: 6, safety_stock: 12, target_stok: 48, rata_rata_pemakaian_harian: 2 },
  { sku: 'SKU-022', nama: 'Oli Hidrolik Forklift 10L', kategori: 'Logistik', satuan: 'galon', lead_time_hari: 5, safety_stock: 6, target_stok: 24, rata_rata_pemakaian_harian: 1 },
  { sku: 'SKU-023', nama: 'Segel Plastik Kontainer Bernomor', kategori: 'Logistik', satuan: 'pack', lead_time_hari: 3, safety_stock: 20, target_stok: 100, rata_rata_pemakaian_harian: 8 },
  { sku: 'SKU-024', nama: 'Kantong Plastik PE Tebal 60x100', kategori: 'Kemasan', satuan: 'pack', lead_time_hari: 3, safety_stock: 25, target_stok: 110, rata_rata_pemakaian_harian: 9 },
  { sku: 'SKU-025', nama: 'Ice Pack Gel Pendingin 500ml', kategori: 'Cold Chain', satuan: 'pcs', lead_time_hari: 4, safety_stock: 40, target_stok: 200, rata_rata_pemakaian_harian: 15 },
  { sku: 'SKU-026', nama: 'Styrofoam Box Chiller 30L', kategori: 'Cold Chain', satuan: 'pcs', lead_time_hari: 5, safety_stock: 20, target_stok: 90, rata_rata_pemakaian_harian: 7 },
  { sku: 'SKU-027', nama: 'Termometer Digital Log Suhu', kategori: 'Cold Chain', satuan: 'unit', lead_time_hari: 7, safety_stock: 5, target_stok: 20, rata_rata_pemakaian_harian: 1 },
  { sku: 'SKU-028', nama: 'Isi Ulang APAR Powder 6kg', kategori: 'K3 & APD', satuan: 'tabung', lead_time_hari: 5, safety_stock: 4, target_stok: 16, rata_rata_pemakaian_harian: 1 },
  // 2 Kasus Anomali Data untuk pengujian guardrail:
  { sku: 'SKU-029', nama: 'Karton Box Arsip Kecil 25x20x15', kategori: 'Kemasan', satuan: 'pcs', lead_time_hari: 4, safety_stock: 30, target_stok: 150, rata_rata_pemakaian_harian: 10 },
  { sku: 'SKU-030', nama: 'Pita Pembatas Area Karantina', kategori: 'K3 & APD', satuan: 'roll', lead_time_hari: null, safety_stock: 10, target_stok: 50, rata_rata_pemakaian_harian: 3 },
];

// Helper untuk membuat mutasi stok awal yang realistis
export const SEED_MOVEMENTS: StockMovement[] = [
  // SKU-001: masuk 220, keluar 105, penyesuaian -5 => stok tersedia = 110 (ROP = 150 -> perlu pesan 190!)
  { id: 'mov-001a', sku: 'SKU-001', jenis: 'masuk', jumlah: 220, waktu: '2026-12-01T08:30:00+07:00', catatan: 'GRN-2026-101' },
  { id: 'mov-001b', sku: 'SKU-001', jenis: 'keluar', jumlah: 105, waktu: '2026-12-05T14:20:00+07:00', catatan: 'Picking Outbound' },
  { id: 'mov-001c', sku: 'SKU-001', jenis: 'penyesuaian', jumlah: -5, waktu: '2026-12-06T17:00:00+07:00', catatan: 'Rusak basah di dock' },

  // SKU-002: ROP = 25*3 + 40 = 115. Stok = 80, PO berjalan = 0 -> perlu pesan 140
  { id: 'mov-002a', sku: 'SKU-002', jenis: 'masuk', jumlah: 200, waktu: '2026-12-01T09:00:00+07:00' },
  { id: 'mov-002b', sku: 'SKU-002', jenis: 'keluar', jumlah: 120, waktu: '2026-12-07T11:15:00+07:00' },

  // SKU-003: ROP = 6*4 + 15 = 39. Stok = 22, PO berjalan = 40 => posisi 62 > 39 (Aman karena PO berjalan)
  { id: 'mov-003a', sku: 'SKU-003', jenis: 'masuk', jumlah: 60, waktu: '2026-12-01T10:00:00+07:00' },
  { id: 'mov-003b', sku: 'SKU-003', jenis: 'keluar', jumlah: 38, waktu: '2026-12-06T16:00:00+07:00' },

  // SKU-004: ROP = 8*4 + 20 = 52. Stok = 75 (Aman)
  { id: 'mov-004a', sku: 'SKU-004', jenis: 'masuk', jumlah: 100, waktu: '2026-12-02T08:00:00+07:00' },
  { id: 'mov-004b', sku: 'SKU-004', jenis: 'keluar', jumlah: 25, waktu: '2026-12-07T09:00:00+07:00' },

  // SKU-005: ROP = 10*3 + 25 = 55. Stok = 48 -> perlu pesan 72
  { id: 'mov-005a', sku: 'SKU-005', jenis: 'masuk', jumlah: 110, waktu: '2026-12-01T11:00:00+07:00' },
  { id: 'mov-005b', sku: 'SKU-005', jenis: 'keluar', jumlah: 62, waktu: '2026-12-07T15:00:00+07:00' },

  // SKU-006..024: mayoritas aman, beberapa mendekati / di bawah ROP
  { id: 'mov-006', sku: 'SKU-006', jenis: 'masuk', jumlah: 85, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-007', sku: 'SKU-007', jenis: 'masuk', jumlah: 48, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-008', sku: 'SKU-008', jenis: 'masuk', jumlah: 125, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-009', sku: 'SKU-009', jenis: 'masuk', jumlah: 42, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-010', sku: 'SKU-010', jenis: 'masuk', jumlah: 28, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-011', sku: 'SKU-011', jenis: 'masuk', jumlah: 34, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-012a', sku: 'SKU-012', jenis: 'masuk', jumlah: 70, waktu: '2026-12-01T08:00:00+07:00' },
  { id: 'mov-012b', sku: 'SKU-012', jenis: 'keluar', jumlah: 35, waktu: '2026-12-06T10:00:00+07:00' }, // Stok 35 vs ROP 40 -> perlu pesan 55
  { id: 'mov-013', sku: 'SKU-013', jenis: 'masuk', jumlah: 12, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-014', sku: 'SKU-014', jenis: 'masuk', jumlah: 36, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-015', sku: 'SKU-015', jenis: 'masuk', jumlah: 40, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-016', sku: 'SKU-016', jenis: 'masuk', jumlah: 48, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-017', sku: 'SKU-017', jenis: 'masuk', jumlah: 55, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-018', sku: 'SKU-018', jenis: 'masuk', jumlah: 38, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-019', sku: 'SKU-019', jenis: 'masuk', jumlah: 46, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-020', sku: 'SKU-020', jenis: 'masuk', jumlah: 110, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-021', sku: 'SKU-021', jenis: 'masuk', jumlah: 36, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-022', sku: 'SKU-022', jenis: 'masuk', jumlah: 18, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-023', sku: 'SKU-023', jenis: 'masuk', jumlah: 82, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-024', sku: 'SKU-024', jenis: 'masuk', jumlah: 90, waktu: '2026-12-03T08:00:00+07:00' },

  // SKU-025: ROP = 15*4 + 40 = 100. Stok = 65 -> perlu pesan 135
  { id: 'mov-025a', sku: 'SKU-025', jenis: 'masuk', jumlah: 150, waktu: '2026-12-01T08:00:00+07:00' },
  { id: 'mov-025b', sku: 'SKU-025', jenis: 'keluar', jumlah: 85, waktu: '2026-12-07T14:00:00+07:00' },

  { id: 'mov-026', sku: 'SKU-026', jenis: 'masuk', jumlah: 72, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-027', sku: 'SKU-027', jenis: 'masuk', jumlah: 16, waktu: '2026-12-03T08:00:00+07:00' },
  { id: 'mov-028', sku: 'SKU-028', jenis: 'masuk', jumlah: 14, waktu: '2026-12-03T08:00:00+07:00' },

  // SKU-029: Anomali stok negatif (masuk 40, keluar 52 => -12)
  { id: 'mov-029a', sku: 'SKU-029', jenis: 'masuk', jumlah: 40, waktu: '2026-12-02T08:00:00+07:00' },
  { id: 'mov-029b', sku: 'SKU-029', jenis: 'keluar', jumlah: 52, waktu: '2026-12-07T16:30:00+07:00', catatan: 'Selisih input outbound' },

  // SKU-030: Anomali lead_time_hari = null
  { id: 'mov-030', sku: 'SKU-030', jenis: 'masuk', jumlah: 25, waktu: '2026-12-03T08:00:00+07:00' },
];

export const SEED_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'PO-2026-088',
    sku: 'SKU-003',
    jumlah: 40,
    status: 'berjalan',
    tanggal_perkiraan_tiba: '2026-12-10',
  },
  {
    id: 'PO-2026-085',
    sku: 'SKU-004',
    jumlah: 50,
    status: 'diterima',
    tanggal_perkiraan_tiba: '2026-12-02',
  },
];

export const SEED_REORDER_SUGGESTIONS: ReorderSuggestion[] = [
  {
    id: 'sug-001',
    sku: 'SKU-001',
    nama_produk: 'Karton Box Polos 40x30x30',
    satuan: 'pcs',
    stok_tersedia: 110,
    pesanan_berjalan: 0,
    titik_pemesanan_ulang: 150,
    target_stok: 300,
    jumlah_usulan: 190,
    alasan: 'Stok tersedia (110) + pesanan berjalan (0) <= titik pemesanan ulang (150).',
    status: 'menunggu',
    disetujui_oleh: null,
    dibuat_pada: '2026-12-08T08:00:00+07:00',
    diperbarui_pada: null,
  },
  {
    id: 'sug-002',
    sku: 'SKU-002',
    nama_produk: 'Lakban Bening 48mm x 90m',
    satuan: 'roll',
    stok_tersedia: 80,
    pesanan_berjalan: 0,
    titik_pemesanan_ulang: 115,
    target_stok: 220,
    jumlah_usulan: 140,
    alasan: 'Stok tersedia (80) + pesanan berjalan (0) <= titik pemesanan ulang (115).',
    status: 'menunggu',
    disetujui_oleh: null,
    dibuat_pada: '2026-12-08T08:00:00+07:00',
    diperbarui_pada: null,
  },
  {
    id: 'sug-005',
    sku: 'SKU-005',
    nama_produk: 'Label Barcode Thermal 100x150',
    satuan: 'roll',
    stok_tersedia: 48,
    pesanan_berjalan: 0,
    titik_pemesanan_ulang: 55,
    target_stok: 120,
    jumlah_usulan: 72,
    alasan: 'Stok tersedia (48) + pesanan berjalan (0) <= titik pemesanan ulang (55).',
    status: 'menunggu',
    disetujui_oleh: null,
    dibuat_pada: '2026-12-08T08:00:00+07:00',
    diperbarui_pada: null,
  },
];

export const SEED_AGENT_LOGS: AgentLog[] = [
  {
    id: 'log-init-1',
    agen: 'Pemantau Stok',
    input: 'Pemeriksaan terjadwal (APScheduler/Cron)',
    output: '30 SKU diperiksa: 3 draf usulan pemesanan aktif, 2 anomali data ditandai untuk diperiksa.',
    waktu: '2026-12-08T08:00:00+07:00',
    durasi_ms: 14,
  },
];

export interface DatabaseState {
  products: Product[];
  stock_movements: StockMovement[];
  purchase_orders: PurchaseOrder[];
  reorder_suggestions: ReorderSuggestion[];
  sop_chunks: SopChunk[];
  agent_logs: AgentLog[];
  last_scheduled_check: string | null;
}

export function createInitialDatabase(): DatabaseState {
  return {
    products: structuredClone(SEED_PRODUCTS),
    stock_movements: structuredClone(SEED_MOVEMENTS),
    purchase_orders: structuredClone(SEED_PURCHASE_ORDERS),
    reorder_suggestions: structuredClone(SEED_REORDER_SUGGESTIONS),
    sop_chunks: structuredClone(INITIAL_SOP_CHUNKS),
    agent_logs: structuredClone(SEED_AGENT_LOGS),
    last_scheduled_check: '2026-12-08T08:00:00+07:00',
  };
}
