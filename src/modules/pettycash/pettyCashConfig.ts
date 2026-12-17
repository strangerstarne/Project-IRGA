// Konfigurasi Terpusat: Palet Warna, Identitas Perusahaan, Unit Kas, Peran, dan Format
// PT Indoprima Gemilang — Sistem Kas Kecil (Petty Cash)

export const COMPANY_CONFIG = {
  name: 'PT Indoprima Gemilang',
  shortName: 'INDOPRIMA GEMILANG',
  appTitle: 'Sistem Kas Kecil (Petty Cash)',
  appSubtitle: 'General Affairs (GA) Operational & Corporate Finance Control',
  address: 'Jl. Gardu Induk PLN No. 5, Margomulyo, Tandes, Surabaya — Jawa Timur',
  defaultDate: '02/11/2026',
  defaultPassword: 'demo123',
  maxAttachmentSizeBytes: 2 * 1024 * 1024, // 2 MB
  storageKey: 'ipg_petty_cash_state_v1',
  colors: {
    primary: '#0F2942',       // Indoprima Corporate Deep Navy
    primaryHover: '#163A5F',  // Elevated Navy
    secondary: '#1D4ED8',     // Royal Operational Blue
    accent: '#0284C7',        // Sky Accent
    surface: '#FFFFFF',       // Clean White Card
    background: '#F8FAFC',    // Slate 50 Canvas
    border: '#E2E8F0',        // 1px Hairline Border
    textPrimary: '#0F172A',   // Slate 900
    textSecondary: '#475569', // Slate 600
    textMuted: '#64748B',     // Slate 500
    statusPositive: '#16A34A',// Nominal / Disetujui / Debit
    statusWarning: '#D97706', // Menunggu / Tertahan
    statusDanger: '#DC2626',  // Ditolak / Saldo Tidak Cukup / Kredit
    stage1Badge: '#2563EB',   // Tahap ① Dibuat (Admin GA)
    stage2Badge: '#D97706',   // Tahap ② Diperiksa (AM / M / GM)
    stage3Badge: '#059669',   // Tahap ③ Disahkan (Kasi Keu / Dir. Finance)
  },
} as const;

export type PlantUnit =
  | 'Plant Brake Lining'
  | 'Plant Casting'
  | 'Plant Wiring Harness'
  | 'Plant Rubber'
  | 'Plant Exedy Prima Indonesia (EPI)';

export const PLANT_UNITS: PlantUnit[] = [
  'Plant Brake Lining',
  'Plant Casting',
  'Plant Wiring Harness',
  'Plant Rubber',
  'Plant Exedy Prima Indonesia (EPI)',
];

export type UserLocationType = 'Plant' | 'Headquarter';

export type UserRoleType =
  | 'Admin Sistem'
  | 'Admin GA'
  | 'Staff GA'
  | 'AM'
  | 'M'
  | 'GM'
  | 'Kasi Keu'
  | 'Dir. Finance';

export type ApprovalStageSymbol = '①' | '②' | '③';

export interface TierConfigItem {
  id: string;
  urutan: number;
  jabatan: 'Admin GA' | 'AM' | 'M' | 'GM' | 'Kasi Keu' | 'Dir. Finance';
  label: string;
  tahap: ApprovalStageSymbol;
  tahapNama: 'Dibuat' | 'Diperiksa' | 'Disahkan';
  aktif: boolean;
}

export const DEFAULT_TIER_CONFIG: TierConfigItem[] = [
  {
    id: 'tier-admin-ga',
    urutan: 1,
    jabatan: 'Admin GA',
    label: 'Admin①',
    tahap: '①',
    tahapNama: 'Dibuat',
    aktif: true,
  },
  {
    id: 'tier-am',
    urutan: 2,
    jabatan: 'AM',
    label: 'AM',
    tahap: '②',
    tahapNama: 'Diperiksa',
    aktif: true,
  },
  {
    id: 'tier-m',
    urutan: 3,
    jabatan: 'M',
    label: 'M',
    tahap: '②',
    tahapNama: 'Diperiksa',
    aktif: true,
  },
  {
    id: 'tier-gm',
    urutan: 4,
    jabatan: 'GM',
    label: 'GM',
    tahap: '②',
    tahapNama: 'Diperiksa',
    aktif: true,
  },
  {
    id: 'tier-kasi-keu',
    urutan: 5,
    jabatan: 'Kasi Keu',
    label: 'Kasi Keu',
    tahap: '③',
    tahapNama: 'Disahkan',
    aktif: true,
  },
  {
    id: 'tier-dir-finance',
    urutan: 6,
    jabatan: 'Dir. Finance',
    label: 'Dir. Finance',
    tahap: '③',
    tahapNama: 'Disahkan',
    aktif: true,
  },
];

export const INITIAL_OPENING_BALANCES: Record<PlantUnit, number> = {
  'Plant Brake Lining': 5000000,
  'Plant Casting': 4000000,
  'Plant Wiring Harness': 3500000,
  'Plant Rubber': 3000000,
  'Plant Exedy Prima Indonesia (EPI)': 6000000,
};

