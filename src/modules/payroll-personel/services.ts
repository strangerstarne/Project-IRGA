import {
  USER_PROFILES,
  QA_PEMESAN_PROFILE,
  GM_TOP_MANAGEMENT_PROFILE,
  ASMAN_IRGA_PROFILE,
  NON_STAF_OPERATOR_PROFILE,
} from '../../data/mockData';
import { DEMO_EMPLOYEE_USERS } from '../../data/lproSeed';
import {
  BuktiPotongPph21Record,
  CreatePengajuanPayload,
  DokumenPersonelRecord,
  IPayrollService,
  IPersonelService,
  KomponenPenjelasanItem,
  PayslipRecord,
  PengajuanPerubahanDataRecord,
  ProfilPersonelRecord,
  RiwayatJabatanRecord,
} from './types';

interface BaseEmployeeIdentity {
  nik: string;
  nama: string;
  jabatan: string;
  level: 'Direksi / Top Management' | 'Manajerial' | 'Supervisor / Koordinator' | 'Staf' | 'Operator / Driver';
  departemen: string;
  plant: string;
  tanggalMasuk: string;
  statusKepegawaian: string;
  atasanLangsung: string;
  emailKorporat: string;
  gajiPokok: number;
  tunjanganJabatan: number;
  tunjanganTransportMakan: number;
  lemburBasis: number;
  potonganLain: number;
  statusPtkp: string;
}

/**
 * 12 Periode Slip Gaji (2025-10 s/d 2026-09)
 * Urutan menurun (terbaru di atas untuk pemilih periode & tabel).
 */
export const PAYROLL_PERIODS_12: Array<{
  periode: string;
  periodeLabel: string;
  tanggalTerbit: string;
  lemburFactor: number;
  jamLemburBase: number;
}> = [
  { periode: '2026-09', periodeLabel: 'September 2026', tanggalTerbit: '2026-09-25', lemburFactor: 1.05, jamLemburBase: 14 },
  { periode: '2026-08', periodeLabel: 'Agustus 2026', tanggalTerbit: '2026-08-25', lemburFactor: 1.15, jamLemburBase: 16 },
  { periode: '2026-07', periodeLabel: 'Juli 2026', tanggalTerbit: '2026-07-25', lemburFactor: 0.92, jamLemburBase: 12 },
  { periode: '2026-06', periodeLabel: 'Juni 2026', tanggalTerbit: '2026-06-25', lemburFactor: 1.0, jamLemburBase: 13 },
  { periode: '2026-05', periodeLabel: 'Mei 2026', tanggalTerbit: '2026-05-25', lemburFactor: 1.18, jamLemburBase: 17 },
  { periode: '2026-04', periodeLabel: 'April 2026', tanggalTerbit: '2026-04-25', lemburFactor: 0.85, jamLemburBase: 10 },
  { periode: '2026-03', periodeLabel: 'Maret 2026', tanggalTerbit: '2026-03-25', lemburFactor: 1.1, jamLemburBase: 15 },
  { periode: '2026-02', periodeLabel: 'Februari 2026', tanggalTerbit: '2026-02-25', lemburFactor: 0.9, jamLemburBase: 11 },
  { periode: '2026-01', periodeLabel: 'Januari 2026', tanggalTerbit: '2026-01-25', lemburFactor: 0.96, jamLemburBase: 12 },
  { periode: '2025-12', periodeLabel: 'Desember 2025', tanggalTerbit: '2025-12-24', lemburFactor: 1.22, jamLemburBase: 18 },
  { periode: '2025-11', periodeLabel: 'November 2025', tanggalTerbit: '2025-11-25', lemburFactor: 1.02, jamLemburBase: 13 },
  { periode: '2025-10', periodeLabel: 'Oktober 2025', tanggalTerbit: '2025-10-25', lemburFactor: 0.88, jamLemburBase: 11 },
];

/**
 * Membangun daftar identitas personel dari pengguna yang SUDAH ADA di aplikasi
 * (baik profil sesi MY IPG / I-MOVE maupun sesi pengguna L-PRO).
 */
