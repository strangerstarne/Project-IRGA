import {
  COMPANY_CONFIG,
  DEFAULT_TIER_CONFIG,
  INITIAL_OPENING_BALANCES,
  PLANT_UNITS,
  PlantUnit,
  TierConfigItem,
  UserLocationType,
  UserRoleType,
  ApprovalStageSymbol,
  compareDDMMYYYY,
  getPreviousDayDDMMYYYY,
} from './pettyCashConfig';

export interface PettyCashUser {
  id: string;
  nama: string;
  username: string;
  password: string;
  peran: UserRoleType;
  lokasi: UserLocationType;
  unit?: PlantUnit; // Wajib untuk Admin GA & Staff GA; undefined untuk HQ & Admin Sistem (Semua plant)
  aktif: boolean;
}

export type TransactionType = 'KM' | 'KK' | 'KB';

export type TransactionSubType =
  | 'Reguler'
  | 'Pelunasan Kasbon'
  | 'Transaksi Pembalik';

export type TransactionStatus =
  | 'Draft'
  | string // Dinamis "Menunggu <Jabatan>" berdasarkan Konfigurasi Jenjang
  | 'Disetujui'
  | 'Dana Dikeluarkan'
  | 'Ditolak'
  | 'Dicatat'; // Untuk KM / Pembalik yang langsung tercatat di buku kas

export type ApprovalDecision = 'Menunggu' | 'Setuju' | 'Tolak';

export interface ApprovalRecord {
  id: string;
  transaksi_id: string;
  urutan: number;
  tahap: ApprovalStageSymbol;
  jabatan: 'Admin GA' | 'AM' | 'M' | 'GM' | 'Kasi Keu' | 'Dir. Finance';
  pejabat_id?: string;
  pejabat_nama?: string;
  keputusan: ApprovalDecision;
  tanggal_persetujuan: string; // DD/MM/YYYY atau '' jika belum
  catatan?: string;
}

export interface AttachmentMetadata {
  nama_file: string;
  ukuran_bytes: number;
  tipe_mime: string;
  data_url?: string;
}

export interface PettyCashTransaction {
  id: string;
  unit: PlantUnit;
  jenis: TransactionType;
  sub_jenis: TransactionSubType;
  no_bukti: string; // KM-01, KK 01, KB 01, PB-01
  tanggal_transaksi: string; // DD/MM/YYYY (manual, default hari ini)
  waktu_dibuat: string; // Otomatis, read-only (DD/MM/YYYY HH:mm:ss WIB)
  keterangan: string; // Wajib
  nominal: number; // > 0
  // Khusus KB (Kasbon)
  peminjam?: string;
  tujuan?: string;
  rincian_uang?: number;
  rincian_bon?: number;
  kasbon_lunas?: boolean;
  tanggal_lunas?: string;
  ref_pelunasan_id?: string;
  // Khusus Pelunasan Kasbon (KM)
  ref_kasbon?: string; // no_bukti KB asal
  ref_kasbon_id?: string;
  // Khusus Transaksi Pembalik
  is_pembalik?: boolean;
  arah_pembalik?: 'DEBIT' | 'KREDIT'; // Mengoreksi KK/KB (DEBIT) atau KM (KREDIT)
  ref_transaksi_asal_id?: string;
  ref_no_bukti_asal?: string;
  // Pembuat & Lampiran
  dibuat_oleh_id: string;
  dibuat_oleh_nama: string;
  dibuat_oleh_peran: UserRoleType;
  lampiran?: AttachmentMetadata;
  // Status & Persetujuan
  status: TransactionStatus;
  alasan_tolak?: string;
  ditolak_oleh?: string;
  tanggal_dana_keluar?: string; // DD/MM/YYYY saat Dana Dikeluarkan
}

export interface DailyClosingRecord {
  id: string;
  unit: PlantUnit;
  tanggal: string; // DD/MM/YYYY
  saldo_awal: number;
  total_debit: number;
  total_kredit: number;
  saldo_akhir: number;
  status_saldo: 'Positif' | 'Minus';
  ditutup_oleh: string;
  waktu_ditutup: string;
  otomatis: boolean;
}

export interface AuditLogEntry {
  id: string;
  waktu: string; // DD/MM/YYYY HH:mm:ss
  pengguna_id: string;
  pengguna_nama: string;
  pengguna_peran: UserRoleType;
  unit: PlantUnit | 'Headquarter' | 'Semua Plant';
  no_bukti?: string;
  aksi: string;
  status_asal: string;
  status_tujuan: string;
  detail: string;
}

export interface AppNotification {
  id: string;
  waktu: string;
  target_peran?: UserRoleType;
  target_unit?: PlantUnit;
  target_user_id?: string;
  judul: string;
  pesan: string;
  no_bukti?: string;
  transaksi_id?: string;
  dibaca: boolean;
  tipe: 'giliran_persetujuan' | 'ditolak' | 'disetujui' | 'sistem';
}

export interface PettyCashState {
  currentSystemDate: string; // Default '02/11/2026'
  users: PettyCashUser[];
  tierConfig: TierConfigItem[];
  openingBalances: Record<PlantUnit, number>; // Saldo awal pada 02/11/2026
  transactions: PettyCashTransaction[];
  approvals: ApprovalRecord[];
  dailyClosings: DailyClosingRecord[];
  auditLogs: AuditLogEntry[];
  notifications: AppNotification[];
}

