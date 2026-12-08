import type {
  Product,
  ProductStockStatus,
  PurchaseOrder,
  StockMovement,
} from '../db/models.js';

/**
 * Menghitung stok tersedia secara deterministik oleh kode (bukan LLM):
 * Stok tersedia = total masuk - total keluar + penyesuaian
 */
export function calculateAvailableStock(
  sku: string,
  movements: StockMovement[]
): {
  total_masuk: number;
  total_keluar: number;
  total_penyesuaian: number;
  stok_tersedia: number;
} {
  let total_masuk = 0;
  let total_keluar = 0;
  let total_penyesuaian = 0;

  for (const m of movements) {
    if (m.sku !== sku) continue;
    if (m.jenis === 'masuk') {
      total_masuk += m.jumlah;
    } else if (m.jenis === 'keluar') {
      total_keluar += m.jumlah;
    } else if (m.jenis === 'penyesuaian') {
      total_penyesuaian += m.jumlah;
    }
  }

  const stok_tersedia = total_masuk - total_keluar + total_penyesuaian;
  return { total_masuk, total_keluar, total_penyesuaian, stok_tersedia };
}

/**
 * Menghitung total pesanan berjalan (Purchase Order berstatus 'berjalan').
 */
export function calculateInTransitOrders(
  sku: string,
  purchaseOrders: PurchaseOrder[]
): number {
  let total = 0;
  for (const po of purchaseOrders) {
    if (po.sku === sku && po.status === 'berjalan') {
      total += po.jumlah;
    }
  }
  return total;
}

/**
 * Menghitung Titik Pemesanan Ulang (Reorder Point):
 * ROP = rata-rata pemakaian harian * lead time + safety stock
 */
export function calculateReorderPoint(
  rataRataPemakaianHarian: number,
  leadTimeHari: number,
  safetyStock: number
): number {
  return Math.round(rataRataPemakaianHarian * leadTimeHari + safetyStock);
}

/**
 * Mengevaluasi status stok satu produk lengkap dengan deteksi anomali data.
 */
export function evaluateProductStock(
  product: Product,
  movements: StockMovement[],
  purchaseOrders: PurchaseOrder[]
): ProductStockStatus {
  const { total_masuk, total_keluar, total_penyesuaian, stok_tersedia } =
    calculateAvailableStock(product.sku, movements);
  const pesanan_berjalan = calculateInTransitOrders(product.sku, purchaseOrders);

  const alasan_anomali: string[] = [];

  if (stok_tersedia < 0) {
    alasan_anomali.push(
      `Stok tersedia negatif (${stok_tersedia} ${product.satuan})`
    );
  }
  if (product.lead_time_hari === null || product.lead_time_hari <= 0) {
    alasan_anomali.push('Lead time kosong atau <= 0 hari');
  }
  if (product.target_stok <= product.safety_stock) {
    alasan_anomali.push('Target stok harus lebih besar dari safety stock');
  }
  if (product.rata_rata_pemakaian_harian < 0) {
    alasan_anomali.push('Rata-rata pemakaian harian negatif');
  }

  const anomali = alasan_anomali.length > 0;

  const titik_pemesanan_ulang =
    product.lead_time_hari !== null && product.lead_time_hari > 0
      ? calculateReorderPoint(
          product.rata_rata_pemakaian_harian,
          product.lead_time_hari,
          product.safety_stock
        )
      : null;

  let perlu_reorder = false;
  let jumlah_usulan = 0;

  if (!anomali && titik_pemesanan_ulang !== null) {
    const posisiStok = stok_tersedia + pesanan_berjalan;
    if (posisiStok <= titik_pemesanan_ulang) {
      perlu_reorder = true;
      jumlah_usulan = Math.max(0, product.target_stok - posisiStok);
    }
  }

  const status_stok: ProductStockStatus['status_stok'] = anomali
    ? 'Anomali'
    : perlu_reorder
      ? 'Perlu Pesan'
      : 'Aman';

  return {
    sku: product.sku,
    nama: product.nama,
    kategori: product.kategori,
    satuan: product.satuan,
    total_masuk,
    total_keluar,
    total_penyesuaian,
    stok_tersedia,
    pesanan_berjalan,
    lead_time_hari: product.lead_time_hari,
    safety_stock: product.safety_stock,
    target_stok: product.target_stok,
    rata_rata_pemakaian_harian: product.rata_rata_pemakaian_harian,
    titik_pemesanan_ulang,
    perlu_reorder,
    jumlah_usulan,
    anomali,
    alasan_anomali,
    status_stok,
  };
}

/**
 * Mengevaluasi seluruh produk di gudang.
 */
export function evaluateAllProducts(
  products: Product[],
  movements: StockMovement[],
  purchaseOrders: PurchaseOrder[]
): ProductStockStatus[] {
  return products.map((p) => evaluateProductStock(p, movements, purchaseOrders));
}
