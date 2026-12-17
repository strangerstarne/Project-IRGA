// =============================================================================
// SEED DATA & LOGIKA INTI — SISTEM KAS KECIL (PETTY CASH) PT INDOPRIMA GEMILANG
// Tanggal Hari Ini Default: 02/11/2026 | Password Semua Akun: demo123
// =============================================================================

import {
  PlantUnitId,
  PettyCashUser,
  JenjangStepConfig,
  PettyCashTransaction,
  PettyCashApprovalRow,
  PettyCashAuditLog,
  PettyCashNotification,
  TransactionType,
  PLANT_UNITS,
} from './types';

export const DEFAULT_JENJANG_CONFIG: JenjangStepConfig[] = [
  {
    urutan: 1,
    tahap: '② Diperiksa',
    jabatanKode: 'AM',
    jabatanLabel: 'AM',
    aktif: true,
  },
  {
    urutan: 2,
    tahap: '② Diperiksa',
    jabatanKode: 'M',
    jabatanLabel: 'M',
    aktif: true,
  },
  {
    urutan: 3,
    tahap: '② Diperiksa',
    jabatanKode: 'GM',
    jabatanLabel: 'GM',
    aktif: true,
  },
  {
    urutan: 4,
    tahap: '③ Disahkan',
    jabatanKode: 'KASI_KEU',
    jabatanLabel: 'Kasi Keu',
    aktif: true,
  },
  {
    urutan: 5,
    tahap: '③ Disahkan',
    jabatanKode: 'DIR_FINANCE',
    jabatanLabel: 'Dir. Finance',
    aktif: true,
  },
];

export const INITIAL_PETTY_CASH_USERS: PettyCashUser[] = [
  {
    id: 'usr-sys-01',
    nama: 'Rina Wulandari',
    username: 'rina.wulandari',
    password: 'demo123',
    peran: 'ADMIN_SISTEM',
    lokasi: 'Plant',
    unit: 'ALL_PLANTS',
    aktif: true,
  },
  // Plant Brake Lining
  {
    id: 'usr-bl-admin',
    nama: 'Dedi Pratama',
    username: 'dedi.pratama',
    password: 'demo123',
    peran: 'ADMIN_GA',
    lokasi: 'Plant',
    unit: 'BRAKE_LINING',
    aktif: true,
  },
  {
    id: 'usr-bl-staff',
    nama: 'Siti Aminah',
    username: 'siti.aminah',
    password: 'demo123',
    peran: 'STAFF_GA',
    lokasi: 'Plant',
    unit: 'BRAKE_LINING',
    aktif: true,
  },
  // Plant Casting
  {
    id: 'usr-cs-admin',
    nama: 'Agus Salim',
    username: 'agus.salim',
    password: 'demo123',
    peran: 'ADMIN_GA',
    lokasi: 'Plant',
    unit: 'CASTING',
    aktif: true,
  },
  {
    id: 'usr-cs-staff',
    nama: 'Rudi Hartono',
    username: 'rudi.hartono',
    password: 'demo123',
    peran: 'STAFF_GA',
    lokasi: 'Plant',
    unit: 'CASTING',
    aktif: true,
  },
  // Plant Wiring Harness
  {
    id: 'usr-wh-admin',
    nama: 'Wahyu Hidayat',
    username: 'wahyu.hidayat',
    password: 'demo123',
    peran: 'ADMIN_GA',
    lokasi: 'Plant',
    unit: 'WIRING_HARNESS',
    aktif: true,
  },
  {
    id: 'usr-wh-staff',
    nama: 'Dewi Lestari',
    username: 'dewi.lestari',
    password: 'demo123',
    peran: 'STAFF_GA',
    lokasi: 'Plant',
    unit: 'WIRING_HARNESS',
    aktif: true,
  },
  // Plant Rubber
  {
    id: 'usr-rb-admin',
    nama: 'Lina Marlina',
    username: 'lina.marlina',
    password: 'demo123',
    peran: 'ADMIN_GA',
    lokasi: 'Plant',
    unit: 'RUBBER',
    aktif: true,
  },
  {
    id: 'usr-rb-staff',
    nama: 'Eko Prasetyo',
    username: 'eko.prasetyo',
    password: 'demo123',
    peran: 'STAFF_GA',
    lokasi: 'Plant',
    unit: 'RUBBER',
    aktif: true,
  },
  // Plant Exedy Prima Indonesia (EPI)
  {
    id: 'usr-epi-admin',
    nama: 'Bayu Setiawan',
    username: 'bayu.setiawan',
    password: 'demo123',
    peran: 'ADMIN_GA',
    lokasi: 'Plant',
    unit: 'EPI',
    aktif: true,
  },
  {
    id: 'usr-epi-staff',
    nama: 'Nanda Putri',
    username: 'nanda.putri',
    password: 'demo123',
    peran: 'STAFF_GA',
    lokasi: 'Plant',
    unit: 'EPI',
    aktif: true,
  },
  // Headquarter (Top Manajerial)
  {
    id: 'usr-hq-am',
    nama: 'Budi Santoso',
    username: 'budi.santoso',
    password: 'demo123',
    peran: 'AM',
    lokasi: 'Headquarter',
    unit: null,
    aktif: true,
  },
  {
    id: 'usr-hq-m',
    nama: 'Hendra Wijaya',
    username: 'hendra.wijaya',
    password: 'demo123',
    peran: 'M',
    lokasi: 'Headquarter',
    unit: null,
    aktif: true,
  },
  {
    id: 'usr-hq-gm',
    nama: 'Ratna Dewi',
    username: 'ratna.dewi',
    password: 'demo123',
    peran: 'GM',
    lokasi: 'Headquarter',
    unit: null,
    aktif: true,
  },
  {
    id: 'usr-hq-kasi',
    nama: 'Yusuf Maulana',
    username: 'yusuf.maulana',
    password: 'demo123',
    peran: 'KASI_KEU',
    lokasi: 'Headquarter',
    unit: null,
    aktif: true,
  },
  {
    id: 'usr-hq-dir',
    nama: 'Anton Gunawan',
    username: 'anton.gunawan',
    password: 'demo123',
    peran: 'DIR_FINANCE',
    lokasi: 'Headquarter',
    unit: null,
    aktif: true,
  },
];