// ============================================================================
// 1. SEED PENGGUNA (Sesuai Bagian 9 Prompt)
// ============================================================================
export const SEED_USERS: PettyCashUser[] = [
  {
    id: 'usr-rina',
    nama: 'Rina Wulandari',
    username: 'rina.wulandari',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Admin Sistem',
    lokasi: 'Plant',
    unit: undefined, // Mengelola semua plant (Bagian GA)
    aktif: true,
  },
  // Plant Brake Lining
  {
    id: 'usr-dedi',
    nama: 'Dedi Pratama',
    username: 'dedi.pratama',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Admin GA',
    lokasi: 'Plant',
    unit: 'Plant Brake Lining',
    aktif: true,
  },
  {
    id: 'usr-siti',
    nama: 'Siti Aminah',
    username: 'siti.aminah',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Staff GA',
    lokasi: 'Plant',
    unit: 'Plant Brake Lining',
    aktif: true,
  },
  // Plant Casting
  {
    id: 'usr-agus',
    nama: 'Agus Salim',
    username: 'agus.salim',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Admin GA',
    lokasi: 'Plant',
    unit: 'Plant Casting',
    aktif: true,
  },
  {
    id: 'usr-rudi',
    nama: 'Rudi Hartono',
    username: 'rudi.hartono',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Staff GA',
    lokasi: 'Plant',
    unit: 'Plant Casting',
    aktif: true,
  },
  // Plant Wiring Harness
  {
    id: 'usr-wahyu',
    nama: 'Wahyu Hidayat',
    username: 'wahyu.hidayat',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Admin GA',
    lokasi: 'Plant',
    unit: 'Plant Wiring Harness',
    aktif: true,
  },
  {
    id: 'usr-dewi',
    nama: 'Dewi Lestari',
    username: 'dewi.lestari',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Staff GA',
    lokasi: 'Plant',
    unit: 'Plant Wiring Harness',
    aktif: true,
  },
  // Plant Rubber
  {
    id: 'usr-lina',
    nama: 'Lina Marlina',
    username: 'lina.marlina',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Admin GA',
    lokasi: 'Plant',
    unit: 'Plant Rubber',
    aktif: true,
  },
  {
    id: 'usr-eko',
    nama: 'Eko Prasetyo',
    username: 'eko.prasetyo',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Staff GA',
    lokasi: 'Plant',
    unit: 'Plant Rubber',
    aktif: true,
  },
  // Plant EPI
  {
    id: 'usr-bayu',
    nama: 'Bayu Setiawan',
    username: 'bayu.setiawan',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Admin GA',
    lokasi: 'Plant',
    unit: 'Plant Exedy Prima Indonesia (EPI)',
    aktif: true,
  },
  {
    id: 'usr-nanda',
    nama: 'Nanda Putri',
    username: 'nanda.putri',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Staff GA',
    lokasi: 'Plant',
    unit: 'Plant Exedy Prima Indonesia (EPI)',
    aktif: true,
  },
  // Pejabat Top Manajerial di Headquarter
  {
    id: 'usr-budi',
    nama: 'Budi Santoso',
    username: 'budi.santoso',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'AM',
    lokasi: 'Headquarter',
    aktif: true,
  },
  {
    id: 'usr-hendra',
    nama: 'Hendra Wijaya',
    username: 'hendra.wijaya',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'M',
    lokasi: 'Headquarter',
    aktif: true,
  },
  {
    id: 'usr-ratna',
    nama: 'Ratna Dewi',
    username: 'ratna.dewi',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'GM',
    lokasi: 'Headquarter',
    aktif: true,
  },
  {
    id: 'usr-yusuf',
    nama: 'Yusuf Maulana',
    username: 'yusuf.maulana',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Kasi Keu',
    lokasi: 'Headquarter',
    aktif: true,
  },
  {
    id: 'usr-anton',
    nama: 'Anton Gunawan',
    username: 'anton.gunawan',
    password: COMPANY_CONFIG.defaultPassword,
    peran: 'Dir. Finance',
    lokasi: 'Headquarter',
    aktif: true,
  },
];