function buildExistingEmployeesRegistry(): Map<string, BaseEmployeeIdentity> {
  const registry = new Map<string, BaseEmployeeIdentity>();

  // 1. Pengguna dari USER_PROFILES & profil login MY IPG lainnya
  const myIpgUsers: BaseEmployeeIdentity[] = [
    {
      nik: USER_PROFILES.TOP_MANAGEMENT.nik, // IPG-0002
      nama: USER_PROFILES.TOP_MANAGEMENT.name,
      jabatan: 'Board of Directors / Direktur Operasional',
      level: 'Direksi / Top Management',
      departemen: USER_PROFILES.TOP_MANAGEMENT.department,
      plant: 'Korporat — Head Office Surabaya',
      tanggalMasuk: '2012-05-02',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Presiden Direktur PT Indoprima Gemilang',
      emailKorporat: USER_PROFILES.TOP_MANAGEMENT.email,
      gajiPokok: 42500000,
      tunjanganJabatan: 9500000,
      tunjanganTransportMakan: 3000000,
      lemburBasis: 0,
      potonganLain: 250000,
      statusPtkp: 'K/2',
    },
    {
      nik: GM_TOP_MANAGEMENT_PROFILE.nik, // IPG-0015
      nama: GM_TOP_MANAGEMENT_PROFILE.name,
      jabatan: 'General Manager Corporate Operations',
      level: 'Direksi / Top Management',
      departemen: GM_TOP_MANAGEMENT_PROFILE.department,
      plant: 'Korporat — Head Office Surabaya',
      tanggalMasuk: '2014-02-10',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Drs. Bambang Suryanto, M.B.A. (IPG-0002)',
      emailKorporat: GM_TOP_MANAGEMENT_PROFILE.email,
      gajiPokok: 34500000,
      tunjanganJabatan: 7500000,
      tunjanganTransportMakan: 2500000,
      lemburBasis: 0,
      potonganLain: 200000,
      statusPtkp: 'K/2',
    },
    {
      nik: USER_PROFILES.MANAJERIAL_IRGA_UP.nik, // IPG-0108
      nama: USER_PROFILES.MANAJERIAL_IRGA_UP.name,
      jabatan: 'GM Administration & Manajerial IRGA Up',
      level: 'Manajerial',
      departemen: USER_PROFILES.MANAJERIAL_IRGA_UP.department,
      plant: 'Korporat — Plant 1 & 2 Surabaya',
      tanggalMasuk: '2016-04-04',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Drs. Bambang Suryanto, M.B.A. (IPG-0002)',
      emailKorporat: USER_PROFILES.MANAJERIAL_IRGA_UP.email,
      gajiPokok: 21500000,
      tunjanganJabatan: 4500000,
      tunjanganTransportMakan: 1850000,
      lemburBasis: 0,
      potonganLain: 175000,
      statusPtkp: 'K/2',
    },
    {
      nik: ASMAN_IRGA_PROFILE.nik, // IPG-0214
      nama: ASMAN_IRGA_PROFILE.name,
      jabatan: 'Asisten Manajer Divisi IRGA',
      level: 'Manajerial',
      departemen: ASMAN_IRGA_PROFILE.department,
      plant: 'Korporat — Plant 1 & 2 Surabaya',
      tanggalMasuk: '2018-07-16',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Ir. Hendro Wibowo, M.M. (IPG-0108)',
      emailKorporat: ASMAN_IRGA_PROFILE.email,
      gajiPokok: 14800000,
      tunjanganJabatan: 3100000,
      tunjanganTransportMakan: 1500000,
      lemburBasis: 0,
      potonganLain: 140000,
      statusPtkp: 'K/1',
    },
    {
      nik: USER_PROFILES.IR_LEGAL_STAFF.nik, // IPG-1420
      nama: USER_PROFILES.IR_LEGAL_STAFF.name,
      jabatan: 'IR-Legal Staff (Perizinan & Hubungan Industrial)',
      level: 'Staf',
      departemen: USER_PROFILES.IR_LEGAL_STAFF.department,
      plant: 'Korporat — Plant 1 Surabaya',
      tanggalMasuk: '2021-08-02',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Ir. Hendro Wibowo, M.M. (IPG-0108)',
      emailKorporat: USER_PROFILES.IR_LEGAL_STAFF.email,
      gajiPokok: 7650000,
      tunjanganJabatan: 1350000,
      tunjanganTransportMakan: 1100000,
      lemburBasis: 720000,
      potonganLain: 100000,
      statusPtkp: 'TK/0',
    },
    {
      nik: USER_PROFILES.ADMIN_GA.nik, // IPG-0452
      nama: USER_PROFILES.ADMIN_GA.name,
      jabatan: 'Admin General Affairs (Koordinator GA)',
      level: 'Supervisor / Koordinator',
      departemen: USER_PROFILES.ADMIN_GA.department,
      plant: 'Plant 2 Surabaya',
      tanggalMasuk: '2019-03-11',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Ir. Hendro Wibowo, M.M. (IPG-0108)',
      emailKorporat: USER_PROFILES.ADMIN_GA.email,
      gajiPokok: 9400000,
      tunjanganJabatan: 1750000,
      tunjanganTransportMakan: 1200000,
      lemburBasis: 850000,
      potonganLain: 120000,
      statusPtkp: 'K/1',
    },
    {
      nik: USER_PROFILES.STAF_GA.nik, // IPG-1890
      nama: USER_PROFILES.STAF_GA.name,
      jabatan: 'Staf GA — Fleet Dispatcher & Operasional',
      level: 'Staf',
      departemen: USER_PROFILES.STAF_GA.department,
      plant: 'Plant 2 Surabaya',
      tanggalMasuk: '2022-01-10',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Budi Santoso, S.T. (IPG-0452)',
      emailKorporat: USER_PROFILES.STAF_GA.email,
      gajiPokok: 6950000,
      tunjanganJabatan: 1150000,
      tunjanganTransportMakan: 1050000,
      lemburBasis: 780000,
      potonganLain: 95000,
      statusPtkp: 'K/1',
    },
    {
      nik: USER_PROFILES.DRIVER.nik, // DRV-0891
      nama: USER_PROFILES.DRIVER.name,
      jabatan: 'Driver Operasional Armada (SIM B1 Umum)',
      level: 'Operator / Driver',
      departemen: USER_PROFILES.DRIVER.department,
      plant: 'Pool Armada Plant 2 Surabaya',
      tanggalMasuk: '2023-05-15',
      statusKepegawaian: 'Karyawan Kontrak (PKWT)',
      atasanLangsung: 'Eko Prasetyo, A.Md. (IPG-1890)',
      emailKorporat: USER_PROFILES.DRIVER.email,
      gajiPokok: 5350000,
      tunjanganJabatan: 650000,
      tunjanganTransportMakan: 950000,
      lemburBasis: 1150000,
      potonganLain: 75000,
      statusPtkp: 'K/1',
    },
    {
      nik: NON_STAF_OPERATOR_PROFILE.nik, // IPG-9041
      nama: NON_STAF_OPERATOR_PROFILE.name,
      jabatan: 'Operator Harian Lepas (Non-Staf)',
      level: 'Operator / Driver',
      departemen: NON_STAF_OPERATOR_PROFILE.department,
      plant: 'Plant 2 Surabaya',
      tanggalMasuk: '2025-04-01',
      statusKepegawaian: 'Karyawan Kontrak (PKWT)',
      atasanLangsung: 'Budi Santoso, S.T. (IPG-0452)',
      emailKorporat: NON_STAF_OPERATOR_PROFILE.email,
      gajiPokok: 4950000,
      tunjanganJabatan: 450000,
      tunjanganTransportMakan: 850000,
      lemburBasis: 650000,
      potonganLain: 60000,
      statusPtkp: 'TK/0',
    },
    {
      nik: USER_PROFILES.PEMESAN.nik, // IPG-2104
      nama: USER_PROFILES.PEMESAN.name,
      jabatan: 'Purchasing & Procurement Staff',
      level: 'Staf',
      departemen: USER_PROFILES.PEMESAN.department,
      plant: 'Korporat — Plant 1 Surabaya',
      tanggalMasuk: '2021-09-01',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Manajer Purchasing & Supply Chain',
      emailKorporat: USER_PROFILES.PEMESAN.email,
      gajiPokok: 7250000,
      tunjanganJabatan: 1200000,
      tunjanganTransportMakan: 1050000,
      lemburBasis: 640000,
      potonganLain: 90000,
      statusPtkp: 'K/0',
    },
    {
      nik: QA_PEMESAN_PROFILE.nik, // IPG-3829
      nama: QA_PEMESAN_PROFILE.name,
      jabatan: 'Quality Assurance (QA/QC) Staff',
      level: 'Staf',
      departemen: QA_PEMESAN_PROFILE.department,
      plant: 'Plant 1 Surabaya',
      tanggalMasuk: '2023-02-06',
      statusKepegawaian: 'Karyawan Tetap (PKWTT)',
      atasanLangsung: 'Manajer Quality Assurance',
      emailKorporat: QA_PEMESAN_PROFILE.email,
      gajiPokok: 7100000,
      tunjanganJabatan: 1150000,
      tunjanganTransportMakan: 1050000,
      lemburBasis: 690000,
      potonganLain: 85000,
      statusPtkp: 'TK/0',
    },
  ];

  for (const emp of myIpgUsers) {
    registry.set(emp.nik, emp);
  }

  // 2. Pengguna dari DEMO_EMPLOYEE_USERS (L-PRO SessionContext)
  for (const u of DEMO_EMPLOYEE_USERS) {
    if (registry.has(u.nik)) continue;

    let gajiPokok = 6750000;
    let tunjanganJabatan = 1100000;
    let tunjanganTransportMakan = 1000000;
    let lemburBasis = 720000;
    let potonganLain = 90000;
    let levelLabel: BaseEmployeeIdentity['level'] = 'Staf';
    let atasanLangsung = 'Ir. Hendro Wibowo, M.M. (IPG-0108)';

    if (u.level_jabatan === 'TOP') {
      gajiPokok = 42500000;
      tunjanganJabatan = 9500000;
      tunjanganTransportMakan = 3000000;
      lemburBasis = 0;
      potonganLain = 250000;
      levelLabel = 'Direksi / Top Management';
      atasanLangsung = 'Presiden Direktur PT Indoprima Gemilang';
    } else if (u.level_jabatan === 'MANAJER') {
      gajiPokok = 18500000;
      tunjanganJabatan = 3600000;
      tunjanganTransportMakan = 1650000;
      lemburBasis = 0;
      potonganLain = 150000;
      levelLabel = 'Manajerial';
      atasanLangsung = 'Direktur Operasional (IPG-12-0002)';
    } else if (u.level_jabatan === 'SUPERVISOR') {
      gajiPokok = 9800000;
      tunjanganJabatan = 1650000;
      tunjanganTransportMakan = 1150000;
      lemburBasis = 920000;
      potonganLain = 115000;
      levelLabel = 'Supervisor / Koordinator';
      atasanLangsung = 'Manajer Departemen Terkait';
    } else if (u.level_jabatan === 'OPERATOR') {
      gajiPokok = 5250000;
      tunjanganJabatan = 550000;
      tunjanganTransportMakan = 900000;
      lemburBasis = 1100000;
      potonganLain = 70000;
      levelLabel = 'Operator / Driver';
      atasanLangsung = 'Hendra Gunawan (Supervisor Produksi)';
    }

    registry.set(u.nik, {
      nik: u.nik,
      nama: u.nama,
      jabatan: u.jabatan,
      level: levelLabel,
      departemen: u.departemen,
      plant: u.plant,
      tanggalMasuk: u.tanggal_masuk,
      statusKepegawaian:
        u.status_kerja === 'PKWTT'
          ? 'Karyawan Tetap (PKWTT)'
          : 'Karyawan Kontrak (PKWT)',
      atasanLangsung,
      emailKorporat: `${u.nama.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.').replace(/^\.|\.$/g, '')}@indoprima.co.id`,
      gajiPokok,
      tunjanganJabatan,
      tunjanganTransportMakan,
      lemburBasis,
      potonganLain,
      statusPtkp: u.level_jabatan === 'TOP' || u.level_jabatan === 'MANAJER' ? 'K/2' : 'K/1',
    });
  }

  return registry;
}

