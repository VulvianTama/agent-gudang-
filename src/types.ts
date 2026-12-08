export type TabId = 'chat' | 'stock' | 'approvals';

export interface SopCitation {
  id: string;
  dokumen: string;
  bagian: string;
  versi: string;
  kutipan: string;
  skor: number;
}

export interface ChatResponse {
  agen: 'Asisten SOP' | 'Pemantau Stok';
  rute_alasan: string;
  jawaban: string;
  ditemukan?: boolean;
  eskalasi_supervisor?: boolean;
  sumber?: SopCitation[];
  data_ringkas?: {
    total_sku: number;
    aman: number;
    perlu_pesan: number;
    anomali: number;
  };
  durasi_ms: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  meta?: ChatResponse;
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

export interface StockSummary {
  total_sku: number;
  aman: number;
  perlu_pesan: number;
  anomali: number;
  menunggu_persetujuan: number;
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
  status: 'menunggu' | 'disetujui' | 'ditolak';
  disetujui_oleh: string | null;
  dibuat_pada: string;
  diperbarui_pada: string | null;
}

export interface AgentLog {
  id: string;
  agen: 'Router' | 'Asisten SOP' | 'Pemantau Stok';
  input: string;
  output: string;
  waktu: string;
  durasi_ms: number;
}

export interface SopChunk {
  id: string;
  dokumen: string;
  bagian: string;
  versi: string;
  teks: string;
}