// Helper membuat baris persetujuan untuk 1 transaksi KK/KB
function buildApprovalRows(
  transaksiId: string,
  adminName: string,
  adminId: string,
  decisions: Partial<
    Record<
      'Admin GA' | 'AM' | 'M' | 'GM' | 'Kasi Keu' | 'Dir. Finance',
      {
        keputusan: ApprovalDecision;
        tanggal: string;
        catatan?: string;
      }
    >
  >
): ApprovalRecord[] {
  const officialMap: Record<
    'Admin GA' | 'AM' | 'M' | 'GM' | 'Kasi Keu' | 'Dir. Finance',
    { id: string; nama: string; tahap: ApprovalStageSymbol; urutan: number }
  > = {
    'Admin GA': { id: adminId, nama: adminName, tahap: '①', urutan: 1 },
    AM: { id: 'usr-budi', nama: 'Budi Santoso', tahap: '②', urutan: 2 },
    M: { id: 'usr-hendra', nama: 'Hendra Wijaya', tahap: '②', urutan: 3 },
    GM: { id: 'usr-ratna', nama: 'Ratna Dewi', tahap: '②', urutan: 4 },
    'Kasi Keu': { id: 'usr-yusuf', nama: 'Yusuf Maulana', tahap: '③', urutan: 5 },
    'Dir. Finance': { id: 'usr-anton', nama: 'Anton Gunawan', tahap: '③', urutan: 6 },
  };

  const roles: Array<'Admin GA' | 'AM' | 'M' | 'GM' | 'Kasi Keu' | 'Dir. Finance'> = [
    'Admin GA',
    'AM',
    'M',
    'GM',
    'Kasi Keu',
    'Dir. Finance',
  ];

  return roles.map((jabatan) => {
    const info = officialMap[jabatan];
    const dec = decisions[jabatan];
    return {
      id: `appr-${transaksiId}-${info.urutan}`,
      transaksi_id: transaksiId,
      urutan: info.urutan,
      tahap: info.tahap,
      jabatan,
      pejabat_id: dec && dec.keputusan !== 'Menunggu' ? info.id : undefined,
      pejabat_nama: dec && dec.keputusan !== 'Menunggu' ? info.nama : undefined,
      keputusan: dec ? dec.keputusan : 'Menunggu',
      tanggal_persetujuan: dec ? dec.tanggal : '',
      catatan: dec?.catatan,
    };
  });
}