const EMPLOYEE_REGISTRY = buildExistingEmployeesRegistry();

/**
 * Menghasilkan variansi lembur kecil yang deterministik per NIK & indeks bulan
 */
function computeNikMonthVariation(nik: string, monthIdx: number): number {
  let hash = 0;
  for (let i = 0; i < nik.length; i++) {
    hash = (hash * 31 + nik.charCodeAt(i)) % 997;
  }
  const delta = ((hash + monthIdx * 17) % 9) - 4; // -4 s/d +4
  return 1 + delta * 0.015; // +/- 6%
}

function buildAllPayslips(): PayslipRecord[] {
  const records: PayslipRecord[] = [];

  EMPLOYEE_REGISTRY.forEach((emp) => {
    PAYROLL_PERIODS_12.forEach((periodItem, idx) => {
      const nikVar = computeNikMonthVariation(emp.nik, idx);
      const gajiPokok = emp.gajiPokok;
      const tunjanganJabatan = emp.tunjanganJabatan;
      const tunjanganTransportMakan = emp.tunjanganTransportMakan;
      const lembur =
        emp.lemburBasis > 0
          ? Math.round((emp.lemburBasis * periodItem.lemburFactor * nikVar) / 5000) * 5000
          : 0;
      const jamLembur =
        emp.lemburBasis > 0
          ? Math.max(4, Math.round(periodItem.jamLemburBase * nikVar))
          : 0;

      const totalPendapatan =
        gajiPokok + tunjanganJabatan + tunjanganTransportMakan + lembur;

      // Potongan standar korporat:
      // BPJS Ketenagakerjaan (JHT 2% + JP 1% karyawan = 3% dari Gaji Pokok + Tunjangan Tetap)
      const dasarBpjs = gajiPokok + tunjanganJabatan;
      const bpjsKetenagakerjaan = Math.round((dasarBpjs * 0.03) / 1000) * 1000;
      // BPJS Kesehatan (1% karyawan, batas atas upah sesuai ketentuan)
      const bpjsKesehatan = Math.round((Math.min(dasarBpjs, 12000000) * 0.01) / 1000) * 1000;
      // PPh 21 bulanan proporsional sesuai tarif efektif
      const tarifEfektifPph =
        emp.level === 'Direksi / Top Management'
          ? 0.11
          : emp.level === 'Manajerial'
          ? 0.065
          : emp.level === 'Supervisor / Koordinator'
          ? 0.035
          : emp.level === 'Staf'
          ? 0.022
          : 0.012;
      const pph21 = Math.round((totalPendapatan * tarifEfektifPph) / 1000) * 1000;
      const potonganLain = emp.potonganLain;

      const totalPotongan =
        bpjsKetenagakerjaan + bpjsKesehatan + pph21 + potonganLain;
      const takeHomePay = totalPendapatan - totalPotongan;

      records.push({
        id: `SLIP-${emp.nik}-${periodItem.periode}`,
        nik: emp.nik,
        nama: emp.nama,
        jabatan: emp.jabatan,
        level: emp.level,
        departemen: emp.departemen,
        plant: emp.plant,
        statusKepegawaian: emp.statusKepegawaian,
        periode: periodItem.periode,
        periodeLabel: periodItem.periodeLabel,
        tanggalTerbit: periodItem.tanggalTerbit,
        jamLembur,
        pendapatan: {
          gajiPokok,
          tunjanganJabatan,
          tunjanganTransportMakan,
          lembur,
        },
        potongan: {
          bpjsKetenagakerjaan,
          bpjsKesehatan,
          pph21,
          potonganLain,
        },
        totalPendapatan,
        totalPotongan,
        takeHomePay,
        badgeDemo: 'DATA DEMO - nilai fiktif',
      });
    });
  });

  return records;
}

