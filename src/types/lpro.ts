export type KategoriDokumenLegal = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type JenisMasaBerlaku = 'sekali' | 'berjangka' | 'periodik';

export type TingkatDampak = 'kritis' | 'tinggi' | 'sedang' | 'rendah';

export type StatusDokumenLegal =
  | 'aktif'
  | 'akan_berakhir'
  | 'dalam_proses_perpanjangan'
  | 'kedaluwarsa'
  | 'tidak_berlaku';

export type LProRole =
  | 'KARYAWAN'
  | 'STAFF_IRLEGAL'
  | 'ADMIN_IRLEGAL'
  | 'MANAJERIAL_IRGA'
  | 'TOP_MANAGEMENT'
  | 'STAFF_GA_OPERATIONAL'
  | 'STAFF_PAYROLL_PERSONNEL'
  | 'STAFF_INSURANCE_SERVICE';

export type LevelJabatan =
  | 'OPERATOR'
  | 'STAF'
  | 'SUPERVISOR'
  | 'MANAJER'
  | 'TOP';

export const LPRO_ROLE_LIST: LProRole[] = [
  'KARYAWAN',
  'STAFF_IRLEGAL',
  'ADMIN_IRLEGAL',
  'MANAJERIAL_IRGA',
  'TOP_MANAGEMENT',
  'STAFF_GA_OPERATIONAL',
  'STAFF_PAYROLL_PERSONNEL',
  'STAFF_INSURANCE_SERVICE',
];

export const ALL_EMPLOYEE_SELF_SERVICE_ROLES: LProRole[] = [
  'KARYAWAN',
  'STAFF_IRLEGAL',
  'ADMIN_IRLEGAL',
  'MANAJERIAL_IRGA',
  'TOP_MANAGEMENT',
  'STAFF_GA_OPERATIONAL',
  'STAFF_PAYROLL_PERSONNEL',
  'STAFF_INSURANCE_SERVICE',
];

export type LProPermissionKey =
  | 'kontrak_saya'
  | 'riwayat_kontrak'
  | 'payroll_personel_saya'
  | 'payroll_ringkasan'
  | 'slip_gaji_saya'
  | 'data_personel_saya'
  | 'kehadiran_cuti_saya'
  | 'dashboard_analisa'
  | 'dashboard_operasional'
  | 'notifikasi_tenggat'
  | 'inventory_dokumen'
  | 'pencarian_cepat'
  | 'upload_dokumen'
  | 'upload_perizinan'
  | 'kalender_early_warning'
  | 'matriks_implikasi'
  | 'pelaporan_berkala'
  | 'pelaporan_perusahaan'
  | 'manajemen_kontrak'
  | 'pengaturan_audit'
  | 'kelola_role'
  | 'hapus_arsip_dokumen';

export type LProActorRole =
  | 'IR_LEGAL_STAFF'
  | 'IRGA_MANAGERIAL'
  | 'TOP_MANAGEMENT';

export type LProActionType =
  | 'view'
  | 'create'
  | 'update'
  | 'archive'
  | 'restore'
  | 'acknowledge'
  | 'manage_role'
  | 'export';

const ALL_SELF_VIEW_ACTIONS: Partial<Record<LProRole, LProActionType[]>> = {
  KARYAWAN: ['view', 'export'],
  STAFF_IRLEGAL: ['view', 'export'],
  ADMIN_IRLEGAL: ['view', 'export'],
  MANAJERIAL_IRGA: ['view', 'export'],
  TOP_MANAGEMENT: ['view', 'export'],
  STAFF_GA_OPERATIONAL: ['view', 'export'],
  STAFF_PAYROLL_PERSONNEL: ['view', 'export'],
  STAFF_INSURANCE_SERVICE: ['view', 'export'],
};