// ============================================================================
// 2. SEED TRANSAKSI, PERSETUJUAN, LOG AUDIT & NOTIFIKASI
// ============================================================================
export function createInitialPettyCashState(): PettyCashState {
  const transactions: PettyCashTransaction[] = [
    // ------------------------------------------------------------------------
    // PLANT BRAKE LINING (Semua Status)
    // ------------------------------------------------------------------------
    {
      id: 'trx-bl-km01',
      unit: 'Plant Brake Lining',
      jenis: 'KM',
      sub_jenis: 'Reguler',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:05:12 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 2000000,
      dibuat_oleh_id: 'usr-dedi',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dicatat',
    },
    {
      id: 'trx-bl-kk01',
      unit: 'Plant Brake Lining',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '29/10/2026 09:15:00 WIB',
      keterangan: 'Pembelian ATK Kantor',
      nominal: 350000,
      dibuat_oleh_id: 'usr-dedi',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dana Dikeluarkan',
      tanggal_dana_keluar: '02/11/2026',
      lampiran: {
        nama_file: 'Nota_ATK_Kantor_KK01.pdf',
        ukuran_bytes: 245000,
        tipe_mime: 'application/pdf',
      },
    },
    {
      id: 'trx-bl-kk02',
      unit: 'Plant Brake Lining',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 02',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:40:20 WIB',
      keterangan: 'Konsumsi tamu audit',
      nominal: 275000,
      dibuat_oleh_id: 'usr-dedi',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Menunggu M',
    },
    {
      id: 'trx-bl-kk03',
      unit: 'Plant Brake Lining',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 03',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 10:12:45 WIB',
      keterangan: 'Perbaikan keran toilet',
      nominal: 480000,
      dibuat_oleh_id: 'usr-dedi',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Menunggu Kasi Keu',
    },
    {
      id: 'trx-bl-kk04',
      unit: 'Plant Brake Lining',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 04',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 13:20:10 WIB',
      keterangan: 'Pembelian sarung tangan APD',
      nominal: 900000,
      dibuat_oleh_id: 'usr-dedi',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Ditolak',
      alasan_tolak: 'Lampirkan 3 penawaran harga',
      ditolak_oleh: 'Hendra Wijaya (M)',
    },
    {
      id: 'trx-bl-kb01',
      unit: 'Plant Brake Lining',
      jenis: 'KB',
      sub_jenis: 'Reguler',
      no_bukti: 'KB 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '31/10/2026 11:00:00 WIB',
      keterangan: 'Kasbon perjalanan dinas (Peminjam: Siti Aminah)',
      nominal: 1200000,
      peminjam: 'Siti Aminah',
      tujuan: 'Perjalanan dinas audit vendor Jakarta',
      rincian_uang: 1000000,
      rincian_bon: 200000,
      kasbon_lunas: false,
      dibuat_oleh_id: 'usr-dedi',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Disetujui',
    },
    {
      id: 'trx-bl-kk05',
      unit: 'Plant Brake Lining',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 05',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 09:30:00 WIB',
      keterangan: 'Fotokopi dokumen',
      nominal: 150000,
      dibuat_oleh_id: 'usr-siti',
      dibuat_oleh_nama: 'Siti Aminah',
      dibuat_oleh_peran: 'Staff GA',
      status: 'Draft',
    },

    // ------------------------------------------------------------------------
    // PLANT CASTING
    // ------------------------------------------------------------------------
    {
      id: 'trx-cs-km01',
      unit: 'Plant Casting',
      jenis: 'KM',
      sub_jenis: 'Reguler',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:10:00 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 1500000,
      dibuat_oleh_id: 'usr-agus',
      dibuat_oleh_nama: 'Agus Salim',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dicatat',
    },
    {
      id: 'trx-cs-kk01',
      unit: 'Plant Casting',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '30/10/2026 09:00:00 WIB',
      keterangan: 'Galon air minum',
      nominal: 220000,
      dibuat_oleh_id: 'usr-agus',
      dibuat_oleh_nama: 'Agus Salim',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dana Dikeluarkan',
      tanggal_dana_keluar: '02/11/2026',
    },
    {
      id: 'trx-cs-kk02',
      unit: 'Plant Casting',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 02',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '31/10/2026 14:15:00 WIB',
      keterangan: 'Pembelian rak sparepart',
      nominal: 8000000,
      dibuat_oleh_id: 'usr-agus',
      dibuat_oleh_nama: 'Agus Salim',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Disetujui',
    },

    // ------------------------------------------------------------------------
    // PLANT WIRING HARNESS
    // ------------------------------------------------------------------------
    {
      id: 'trx-wh-km01',
      unit: 'Plant Wiring Harness',
      jenis: 'KM',
      sub_jenis: 'Reguler',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:15:00 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 1000000,
      dibuat_oleh_id: 'usr-wahyu',
      dibuat_oleh_nama: 'Wahyu Hidayat',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dicatat',
    },
    {
      id: 'trx-wh-kk01',
      unit: 'Plant Wiring Harness',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 09:05:00 WIB',
      keterangan: 'Servis printer',
      nominal: 600000,
      dibuat_oleh_id: 'usr-wahyu',
      dibuat_oleh_nama: 'Wahyu Hidayat',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Menunggu AM',
    },

    // ------------------------------------------------------------------------
    // PLANT RUBBER
    // ------------------------------------------------------------------------
    {
      id: 'trx-rb-kk01',
      unit: 'Plant Rubber',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 11:20:00 WIB',
      keterangan: 'Pembelian pel dan sapu',
      nominal: 185000,
      dibuat_oleh_id: 'usr-lina',
      dibuat_oleh_nama: 'Lina Marlina',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Menunggu GM',
    },
    {
      id: 'trx-rb-kb01',
      unit: 'Plant Rubber',
      jenis: 'KB',
      sub_jenis: 'Reguler',
      no_bukti: 'KB 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '31/10/2026 15:00:00 WIB',
      keterangan: 'Kasbon pembelian material',
      nominal: 750000,
      peminjam: 'Eko Prasetyo',
      tujuan: 'Pembelian material karet seal darurat',
      rincian_uang: 600000,
      rincian_bon: 150000,
      kasbon_lunas: false,
      dibuat_oleh_id: 'usr-lina',
      dibuat_oleh_nama: 'Lina Marlina',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Menunggu Dir. Finance',
    },

    // ------------------------------------------------------------------------
    // PLANT EXEDY PRIMA INDONESIA (EPI)
    // ------------------------------------------------------------------------
    {
      id: 'trx-ep-km01',
      unit: 'Plant Exedy Prima Indonesia (EPI)',
      jenis: 'KM',
      sub_jenis: 'Reguler',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:20:00 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 3000000,
      dibuat_oleh_id: 'usr-bayu',
      dibuat_oleh_nama: 'Bayu Setiawan',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dicatat',
    },
    {
      id: 'trx-ep-kk01',
      unit: 'Plant Exedy Prima Indonesia (EPI)',
      jenis: 'KK',
      sub_jenis: 'Reguler',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '30/10/2026 10:00:00 WIB',
      keterangan: 'Biaya kurir dokumen',
      nominal: 125000,
      dibuat_oleh_id: 'usr-bayu',
      dibuat_oleh_nama: 'Bayu Setiawan',
      dibuat_oleh_peran: 'Admin GA',
      status: 'Dana Dikeluarkan',
      tanggal_dana_keluar: '02/11/2026',
    },
  ];

  // Baris Persetujuan untuk seluruh KK/KB
  const approvals: ApprovalRecord[] = [
    // Brake Lining - KK 01 (Dana Dikeluarkan: Admin 29/10, AM 29/10, M 30/10, GM 30/10, Kasi Keu 31/10, Dir. Finance 31/10)
    ...buildApprovalRows('trx-bl-kk01', 'Dedi Pratama', 'usr-dedi', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '29/10/2026' },
      AM: { keputusan: 'Setuju', tanggal: '29/10/2026' },
      M: { keputusan: 'Setuju', tanggal: '30/10/2026' },
      GM: { keputusan: 'Setuju', tanggal: '30/10/2026' },
      'Kasi Keu': { keputusan: 'Setuju', tanggal: '31/10/2026' },
      'Dir. Finance': { keputusan: 'Setuju', tanggal: '31/10/2026' },
    }),
    // Brake Lining - KK 02 (Menunggu M: Admin 02/11, AM setuju 02/11)
    ...buildApprovalRows('trx-bl-kk02', 'Dedi Pratama', 'usr-dedi', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '02/11/2026' },
      AM: { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),
    // Brake Lining - KK 03 (Menunggu Kasi Keu: Admin, AM, M, GM sudah setuju)
    ...buildApprovalRows('trx-bl-kk03', 'Dedi Pratama', 'usr-dedi', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '01/11/2026' },
      AM: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      M: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      GM: { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),
    // Brake Lining - KK 04 (Ditolak M, alasan "Lampirkan 3 penawaran harga")
    ...buildApprovalRows('trx-bl-kk04', 'Dedi Pratama', 'usr-dedi', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '01/11/2026' },
      AM: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      M: {
        keputusan: 'Tolak',
        tanggal: '02/11/2026',
        catatan: 'Lampirkan 3 penawaran harga',
      },
    }),
    // Brake Lining - KB 01 (Disetujui semua jenjang, belum Dana Dikeluarkan)
    ...buildApprovalRows('trx-bl-kb01', 'Dedi Pratama', 'usr-dedi', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '31/10/2026' },
      AM: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      M: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      GM: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      'Kasi Keu': { keputusan: 'Setuju', tanggal: '02/11/2026' },
      'Dir. Finance': { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),
    // Brake Lining - KK 05 (Draft, dibuat Staff GA Siti Aminah, belum diajukan TTD ①)
    ...buildApprovalRows('trx-bl-kk05', 'Dedi Pratama', 'usr-dedi', {}),

    // Casting - KK 01 (Dana Dikeluarkan)
    ...buildApprovalRows('trx-cs-kk01', 'Agus Salim', 'usr-agus', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '30/10/2026' },
      AM: { keputusan: 'Setuju', tanggal: '30/10/2026' },
      M: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      GM: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      'Kasi Keu': { keputusan: 'Setuju', tanggal: '01/11/2026' },
      'Dir. Finance': { keputusan: 'Setuju', tanggal: '01/11/2026' },
    }),
    // Casting - KK 02 (Disetujui 8.000.000 -> Peringatan Saldo Tidak Cukup)
    ...buildApprovalRows('trx-cs-kk02', 'Agus Salim', 'usr-agus', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '31/10/2026' },
      AM: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      M: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      GM: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      'Kasi Keu': { keputusan: 'Setuju', tanggal: '02/11/2026' },
      'Dir. Finance': { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),

    // Wiring Harness - KK 01 (Menunggu AM)
    ...buildApprovalRows('trx-wh-kk01', 'Wahyu Hidayat', 'usr-wahyu', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),

    // Rubber - KK 01 (Menunggu GM)
    ...buildApprovalRows('trx-rb-kk01', 'Lina Marlina', 'usr-lina', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '01/11/2026' },
      AM: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      M: { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),
    // Rubber - KB 01 (Menunggu Dir. Finance)
    ...buildApprovalRows('trx-rb-kb01', 'Lina Marlina', 'usr-lina', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '31/10/2026' },
      AM: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      M: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      GM: { keputusan: 'Setuju', tanggal: '01/11/2026' },
      'Kasi Keu': { keputusan: 'Setuju', tanggal: '02/11/2026' },
    }),

    // EPI - KK 01 (Dana Dikeluarkan)
    ...buildApprovalRows('trx-ep-kk01', 'Bayu Setiawan', 'usr-bayu', {
      'Admin GA': { keputusan: 'Setuju', tanggal: '30/10/2026' },
      AM: { keputusan: 'Setuju', tanggal: '30/10/2026' },
      M: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      GM: { keputusan: 'Setuju', tanggal: '31/10/2026' },
      'Kasi Keu': { keputusan: 'Setuju', tanggal: '01/11/2026' },
      'Dir. Finance': { keputusan: 'Setuju', tanggal: '01/11/2026' },
    }),
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'log-seed-1',
      waktu: '02/11/2026 08:05:12',
      pengguna_id: 'usr-dedi',
      pengguna_nama: 'Dedi Pratama',
      pengguna_peran: 'Admin GA',
      unit: 'Plant Brake Lining',
      no_bukti: 'KM-01',
      aksi: 'CATAT_KAS_MASUK',
      status_asal: '-',
      status_tujuan: 'Dicatat',
      detail: 'Mencatat KM-01 Pengisian kas kecil dari bank sebesar Rp 2.000.000',
    },
    {
      id: 'log-seed-2',
      waktu: '02/11/2026 08:30:00',
      pengguna_id: 'usr-dedi',
      pengguna_nama: 'Dedi Pratama',
      pengguna_peran: 'Admin GA',
      unit: 'Plant Brake Lining',
      no_bukti: 'KK 01',
      aksi: 'DANA_DIKELUARKAN',
      status_asal: 'Disetujui',
      status_tujuan: 'Dana Dikeluarkan',
      detail: 'Mencatat pengeluaran kas KK 01 Pembelian ATK Kantor sebesar Rp 350.000',
    },
    {
      id: 'log-seed-3',
      waktu: '02/11/2026 08:45:10',
      pengguna_id: 'usr-budi',
      pengguna_nama: 'Budi Santoso',
      pengguna_peran: 'AM',
      unit: 'Plant Brake Lining',
      no_bukti: 'KK 02',
      aksi: 'PERSETUJUAN_SETUJU',
      status_asal: 'Menunggu AM',
      status_tujuan: 'Menunggu M',
      detail: 'AM menyetujui KK 02 Konsumsi tamu audit (Rp 275.000)',
    },
    {
      id: 'log-seed-4',
      waktu: '02/11/2026 09:00:00',
      pengguna_id: 'usr-hendra',
      pengguna_nama: 'Hendra Wijaya',
      pengguna_peran: 'M',
      unit: 'Plant Brake Lining',
      no_bukti: 'KK 04',
      aksi: 'PERSETUJUAN_TOLAK',
      status_asal: 'Menunggu M',
      status_tujuan: 'Ditolak',
      detail: 'M menolak KK 04 Pembelian sarung tangan APD: Lampirkan 3 penawaran harga',
    },
    {
      id: 'log-seed-5',
      waktu: '02/11/2026 09:30:00',
      pengguna_id: 'usr-siti',
      pengguna_nama: 'Siti Aminah',
      pengguna_peran: 'Staff GA',
      unit: 'Plant Brake Lining',
      no_bukti: 'KK 05',
      aksi: 'SIMPAN_DRAFT',
      status_asal: '-',
      status_tujuan: 'Draft',
      detail: 'Staff GA menyimpan Draft KK 05 Fotokopi dokumen (Rp 150.000)',
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif-seed-1',
      waktu: '02/11/2026 08:45',
      target_peran: 'M',
      judul: 'Giliran Persetujuan: KK 02 (Brake Lining)',
      pesan: 'Transaksi KK 02 — Konsumsi tamu audit (Rp 275.000) menunggu pemeriksaan M.',
      no_bukti: 'KK 02',
      transaksi_id: 'trx-bl-kk02',
      dibaca: false,
      tipe: 'giliran_persetujuan',
    },
    {
      id: 'notif-seed-2',
      waktu: '02/11/2026 08:50',
      target_peran: 'Kasi Keu',
      judul: 'Giliran Pengesahan: KK 03 (Brake Lining)',
      pesan: 'Transaksi KK 03 — Perbaikan keran toilet (Rp 480.000) menunggu pengesahan Kasi Keu.',
      no_bukti: 'KK 03',
      transaksi_id: 'trx-bl-kk03',
      dibaca: false,
      tipe: 'giliran_persetujuan',
    },
    {
      id: 'notif-seed-3',
      waktu: '02/11/2026 09:00',
      target_unit: 'Plant Brake Lining',
      judul: 'Transaksi Ditolak: KK 04',
      pesan: 'KK 04 (Pembelian sarung tangan APD) ditolak oleh M. Alasan: "Lampirkan 3 penawaran harga".',
      no_bukti: 'KK 04',
      transaksi_id: 'trx-bl-kk04',
      dibaca: false,
      tipe: 'ditolak',
    },
    {
      id: 'notif-seed-4',
      waktu: '02/11/2026 09:10',
      target_unit: 'Plant Brake Lining',
      judul: 'Transaksi Disetujui Penuh: KB 01',
      pesan: 'KB 01 (Kasbon perjalanan dinas — Siti Aminah, Rp 1.200.000) telah disetujui Dir. Finance dan siap dicairkan.',
      no_bukti: 'KB 01',
      transaksi_id: 'trx-bl-kb01',
      dibaca: false,
      tipe: 'disetujui',
    },
    {
      id: 'notif-seed-5',
      waktu: '02/11/2026 09:15',
      target_peran: 'AM',
      judul: 'Giliran Persetujuan: KK 01 (Wiring Harness)',
      pesan: 'Transaksi KK 01 — Servis printer (Rp 600.000) menunggu pemeriksaan AM.',
      no_bukti: 'KK 01',
      transaksi_id: 'trx-wh-kk01',
      dibaca: false,
      tipe: 'giliran_persetujuan',
    },
    {
      id: 'notif-seed-6',
      waktu: '02/11/2026 09:20',
      target_peran: 'GM',
      judul: 'Giliran Persetujuan: KK 01 (Rubber)',
      pesan: 'Transaksi KK 01 — Pembelian pel dan sapu (Rp 185.000) menunggu pemeriksaan GM.',
      no_bukti: 'KK 01',
      transaksi_id: 'trx-rb-kk01',
      dibaca: false,
      tipe: 'giliran_persetujuan',
    },
    {
      id: 'notif-seed-7',
      waktu: '02/11/2026 09:25',
      target_peran: 'Dir. Finance',
      judul: 'Giliran Pengesahan: KB 01 (Rubber)',
      pesan: 'Transaksi KB 01 — Kasbon pembelian material (Rp 750.000) menunggu pengesahan Dir. Finance.',
      no_bukti: 'KB 01',
      transaksi_id: 'trx-rb-kb01',
      dibaca: false,
      tipe: 'giliran_persetujuan',
    },
    {
      id: 'notif-seed-8',
      waktu: '02/11/2026 09:28',
      target_unit: 'Plant Casting',
      judul: 'Transaksi Disetujui: KK 02 (Casting)',
      pesan: 'KK 02 (Pembelian rak sparepart Rp 8.000.000) telah disetujui penuh. Perhatian: pastikan saldo cukup sebelum pencairan.',
      no_bukti: 'KK 02',
      transaksi_id: 'trx-cs-kk02',
      dibaca: false,
      tipe: 'disetujui',
    },
  ];

  return {
    currentSystemDate: COMPANY_CONFIG.defaultDate,
    users: SEED_USERS,
    tierConfig: DEFAULT_TIER_CONFIG,
    openingBalances: { ...INITIAL_OPENING_BALANCES },
    transactions,
    approvals,
    dailyClosings: [],
    auditLogs,
    notifications,
  };
}