export const INITIAL_OPENING_BALANCES_02_NOV: Record<PlantUnitId, number> = {
  BRAKE_LINING: 5000000,
  CASTING: 4000000,
  WIRING_HARNESS: 3500000,
  RUBBER: 3000000,
  EPI: 6000000,
};

export function buildApprovalRowsForTransaction(
  txId: string,
  jenjangConfig: JenjangStepConfig[],
  overrides?: Partial<
    Record<
      'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE',
      {
        keputusan: 'Menunggu' | 'Setuju' | 'Tolak';
        tanggal_persetujuan: string | null;
        pejabat_id?: string | null;
        pejabat_nama?: string | null;
        catatan?: string;
      }
    >
  >
): PettyCashApprovalRow[] {
  const activeSteps = jenjangConfig
    .filter((s) => s.aktif)
    .sort((a, b) => a.urutan - b.urutan);

  return activeSteps.map((step, idx) => {
    const ov = overrides?.[step.jabatanKode];
    return {
      id: `apv-${txId}-${step.jabatanKode}`,
      transaksi_id: txId,
      urutan: idx + 1,
      tahap: step.tahap,
      jabatanKode: step.jabatanKode,
      jabatan: step.jabatanLabel,
      pejabat_id: ov?.pejabat_id ?? null,
      pejabat_nama: ov?.pejabat_nama ?? null,
      keputusan: ov?.keputusan ?? 'Menunggu',
      tanggal_persetujuan: ov?.tanggal_persetujuan ?? null,
      catatan: ov?.catatan ?? '',
    };
  });
}