export const PERMISSIONS: Record<LProPermissionKey, LProRole[]> = {
  // Grup Layanan Saya & Payroll & Personel (Semua Role melihat modul ini & HANYA datanya sendiri)
  kontrak_saya: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],
  riwayat_kontrak: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],
  payroll_personel_saya: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],
  payroll_ringkasan: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],
  slip_gaji_saya: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],
  data_personel_saya: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],
  kehadiran_cuti_saya: [...ALL_EMPLOYEE_SELF_SERVICE_ROLES],

  // Grup Analisa & Monitoring
  dashboard_analisa: [
    'STAFF_IRLEGAL',
    'ADMIN_IRLEGAL',
    'MANAJERIAL_IRGA',
    'TOP_MANAGEMENT',
  ],
  dashboard_operasional: [
    'STAFF_IRLEGAL',
    'ADMIN_IRLEGAL',
    'MANAJERIAL_IRGA',
    'TOP_MANAGEMENT',
  ],
  notifikasi_tenggat: [
    'STAFF_IRLEGAL',
    'ADMIN_IRLEGAL',
    'MANAJERIAL_IRGA',
    'TOP_MANAGEMENT',
  ],

  // Grup Operasional IR & Legal (Khusus STAFF_IRLEGAL & ADMIN_IRLEGAL — izin identik)
  inventory_dokumen: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  pencarian_cepat: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  upload_dokumen: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  upload_perizinan: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  kalender_early_warning: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  matriks_implikasi: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  pelaporan_berkala: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  pelaporan_perusahaan: [
    'STAFF_IRLEGAL',
    'ADMIN_IRLEGAL',
    'MANAJERIAL_IRGA',
    'TOP_MANAGEMENT',
  ],
  manajemen_kontrak: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL', 'MANAJERIAL_IRGA'],

  // Grup Administrasi (STAFF_IRLEGAL & ADMIN_IRLEGAL — izin identik sesuai spesifikasi L-PRO)
  pengaturan_audit: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  kelola_role: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
  hapus_arsip_dokumen: ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL'],
};

export const ROLE_ALLOWED_ACTIONS: Record<
  LProPermissionKey,
  Partial<Record<LProRole, LProActionType[]>>
> = {
  kontrak_saya: { ...ALL_SELF_VIEW_ACTIONS },
  riwayat_kontrak: { ...ALL_SELF_VIEW_ACTIONS },
  payroll_personel_saya: { ...ALL_SELF_VIEW_ACTIONS },
  payroll_ringkasan: { ...ALL_SELF_VIEW_ACTIONS },
  slip_gaji_saya: { ...ALL_SELF_VIEW_ACTIONS },
  data_personel_saya: { ...ALL_SELF_VIEW_ACTIONS },
  kehadiran_cuti_saya: { ...ALL_SELF_VIEW_ACTIONS },
  dashboard_analisa: {
    STAFF_IRLEGAL: ['view', 'export'],
    ADMIN_IRLEGAL: ['view', 'export'],
    MANAJERIAL_IRGA: ['view', 'export'],
    TOP_MANAGEMENT: ['view', 'export'],
  },
  dashboard_operasional: {
    STAFF_IRLEGAL: ['view'],
    ADMIN_IRLEGAL: ['view'],
    MANAJERIAL_IRGA: ['view'],
    TOP_MANAGEMENT: ['view'],
  },
  notifikasi_tenggat: {
    STAFF_IRLEGAL: ['view', 'acknowledge'],
    ADMIN_IRLEGAL: ['view', 'acknowledge'],
    MANAJERIAL_IRGA: ['view', 'acknowledge'],
    TOP_MANAGEMENT: ['view', 'acknowledge'],
  },
  inventory_dokumen: {
    STAFF_IRLEGAL: ['view', 'create', 'update', 'archive', 'restore'],
    ADMIN_IRLEGAL: ['view', 'create', 'update', 'archive', 'restore'],
  },
  pencarian_cepat: {
    STAFF_IRLEGAL: ['view'],
    ADMIN_IRLEGAL: ['view'],
  },
  upload_dokumen: {
    STAFF_IRLEGAL: ['view', 'create', 'update'],
    ADMIN_IRLEGAL: ['view', 'create', 'update'],
  },
  upload_perizinan: {
    STAFF_IRLEGAL: ['view', 'create', 'update'],
    ADMIN_IRLEGAL: ['view', 'create', 'update'],
  },
  kalender_early_warning: {
    STAFF_IRLEGAL: ['view'],
    ADMIN_IRLEGAL: ['view'],
  },
  matriks_implikasi: {
    STAFF_IRLEGAL: ['view', 'update'],
    ADMIN_IRLEGAL: ['view', 'update'],
  },
  pelaporan_berkala: {
    STAFF_IRLEGAL: ['view', 'update'],
    ADMIN_IRLEGAL: ['view', 'update'],
  },
  pelaporan_perusahaan: {
    STAFF_IRLEGAL: ['view', 'create', 'update', 'export'],
    ADMIN_IRLEGAL: ['view', 'create', 'update', 'export'],
    MANAJERIAL_IRGA: ['view', 'create', 'update', 'export'],
    TOP_MANAGEMENT: ['view', 'export'],
  },
  manajemen_kontrak: {
    STAFF_IRLEGAL: ['view', 'create', 'update'],
    ADMIN_IRLEGAL: ['view', 'create', 'update'],
    MANAJERIAL_IRGA: ['view'],
  },
  pengaturan_audit: {
    STAFF_IRLEGAL: ['view', 'update', 'manage_role'],
    ADMIN_IRLEGAL: ['view', 'update', 'manage_role'],
  },
  kelola_role: {
    STAFF_IRLEGAL: ['view', 'manage_role'],
    ADMIN_IRLEGAL: ['view', 'manage_role'],
  },
  hapus_arsip_dokumen: {
    STAFF_IRLEGAL: ['view', 'archive', 'restore'],
    ADMIN_IRLEGAL: ['view', 'archive', 'restore'],
  },
};

