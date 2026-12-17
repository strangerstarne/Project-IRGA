// =============================================================================
// TIPE DATA & MODEL UTAMA — SISTEM KAS KECIL (PETTY CASH) PT INDOPRIMA GEMILANG
// =============================================================================

export type PlantUnitId =
  | 'BRAKE_LINING'
  | 'CASTING'
  | 'WIRING_HARNESS'
  | 'RUBBER'
  | 'EPI';

export type UserLocationType = 'Plant' | 'Headquarter';

export type PettyCashRole =
  | 'ADMIN_SISTEM'
  | 'ADMIN_GA'
  | 'STAFF_GA'
  | 'AM'
  | 'M'
  | 'GM'
  | 'KASI_KEU'
  | 'DIR_FINANCE';

export type TransactionType = 'KM' | 'KK' | 'KB';

export type KmSubType = 'PENGISIAN_KAS' | 'PELUNASAN_KASBON' | 'PEMBALIK';

export interface PlantUnitInfo {
  id: PlantUnitId;
  name: string;
  shortName: string;
  initialBalance02Nov: number;
}

export interface PettyCashUser {
  id: string;
  nama: string;
  username: string;
  password: string; // default: demo123
  peran: PettyCashRole;
  lokasi: UserLocationType;
  unit: PlantUnitId | 'ALL_PLANTS' | null; // null jika Headquarter, ALL_PLANTS khusus Admin Sistem
  aktif: boolean;
}

export interface JenjangStepConfig {
  urutan: number; // 1..5 untuk pejabat HQ (AM, M, GM, Kasi Keu, Dir. Finance)
  tahap: '② Diperiksa' | '③ Disahkan';
  jabatanKode: 'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE';
  jabatanLabel: string; // mis. "AM", "M", "GM", "Kasi Keu", "Dir. Finance"
  aktif: boolean;
}

export interface PettyCashApprovalRow {
  id: string;
  transaksi_id: string;
  urutan: number;
  tahap: '① Diajukan' | '② Diperiksa' | '③ Disahkan';
  jabatanKode: 'ADMIN_GA' | 'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE';
  jabatan: string;
  pejabat_id: string | null;
  pejabat_nama: string | null;
  keputusan: 'Menunggu' | 'Setuju' | 'Tolak';
  tanggal_persetujuan: string | null; // DD/MM/YYYY
  catatan: string;
}

export interface PettyCashTransaction {
  id: string;
  unit: PlantUnitId;
  jenis: TransactionType;
  km_sub_type?: KmSubType;
  no_bukti: string; // Unik per jenis/unit/tahun: KM-01, KK 01, KK 05, KB 01
  tanggal_transaksi: string; // DD/MM/YYYY
  waktu_dibuat: string; // DD/MM/YYYY HH:mm WIB (read-only)
  keterangan: string;
  nominal: number; // > 0 (untuk KB: nominal = rincian_uang + rincian_bon)
  dibuat_oleh_id: string;
  dibuat_oleh_nama: string;
  dibuat_oleh_peran: PettyCashRole;
  lampiran_nama: string | null;
  lampiran_size_bytes: number | null;
  lampiran_data_url: string | null;
  status: string; // 'Draft' | 'Menunggu AM' | ... | 'Disetujui' | 'Dana Dikeluarkan' | 'Ditolak' | 'Dicatat'
  alasan_tolak: string | null;
  ditolak_oleh: string | null;
  tanggal_dana_keluar: string | null; // DD/MM/YYYY
  // Khusus KB (Kasbon)
  peminjam?: string;
  tujuan_kasbon?: string;
  rincian_uang?: number;
  rincian_bon?: number;
  kasbon_lunas?: boolean;
  // Khusus KM Pelunasan Kasbon atau Transaksi Pembalik
  ref_kasbon_id?: string | null;
  ref_kasbon_no_bukti?: string | null;
  ref_reversal_of_id?: string | null;
  ref_reversal_of_no_bukti?: string | null;
  is_reversed?: boolean;
  tanggal_pengajuan_admin?: string | null; // DD/MM/YYYY (TTD ① Admin GA)
}