// ============================================================================
// 3. LOGIKA PERHITUNGAN SALDO HARIAN & BUKU KAS PER UNIT
// ============================================================================
export interface LedgerRowItem {
  no: number;
  transaksiId: string;
  keterangan: string;
  ref: string;
  debit: number;
  kredit: number;
  saldoBerjalan: number;
  penandaTahap: string; // e.g. '①②③' atau 'Langsung (Debit)'
  jenis: TransactionType;
  sub_jenis: TransactionSubType;
  status: string;
  tanggal: string;
}

export interface UnitDailyLedgerSummary {
  unit: PlantUnit;
  tanggal: string;
  saldoAwal: number;
  rows: LedgerRowItem[];
  totalDebit: number;
  totalKredit: number;
  saldoAkhir: number;
  statusSaldo: 'Positif' | 'Minus';
  isClosed: boolean;
  closingInfo?: DailyClosingRecord;
}

// Menentukan apakah transaksi masuk ke Buku Kas Harian (Tabel 1) pada suatu tanggal
export function isTransactionPostedToLedgerOnDate(
  trx: PettyCashTransaction,
  targetDate: string
): boolean {
  if (trx.jenis === 'KM') {
    // KM (atau Pembalik berjenis KM/Debit) dicatat langsung pada tanggal_transaksi
    return trx.status === 'Dicatat' && trx.tanggal_transaksi === targetDate;
  }
  // KK dan KB HANYA mengurangi/mengubah saldo saat status === 'Dana Dikeluarkan'
  if (trx.status === 'Dana Dikeluarkan') {
    const effectiveDate = trx.tanggal_dana_keluar || trx.tanggal_transaksi;
    return effectiveDate === targetDate;
  }
  return false;
}