export function hasLProPermission(
  role: LProRole | undefined | null,
  permissionKey: LProPermissionKey
): boolean {
  if (!role) return false;
  const allowedRoles = PERMISSIONS[permissionKey];
  if (!allowedRoles) return false;
  return allowedRoles.includes(role);
}

export function hasLProAction(
  role: LProRole | undefined | null,
  permissionKey: LProPermissionKey,
  action: LProActionType
): boolean {
  if (!role) return false;
  if (!hasLProPermission(role, permissionKey)) return false;
  const roleActions = ROLE_ALLOWED_ACTIONS[permissionKey]?.[role];
  if (!roleActions) return false;
  return roleActions.includes(action);
}

export type PayrollPersonelPageId =
  | 'ringkasan'
  | 'slip-gaji-saya'
  | 'data-personel-saya'
  | 'kehadiran-cuti';

export const LPRO_ROLE_LABELS: Record<LProRole, string> = {
  KARYAWAN: 'Karyawan',
  MANAJERIAL_IRGA: 'Manajerial IRGA',
  TOP_MANAGEMENT: 'Top Management',
  STAFF_IRLEGAL: 'Staf IR-Legal',
  ADMIN_IRLEGAL: 'Admin IR-Legal',
  STAFF_GA_OPERATIONAL: 'Staf GA Operational',
  STAFF_PAYROLL_PERSONNEL: 'Staf Payroll & Personnel',
  STAFF_INSURANCE_SERVICE: 'Staf Insurance & Service',
};

export type AuditAksiLPro =
  | 'AKSES_DITOLAK'
  | 'BUKA_DOKUMEN'
  | 'BUKA_KONTRAK'
  | 'UBAH_DATA'
  | 'TAMBAH_DATA'
  | 'ARSIP_DOKUMEN';

export type AuditEntitasLPro =
  | 'SLIP_GAJI'
  | 'DOKUMEN_LEGAL'
  | 'KONTRAK_KARYAWAN'
  | 'PENGGUNA'
  | 'KONFIGURASI';

export interface AuditLogLProItem {
  id: string;
  waktu: string;
  nik_pengguna: string;
  nama_pengguna: string;
  role_pengguna: LProRole;
  aksi: AuditAksiLPro;
  entitas: AuditEntitasLPro;
  id_entitas: string;
  ringkasan_perubahan: string;
}