const ALL_PAYSLIPS_STORE: PayslipRecord[] = buildAllPayslips();

const KOMPONEN_PENJELASAN_LIST: KomponenPenjelasanItem[] = [
  {
    kode: 'INC-01',
    nama: 'Gaji Pokok',
    kategori: 'Pendapatan',
    rumusSingkat: 'Tetap per bulan sesuai Golongan & Struktur Skala Upah',
    penjelasan:
      'Imbalan dasar tetap yang dibayarkan perusahaan setiap bulan berdasarkan jabatan, golongan/level, dan masa kerja sesuai Perjanjian Kerja / SK Pengangkatan.',
  },
  {
    kode: 'INC-02',
    nama: 'Tunjangan Jabatan',
    kategori: 'Pendapatan',
    rumusSingkat: 'Tetap per bulan sesuai Level Tanggung Jawab Struktural/Fungsional',
    penjelasan:
      'Tunjangan tetap atas tanggung jawab struktural maupun fungsional pada posisi kerja yang diemban karyawan di PT Indoprima Gemilang.',
  },
  {
    kode: 'INC-03',
    nama: 'Tunjangan Transport dan Makan',
    kategori: 'Pendapatan',
    rumusSingkat: 'Komponen operasional kehadiran bulanan karyawan',
    penjelasan:
      'Dukungan biaya transportasi dan konsumsi harian selama hari kerja efektif pada periode penggajian berjalan.',
  },
  {
    kode: 'INC-04',
    nama: 'Lembur',
    kategori: 'Pendapatan',
    rumusSingkat: 'Jam Lembur Terverifikasi × Tarif Upah Lembur (Sesuai Kepmenaker)',
    penjelasan:
      'Kompensasi atas jam kerja lembur di luar jam kerja normal yang telah disetujui atasan langsung dan terverifikasi pada sistem presensi.',
  },
  {
    kode: 'DED-01',
    nama: 'BPJS Ketenagakerjaan',
    kategori: 'Potongan',
    rumusSingkat: '3% × (Gaji Pokok + Tunjangan Jabatan) [JHT 2% + JP 1%]',
    penjelasan:
      'Iuran wajib porsi pekerja untuk program Jaminan Hari Tua (2%) dan Jaminan Pensiun (1%). Porsi pemberi kerja ditanggung langsung oleh perusahaan.',
  },
  {
    kode: 'DED-02',
    nama: 'BPJS Kesehatan',
    kategori: 'Potongan',
    rumusSingkat: '1% × Dasar Upah BPJS Kesehatan (Maks. Plafon Regulasi)',
    penjelasan:
      'Iuran wajib kepesertaan Jaminan Kesehatan Nasional (JKN) porsi pekerja sebesar 1%, sedangkan 4% ditanggung oleh perusahaan.',
  },
  {
    kode: 'DED-03',
    nama: 'PPh 21',
    kategori: 'Potongan',
    rumusSingkat: 'Tarif Efektif Rata-Rata (TER) / Pasal 17 UU HPP atas Penghasilan Bruto',
    penjelasan:
      'Potongan Pajak Penghasilan Pasal 21 bulanan sesuai status PTKP karyawan dan ketentuan perpajakan yang berlaku.',
  },
  {
    kode: 'DED-04',
    nama: 'Potongan Lain',
    kategori: 'Potongan',
    rumusSingkat: 'Iuran Koperasi Karyawan / Potongan Resmi Terdaftar',
    penjelasan:
      'Potongan sukarela atau keanggotaan resmi karyawan seperti simpanan wajib Koperasi Karyawan Indoprima.',
  },
];