export function isTransactionPostedBeforeDate(
  trx: PettyCashTransaction,
  targetDate: string
): boolean {
  if (trx.jenis === 'KM') {
    return (
      trx.status === 'Dicatat' &&
      compareDDMMYYYY(trx.tanggal_transaksi, targetDate) < 0
    );
  }
  if (trx.status === 'Dana Dikeluarkan') {
    const effectiveDate = trx.tanggal_dana_keluar || trx.tanggal_transaksi;
    return compareDDMMYYYY(effectiveDate, targetDate) < 0;
  }
  return false;
}

// Menghitung penanda jenjang selesai (①, ②, ③) untuk kolom Keterangan Tabel 1
export function getCompletedStageMarkers(
  trx: PettyCashTransaction,
  approvals: ApprovalRecord[]
): string {
  if (trx.is_pembalik) {
    return `Pembalik (${trx.ref_no_bukti_asal || '-'})`;
  }
  if (trx.jenis === 'KM') {
    if (trx.sub_jenis === 'Pelunasan Kasbon') {
      return `Pelunasan (${trx.ref_kasbon || '-'})`;
    }
    return 'Kas Masuk (Debit)';
  }
  const trxApprovals = approvals.filter((a) => a.transaksi_id === trx.id);
  const stage1Done = trxApprovals
    .filter((a) => a.tahap === '①')
    .every((a) => a.keputusan === 'Setuju');
  const stage2Rows = trxApprovals.filter((a) => a.tahap === '②');
  const stage2Done =
    stage2Rows.length > 0 && stage2Rows.every((a) => a.keputusan === 'Setuju');
  const stage3Rows = trxApprovals.filter((a) => a.tahap === '③');
  const stage3Done =
    stage3Rows.length > 0 && stage3Rows.every((a) => a.keputusan === 'Setuju');

  const markers: string[] = [];
  if (stage1Done) markers.push('①');
  if (stage2Done) markers.push('②');
  if (stage3Done) markers.push('③');

  return markers.length > 0 ? `Selesai ${markers.join(' ')}` : 'Dalam Proses';
}