// Format angka ke "Rp 1.000.000" (atau "-Rp 1.000.000" jika minus)
export function formatRupiah(amount: number, includePrefix = true): string {
  const isNegative = amount < 0;
  const absVal = Math.abs(Math.round(amount));
  const formatted = absVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!includePrefix) {
    return isNegative ? `-${formatted}` : formatted;
  }
  return isNegative ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

// Validasi dan konversi tanggal DD/MM/YYYY <-> YYYY-MM-DD
export function isValidDDMMYYYY(dateStr: string): boolean {
  return /^\d{2}\/\d{2}\/\d{4}$/.test(dateStr);
}

export function ddmmyyyyToISO(dateStr: string): string {
  if (!isValidDDMMYYYY(dateStr)) return '2026-11-02';
  const [dd, mm, yyyy] = dateStr.split('/');
  return `${yyyy}-${mm}-${dd}`;
}

export function isoToDDMMYYYY(isoStr: string): string {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return COMPANY_CONFIG.defaultDate;
  const [yyyy, mm, dd] = isoStr.split('-');
  return `${dd}/${mm}/${yyyy}`;
}

export function compareDDMMYYYY(a: string, b: string): number {
  const isoA = ddmmyyyyToISO(a);
  const isoB = ddmmyyyyToISO(b);
  return isoA.localeCompare(isoB);
}

export function getNextDayDDMMYYYY(dateStr: string): string {
  const iso = ddmmyyyyToISO(dateStr);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = dt.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function getPreviousDayDDMMYYYY(dateStr: string): string {
  const iso = ddmmyyyyToISO(dateStr);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = dt.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// Helper pemeriksaan hak akses berdasarkan aturan utama
export function isGAOperationalRole(role: UserRoleType): boolean {
  return role === 'Admin GA' || role === 'Staff GA';
}

export function isTopManajerialHQRole(role: UserRoleType): boolean {
  return (
    role === 'AM' ||
    role === 'M' ||
    role === 'GM' ||
    role === 'Kasi Keu' ||
    role === 'Dir. Finance'
  );
}

export function isAdminSistemRole(role: UserRoleType): boolean {
  return role === 'Admin Sistem';
}

export const ROLE_PERMISSIONS_SUMMARY: Record<
  UserRoleType,
  {
    canInputTransaction: boolean;
    canSaveDraft: boolean;
    canSubmitApprovalStage1: boolean;
    canReviseRejected: boolean;
    canDisburseFunds: boolean;
    canCreateReversal: boolean;
    canCloseDailyBook: boolean;
    canApproveRejectHQ: boolean;
    canManageSystem: boolean;
    badgeColor: string;
    description: string;
  }
> = {
  'Staff GA': {
    canInputTransaction: true,
    canSaveDraft: true,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: false,
    canManageSystem: false,
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-300',
    description: 'Buat KM/KK/KB, simpan Draft, lampirkan bukti, lihat laporan & cetak (Plant penugasan)',
  },
  'Admin GA': {
    canInputTransaction: true,
    canSaveDraft: true,
    canSubmitApprovalStage1: true,
    canReviseRejected: true,
    canDisburseFunds: true,
    canCreateReversal: true,
    canCloseDailyBook: true,
    canApproveRejectHQ: false,
    canManageSystem: false,
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Penuh di Plant penugasan: Input KM/KK/KB, Ajukan (TTD ①), Revisi Ditolak, Catat Dana Dikeluarkan, Pembalik, Tutup Buku',
  },
  AM: {
    canInputTransaction: false,
    canSaveDraft: false,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: true,
    canManageSystem: false,
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Pejabat HQ Tahap ② (Diperiksa): Hanya Setuju/Tolak berurutan & lihat laporan lintas 5 Plant',
  },
  M: {
    canInputTransaction: false,
    canSaveDraft: false,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: true,
    canManageSystem: false,
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Pejabat HQ Tahap ② (Diperiksa): Hanya Setuju/Tolak berurutan & lihat laporan lintas 5 Plant',
  },
  GM: {
    canInputTransaction: false,
    canSaveDraft: false,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: true,
    canManageSystem: false,
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Pejabat HQ Tahap ② (Diperiksa): Hanya Setuju/Tolak berurutan & lihat laporan lintas 5 Plant',
  },
  'Kasi Keu': {
    canInputTransaction: false,
    canSaveDraft: false,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: true,
    canManageSystem: false,
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Pejabat HQ Tahap ③ (Disahkan - AR-Keu): Hanya Setuju/Tolak berurutan & lihat laporan lintas 5 Plant',
  },
  'Dir. Finance': {
    canInputTransaction: false,
    canSaveDraft: false,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: true,
    canManageSystem: false,
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Pejabat HQ Tahap ③ (Disahkan - Final): Hanya Setuju/Tolak berurutan & lihat laporan lintas 5 Plant',
  },
  'Admin Sistem': {
    canInputTransaction: false,
    canSaveDraft: false,
    canSubmitApprovalStage1: false,
    canReviseRejected: false,
    canDisburseFunds: false,
    canCreateReversal: false,
    canCloseDailyBook: false,
    canApproveRejectHQ: false,
    canManageSystem: true,
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'Bagian GA Sistem: Kelola pengguna, peran, penugasan plant, Konfigurasi Jenjang & Reset Data Demo',
  },
};