function buildAllBuktiPotongPph21(): BuktiPotongPph21Record[] {
  const list: BuktiPotongPph21Record[] = [];

  EMPLOYEE_REGISTRY.forEach((emp) => {
    const userSlips = ALL_PAYSLIPS_STORE.filter((s) => s.nik === emp.nik);
    const bruto12 = userSlips.reduce((acc, s) => acc + s.totalPendapatan, 0);
    const bpjs12 = userSlips.reduce(
      (acc, s) => acc + s.potongan.bpjsKetenagakerjaan + s.potongan.bpjsKesehatan,
      0
    );
    const biayaJabatan = Math.min(6000000, Math.round(bruto12 * 0.05));
    const pengurang = biayaJabatan + bpjs12;
    const neto = Math.max(0, bruto12 - pengurang);
    const ptkp =
      emp.statusPtkp === 'K/2'
        ? 67500000
        : emp.statusPtkp === 'K/1'
        ? 63000000
        : emp.statusPtkp === 'K/0'
        ? 58500000
        : 54000000;
    const pkp = Math.max(0, Math.floor((neto - ptkp) / 1000) * 1000);
    const pphSetahun = userSlips.reduce((acc, s) => acc + s.potongan.pph21, 0);

    // Tahun Pajak 2025 (1721-A1 Final)
    list.push({
      id: `A1-${emp.nik}-2025`,
      nik: emp.nik,
      nama: emp.nama,
      npwpMasked: `09.842.***.9-609.000 (${emp.nik})`,
      statusPtkp: emp.statusPtkp,
      jabatan: emp.jabatan,
      tahunPajak: '2025',
      nomorFormulir: `1721-A1/IPG-TAX/XII/2025/${emp.nik.replace(/[^0-9]/g, '').slice(-4) || '0101'}`,
      masaPerolehan: '01 Januari 2025 s/d 31 Desember 2025',
      penghasilanBrutoTahunan: bruto12,
      pengurangJabatanDanBpjs: pengurang,
      penghasilanNetoTahunan: neto,
      ptkpTahunan: ptkp,
      pkpTahunan: pkp,
      pph21TerutangSetahun: pphSetahun,
      pph21TelahDipotong: pphSetahun,
      tanggalTerbit: '2026-01-20',
      statusDokumen: 'Terbit Final (SPT Tahunan 2025)',
    });

    // Tahun Pajak 2026 (Rekapitulasi Berjalan s/d September 2026)
    const slips2026 = userSlips.filter((s) => s.periode.startsWith('2026-'));
    const bruto2026 = slips2026.reduce((acc, s) => acc + s.totalPendapatan, 0);
    const bpjs2026 = slips2026.reduce(
      (acc, s) => acc + s.potongan.bpjsKetenagakerjaan + s.potongan.bpjsKesehatan,
      0
    );
    const biayaJabatan2026 = Math.min(4500000, Math.round(bruto2026 * 0.05));
    const pengurang2026 = biayaJabatan2026 + bpjs2026;
    const neto2026 = Math.max(0, bruto2026 - pengurang2026);
    const pph2026 = slips2026.reduce((acc, s) => acc + s.potongan.pph21, 0);

    list.push({
      id: `A1-${emp.nik}-2026`,
      nik: emp.nik,
      nama: emp.nama,
      npwpMasked: `09.842.***.9-609.000 (${emp.nik})`,
      statusPtkp: emp.statusPtkp,
      jabatan: emp.jabatan,
      tahunPajak: '2026 (Berjalan)',
      nomorFormulir: `1721-A1-PRO/IPG-TAX/IX/2026/${emp.nik.replace(/[^0-9]/g, '').slice(-4) || '0101'}`,
      masaPerolehan: '01 Januari 2026 s/d 30 September 2026 (9 Masa Pajak)',
      penghasilanBrutoTahunan: bruto2026,
      pengurangJabatanDanBpjs: pengurang2026,
      penghasilanNetoTahunan: neto2026,
      ptkpTahunan: ptkp,
      pkpTahunan: Math.max(0, neto2026 - Math.round((ptkp * 9) / 12)),
      pph21TerutangSetahun: pph2026,
      pph21TelahDipotong: pph2026,
      tanggalTerbit: '2026-09-28',
      statusDokumen: 'Ringkasan Masa Berjalan (Jan–Sep 2026)',
    });
  });

  return list;
}