export function calculateUnitDailyLedger(
  state: PettyCashState,
  unit: PlantUnit,
  tanggal: string
): UnitDailyLedgerSummary {
  const baseOpening = state.openingBalances[unit] ?? 0;

  // Cek apakah hari kemarin sudah ada penutupan harian; atau hitung mutasi sebelum tanggal target
  const prevDate = getPreviousDayDDMMYYYY(tanggal);
  const prevClosing = state.dailyClosings.find(
    (c) => c.unit === unit && c.tanggal === prevDate
  );

  let saldoAwal = baseOpening;
  if (prevClosing && compareDDMMYYYY(tanggal, COMPANY_CONFIG.defaultDate) > 0) {
    saldoAwal = prevClosing.saldo_akhir;
  } else {
    // Hitung semua transaksi sebelum tanggal ini (mulai dari 02/11/2026)
    const priorTrx = state.transactions.filter(
      (t) =>
        t.unit === unit &&
        compareDDMMYYYY(
          t.status === 'Dana Dikeluarkan'
            ? t.tanggal_dana_keluar || t.tanggal_transaksi
            : t.tanggal_transaksi,
          COMPANY_CONFIG.defaultDate
        ) >= 0 &&
        isTransactionPostedBeforeDate(t, tanggal)
    );
    let priorDelta = 0;
    for (const t of priorTrx) {
      if (t.is_pembalik) {
        priorDelta += t.arah_pembalik === 'DEBIT' ? t.nominal : -t.nominal;
      } else if (t.jenis === 'KM') {
        priorDelta += t.nominal;
      } else {
        priorDelta -= t.nominal;
      }
    }
    saldoAwal = baseOpening + priorDelta;
  }

  // Ambil transaksi yang masuk buku kas pada `tanggal`
  const dayTrx = state.transactions.filter(
    (t) => t.unit === unit && isTransactionPostedToLedgerOnDate(t, tanggal)
  );

  let runningBalance = saldoAwal;
  let totalDebit = 0;
  let totalKredit = 0;

  const rows: LedgerRowItem[] = dayTrx.map((t, idx) => {
    let debit = 0;
    let kredit = 0;
    if (t.is_pembalik) {
      if (t.arah_pembalik === 'DEBIT') {
        debit = t.nominal;
      } else {
        kredit = t.nominal;
      }
    } else if (t.jenis === 'KM') {
      debit = t.nominal;
    } else {
      kredit = t.nominal;
    }

    runningBalance = runningBalance + debit - kredit;
    totalDebit += debit;
    totalKredit += kredit;

    return {
      no: idx + 1,
      transaksiId: t.id,
      keterangan: t.keterangan,
      ref: t.no_bukti,
      debit,
      kredit,
      saldoBerjalan: runningBalance,
      penandaTahap: getCompletedStageMarkers(t, state.approvals),
      jenis: t.jenis,
      sub_jenis: t.sub_jenis,
      status: t.status,
      tanggal:
        t.status === 'Dana Dikeluarkan'
          ? t.tanggal_dana_keluar || t.tanggal_transaksi
          : t.tanggal_transaksi,
    };
  });

  const saldoAkhir = saldoAwal + totalDebit - totalKredit;
  const closingInfo = state.dailyClosings.find(
    (c) => c.unit === unit && c.tanggal === tanggal
  );

  return {
    unit,
    tanggal,
    saldoAwal,
    rows,
    totalDebit,
    totalKredit,
    saldoAkhir,
    statusSaldo: saldoAkhir >= 0 ? 'Positif' : 'Minus',
    isClosed: Boolean(closingInfo),
    closingInfo,
  };
}