export function generateAutoNoBukti(
  existingTransactions: PettyCashTransaction[],
  unit: PlantUnitId,
  jenis: TransactionType,
  tanggalDdMmYyyy: string
): string {
  const year = tanggalDdMmYyyy.split('/')[2] || '2026';
  const sameScope = existingTransactions.filter(
    (t) =>
      t.unit === unit &&
      t.jenis === jenis &&
      (t.tanggal_transaksi.split('/')[2] || '2026') === year
  );

  let maxNum = 0;
  for (const t of sameScope) {
    const m = t.no_bukti.match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const nextSeq = String(maxNum + 1).padStart(2, '0');
  // Sesuai Bagian 3 & 9: KM-01 (pakai tanda hubung), KK 01 / KK 05 dan KB 01 (pakai spasi)
  return jenis === 'KM' ? `KM-${nextSeq}` : `${jenis} ${nextSeq}`;
}

export function createInitialSeedBundle() {
  const jenjang = [...DEFAULT_JENJANG_CONFIG];

  // ===========================================================================
  // TRANSAKSI PLANT BRAKE LINING (Semua Status)
  // ===========================================================================
  const transactions: PettyCashTransaction[] = [
    // 1. KM-01 | 02/11/2026 | Pengisian kas kecil dari bank | 2.000.000 | Debit
    {
      id: 'tx-bl-km-01',
      unit: 'BRAKE_LINING',
      jenis: 'KM',
      km_sub_type: 'PENGISIAN_KAS',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:05 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 2000000,
      dibuat_oleh_id: 'usr-bl-admin',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'bukti-transfer-bank.jpg',
      lampiran_size_bytes: 184320,
      lampiran_data_url: null,
      status: 'Dicatat',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '02/11/2026',
    },
    // 2. KK 01 | Pembelian ATK Kantor | 350.000 | Dana Dikeluarkan 02/11;
    // tanggal Admin 29/10, AM 29/10, M 30/10, GM 30/10, Kasi Keu 31/10, Dir. Finance 31/10
    {
      id: 'tx-bl-kk-01',
      unit: 'BRAKE_LINING',
      jenis: 'KK',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '29/10/2026 09:15 WIB',
      keterangan: 'Pembelian ATK Kantor',
      nominal: 350000,
      dibuat_oleh_id: 'usr-bl-admin',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'nota.jpg',
      lampiran_size_bytes: 245000,
      lampiran_data_url: null,
      status: 'Dana Dikeluarkan',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '29/10/2026',
    },
    // 3. KK 02 | Konsumsi tamu audit | 275.000 | Menunggu M (AM setuju 02/11)
    {
      id: 'tx-bl-kk-02',
      unit: 'BRAKE_LINING',
      jenis: 'KK',
      no_bukti: 'KK 02',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:30 WIB',
      keterangan: 'Konsumsi tamu audit',
      nominal: 275000,
      dibuat_oleh_id: 'usr-bl-admin',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'nota-konsumsi-audit.jpg',
      lampiran_size_bytes: 198000,
      lampiran_data_url: null,
      status: 'Menunggu M',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: '02/11/2026',
    },
    // 4. KK 03 | Perbaikan keran toilet | 480.000 | Menunggu Kasi Keu (AM, M, GM sudah setuju)
    {
      id: 'tx-bl-kk-03',
      unit: 'BRAKE_LINING',
      jenis: 'KK',
      no_bukti: 'KK 03',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 10:10 WIB',
      keterangan: 'Perbaikan keran toilet',
      nominal: 480000,
      dibuat_oleh_id: 'usr-bl-admin',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'nota-material-keran.jpg',
      lampiran_size_bytes: 310000,
      lampiran_data_url: null,
      status: 'Menunggu Kasi Keu',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: '01/11/2026',
    },
    // 5. KK 04 | Pembelian sarung tangan APD | 900.000 | Ditolak M, alasan "Lampirkan 3 penawaran harga"
    {
      id: 'tx-bl-kk-04',
      unit: 'BRAKE_LINING',
      jenis: 'KK',
      no_bukti: 'KK 04',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 13:20 WIB',
      keterangan: 'Pembelian sarung tangan APD',
      nominal: 900000,
      dibuat_oleh_id: 'usr-bl-admin',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'penawaran-apd-1.pdf',
      lampiran_size_bytes: 420000,
      lampiran_data_url: null,
      status: 'Ditolak',
      alasan_tolak: 'Lampirkan 3 penawaran harga',
      ditolak_oleh: 'Hendra Wijaya (M)',
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: '01/11/2026',
    },
    // 6. KB 01 | Kasbon perjalanan dinas, peminjam Siti Aminah, Uang 1.000.000 + Bon 200.000 | Disetujui, belum Dana Dikeluarkan
    {
      id: 'tx-bl-kb-01',
      unit: 'BRAKE_LINING',
      jenis: 'KB',
      no_bukti: 'KB 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '31/10/2026 14:00 WIB',
      keterangan: 'Kasbon perjalanan dinas (Peminjam: Siti Aminah — Uang Rp 1.000.000 + Bon Rp 200.000)',
      nominal: 1200000,
      dibuat_oleh_id: 'usr-bl-admin',
      dibuat_oleh_nama: 'Dedi Pratama',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'surat-tugas-dinas.pdf',
      lampiran_size_bytes: 290000,
      lampiran_data_url: null,
      status: 'Disetujui',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      peminjam: 'Siti Aminah',
      tujuan_kasbon: 'Kasbon perjalanan dinas',
      rincian_uang: 1000000,
      rincian_bon: 200000,
      kasbon_lunas: false,
      tanggal_pengajuan_admin: '31/10/2026',
    },
    // 7. KK 05 | Fotokopi dokumen | 150.000 | Draft (dibuat Staff GA; transaksi lain dibuat Admin GA)
    {
      id: 'tx-bl-kk-05',
      unit: 'BRAKE_LINING',
      jenis: 'KK',
      no_bukti: 'KK 05',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 09:10 WIB',
      keterangan: 'Fotokopi dokumen',
      nominal: 150000,
      dibuat_oleh_id: 'usr-bl-staff',
      dibuat_oleh_nama: 'Siti Aminah',
      dibuat_oleh_peran: 'STAFF_GA',
      lampiran_nama: 'nota-fotokopi.jpg',
      lampiran_size_bytes: 125000,
      lampiran_data_url: null,
      status: 'Draft',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: null,
    },

    // =========================================================================
    // PLANT CASTING
    // KM-01 1.500.000; KK 01 Galon air minum 220.000 Dana Dikeluarkan;
    // KK 02 Pembelian rak sparepart 8.000.000 Disetujui (memicu peringatan "Saldo tidak cukup")
    // =========================================================================
    {
      id: 'tx-cs-km-01',
      unit: 'CASTING',
      jenis: 'KM',
      km_sub_type: 'PENGISIAN_KAS',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:10 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 1500000,
      dibuat_oleh_id: 'usr-cs-admin',
      dibuat_oleh_nama: 'Agus Salim',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'bukti-topup-casting.jpg',
      lampiran_size_bytes: 180000,
      lampiran_data_url: null,
      status: 'Dicatat',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '02/11/2026',
    },
    {
      id: 'tx-cs-kk-01',
      unit: 'CASTING',
      jenis: 'KK',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '30/10/2026 10:00 WIB',
      keterangan: 'Galon air minum',
      nominal: 220000,
      dibuat_oleh_id: 'usr-cs-admin',
      dibuat_oleh_nama: 'Agus Salim',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'nota-galon-casting.jpg',
      lampiran_size_bytes: 165000,
      lampiran_data_url: null,
      status: 'Dana Dikeluarkan',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '30/10/2026',
    },
    {
      id: 'tx-cs-kk-02',
      unit: 'CASTING',
      jenis: 'KK',
      no_bukti: 'KK 02',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '31/10/2026 11:15 WIB',
      keterangan: 'Pembelian rak sparepart',
      nominal: 8000000,
      dibuat_oleh_id: 'usr-cs-admin',
      dibuat_oleh_nama: 'Agus Salim',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'invoice-rak-sparepart.pdf',
      lampiran_size_bytes: 512000,
      lampiran_data_url: null,
      status: 'Disetujui',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: '31/10/2026',
    },

    // =========================================================================
    // PLANT WIRING HARNESS
    // KM-01 1.000.000; KK 01 Servis printer 600.000 Menunggu AM
    // =========================================================================
    {
      id: 'tx-wh-km-01',
      unit: 'WIRING_HARNESS',
      jenis: 'KM',
      km_sub_type: 'PENGISIAN_KAS',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:15 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 1000000,
      dibuat_oleh_id: 'usr-wh-admin',
      dibuat_oleh_nama: 'Wahyu Hidayat',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'bukti-topup-wh.jpg',
      lampiran_size_bytes: 170000,
      lampiran_data_url: null,
      status: 'Dicatat',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '02/11/2026',
    },
    {
      id: 'tx-wh-kk-01',
      unit: 'WIRING_HARNESS',
      jenis: 'KK',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 09:00 WIB',
      keterangan: 'Servis printer',
      nominal: 600000,
      dibuat_oleh_id: 'usr-wh-admin',
      dibuat_oleh_nama: 'Wahyu Hidayat',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'estimasi-servis-printer.jpg',
      lampiran_size_bytes: 210000,
      lampiran_data_url: null,
      status: 'Menunggu AM',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: '02/11/2026',
    },

    // =========================================================================
    // PLANT RUBBER
    // KK 01 Pembelian pel dan sapu 185.000 Menunggu GM;
    // KB 01 Kasbon pembelian material 750.000 Menunggu Dir. Finance
    // =========================================================================
    {
      id: 'tx-rb-kk-01',
      unit: 'RUBBER',
      jenis: 'KK',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 14:20 WIB',
      keterangan: 'Pembelian pel dan sapu',
      nominal: 185000,
      dibuat_oleh_id: 'usr-rb-admin',
      dibuat_oleh_nama: 'Lina Marlina',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'nota-alat-kebersihan.jpg',
      lampiran_size_bytes: 145000,
      lampiran_data_url: null,
      status: 'Menunggu GM',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      tanggal_pengajuan_admin: '01/11/2026',
    },
    {
      id: 'tx-rb-kb-01',
      unit: 'RUBBER',
      jenis: 'KB',
      no_bukti: 'KB 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '01/11/2026 09:40 WIB',
      keterangan: 'Kasbon pembelian material (Peminjam: Eko Prasetyo — Uang Rp 600.000 + Bon Rp 150.000)',
      nominal: 750000,
      dibuat_oleh_id: 'usr-rb-admin',
      dibuat_oleh_nama: 'Lina Marlina',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'bon-sementara-material.jpg',
      lampiran_size_bytes: 230000,
      lampiran_data_url: null,
      status: 'Menunggu Dir. Finance',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: null,
      peminjam: 'Eko Prasetyo',
      tujuan_kasbon: 'Kasbon pembelian material',
      rincian_uang: 600000,
      rincian_bon: 150000,
      kasbon_lunas: false,
      tanggal_pengajuan_admin: '01/11/2026',
    },

    // =========================================================================
    // PLANT EPI
    // KM-01 3.000.000; KK 01 Biaya kurir dokumen 125.000 Dana Dikeluarkan
    // =========================================================================
    {
      id: 'tx-epi-km-01',
      unit: 'EPI',
      jenis: 'KM',
      km_sub_type: 'PENGISIAN_KAS',
      no_bukti: 'KM-01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '02/11/2026 08:20 WIB',
      keterangan: 'Pengisian kas kecil dari bank',
      nominal: 3000000,
      dibuat_oleh_id: 'usr-epi-admin',
      dibuat_oleh_nama: 'Bayu Setiawan',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'bukti-topup-epi.jpg',
      lampiran_size_bytes: 192000,
      lampiran_data_url: null,
      status: 'Dicatat',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '02/11/2026',
    },
    {
      id: 'tx-epi-kk-01',
      unit: 'EPI',
      jenis: 'KK',
      no_bukti: 'KK 01',
      tanggal_transaksi: '02/11/2026',
      waktu_dibuat: '30/10/2026 11:00 WIB',
      keterangan: 'Biaya kurir dokumen',
      nominal: 125000,
      dibuat_oleh_id: 'usr-epi-admin',
      dibuat_oleh_nama: 'Bayu Setiawan',
      dibuat_oleh_peran: 'ADMIN_GA',
      lampiran_nama: 'resi-kurir-epi.jpg',
      lampiran_size_bytes: 138000,
      lampiran_data_url: null,
      status: 'Dana Dikeluarkan',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: '02/11/2026',
      tanggal_pengajuan_admin: '30/10/2026',
    },
  ];

  // ===========================================================================
  // BARIS PERSETUJUAN (1 baris per pejabat per transaksi KK/KB)
  // ===========================================================================
  const approvals: PettyCashApprovalRow[] = [
    // Brake Lining — KK 01 (Semua setuju: AM 29/10, M 30/10, GM 30/10, Kasi Keu 31/10, Dir. Finance 31/10)
    ...buildApprovalRowsForTransaction('tx-bl-kk-01', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '29/10/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
        catatan: 'Kebutuhan ATK rutin plant disetujui.',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '30/10/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
        catatan: 'Sesuai kuota bulanan.',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '30/10/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
        catatan: 'OK lanjut ke Finance.',
      },
      KASI_KEU: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-kasi',
        pejabat_nama: 'Yusuf Maulana',
        catatan: 'Nota valid.',
      },
      DIR_FINANCE: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-dir',
        pejabat_nama: 'Anton Gunawan',
        catatan: 'Disahkan untuk pencairan kas kecil.',
      },
    }),

    // Brake Lining — KK 02 (Menunggu M; AM setuju 02/11/2026)
    ...buildApprovalRowsForTransaction('tx-bl-kk-02', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
        catatan: 'Tamu audit ISO terkonfirmasi.',
      },
    }),

    // Brake Lining — KK 03 (Menunggu Kasi Keu; AM, M, GM sudah setuju)
    ...buildApprovalRowsForTransaction('tx-bl-kk-03', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
        catatan: 'Kerusakan sanitasi perlu segera diperbaiki.',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
        catatan: 'Setuju perbaikan.',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
        catatan: 'Disetujui tahap Diperiksa.',
      },
    }),

    // Brake Lining — KK 04 (Ditolak M, alasan "Lampirkan 3 penawaran harga")
    ...buildApprovalRowsForTransaction('tx-bl-kk-04', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
        catatan: 'Kebutuhan APD lini produksi.',
      },
      M: {
        keputusan: 'Tolak',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
        catatan: 'Lampirkan 3 penawaran harga',
      },
    }),

    // Brake Lining — KB 01 (Disetujui penuh, belum Dana Dikeluarkan)
    ...buildApprovalRowsForTransaction('tx-bl-kb-01', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
        catatan: 'Surat tugas valid.',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
        catatan: 'Disetujui.',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
        catatan: 'OK.',
      },
      KASI_KEU: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-kasi',
        pejabat_nama: 'Yusuf Maulana',
        catatan: 'Rincian Uang + Bon sesuai.',
      },
      DIR_FINANCE: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-dir',
        pejabat_nama: 'Anton Gunawan',
        catatan: 'Disahkan, siap dicairkan Admin GA.',
      },
    }),

    // Brake Lining — KK 05 (Draft — belum diajukan)
    ...buildApprovalRowsForTransaction('tx-bl-kk-05', jenjang),

    // Casting — KK 01 (Dana Dikeluarkan)
    ...buildApprovalRowsForTransaction('tx-cs-kk-01', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '30/10/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '30/10/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
      },
      KASI_KEU: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-kasi',
        pejabat_nama: 'Yusuf Maulana',
      },
      DIR_FINANCE: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-dir',
        pejabat_nama: 'Anton Gunawan',
      },
    }),

    // Casting — KK 02 (Disetujui penuh 8.000.000)
    ...buildApprovalRowsForTransaction('tx-cs-kk-02', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
      },
      KASI_KEU: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-kasi',
        pejabat_nama: 'Yusuf Maulana',
      },
      DIR_FINANCE: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-dir',
        pejabat_nama: 'Anton Gunawan',
      },
    }),

    // Wiring Harness — KK 01 (Menunggu AM)
    ...buildApprovalRowsForTransaction('tx-wh-kk-01', jenjang),

    // Rubber — KK 01 (Menunggu GM)
    ...buildApprovalRowsForTransaction('tx-rb-kk-01', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
      },
    }),

    // Rubber — KB 01 (Menunggu Dir. Finance)
    ...buildApprovalRowsForTransaction('tx-rb-kb-01', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
      },
      KASI_KEU: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '02/11/2026',
        pejabat_id: 'usr-hq-kasi',
        pejabat_nama: 'Yusuf Maulana',
      },
    }),

    // EPI — KK 01 (Dana Dikeluarkan)
    ...buildApprovalRowsForTransaction('tx-epi-kk-01', jenjang, {
      AM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '30/10/2026',
        pejabat_id: 'usr-hq-am',
        pejabat_nama: 'Budi Santoso',
      },
      M: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '30/10/2026',
        pejabat_id: 'usr-hq-m',
        pejabat_nama: 'Hendra Wijaya',
      },
      GM: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-gm',
        pejabat_nama: 'Ratna Dewi',
      },
      KASI_KEU: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '31/10/2026',
        pejabat_id: 'usr-hq-kasi',
        pejabat_nama: 'Yusuf Maulana',
      },
      DIR_FINANCE: {
        keputusan: 'Setuju',
        tanggal_persetujuan: '01/11/2026',
        pejabat_id: 'usr-hq-dir',
        pejabat_nama: 'Anton Gunawan',
      },
    }),
  ];

  // ===========================================================================
  // LOG AUDIT AWAL (Tidak Bisa Dihapus)
  // ===========================================================================
  const auditLogs: PettyCashAuditLog[] = [
    {
      id: 'aud-01',
      waktu: '02/11/2026 08:05',
      pelaku_nama: 'Dedi Pratama',
      pelaku_peran: 'Admin GA (Brake Lining)',
      unit: 'BRAKE_LINING',
      no_bukti: 'KM-01',
      aksi: 'Catat Kas Masuk (Debit)',
      status_asal: '-',
      status_tujuan: 'Dicatat',
      keterangan: 'Pengisian kas kecil dari bank sebesar Rp 2.000.000',
    },
    {
      id: 'aud-02',
      waktu: '02/11/2026 08:25',
      pelaku_nama: 'Dedi Pratama',
      pelaku_peran: 'Admin GA (Brake Lining)',
      unit: 'BRAKE_LINING',
      no_bukti: 'KK 01',
      aksi: 'Catat Dana Dikeluarkan (Kredit)',
      status_asal: 'Disetujui',
      status_tujuan: 'Dana Dikeluarkan',
      keterangan: 'Pencairan dana Pembelian ATK Kantor sebesar Rp 350.000',
    },
    {
      id: 'aud-03',
      waktu: '02/11/2026 08:45',
      pelaku_nama: 'Budi Santoso',
      pelaku_peran: 'AM (Headquarter)',
      unit: 'BRAKE_LINING',
      no_bukti: 'KK 02',
      aksi: 'Persetujuan Tahap ② (AM)',
      status_asal: 'Menunggu AM',
      status_tujuan: 'Menunggu M',
      keterangan: 'Menyetujui KK 02 Konsumsi tamu audit (Rp 275.000)',
    },
    {
      id: 'aud-04',
      waktu: '02/11/2026 09:00',
      pelaku_nama: 'Hendra Wijaya',
      pelaku_peran: 'M (Headquarter)',
      unit: 'BRAKE_LINING',
      no_bukti: 'KK 04',
      aksi: 'Penolakan Tahap ② (M)',
      status_asal: 'Menunggu M',
      status_tujuan: 'Ditolak',
      keterangan: 'Ditolak: Lampirkan 3 penawaran harga',
    },
    {
      id: 'aud-05',
      waktu: '02/11/2026 09:10',
      pelaku_nama: 'Siti Aminah',
      pelaku_peran: 'Staff GA (Brake Lining)',
      unit: 'BRAKE_LINING',
      no_bukti: 'KK 05',
      aksi: 'Simpan Draft KK',
      status_asal: '-',
      status_tujuan: 'Draft',
      keterangan: 'Membuat draft KK 05 Fotokopi dokumen (Rp 150.000)',
    },
  ];

  // ===========================================================================
  // NOTIFIKASI DALAM APLIKASI (Ikon Lonceng)
  // ===========================================================================
  const notifications: PettyCashNotification[] = [
    {
      id: 'notif-01',
      waktu: '02/11/2026 09:00',
      target_unit: 'BRAKE_LINING',
      judul: 'KK 04 Ditolak oleh M (Hendra Wijaya)',
      pesan:
        'Transaksi KK 04 (Pembelian sarung tangan APD - Rp 900.000) ditolak. Alasan: "Lampirkan 3 penawaran harga". Silakan revisi dan ajukan ulang oleh Admin GA.',
      no_bukti: 'KK 04',
      sudah_dibaca: false,
    },
    {
      id: 'notif-02',
      waktu: '02/11/2026 08:50',
      target_unit: 'BRAKE_LINING',
      judul: 'KB 01 Disetujui Penuh — Siap Pencairan Dana',
      pesan:
        'Kasbon KB 01 (Kasbon perjalanan dinas - Rp 1.200.000) telah disahkan Dir. Finance dan siap dicatat Dana Dikeluarkan oleh Admin GA.',
      no_bukti: 'KB 01',
      sudah_dibaca: false,
    },
    {
      id: 'notif-03',
      waktu: '02/11/2026 09:00',
      target_peran: 'AM',
      judul: 'Giliran Persetujuan AM: KK 01 (Wiring Harness)',
      pesan:
        'Transaksi KK 01 (Servis printer - Rp 600.000) dari Plant Wiring Harness menunggu pemeriksaan AM.',
      no_bukti: 'KK 01',
      sudah_dibaca: false,
    },
    {
      id: 'notif-04',
      waktu: '02/11/2026 08:45',
      target_peran: 'M',
      judul: 'Giliran Persetujuan M: KK 02 (Brake Lining)',
      pesan:
        'Transaksi KK 02 (Konsumsi tamu audit - Rp 275.000) dari Plant Brake Lining menunggu pemeriksaan M.',
      no_bukti: 'KK 02',
      sudah_dibaca: false,
    },
    {
      id: 'notif-05',
      waktu: '02/11/2026 08:40',
      target_peran: 'GM',
      judul: 'Giliran Persetujuan GM: KK 01 (Rubber)',
      pesan:
        'Transaksi KK 01 (Pembelian pel dan sapu - Rp 185.000) dari Plant Rubber menunggu pemeriksaan GM.',
      no_bukti: 'KK 01',
      sudah_dibaca: false,
    },
    {
      id: 'notif-06',
      waktu: '02/11/2026 08:35',
      target_peran: 'KASI_KEU',
      judul: 'Giliran Pengesahan Kasi Keu: KK 03 (Brake Lining)',
      pesan:
        'Transaksi KK 03 (Perbaikan keran toilet - Rp 480.000) dari Plant Brake Lining menunggu pengesahan Kasi Keu.',
      no_bukti: 'KK 03',
      sudah_dibaca: false,
    },
    {
      id: 'notif-07',
      waktu: '02/11/2026 08:30',
      target_peran: 'DIR_FINANCE',
      judul: 'Giliran Pengesahan Dir. Finance: KB 01 (Rubber)',
      pesan:
        'Transaksi KB 01 (Kasbon pembelian material - Rp 750.000) dari Plant Rubber menunggu pengesahan akhir Dir. Finance.',
      no_bukti: 'KB 01',
      sudah_dibaca: false,
    },
    {
      id: 'notif-08',
      waktu: '02/11/2026 08:55',
      target_unit: 'CASTING',
      judul: 'KK 02 Disetujui Penuh (Rp 8.000.000)',
      pesan:
        'KK 02 (Pembelian rak sparepart - Rp 8.000.000) telah disetujui penuh. Perhatian: Saldo berjalan Plant Casting saat ini Rp 5.280.000.',
      no_bukti: 'KK 02',
      sudah_dibaca: false,
    },
  ];

  return {
    users: INITIAL_PETTY_CASH_USERS,
    jenjangConfig: jenjang,
    openingBalances02Nov: { ...INITIAL_OPENING_BALANCES_02_NOV },
    transactions,
    approvals,
    closedDatesByUnit: {} as Record<string, { closedAt: string; closedBy: string }>,
    auditLogs,
    notifications,
    lastActiveSystemDate: '02/11/2026',
  };
}