const ALL_BUKTI_POTONG_STORE: BuktiPotongPph21Record[] = buildAllBuktiPotongPph21();

function buildAllRiwayatJabatan(): RiwayatJabatanRecord[] {
  const list: RiwayatJabatanRecord[] = [];

  EMPLOYEE_REGISTRY.forEach((emp) => {
    const startYear = parseInt(emp.tanggalMasuk.slice(0, 4), 10) || 2022;

    // 1. Jabatan Saat Ini
    list.push({
      id: `RJ-${emp.nik}-01`,
      nik: emp.nik,
      tanggalEfektif: startYear <= 2023 ? '2025-01-02' : emp.tanggalMasuk,
      jenisPerubahan:
        startYear <= 2023 ? 'Promosi Jabatan' : 'Evaluasi & Penyesuaian',
      jabatan: emp.jabatan,
      level: emp.level,
      departemen: emp.departemen,
      plant: emp.plant,
      nomorSk: `SK-HR/IPG/I/2025/${emp.nik}`,
      catatan: `Penetapan jabatan aktif sebagai ${emp.jabatan} pada ${emp.departemen} (${emp.plant}).`,
    });

    // 2. Mutasi / Penugasan Sebelumnya
    if (startYear <= 2024) {
      list.push({
        id: `RJ-${emp.nik}-02`,
        nik: emp.nik,
        tanggalEfektif: `${Math.min(2024, startYear + 1)}-07-01`,
        jenisPerubahan: 'Mutasi / Rotasi',
        jabatan: emp.jabatan,
        level: emp.level,
        departemen: emp.departemen,
        plant: emp.plant,
        nomorSk: `SK-MUT/IPG/VII/${Math.min(2024, startYear + 1)}/${emp.nik}`,
        catatan: `Penugasan lintas fungsi & penguatan operasional pada ${emp.departemen}.`,
      });
    }

    // 3. Pengangkatan Awal Masuk
    list.push({
      id: `RJ-${emp.nik}-03`,
      nik: emp.nik,
      tanggalEfektif: emp.tanggalMasuk,
      jenisPerubahan: 'Pengangkatan Awal',
      jabatan:
        emp.level === 'Manajerial'
          ? 'Assistant Manager / Section Head'
          : emp.level === 'Direksi / Top Management'
          ? 'General Manager Operations'
          : emp.jabatan,
      level: emp.level,
      departemen: emp.departemen,
      plant: emp.plant,
      nomorSk: `SK-IN/IPG/${startYear}/${emp.nik}`,
      catatan: `Bergabung secara resmi di PT Indoprima Gemilang dengan NIK ${emp.nik}.`,
    });
  });

  return list;
}