export type LProMenuId =
  | 'Kontrak Saya'
  | 'Riwayat Kontrak'
  | 'Ringkasan Payroll & Personel'
  | 'Slip Gaji Saya'
  | 'Data Personel Saya'
  | 'Kehadiran & Cuti'
  | 'Laporan Eksekutif'
  | 'Dashboard L-PRO'
  | 'Notifikasi Tenggat'
  | 'Inventory Dokumen'
  | 'Perjanjian'
  | 'Industrial Relation'
  | 'Asset Management'
  | 'Kalender dan Early Warning'
  | 'Matriks Implikasi Hukum'
  | 'Pelaporan Perusahaan'
  | 'Kewajiban Pelaporan Berkala'
  | 'Manajemen Kontrak'
  | 'Pengaturan dan Audit';

export function getInitialMenuForRole(role: LProRole): LProMenuId {
  switch (role) {
    case 'MANAJERIAL_IRGA':
    case 'TOP_MANAGEMENT':
      return 'Laporan Eksekutif';
    case 'STAFF_IRLEGAL':
    case 'ADMIN_IRLEGAL':
    case 'KARYAWAN':
    case 'STAFF_GA_OPERATIONAL':
    case 'STAFF_PAYROLL_PERSONNEL':
    case 'STAFF_INSURANCE_SERVICE':
    default:
      return 'Dashboard L-PRO';
  }
}

export type TahapAlarm =
  | 'Info'
  | 'Waspada'
  | 'Siaga'
  | 'Kritis'
  | 'Darurat'
  | 'Kedaluwarsa';

export interface AmbangTahapAlarm {
  Info: number;
  Waspada: number;
  Siaga: number;
  Kritis: number;
  Darurat: number;
  Kedaluwarsa: number;
  ambangAkanExpired?: number;
}

export interface HasilTahapAlarm {
  tahap: TahapAlarm | null;
  sisaHari: number | null;
  tanggalDaluwarsaISO: string | null;
  labelH: string | null;
  prosesPerpanjanganBelumDimulai: boolean;
  penerimaTahap: LProRole[];
  penerimaPerpanjangan: LProRole[];
  semuaPenerima: LProRole[];
}

export interface RiwayatVersiPerizinan {
  versi: string;
  nomor_izin: string;
  tanggal_terbit: string;
  tanggal_kedaluwarsa: string | null;
  diunggah_oleh: string;
  waktu_unggah: string;
  nama_file?: string;
  status_versi: 'Aktif' | 'Digantikan';
}

export interface DokumenLegal {
  kode?: string;
  kategori: KategoriDokumenLegal;
  no_urut: number;
  nama_dokumen: string;
  nomor_dokumen: string;
  penerbit: string;
  plant_lokasi: string;
  pic: string;
  hal_diverifikasi: string;
  tanggal_terbit: string;
  tanggal_daluwarsa: string | null;
  jenis_masa_berlaku: JenisMasaBerlaku;
  lead_time_perpanjangan_hari: number;
  dasar_hukum: string;
  implikasi_hukum: string;
  tingkat_dampak: TingkatDampak;
  dokumen_induk: string | null;
  status: StatusDokumenLegal;
  lampiran?: string;
  uraian_ai?: string;
  diarsipkan?: boolean;
  alasan_arsip?: string | null;
  waktu_arsip?: string | null;
  diarsipkan_oleh?: string | null;
  riwayat_versi?: RiwayatVersiPerizinan[];
}

export interface SanitizedDokumenLegal {
  kode: string;
  nama_dokumen: string;
  kategori: KategoriDokumenLegal;
  tanggal_daluwarsa: string | null;
  status: StatusDokumenLegal;
  tingkat_dampak: TingkatDampak;
  plant: string;
}

export type JenisKontrakKaryawan = 'PKWT' | 'PKWTT' | 'Addendum';

export type StatusKontrakKaryawan =
  | 'Aktif'
  | 'Akan Berakhir'
  | 'Dalam Proses Perpanjangan'
  | 'Berakhir';

export interface DemoEmployeeUser {
  id: string;
  nik: string;
  nama: string;
  role: LProRole;
  level_jabatan: LevelJabatan;
  jabatan: string;
  departemen: string;
  plant: string;
  status_kerja: string;
  tanggal_masuk: string;
  defaultRole: LProRole;
}

export type StatusSlipGaji = 'Terbit' | 'Terverifikasi' | 'Dibayarkan' | 'Draf';