// =============================================================================
// KALKULATOR SALDO HARIAN & BUKU KAS PER UNIT (Aturan Bisnis #5, #6, #10)
// =============================================================================
export interface ComputedLedgerRow {
  no: number;
  tx: PettyCashTransaction;
  ref: string;
  debit: number;
  kredit: number;
  runningBalance: number;
  keteranganTtd: string; // Penanda ①②③ jenjang selesai
}

export interface ComputedUnitDayLedger {
  unit: PlantUnitId;
  unitName: string;
  tanggal: string; // DD/MM/YYYY
  saldoAwal: number;
  rows: ComputedLedgerRow[];
  totalDebit: number;
  totalKredit: number;
  saldoAkhir: number;
  statusSaldo: 'Positif' | 'Minus';
  isClosed: boolean;
  closedInfo?: { closedAt: string; closedBy: string };
}

export function computeUnitLedgerForDate(params: {
  unit: PlantUnitId;
  tanggal: string; // DD/MM/YYYY
  openingBalances02Nov: Record<PlantUnitId, number>;
  transactions: PettyCashTransaction[];
  approvals: PettyCashApprovalRow[];
  closedDatesByUnit: Record<string, { closedAt: string; closedBy: string }>;
}): ComputedUnitDayLedger {
  const {
    unit,
    tanggal,
    openingBalances02Nov,
    transactions,
    approvals,
    closedDatesByUnit,
  } = params;

  const unitInfo = PLANT_UNITS.find((u) => u.id === unit)!;
  const baseOpening = openingBalances02Nov[unit] ?? unitInfo.initialBalance02Nov;

  // Hitung mutasi sebelum tanggal yang diminta (agar Saldo Awal Hari ke-2 otomatis = Saldo Akhir Kemarin)
  const targetIso = tanggal.split('/').reverse().join('-');
  const baseIso = '2026-11-02';

  let saldoAwal = baseOpening;
  if (targetIso > baseIso) {
    const priorTxs = transactions.filter((t) => {
      if (t.unit !== unit) return false;
      const effectiveDate =
        t.jenis === 'KM'
          ? t.tanggal_transaksi
          : t.status === 'Dana Dikeluarkan'
          ? t.tanggal_dana_keluar || t.tanggal_transaksi
          : null;
      if (!effectiveDate) return false;
      const effIso = effectiveDate.split('/').reverse().join('-');
      return effIso >= baseIso && effIso < targetIso;
    });

    for (const pt of priorTxs) {
      if (pt.jenis === 'KM' && pt.status === 'Dicatat') {
        saldoAwal += pt.nominal;
      } else if (
        (pt.jenis === 'KK' || pt.jenis === 'KB') &&
        pt.status === 'Dana Dikeluarkan'
      ) {
        saldoAwal -= pt.nominal;
      }
    }
  }

  // Filter transaksi yang efektif mengubah buku kas pada tanggal tersebut:
  // - KM berstatus 'Dicatat' pada tanggal_transaksi === tanggal
  // - KK / KB HANYA yang berstatus 'Dana Dikeluarkan' pada tanggal_dana_keluar (atau tanggal_transaksi) === tanggal
  const effectiveTxs = transactions.filter((t) => {
    if (t.unit !== unit) return false;
    if (t.jenis === 'KM' && t.status === 'Dicatat') {
      return t.tanggal_transaksi === tanggal;
    }
    if (
      (t.jenis === 'KK' || t.jenis === 'KB') &&
      t.status === 'Dana Dikeluarkan'
    ) {
      return (t.tanggal_dana_keluar || t.tanggal_transaksi) === tanggal;
    }
    return false;
  });

  let running = saldoAwal;
  let totalDebit = 0;
  let totalKredit = 0;

  const rows: ComputedLedgerRow[] = effectiveTxs.map((tx, index) => {
    const isDebit = tx.jenis === 'KM';
    const debit = isDebit ? tx.nominal : 0;
    const kredit = !isDebit ? tx.nominal : 0;
    running = running + debit - kredit;
    totalDebit += debit;
    totalKredit += kredit;

    // Penanda ①②③ jenjang selesai untuk Tabel 1
    let keteranganTtd = '① Diajukan GA (Kas Masuk)';
    if (tx.jenis === 'KK' || tx.jenis === 'KB') {
      const txApprovals = approvals.filter((a) => a.transaksi_id === tx.id);
      const tahap2Done = txApprovals
        .filter((a) => a.tahap === '② Diperiksa')
        .every((a) => a.keputusan === 'Setuju');
      const tahap3Done = txApprovals
        .filter((a) => a.tahap === '③ Disahkan')
        .every((a) => a.keputusan === 'Setuju');

      const badges: string[] = [];
      if (tx.tanggal_pengajuan_admin) badges.push('① Diajukan');
      if (tahap2Done) badges.push('② Diperiksa');
      if (tahap3Done) badges.push('③ Disahkan');
      keteranganTtd =
        badges.length > 0 ? `${badges.join(' · ')} (Lengkap)` : '①②③ Selesai';
    }

    return {
      no: index + 1,
      tx,
      ref: tx.no_bukti,
      debit,
      kredit,
      runningBalance: running,
      keteranganTtd,
    };
  });

  const closeKey = `${unit}_${tanggal}`;
  const closedInfo = closedDatesByUnit[closeKey];

  return {
    unit,
    unitName: unitInfo.name,
    tanggal,
    saldoAwal,
    rows,
    totalDebit,
    totalKredit,
    saldoAkhir: running,
    statusSaldo: running >= 0 ? 'Positif' : 'Minus',
    isClosed: Boolean(closedInfo),
    closedInfo,
  };
}