const ALL_RIWAYAT_JABATAN_STORE: RiwayatJabatanRecord[] = buildAllRiwayatJabatan();

function buildAllDokumenPersonel(): DokumenPersonelRecord[] {
  const list: DokumenPersonelRecord[] = [];

  EMPLOYEE_REGISTRY.forEach((emp) => {
    list.push(
      {
        id: `DOK-${emp.nik}-01`,
        nik: emp.nik,
        namaKaryawan: emp.nama,
        nomorDokumen: `SK-TETAP/IPG-HR/${emp.nik}/2025`,
        judulDokumen: `Surat Keputusan Penetapan Jabatan & Kompensasi — ${emp.nama}`,
        jenisDokumen: 'SK Pengangkatan',
        tanggalTerbit: '2025-01-02',
        pejabatPenandatangan: 'GM Administration & IRGA — PT Indoprima Gemilang',
        ringkasanIsi: `Menetapkan ${emp.nama} (NIK: ${emp.nik}) pada jabatan ${emp.jabatan} (${emp.level}) di unit kerja ${emp.departemen}, lokasi ${emp.plant}, dengan status kepegawaian ${emp.statusKepegawaian}.`,
        statusBerlaku: 'Berlaku Aktif',
      },
      {
        id: `DOK-${emp.nik}-02`,
        nik: emp.nik,
        namaKaryawan: emp.nama,
        nomorDokumen: `PK/IPG-IRGA/${emp.nik}/${emp.tanggalMasuk.slice(0, 4)}`,
        judulDokumen: `Dokumen Perjanjian Kerja & Pakta Integritas Karyawan (${emp.statusKepegawaian})`,
        jenisDokumen: 'Perjanjian Kerja',
        tanggalTerbit: emp.tanggalMasuk,
        pejabatPenandatangan: 'Divisi Industrial Relations & Legal (IRGA)',
        ringkasanIsi: `Perjanjian kerja resmi antara PT Indoprima Gemilang dan ${emp.nama} (NIK: ${emp.nik}) terhitung sejak tanggal masuk ${emp.tanggalMasuk} beserta kepatuhan Peraturan Perusahaan (PP) / PKB.`,
        statusBerlaku: 'Berlaku Aktif',
      },
      {
        id: `DOK-${emp.nik}-03`,
        nik: emp.nik,
        namaKaryawan: emp.nama,
        nomorDokumen: `SKET/IPG-HR/IX/2026/${emp.nik}`,
        judulDokumen: `Surat Keterangan Aktif Bekerja — ${emp.nama} (${emp.nik})`,
        jenisDokumen: 'Surat Keterangan',
        tanggalTerbit: '2026-09-10',
        pejabatPenandatangan: 'Sub-Divisi Payroll & Personel IRGA',
        ringkasanIsi: `Menerangkan bahwa ${emp.nama} (NIK: ${emp.nik}) adalah karyawan aktif PT Indoprima Gemilang pada jabatan ${emp.jabatan}, Departemen ${emp.departemen}.`,
        statusBerlaku: 'Berlaku Aktif',
      }
    );
  });

  return list;
}

const ALL_DOKUMEN_PERSONEL_STORE: DokumenPersonelRecord[] = buildAllDokumenPersonel();

