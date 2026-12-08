export type MovementType = 'masuk' | 'keluar' | 'penyesuaian';
export type PurchaseOrderStatus = 'berjalan' | 'diterima' | 'dibatalkan';
export type ReorderStatus = 'menunggu' | 'disetujui' | 'ditolak';
export type AgentName = 'Router' | 'Asisten SOP' | 'Pemantau Stok';

export interface Product {
  sku: string;
  nama: string;
  kategori: string;
  satuan: string;
  lead_time_hari: number | null;
  safety_stock: number;
  target_stok: number;
  rata_rata_pemakaian_harian: number;
}

export interface StockMovement {
  id: string;
  sku: string;
  jenis: MovementType;
  jumlah: number;
  waktu: string;
  catatan?: string;
}

export interface PurchaseOrder {
  id: string;
  sku: string;
  jumlah: number;
  status: PurchaseOrderStatus;
  tanggal_perkiraan_tiba: string;
}

export interface ReorderSuggestion {
  id: string;
  sku: string;
  nama_produk: string;
  satuan: string;
  stok_tersedia: number;
  pesanan_berjalan: number;
  titik_pemesanan_ulang: number;
  target_stok: number;
  jumlah_usulan: number;
  alasan: string;
  status: ReorderStatus;
  disetujui_oleh: string | null;
  dibuat_pada: string;
  diperbarui_pada: string | null;
}

export interface SopChunk {
  id: string;
  dokumen: string;
  bagian: string;
  versi: string;
  teks: string;
  embedding: Record<string, number>;
}

export interface AgentLog {
  id: string;
  agen: AgentName;
  input: string;
  output: string;
  waktu: string;
  durasi_ms: number;
  metadata?: Record<string, unknown>;
}

export interface ProductStockStatus {
  sku: string;
  nama: string;
  kategori: string;
  satuan: string;
  total_masuk: number;
  total_keluar: number;
  total_penyesuaian: number;
  stok_tersedia: number;
  pesanan_berjalan: number;
  lead_time_hari: number | null;
  safety_stock: number;
  target_stok: number;
  rata_rata_pemakaian_harian: number;
  titik_pemesanan_ulang: number | null;
  perlu_reorder: boolean;
  jumlah_usulan: number;
  anomali: boolean;
  alasan_anomali: string[];
  status_stok: 'Aman' | 'Perlu Pesan' | 'Anomali';
}