// ============================================================================
// 4. GENERATOR NOMOR BUKTI OTOMATIS (Unik per Jenis / Unit / Tahun)
// ============================================================================
export function generateNextNoBukti(
  transactions: PettyCashTransaction[],
  unit: PlantUnit,
  jenis: TransactionType,
  isPembalik = false
): string {
  const unitTrx = transactions.filter((t) => t.unit === unit);
  if (isPembalik) {
    const pbCount = unitTrx.filter((t) => t.is_pembalik).length + 1;
    let candidate = `PB-${String(pbCount).padStart(2, '0')}`;
    let counter = pbCount;
    while (unitTrx.some((t) => t.no_bukti.toUpperCase() === candidate.toUpperCase())) {
      counter++;
      candidate = `PB-${String(counter).padStart(2, '0')}`;
    }
    return candidate;
  }

  // Sesuai spesifikasi contoh: KM menggunakan format "KM-01", KK menggunakan "KK 01", KB menggunakan "KB 01"
  const separator = jenis === 'KM' ? '-' : ' ';
  const existingOfType = unitTrx.filter(
    (t) => t.jenis === jenis && !t.is_pembalik
  );

  let maxNum = 0;
  for (const t of existingOfType) {
    const match = t.no_bukti.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }

  let nextNum = maxNum + 1;
  let candidate = `${jenis}${separator}${String(nextNum).padStart(2, '0')}`;
  while (unitTrx.some((t) => t.no_bukti.toUpperCase() === candidate.toUpperCase())) {
    nextNum++;
    candidate = `${jenis}${separator}${String(nextNum).padStart(2, '0')}`;
  }
  return candidate;
}

// ============================================================================
// 5. HELPER KONFIGURASI JENJANG DINAMIS
// ============================================================================
export function getActiveHQTiers(tierConfig: TierConfigItem[]): TierConfigItem[] {
  return [...tierConfig]
    .filter((t) => t.aktif && t.jabatan !== 'Admin GA')
    .sort((a, b) => a.urutan - b.urutan);
}

export function getNextWaitingStatusFromApprovals(
  transaksiId: string,
  approvals: ApprovalRecord[],
  tierConfig: TierConfigItem[]
): string {
  const activeHQTiers = getActiveHQTiers(tierConfig);
  const trxApprovals = approvals
    .filter((a) => a.transaksi_id === transaksiId)
    .sort((a, b) => a.urutan - b.urutan);

  for (const tier of activeHQTiers) {
    const row = trxApprovals.find((r) => r.jabatan === tier.jabatan);
    if (!row || row.keputusan === 'Menunggu') {
      return `Menunggu ${tier.jabatan}`;
    }
  }
  return 'Disetujui';
}

export function getCurrentWaitingOfficialForTransaction(
  trx: PettyCashTransaction,
  approvals: ApprovalRecord[],
  tierConfig: TierConfigItem[]
): string | null {
  if (trx.jenis === 'KM') return null;
  if (
    trx.status === 'Draft' ||
    trx.status === 'Disetujui' ||
    trx.status === 'Dana Dikeluarkan' ||
    trx.status === 'Ditolak'
  ) {
    return null;
  }
  const activeHQTiers = getActiveHQTiers(tierConfig);
  const trxApprovals = approvals
    .filter((a) => a.transaksi_id === trx.id)
    .sort((a, b) => a.urutan - b.urutan);

  // Pastikan Admin GA (TTD ①) sudah Setuju
  const adminRow = trxApprovals.find((r) => r.jabatan === 'Admin GA');
  if (!adminRow || adminRow.keputusan !== 'Setuju') {
    return 'Admin GA';
  }

  for (const tier of activeHQTiers) {
    const row = trxApprovals.find((r) => r.jabatan === tier.jabatan);
    if (!row || row.keputusan === 'Menunggu') {
      return tier.jabatan;
    }
  }
  return null;
}