export interface SlipGaji {
  id: string;
  nik: string;
  periode: string; // e.g. '2026-10', '2026-09', '2026-08'
  periode_label: string;
  gaji_pokok: number;
  tunjangan: number;
  lembur: number;
  potongan_bpjs: number;
  potongan_pph21: number;
  take_home_pay: number;
  status: StatusSlipGaji;
  tanggal_terbit: string;
  label_demo?: 'DATA DEMO';
}

export interface PublishNotificationPayload {
  modul: string;
  ke_nik: string;
  judul: string;
  isi: string;
  tautan: string;
}

export interface SharedPersonalNotification extends PublishNotificationPayload {
  id: string;
  waktu: string;
  sudah_dibaca: boolean;
}

export interface PayrollPersonelRegistryItem {
  id: PayrollPersonelPageId;
  lproMenuId: LProMenuId;
  label: string;
  group: 'PAYROLL & PERSONEL';
  modulId: 'payroll_personel_saya';
  permissionKey: LProPermissionKey;
  description: string;
}

export const PAYROLL_PERSONEL_MENU_REGISTRY: PayrollPersonelRegistryItem[] = [
  {
    id: 'ringkasan',
    lproMenuId: 'Ringkasan Payroll & Personel',
    label: 'Ringkasan',
    group: 'PAYROLL & PERSONEL',
    modulId: 'payroll_personel_saya',
    permissionKey: 'payroll_ringkasan',
    description:
      'Kartu slip gaji terbaru, ringkasan data personel singkat, dan tautan ke kontrak kerja di Layanan Saya.',
  },
  {
    id: 'slip-gaji-saya',
    lproMenuId: 'Slip Gaji Saya',
    label: 'Slip Gaji Saya',
    group: 'PAYROLL & PERSONEL',
    modulId: 'payroll_personel_saya',
    permissionKey: 'slip_gaji_saya',
    description:
      'Daftar slip gaji pribadi per periode (terbaru di atas), rincian penghasilan, potongan, take home pay, dan unduh PDF.',
  },
  {
    id: 'data-personel-saya',
    lproMenuId: 'Data Personel Saya',
    label: 'Data Personel Saya',
    group: 'PAYROLL & PERSONEL',
    modulId: 'payroll_personel_saya',
    permissionKey: 'data_personel_saya',
    description:
      'Informasi profil kepegawaian read-only (NIK, nama, jabatan, level jabatan, departemen, plant, status kerja, tanggal masuk).',
  },
  {
    id: 'kehadiran-cuti',
    lproMenuId: 'Kehadiran & Cuti',
    label: 'Kehadiran & Cuti',
    group: 'PAYROLL & PERSONEL',
    modulId: 'payroll_personel_saya',
    permissionKey: 'kehadiran_cuti_saya',
    description: 'Rekap kehadiran dan pengajuan cuti mandiri karyawan (Segera hadir).',
  },
];

export interface KontrakKaryawan {
  id: string;
  user_id: string;
  nik: string;
  nama_karyawan: string;
  judul_kontrak: string;
  jabatan: string;
  level_jabatan: LevelJabatan;
  departemen: string;
  plant_lokasi: string;
  jenis_kontrak: JenisKontrakKaryawan;
  nomor_kontrak: string;
  periode_ke: number | null;
  tanggal_mulai: string;
  tanggal_berakhir: string | null;
  status: StatusKontrakKaryawan;
  ringkasan_klausul: string;
}

export interface AuditLogEntry {
  user: string;
  aksi: string;
  objek: string;
  waktu: string;
}

export type StatusPelaporanBerkala =
  | 'Sudah Dilaporkan'
  | 'Menunggu Pelaporan'
  | 'Mendekati Batas Waktu'
  | 'Terlambat';

export interface KewajibanPelaporanBerkalaItem {
  id: string;
  nama_kewajiban: string;
  kategori: KategoriDokumenLegal;
  nomor_dokumen_acuan: string;
  instansi_tujuan: string;
  plant_lokasi: string;
  pic: string;
  frekuensi_jadwal: string;
  periode_berjalan: string;
  batas_waktu: string;
  tanggal_lapor_terakhir: string;
  status_pelaporan: StatusPelaporanBerkala;
  keterangan: string;
}