export interface DailyBalanceRecord {
  id: string; // `${unit}_${tanggal}`
  unit: PlantUnitId;
  tanggal: string; // DD/MM/YYYY
  saldo_awal: number;
  total_debit: number;
  total_kredit: number;
  saldo_akhir: number;
  status_saldo: 'Positif' | 'Minus';
  is_closed: boolean;
  closed_at: string | null;
  closed_by: string | null;
}

export interface PettyCashAuditLog {
  id: string;
  waktu: string; // DD/MM/YYYY HH:mm
  pelaku_nama: string;
  pelaku_peran: string;
  unit: PlantUnitId | 'HQ' | 'SISTEM';
  no_bukti: string;
  aksi: string;
  status_asal: string;
  status_tujuan: string;
  keterangan: string;
}

export interface PettyCashNotification {
  id: string;
  waktu: string;
  target_peran?: PettyCashRole;
  target_unit?: PlantUnitId;
  judul: string;
  pesan: string;
  no_bukti: string;
  sudah_dibaca: boolean;
}

export const PLANT_UNITS: PlantUnitInfo[] = [
  {
    id: 'BRAKE_LINING',
    name: 'Plant Brake Lining',
    shortName: 'Brake Lining',
    initialBalance02Nov: 5000000,
  },
  {
    id: 'CASTING',
    name: 'Plant Casting',
    shortName: 'Casting',
    initialBalance02Nov: 4000000,
  },
  {
    id: 'WIRING_HARNESS',
    name: 'Plant Wiring Harness',
    shortName: 'Wiring Harness',
    initialBalance02Nov: 3500000,
  },
  {
    id: 'RUBBER',
    name: 'Plant Rubber',
    shortName: 'Rubber',
    initialBalance02Nov: 3000000,
  },
  {
    id: 'EPI',
    name: 'Plant Exedy Prima Indonesia (EPI)',
    shortName: 'EPI',
    initialBalance02Nov: 6000000,
  },
];

export const ROLE_LABELS_PETTY_CASH: Record<PettyCashRole, string> = {
  ADMIN_SISTEM: 'Admin Sistem (GA)',
  ADMIN_GA: 'Admin GA',
  STAFF_GA: 'Staff GA',
  AM: 'Assistant Manager (AM)',
  M: 'Manager (M)',
  GM: 'General Manager (GM)',
  KASI_KEU: 'Kasi Keuangan (AR-Keu)',
  DIR_FINANCE: 'Direktur Finansial (Dir. Finance)',
};

export function isHqExecutiveRole(role: PettyCashRole): boolean {
  return (
    role === 'AM' ||
    role === 'M' ||
    role === 'GM' ||
    role === 'KASI_KEU' ||
    role === 'DIR_FINANCE'
  );
}

export function isGaPlantRole(role: PettyCashRole): boolean {
  return role === 'ADMIN_GA' || role === 'STAFF_GA';
}

export function formatRpPettyCash(amount: number): string {
  const isNeg = amount < 0;
  const absVal = Math.abs(Math.round(amount || 0));
  const formatted = absVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNeg ? '- ' : ''}Rp ${formatted}`;
}

export function isoToDdMmYyyy(isoDate: string): string {
  if (!isoDate) return '02/11/2026';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

export function ddMmYyyyToIso(ddMmYyyy: string): string {
  if (!ddMmYyyy) return '2026-11-02';
  if (/^\d{4}-\d{2}-\d{2}$/.test(ddMmYyyy)) return ddMmYyyy;
  const [d, m, y] = ddMmYyyy.split('/');
  if (!d || !m || !y) return '2026-11-02';
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

export function compareDdMmYyyy(a: string, b: string): number {
  return ddMmYyyyToIso(a).localeCompare(ddMmYyyyToIso(b));
}
