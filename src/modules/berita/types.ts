import { UserRole } from '../../types';

/**
 * Konstanta Tanggal Puncak Anniversary 50 Tahun PT Indoprima Gemilang.
 * Diisi tanggal target simulasi secara default agar hitung mundur hari langsung tampil di banner.
 * Bila dikosongkan (""), hitung mundur otomatis disembunyikan.
 */
export const ANNIVERSARY_DATE: string = '2026-12-15';

/**
 * Daftar role IRGA/Manajerial yang berhak melihat tombol dan mengakses halaman "Kelola Berita".
 * Memakai konstanta role yang sudah ada di aplikasi tanpa membuat role baru.
 */
export const NEWS_PUBLISHER_ROLES: UserRole[] = [
  'TOP_MANAGEMENT',
  'MANAJERIAL_IRGA_UP',
  'IR_LEGAL_STAFF',
  'STAF_GA',
  'ADMIN_GA',
];

export type BeritaCategory =
  | 'Semua'
  | 'Capaian Plant'
  | 'Target Produksi'
  | 'Staf Berprestasi'
  | 'Karyawan Berprestasi'
  | 'Anniversary 50 Tahun'
  | 'Kedisiplinan';

export const BERITA_CATEGORIES: BeritaCategory[] = [
  'Semua',
  'Capaian Plant',
  'Target Produksi',
  'Staf Berprestasi',
  'Karyawan Berprestasi',
  'Anniversary 50 Tahun',
  'Kedisiplinan',
];

export type PlantCode = 'Plant 1' | 'Plant 2' | 'Plant 5' | 'Plant 6' | 'EPI';

export const PLANT_LIST: PlantCode[] = [
  'Plant 1',
  'Plant 2',
  'Plant 5',
  'Plant 6',
  'EPI',
];

export interface PlantAchievementMetric {
  plant: PlantCode;
  periode: string;
  target: number;
  aktual: number;
  satuan: string;
  persenCapaian: number;
  persenKehadiran: number;
}

export interface AchievementAwardDetail {
  namaKaryawan: string;
  departemenAtauBagian: string;
  plant: PlantCode | 'Head Office Surabaya';
  periodePenghargaan: string;
  alasanTerpilih: string;
  sudahAdaPersetujuanPublikasi: boolean;
}

export interface BeritaItem {
  id: string;
  judul: string;
  kategori: Exclude<BeritaCategory, 'Semua'>;
  tanggal: string; // YYYY-MM-DD
  penerbit: string;
  ringkasan: string;
  isiLengkap: string[];
  disematkan: boolean; // pinned
  diarsipkan: boolean; // soft-archived (tidak dihapus permanen)
  gambarDataUrl?: string | null;
  awardDetail?: AchievementAwardDetail | null;
  isDemoData: boolean;
}