function buildInitialPengajuanStore(): PengajuanPerubahanDataRecord[] {
  const list: PengajuanPerubahanDataRecord[] = [];
  let idx = 0;

  EMPLOYEE_REGISTRY.forEach((emp) => {
    const isEven = idx % 2 === 0;
    idx += 1;
    list.push(
      {
        id: `UPD-${emp.nik}-01`,
        nik: emp.nik,
        nama: emp.nama,
        tanggalPengajuan: '2026-08-14',
        jenisData: 'Kontak Darurat & Nomor Telepon Keluarga',
        nilaiBaru: `Pembaruan Nomor Kontak Darurat Keluarga (${emp.nama})`,
        alasan: 'Penyesuaian nomor telepon aktif keluarga untuk keperluan administrasi HR/IRGA.',
        lampiranOpsional: `KK_${emp.nik}.pdf`,
        status: 'selesai',
      },
      {
        id: `UPD-${emp.nik}-02`,
        nik: emp.nik,
        nama: emp.nama,
        tanggalPengajuan: '2026-09-19',
        jenisData: isEven ? 'Alamat Domisili' : 'Data Pendidikan & Sertifikasi',
        nilaiBaru: isEven
          ? `Pembaruan Alamat Domisili Surabaya / Sidoarjo (${emp.nik})`
          : `Sertifikasi Kompetensi Profesi Internal (${emp.jabatan})`,
        alasan: 'Pemutakhiran data personel tahunan di portal Employee Self-Service MY IPG.',
        lampiranOpsional: `Dokumen_Pendukung_${emp.nik}.pdf`,
        status: 'diproses',
      }
    );
  });

  return list;
}

let PENGAJUAN_PERUBAHAN_STORE: PengajuanPerubahanDataRecord[] = buildInitialPengajuanStore();

/**
 * Validasi ketat NIK sesi:
 * Semua fungsi layanan hanya menerima NIK dari sesi aktif dan hanya mengembalikan
 * data milik NIK tersebut. Tidak ada fallback ke data contoh atau milik orang lain.
 */
function normalizeSessionNik(sessionNik: string | null | undefined): string | null {
  if (!sessionNik || typeof sessionNik !== 'string') return null;
  const trimmed = sessionNik.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const PayrollService: IPayrollService = {
  getPayslipsByNik(sessionNik: string): PayslipRecord[] {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) return [];
    return ALL_PAYSLIPS_STORE.filter((item) => item.nik === validNik);
  },

  getPayslipByPeriod(sessionNik: string, periode: string): PayslipRecord | null {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik || !periode) return null;
    return (
      ALL_PAYSLIPS_STORE.find(
        (item) => item.nik === validNik && item.periode === periode
      ) || null
    );
  },

  getKomponenPenjelasan(): KomponenPenjelasanItem[] {
    return KOMPONEN_PENJELASAN_LIST;
  },

  getBuktiPotongPph21ByNik(sessionNik: string): BuktiPotongPph21Record[] {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) return [];
    return ALL_BUKTI_POTONG_STORE.filter((item) => item.nik === validNik);
  },
};

export const PersonelService: IPersonelService = {
  getProfilByNik(sessionNik: string): ProfilPersonelRecord | null {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) return null;
    const emp = EMPLOYEE_REGISTRY.get(validNik);
    if (!emp) return null;
    return {
      nik: emp.nik,
      nama: emp.nama,
      jabatan: emp.jabatan,
      level: emp.level,
      departemen: emp.departemen,
      plant: emp.plant,
      tanggalMasuk: emp.tanggalMasuk,
      statusKepegawaian: emp.statusKepegawaian,
      atasanLangsung: emp.atasanLangsung,
      emailKorporat: emp.emailKorporat,
    };
  },

  getRiwayatJabatanByNik(sessionNik: string): RiwayatJabatanRecord[] {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) return [];
    return ALL_RIWAYAT_JABATAN_STORE.filter((item) => item.nik === validNik);
  },

  getDokumenPersonelByNik(sessionNik: string): DokumenPersonelRecord[] {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) return [];
    return ALL_DOKUMEN_PERSONEL_STORE.filter((item) => item.nik === validNik);
  },

  getPengajuanPerubahanByNik(sessionNik: string): PengajuanPerubahanDataRecord[] {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) return [];
    return PENGAJUAN_PERUBAHAN_STORE.filter((item) => item.nik === validNik);
  },

  submitPengajuanPerubahan(
    sessionNik: string,
    payload: CreatePengajuanPayload
  ): PengajuanPerubahanDataRecord {
    const validNik = normalizeSessionNik(sessionNik);
    if (!validNik) {
      throw new Error('Sesi NIK tidak valid.');
    }
    const emp = EMPLOYEE_REGISTRY.get(validNik);
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    const newRecord: PengajuanPerubahanDataRecord = {
      id: `UPD-${validNik}-${Date.now().toString().slice(-4)}`,
      nik: validNik,
      nama: emp?.nama || validNik,
      tanggalPengajuan: `${yyyy}-${mm}-${dd}`,
      jenisData: payload.jenisData.trim(),
      nilaiBaru: payload.nilaiBaru.trim(),
      alasan: payload.alasan.trim(),
      lampiranOpsional: payload.lampiranOpsional?.trim() || undefined,
      status: 'diajukan',
    };

    PENGAJUAN_PERUBAHAN_STORE = [newRecord, ...PENGAJUAN_PERUBAHAN_STORE];
    return newRecord;
  },
};
