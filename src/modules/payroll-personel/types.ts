export type PayrollPersonelMenuKey =
  | 'slip-gaji'
  | 'riwayat-gaji'
  | 'komponen-potongan'
  | 'bukti-potong-pph21'
  | 'profil-personel'
  | 'riwayat-jabatan'
  | 'dokumen-personel'
  | 'pengajuan-perubahan';

export interface PayslipPendapatan {
  gajiPokok: number;
  tunjanganJabatan: number;
  tunjanganTransportMakan: number;
  lembur: number;
}

export interface PayslipPotongan {
  bpjsKetenagakerjaan: number;
  bpjsKesehatan: number;
  pph21: number;
  potonganLain: number;
}

export interface PayslipRecord {
  id: string;
  nik: string;
  nama: string;
  jabatan: string;
  level: string;
  departemen: string;
  plant: string;
  statusKepegawaian: string;
  periode: string; // YYYY-MM (2025-10 s/d 2026-09)
  periodeLabel: string; // e.g., "September 2026"
  tanggalTerbit: string;
  jamLembur: number;
  pendapatan: PayslipPendapatan;
  potongan: PayslipPotongan;
  totalPendapatan: number;
  totalPotongan: number;
  takeHomePay: number; // Dihitung otomatis: totalPendapatan - totalPotongan
  badgeDemo: 'DATA DEMO - nilai fiktif';
}

export interface KomponenPenjelasanItem {
  kode: string;
  nama: string;
  kategori: 'Pendapatan' | 'Potongan';
  rumusSingkat: string;
  penjelasan: string;
}

export interface BuktiPotongPph21Record {
  id: string;
  nik: string;
  nama: string;
  npwpMasked: string;
  statusPtkp: string;
  jabatan: string;
  tahunPajak: string;
  nomorFormulir: string;
  masaPerolehan: string;
  penghasilanBrutoTahunan: number;
  pengurangJabatanDanBpjs: number;
  penghasilanNetoTahunan: number;
  ptkpTahunan: number;
  pkpTahunan: number;
  pph21TerutangSetahun: number;
  pph21TelahDipotong: number;
  tanggalTerbit: string;
  statusDokumen: string;
}

export interface ProfilPersonelRecord {
  nik: string;
  nama: string;
  jabatan: string;
  level: string;
  departemen: string;
  plant: string;
  tanggalMasuk: string;
  statusKepegawaian: string;
  atasanLangsung: string;
  emailKorporat: string;
}

export interface RiwayatJabatanRecord {
  id: string;
  nik: string;
  tanggalEfektif: string;
  jenisPerubahan: 'Pengangkatan Awal' | 'Promosi Jabatan' | 'Mutasi / Rotasi' | 'Evaluasi & Penyesuaian';
  jabatan: string;
  level: string;
  departemen: string;
  plant: string;
  nomorSk: string;
  catatan: string;
}

export interface DokumenPersonelRecord {
  id: string;
  nik: string;
  namaKaryawan: string;
  nomorDokumen: string;
  judulDokumen: string;
  jenisDokumen: 'SK Pengangkatan' | 'SK Mutasi / Promosi' | 'Perjanjian Kerja' | 'Surat Keterangan';
  tanggalTerbit: string;
  pejabatPenandatangan: string;
  ringkasanIsi: string;
  statusBerlaku: 'Berlaku Aktif' | 'Arsip Historis';
}

export type StatusPengajuanPerubahan = 'diajukan' | 'diproses' | 'selesai';

export interface PengajuanPerubahanDataRecord {
  id: string;
  nik: string;
  nama: string;
  tanggalPengajuan: string;
  jenisData: string;
  nilaiBaru: string;
  alasan: string;
  lampiranOpsional?: string;
  status: StatusPengajuanPerubahan;
}

export interface CreatePengajuanPayload {
  jenisData: string;
  nilaiBaru: string;
  alasan: string;
  lampiranOpsional?: string;
}

export interface IPayrollService {
  getPayslipsByNik(sessionNik: string): PayslipRecord[];
  getPayslipByPeriod(sessionNik: string, periode: string): PayslipRecord | null;
  getKomponenPenjelasan(): KomponenPenjelasanItem[];
  getBuktiPotongPph21ByNik(sessionNik: string): BuktiPotongPph21Record[];
}

export interface IPersonelService {
  getProfilByNik(sessionNik: string): ProfilPersonelRecord | null;
  getRiwayatJabatanByNik(sessionNik: string): RiwayatJabatanRecord[];
  getDokumenPersonelByNik(sessionNik: string): DokumenPersonelRecord[];
  getPengajuanPerubahanByNik(sessionNik: string): PengajuanPerubahanDataRecord[];
  submitPengajuanPerubahan(
    sessionNik: string,
    payload: CreatePengajuanPayload
  ): PengajuanPerubahanDataRecord;
}
