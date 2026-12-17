import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Filter,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { formatTanggalTampil, hitungSelisihHariWIB } from './hitungStatus';

export type SubMenuPelaporanPerusahaanId = 'LKPM' | 'WLKP' | 'SIINAS';

export type StatusPelaporanPerusahaan =
  | 'Sudah Dilaporkan'
  | 'Dalam Proses'
  | 'Mendekati Tenggat'
  | 'Belum Dilaporkan'
  | 'Terlambat';

export interface LampiranPelaporanPerusahaan {
  namaFile: string;
  ukuranBytes: number;
  tipeMime: string;
  waktuUnggah: string;
  diunggahOleh: string;
}

export interface PelaporanPerusahaanRecord {
  id: string;
  jenis: SubMenuPelaporanPerusahaanId;
  kodeLaporan: string;
  namaKewajiban: string;
  entitasPlant: string;
  periodePelaporan: string;
  tahunPeriode: string;
  tenggatWaktu: string; // YYYY-MM-DD
  pic: string;
  statusManual: 'Sudah Dilaporkan' | 'Dalam Proses' | 'Belum Dilaporkan';
  tanggalPenyampaian: string | null; // YYYY-MM-DD atau null
  nomorBuktiPelaporan: string;
  lampiranDokumen: LampiranPelaporanPerusahaan | null;
  catatan: string;
}

export interface PelaporanPerusahaanTerhitung extends PelaporanPerusahaanRecord {
  statusOtomatis: StatusPelaporanPerusahaan;
  sisaHari: number | null;
  indikatorHx: string;
  ketepatanWaktuLabel: string;
  terlambatHari: number;
}

export interface MetadataSubMenuPelaporan {
  id: SubMenuPelaporanPerusahaanId;
  label: string;
  singkatan: string;
  judulLengkap: string;
  instansiTujuan: string;
  portalResmi: string;
  frekuensiStandar: string;
  dasarHukum: string;
  deskripsi: string;
}

export const SUBMENU_PELAPORAN_PERUSAHAAN: MetadataSubMenuPelaporan[] = [
  {
    id: 'LKPM',
    label: 'LKPM',
    singkatan: 'LKPM',
    judulLengkap: 'LKPM — Laporan Kegiatan Penanaman Modal',
    instansiTujuan: 'Kementerian Investasi / BKPM RI',
    portalResmi: 'Sistem OSS Berbasis Risiko (oss.go.id)',
    frekuensiStandar: 'Triwulanan (Q1, Q2, Q3, Q4)',
    dasarHukum:
      'Peraturan BKPM No. 5 Tahun 2021 tentang Pedoman dan Tata Cara Pengawasan Perizinan Berusaha Berbasis Risiko',
    deskripsi:
      'Monitoring kewajiban penyampaian realisasi investasi, tenaga kerja, dan kapasitas produksi per KBLI/lokasi proyek PT Indoprima Gemilang secara triwulanan.',
  },
  {
    id: 'WLKP',
    label: 'WLKP',
    singkatan: 'WLKP',
    judulLengkap: 'WLKP — Wajib Lapor Ketenagakerjaan di Perusahaan',
    instansiTujuan: 'Kementerian Ketenagakerjaan RI & Disnaker Provinsi Jawa Timur',
    portalResmi: 'Portal Wajib Lapor Kemnaker (wajiblapor.kemnaker.go.id)',
    frekuensiStandar: 'Tahunan (Wajib diperbarui setiap 12 bulan)',
    dasarHukum:
      'UU No. 7 Tahun 1981 & Permenaker No. 18 Tahun 2017 tentang Tata Cara Wajib Lapor Ketenagakerjaan di Perusahaan dalam Jaringan',
    deskripsi:
      'Monitoring kewajiban pelaporan ketenagakerjaan tahunan per lokasi Plant/Unit Kerja meliputi jumlah pekerja, hubungan kerja, jaminan sosial, dan K3.',
  },
  {
    id: 'SIINAS',
    label: 'SIINAS',
    singkatan: 'SIINAS',
    judulLengkap: 'SIINAS — Sistem Informasi Industri Nasional',
    instansiTujuan: 'Kementerian Perindustrian RI',
    portalResmi: 'Portal SIINas Kemenperin (siinas.kemenperin.go.id)',
    frekuensiStandar: 'Semesteran (Semester I & Semester II)',
    dasarHukum:
      'UU No. 3 Tahun 2014 tentang Perindustrian & Permenperin Penyampaian Data Industri Berkala melalui SIINas',
    deskripsi:
      'Monitoring kewajiban pelaporan data produksi industri, bahan baku, pemakaian energi, pengelolaan limbah industri, dan utilisasi mesin per semester.',
  },
];

export const DAFTAR_PLANT_PELAPORAN: string[] = [
  'PT Indoprima Gemilang (Head Office Surabaya)',
  'Plant 1 — Margomulyo Surabaya',
  'Plant 2 — Margomulyo Surabaya',
  'Plant 5 — Nganjuk',
  'Plant 6 — Gresik',
  'PT Exedy Prima Indonesia',
];

const STORAGE_KEY_PELAPORAN_PERUSAHAAN = 'myipg_lpro_pelaporan_perusahaan_v1';

const SEED_PELAPORAN_PERUSAHAAN: PelaporanPerusahaanRecord[] = [
  // ======================== 1. LKPM ========================
  {
    id: 'lkpm-2026-q3-ho',
    jenis: 'LKPM',
    kodeLaporan: 'LKPM-2026-Q3-HO',
    namaKewajiban: 'LKPM Triwulan III — Korporat & Head Office (KBLI 29300)',
    entitasPlant: 'PT Indoprima Gemilang (Head Office Surabaya)',
    periodePelaporan: 'Triwulan III 2026 (Jul–Sep)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-10-10',
    pic: 'Budi Santoso',
    statusManual: 'Sudah Dilaporkan',
    tanggalPenyampaian: '2026-10-08',
    nomorBuktiPelaporan: 'OSS-LKPM/2026/Q3/0089412',
    lampiranDokumen: {
      namaFile: 'Tanda_Terima_LKPM_Q3_2026_HO_Indoprima.pdf',
      ukuranBytes: 342800,
      tipeMime: 'application/pdf',
      waktuUnggah: '2026-10-08 14:20 WIB',
      diunggahOleh: 'Budi Santoso',
    },
    catatan:
      'Laporan realisasi investasi & serapan tenaga kerja Triwulan III telah disetujui terverifikasi oleh BKPM di OSS RBA.',
  },
  {
    id: 'lkpm-2026-q3-p1',
    jenis: 'LKPM',
    kodeLaporan: 'LKPM-2026-Q3-P1',
    namaKewajiban: 'LKPM Triwulan III — Fasilitas Produksi Plant 1',
    entitasPlant: 'Plant 1 — Margomulyo Surabaya',
    periodePelaporan: 'Triwulan III 2026 (Jul–Sep)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-10-10',
    pic: 'Siti Rahmawati',
    statusManual: 'Sudah Dilaporkan',
    tanggalPenyampaian: '2026-10-09',
    nomorBuktiPelaporan: 'OSS-LKPM/2026/Q3/0089504',
    lampiranDokumen: {
      namaFile: 'Bukti_Lapor_LKPM_Q3_2026_Plant1.pdf',
      ukuranBytes: 418200,
      tipeMime: 'application/pdf',
      waktuUnggah: '2026-10-09 16:05 WIB',
      diunggahOleh: 'Siti Rahmawati',
    },
    catatan:
      'Realisasi penambahan mesin stamping & lini perakitan Plant 1 telah dilaporkan tepat waktu.',
  },
  {
    id: 'lkpm-2026-q3-p5',
    jenis: 'LKPM',
    kodeLaporan: 'LKPM-2026-Q3-P5',
    namaKewajiban: 'LKPM Triwulan III — Proyek Ekspansi Plant 5 Nganjuk',
    entitasPlant: 'Plant 5 — Nganjuk',
    periodePelaporan: 'Triwulan III 2026 (Jul–Sep)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-10-20',
    pic: 'Budi Santoso',
    statusManual: 'Belum Dilaporkan',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan:
      'Menunggu rekonsiliasi nilai capex konstruksi gedung produksi tahap 2 dari tim Finance & Accounting.',
  },
  {
    id: 'lkpm-2026-q4-ho',
    jenis: 'LKPM',
    kodeLaporan: 'LKPM-2026-Q4-HO',
    namaKewajiban: 'LKPM Triwulan IV — Korporat & Seluruh Lini KBLI 29300',
    entitasPlant: 'PT Indoprima Gemilang (Head Office Surabaya)',
    periodePelaporan: 'Triwulan IV 2026 (Okt–Des)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-11-10',
    pic: 'Budi Santoso',
    statusManual: 'Dalam Proses',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan:
      'Kompilasi data realisasi investasi awal Triwulan IV sedang dikumpulkan dari masing-masing Plant.',
  },
  {
    id: 'lkpm-2026-q4-p2',
    jenis: 'LKPM',
    kodeLaporan: 'LKPM-2026-Q4-P2',
    namaKewajiban: 'LKPM Triwulan IV — Fasilitas Produksi Plant 2',
    entitasPlant: 'Plant 2 — Margomulyo Surabaya',
    periodePelaporan: 'Triwulan IV 2026 (Okt–Des)',
    tahunPeriode: '2026',
    tenggatWaktu: '2027-01-10',
    pic: 'Siti Rahmawati',
    statusManual: 'Belum Dilaporkan',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan: 'Jadwal pelaporan reguler Triwulan IV melalui portal OSS RBA.',
  },

  // ======================== 2. WLKP ========================
  {
    id: 'wlkp-2026-ho',
    jenis: 'WLKP',
    kodeLaporan: 'WLKP-2026-HO',
    namaKewajiban: 'Wajib Lapor Ketenagakerjaan Tahunan — Head Office Surabaya',
    entitasPlant: 'PT Indoprima Gemilang (Head Office Surabaya)',
    periodePelaporan: 'Periode Tahunan 2026–2027',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-10-15',
    pic: 'Siti Rahmawati',
    statusManual: 'Sudah Dilaporkan',
    tanggalPenyampaian: '2026-10-12',
    nomorBuktiPelaporan: 'WLKP-KEMNAKER/3578/X/2026/0419',
    lampiranDokumen: {
      namaFile: 'Sertifikat_WLKP_2026_HO_Surabaya.pdf',
      ukuranBytes: 512400,
      tipeMime: 'application/pdf',
      waktuUnggah: '2026-10-12 10:15 WIB',
      diunggahOleh: 'Siti Rahmawati',
    },
    catatan:
      'Bukti wajib lapor ketenagakerjaan tahunan Head Office telah terbit dan berlaku hingga Oktober 2027.',
  },
  {
    id: 'wlkp-2026-p1',
    jenis: 'WLKP',
    kodeLaporan: 'WLKP-2026-P1',
    namaKewajiban: 'Wajib Lapor Ketenagakerjaan Tahunan — Plant 1 Margomulyo',
    entitasPlant: 'Plant 1 — Margomulyo Surabaya',
    periodePelaporan: 'Periode Tahunan 2026–2027',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-11-05',
    pic: 'Siti Rahmawati',
    statusManual: 'Dalam Proses',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan:
      'Sedang finalisasi sinkronisasi jumlah karyawan PKWT/PKWTT dan kepesertaan BPJS Ketenagakerjaan Plant 1.',
  },
  {
    id: 'wlkp-2026-p2',
    jenis: 'WLKP',
    kodeLaporan: 'WLKP-2026-P2',
    namaKewajiban: 'Wajib Lapor Ketenagakerjaan Tahunan — Plant 2 Margomulyo',
    entitasPlant: 'Plant 2 — Margomulyo Surabaya',
    periodePelaporan: 'Periode Tahunan 2026–2027',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-10-22',
    pic: 'Budi Santoso',
    statusManual: 'Belum Dilaporkan',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan:
      'Perlu segera disubmit di portal wajiblapor.kemnaker.go.id karena masa berlaku periode sebelumnya telah lewat.',
  },
  {
    id: 'wlkp-2026-p5',
    jenis: 'WLKP',
    kodeLaporan: 'WLKP-2026-P5',
    namaKewajiban: 'Wajib Lapor Ketenagakerjaan Tahunan — Plant 5 Nganjuk',
    entitasPlant: 'Plant 5 — Nganjuk',
    periodePelaporan: 'Periode Tahunan 2026–2027',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-12-01',
    pic: 'Siti Rahmawati',
    statusManual: 'Sudah Dilaporkan',
    tanggalPenyampaian: '2026-10-25',
    nomorBuktiPelaporan: 'WLKP-KEMNAKER/3518/X/2026/0882',
    lampiranDokumen: {
      namaFile: 'Bukti_WLKP_Plant5_Nganjuk_2026.pdf',
      ukuranBytes: 389120,
      tipeMime: 'application/pdf',
      waktuUnggah: '2026-10-25 11:40 WIB',
      diunggahOleh: 'Siti Rahmawati',
    },
    catatan: 'Pelaporan lebih awal untuk pemenuhan audit kepatuhan K3 & Disnaker Nganjuk.',
  },
  {
    id: 'wlkp-2026-p6',
    jenis: 'WLKP',
    kodeLaporan: 'WLKP-2026-P6',
    namaKewajiban: 'Wajib Lapor Ketenagakerjaan Tahunan — Plant 6 Gresik',
    entitasPlant: 'Plant 6 — Gresik',
    periodePelaporan: 'Periode Tahunan 2026–2027',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-12-15',
    pic: 'Budi Santoso',
    statusManual: 'Belum Dilaporkan',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan: 'Menunggu penutupan data mutasi personel bulan November 2026.',
  },

  // ======================== 3. SIINAS ========================
  {
    id: 'siinas-2026-s1-ho',
    jenis: 'SIINAS',
    kodeLaporan: 'SIINAS-2026-S1-HO',
    namaKewajiban: 'Laporan Berkala Industri SIINas Semester I — Korporat',
    entitasPlant: 'PT Indoprima Gemilang (Head Office Surabaya)',
    periodePelaporan: 'Semester I 2026 (Jan–Jun)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-07-31',
    pic: 'Budi Santoso',
    statusManual: 'Sudah Dilaporkan',
    tanggalPenyampaian: '2026-07-24',
    nomorBuktiPelaporan: 'SIINAS-KEMENPERIN/2026/S1/77412',
    lampiranDokumen: {
      namaFile: 'Tanda_Terima_SIINas_S1_2026_Indoprima.pdf',
      ukuranBytes: 468900,
      tipeMime: 'application/pdf',
      waktuUnggah: '2026-07-24 15:30 WIB',
      diunggahOleh: 'Budi Santoso',
    },
    catatan:
      'Data kapasitas produksi komponen otomotif, penggunaan bahan baku, dan energi Semester I telah diverifikasi Kemenperin.',
  },
  {
    id: 'siinas-2026-s1-p1',
    jenis: 'SIINAS',
    kodeLaporan: 'SIINAS-2026-S1-P1',
    namaKewajiban: 'Laporan Produksi & Energi Industri SIINas — Plant 1',
    entitasPlant: 'Plant 1 — Margomulyo Surabaya',
    periodePelaporan: 'Semester I 2026 (Jan–Jun)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-07-31',
    pic: 'Siti Rahmawati',
    statusManual: 'Sudah Dilaporkan',
    tanggalPenyampaian: '2026-07-28',
    nomorBuktiPelaporan: 'SIINAS-KEMENPERIN/2026/S1/77908',
    lampiranDokumen: {
      namaFile: 'Bukti_Pelaporan_SIINas_S1_2026_Plant1.pdf',
      ukuranBytes: 395200,
      tipeMime: 'application/pdf',
      waktuUnggah: '2026-07-28 09:45 WIB',
      diunggahOleh: 'Siti Rahmawati',
    },
    catatan: 'Seluruh parameter input produksi dan limbah industri Plant 1 telah lengkap.',
  },
  {
    id: 'siinas-2026-s2-p2',
    jenis: 'SIINAS',
    kodeLaporan: 'SIINAS-2026-S2-P2',
    namaKewajiban: 'Laporan Data Industri & Bahan Baku SIINas Interim — Plant 2',
    entitasPlant: 'Plant 2 — Margomulyo Surabaya',
    periodePelaporan: 'Interim Kuartal III 2026',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-10-25',
    pic: 'Budi Santoso',
    statusManual: 'Belum Dilaporkan',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan:
      'Verifikasi volume impor bahan baku baja khusus & konsumsi listrik industri Plant 2 sedang diselesaikan PPIC.',
  },
  {
    id: 'siinas-2026-s2-ho',
    jenis: 'SIINAS',
    kodeLaporan: 'SIINAS-2026-S2-HO',
    namaKewajiban: 'Laporan Berkala Industri SIINas Semester II — Korporat',
    entitasPlant: 'PT Indoprima Gemilang (Head Office Surabaya)',
    periodePelaporan: 'Semester II 2026 (Jul–Des)',
    tahunPeriode: '2026',
    tenggatWaktu: '2026-11-08',
    pic: 'Siti Rahmawati',
    statusManual: 'Dalam Proses',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan:
      'Pengisian draft formulir neraca bahan baku dan utilisasi mesin Semester II pada akun SIINas korporat.',
  },
  {
    id: 'siinas-2026-s2-p5',
    jenis: 'SIINAS',
    kodeLaporan: 'SIINAS-2026-S2-P5',
    namaKewajiban: 'Laporan Tahap Konstruksi & Kesiapan Industri SIINas — Plant 5',
    entitasPlant: 'Plant 5 — Nganjuk',
    periodePelaporan: 'Semester II 2026 (Jul–Des)',
    tahunPeriode: '2026',
    tenggatWaktu: '2027-01-15',
    pic: 'Budi Santoso',
    statusManual: 'Belum Dilaporkan',
    tanggalPenyampaian: null,
    nomorBuktiPelaporan: '-',
    lampiranDokumen: null,
    catatan: 'Pelaporan berkala progres fasilitas industri Plant 5 Nganjuk.',
  },
];

export function hitungRecordPelaporan(
  item: PelaporanPerusahaanRecord,
  tanggalAcuan: Date | string = '2026-10-31',
  ambangMendekatiHari = 14
): PelaporanPerusahaanTerhitung {
  const sisaHari = hitungSelisihHariWIB(item.tenggatWaktu, tanggalAcuan);
  const sudahLapor =
    item.statusManual === 'Sudah Dilaporkan' || Boolean(item.tanggalPenyampaian);

  if (sudahLapor) {
    const tglLapor = item.tanggalPenyampaian || item.tenggatWaktu;
    const selisihSaatLapor = hitungSelisihHariWIB(item.tenggatWaktu, tglLapor);
    const tepatWaktu = selisihSaatLapor === null || selisihSaatLapor >= 0;
    const indikatorHx =
      selisihSaatLapor === null
        ? 'Selesai Dilaporkan'
        : selisihSaatLapor > 0
        ? `Tepat Waktu (H-${selisihSaatLapor})`
        : selisihSaatLapor === 0
        ? 'Tepat Waktu (H-0)'
        : `Dilaporkan H+${Math.abs(selisihSaatLapor)}`;

    return {
      ...item,
      statusOtomatis: 'Sudah Dilaporkan',
      sisaHari,
      indikatorHx,
      ketepatanWaktuLabel: tepatWaktu ? 'Tepat Waktu' : 'Lapor Melewati Tenggat',
      terlambatHari:
        selisihSaatLapor !== null && selisihSaatLapor < 0
          ? Math.abs(selisihSaatLapor)
          : 0,
    };
  }

  // Belum dilaporkan -> hitung status otomatis berdasarkan tenggat waktu H-x
  if (sisaHari !== null && sisaHari < 0) {
    const hariLewat = Math.abs(sisaHari);
    return {
      ...item,
      statusOtomatis: 'Terlambat',
      sisaHari,
      indikatorHx: `H+${hariLewat} (Terlambat ${hariLewat} hari)`,
      ketepatanWaktuLabel: `Melewati tenggat ${hariLewat} hari`,
      terlambatHari: hariLewat,
    };
  }

  if (sisaHari !== null && sisaHari <= ambangMendekatiHari) {
    return {
      ...item,
      statusOtomatis: 'Mendekati Tenggat',
      sisaHari,
      indikatorHx:
        sisaHari === 0
          ? 'H-0 (Tenggat Hari Ini!)'
          : `H-${sisaHari} (${sisaHari} hari lagi)`,
      ketepatanWaktuLabel:
        sisaHari === 0 ? 'Batas akhir hari ini' : 'Segera jatuh tempo',
      terlambatHari: 0,
    };
  }

  const statusNormal: StatusPelaporanPerusahaan =
    item.statusManual === 'Dalam Proses' ? 'Dalam Proses' : 'Belum Dilaporkan';

  return {
    ...item,
    statusOtomatis: statusNormal,
    sisaHari,
    indikatorHx:
      sisaHari !== null ? `H-${sisaHari} (${sisaHari} hari lagi)` : '-',
    ketepatanWaktuLabel:
      statusNormal === 'Dalam Proses'
        ? 'Sedang disiapkan PIC'
        : 'Menunggu jadwal pelaporan',
    terlambatHari: 0,
  };
}

class PelaporanPerusahaanStore {
  private records: PelaporanPerusahaanRecord[] = [];
  private listeners = new Set<() => void>();

  constructor() {
    this.muatDariStorage();
  }

  private muatDariStorage(): void {
    if (typeof window === 'undefined') {
      this.records = [...SEED_PELAPORAN_PERUSAHAAN];
      return;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_PELAPORAN_PERUSAHAAN);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.records = parsed;
          return;
        }
      }
      this.records = [...SEED_PELAPORAN_PERUSAHAAN];
      this.simpanKeStorage();
    } catch {
      this.records = [...SEED_PELAPORAN_PERUSAHAAN];
    }
  }

  private simpanKeStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_PELAPORAN_PERUSAHAAN,
        JSON.stringify(this.records)
      );
    } catch {
      // Abaikan jika storage penuh
    }
  }

  private emit(): void {
    this.simpanKeStorage();
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getAll(): PelaporanPerusahaanRecord[] {
    return this.records;
  }

  public tambah(record: PelaporanPerusahaanRecord): PelaporanPerusahaanRecord {
    this.records = [record, ...this.records];
    this.emit();
    return record;
  }

  public ubah(
    id: string,
    updater: Partial<PelaporanPerusahaanRecord>
  ): PelaporanPerusahaanRecord | null {
    let updated: PelaporanPerusahaanRecord | null = null;
    this.records = this.records.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, ...updater };
      return updated;
    });
    if (updated) this.emit();
    return updated;
  }

  public resetSeed(): void {
    this.records = [...SEED_PELAPORAN_PERUSAHAAN];
    this.emit();
  }
}

export const pelaporanPerusahaanStore = new PelaporanPerusahaanStore();

export function usePelaporanPerusahaanStore(
  tanggalAcuan: Date | string = '2026-10-31'
) {
  const [rawRecords, setRawRecords] = useState<PelaporanPerusahaanRecord[]>(() =>
    pelaporanPerusahaanStore.getAll()
  );

  useEffect(() => {
    return pelaporanPerusahaanStore.subscribe(() => {
      setRawRecords([...pelaporanPerusahaanStore.getAll()]);
    });
  }, []);

  const recordsTerhitung = useMemo<PelaporanPerusahaanTerhitung[]>(() => {
    return rawRecords.map((r) => hitungRecordPelaporan(r, tanggalAcuan, 14));
  }, [rawRecords, tanggalAcuan]);

  return {
    rawRecords,
    recordsTerhitung,
    tambah: (rec: PelaporanPerusahaanRecord) =>
      pelaporanPerusahaanStore.tambah(rec),
    ubah: (id: string, patch: Partial<PelaporanPerusahaanRecord>) =>
      pelaporanPerusahaanStore.ubah(id, patch),
    resetSeed: () => pelaporanPerusahaanStore.resetSeed(),
  };
}

/**
 * Menghitung jumlah kewajiban yang berstatus "Terlambat" atau "Mendekati Tenggat"
 * untuk ditampilkan sebagai badge pada menu Pelaporan Perusahaan & sub-submenunya (LKPM, WLKP, SIINAS).
 */
export function hitungLencanaPelaporanPerusahaan(
  records: PelaporanPerusahaanRecord[],
  tanggalAcuan: Date | string = '2026-10-31'
): {
  LKPM: number;
  WLKP: number;
  SIINAS: number;
  totalPerluPerhatian: number;
  totalTerlambat: number;
} {
  const counts = {
    LKPM: 0,
    WLKP: 0,
    SIINAS: 0,
    totalPerluPerhatian: 0,
    totalTerlambat: 0,
  };

  records.forEach((r) => {
    const computed = hitungRecordPelaporan(r, tanggalAcuan, 14);
    if (
      computed.statusOtomatis === 'Terlambat' ||
      computed.statusOtomatis === 'Mendekati Tenggat'
    ) {
      counts[r.jenis] = (counts[r.jenis] || 0) + 1;
      counts.totalPerluPerhatian += 1;
    }
    if (computed.statusOtomatis === 'Terlambat') {
      counts.totalTerlambat += 1;
    }
  });

  return counts;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const STATUS_BADGE_CLASS: Record<StatusPelaporanPerusahaan, string> = {
  'Sudah Dilaporkan':
    'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Dalam Proses': 'bg-blue-50 text-blue-700 border border-blue-200',
  'Mendekati Tenggat': 'bg-amber-50 text-amber-800 border border-amber-300',
  'Belum Dilaporkan': 'bg-slate-100 text-slate-700 border border-slate-200',
  Terlambat: 'bg-rose-50 text-rose-700 border border-rose-200',
};

export interface PelaporanPerusahaanViewProps {
  activeSubMenu: SubMenuPelaporanPerusahaanId;
  onChangeSubMenu: (sub: SubMenuPelaporanPerusahaanId) => void;
  tanggalAcuan?: Date | string;
  namaPenggunaAktif?: string;
  canEdit?: boolean;
  onCatatAudit?: (aksi: string, objek: string) => void;
}

export interface PelaporanFilterBarProps {
  activeSubMenu: SubMenuPelaporanPerusahaanId;
  onChangeSubMenu: (sub: SubMenuPelaporanPerusahaanId) => void;
  viewAllReports: boolean;
  onToggleViewAllReports: (viewAll: boolean) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: 'SEMUA' | StatusPelaporanPerusahaan;
  onStatusFilterChange: (status: 'SEMUA' | StatusPelaporanPerusahaan) => void;
  periodeFilter: string;
  onPeriodeFilterChange: (periode: string) => void;
  availablePeriodes: string[];
  plantFilter: string;
  onPlantFilterChange: (plant: string) => void;
  tahunFilter: string;
  onTahunFilterChange: (tahun: string) => void;
  statusCounts: Record<'SEMUA' | StatusPelaporanPerusahaan, number>;
  onResetFilters: () => void;
}

export const PelaporanFilterBar: React.FC<PelaporanFilterBarProps> = ({
  activeSubMenu,
  onChangeSubMenu,
  viewAllReports,
  onToggleViewAllReports,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  periodeFilter,
  onPeriodeFilterChange,
  availablePeriodes,
  plantFilter,
  onPlantFilterChange,
  tahunFilter,
  onTahunFilterChange,
  statusCounts,
  onResetFilters,
}) => {
  const statusOptions: {
    value: 'SEMUA' | StatusPelaporanPerusahaan;
    label: string;
    activeClass: string;
  }[] = [
    {
      value: 'SEMUA',
      label: 'Semua Status',
      activeClass: 'bg-[#1D4ED8] text-white border-[#1D4ED8]',
    },
    {
      value: 'Sudah Dilaporkan',
      label: 'Sudah Dilaporkan',
      activeClass: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      value: 'Dalam Proses',
      label: 'Dalam Proses',
      activeClass: 'bg-blue-600 text-white border-blue-600',
    },
    {
      value: 'Mendekati Tenggat',
      label: 'Mendekati Tenggat (H-x)',
      activeClass: 'bg-amber-500 text-white border-amber-500',
    },
    {
      value: 'Belum Dilaporkan',
      label: 'Belum Dilaporkan',
      activeClass: 'bg-slate-700 text-white border-slate-700',
    },
    {
      value: 'Terlambat',
      label: 'Terlambat',
      activeClass: 'bg-rose-600 text-white border-rose-600',
    },
  ];

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'SEMUA' ||
    periodeFilter !== 'SEMUA' ||
    plantFilter !== 'SEMUA' ||
    tahunFilter !== 'SEMUA' ||
    viewAllReports;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5 shadow-2xs">
      {/* Baris 1: Toggle Tampilan Laporan (LKPM | WLKP | SIINAS | Semua Laporan) & Filter Periode Cepat */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1.5">
            Tampilan Laporan:
          </span>
          {SUBMENU_PELAPORAN_PERUSAHAAN.map((sub) => {
            const isSelected = !viewAllReports && activeSubMenu === sub.id;
            return (
              <button
                key={`filter-toggle-${sub.id}`}
                type="button"
                onClick={() => {
                  onToggleViewAllReports(false);
                  onChangeSubMenu(sub.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-2xs'
                    : 'bg-slate-50 hover:bg-[#EFF6FF] text-slate-700 border-slate-200'
                }`}
              >
                {sub.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onToggleViewAllReports(!viewAllReports)}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
              viewAllReports
                ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-2xs'
                : 'bg-slate-50 hover:bg-[#EFF6FF] text-slate-700 border-slate-200'
            }`}
          >
            Semua (LKPM · WLKP · SIINAS)
          </button>
        </div>

        {/* Filter Periode Pelaporan (Period Filter) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Periode:</span>
          </div>
          <select
            value={periodeFilter}
            onChange={(e) => onPeriodeFilterChange(e.target.value)}
            aria-label="Filter Periode Pelaporan"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer"
          >
            <option value="SEMUA">Semua Periode Pelaporan</option>
            {availablePeriodes.map((periode) => (
              <option key={periode} value={periode}>
                {periode}
              </option>
            ))}
          </select>

          <select
            value={tahunFilter}
            onChange={(e) => onTahunFilterChange(e.target.value)}
            aria-label="Filter Tahun Periode"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer"
          >
            <option value="SEMUA">Semua Tahun</option>
            <option value="2026">Tahun 2026</option>
            <option value="2025">Tahun 2025</option>
          </select>
        </div>
      </div>

      {/* Baris 2: Quick Toggle Filter Status */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1.5 flex items-center gap-1">
          <Filter className="w-3.5 h-3.5 text-[#1D4ED8]" />
          <span>Status:</span>
        </span>
        {statusOptions.map((opt) => {
          const isSelected = statusFilter === opt.value;
          const count = statusCounts[opt.value] ?? 0;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() =>
                onStatusFilterChange(
                  isSelected && opt.value !== 'SEMUA' ? 'SEMUA' : opt.value
                )
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                isSelected
                  ? opt.activeClass
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <span>{opt.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${
                  isSelected
                    ? 'bg-white/25 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Baris 3: Pencarian Kata Kunci, Dropdown Status & Plant/Entitas, serta Tombol Reset */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 pt-1">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Cari periode pelaporan ${
              viewAllReports ? 'LKPM / WLKP / SIINAS' : activeSubMenu
            }, plant, PIC, nomor bukti pelaporan, atau nama lampiran...`}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(
                e.target.value as 'SEMUA' | StatusPelaporanPerusahaan
              )
            }
            aria-label="Filter Status Kepatuhan"
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="Sudah Dilaporkan">Sudah Dilaporkan</option>
            <option value="Dalam Proses">Dalam Proses</option>
            <option value="Mendekati Tenggat">Mendekati Tenggat (H-x)</option>
            <option value="Belum Dilaporkan">Belum Dilaporkan</option>
            <option value="Terlambat">Terlambat</option>
          </select>

          <select
            value={plantFilter}
            onChange={(e) => onPlantFilterChange(e.target.value)}
            aria-label="Filter Plant / Entitas"
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
          >
            <option value="SEMUA">Semua Plant / Entitas</option>
            {DAFTAR_PLANT_PELAPORAN.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const PelaporanPerusahaanView: React.FC<
  PelaporanPerusahaanViewProps
> = ({
  activeSubMenu,
  onChangeSubMenu,
  tanggalAcuan = '2026-10-31',
  namaPenggunaAktif = 'Staf IR-Legal',
  canEdit = true,
  onCatatAudit,
}) => {
  const { recordsTerhitung, tambah, ubah } =
    usePelaporanPerusahaanStore(tanggalAcuan);

  const metaAktif = useMemo(
    () =>
      SUBMENU_PELAPORAN_PERUSAHAAN.find((m) => m.id === activeSubMenu) ||
      SUBMENU_PELAPORAN_PERUSAHAAN[0],
    [activeSubMenu]
  );

  // State Filter & Pencarian
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<
    'SEMUA' | StatusPelaporanPerusahaan
  >('SEMUA');
  const [periodeFilter, setPeriodeFilter] = useState<string>('SEMUA');
  const [plantFilter, setPlantFilter] = useState<string>('SEMUA');
  const [tahunFilter, setTahunFilter] = useState<string>('SEMUA');
  const [viewAllReports, setViewAllReports] = useState<boolean>(false);
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  // Reset filter saat berpindah sub-submenu (LKPM / WLKP / SIINAS)
  useEffect(() => {
    setSearchQuery('');
    setStatusFilter('SEMUA');
    setPeriodeFilter('SEMUA');
    setPlantFilter('SEMUA');
    setTahunFilter('SEMUA');
    setViewAllReports(false);
  }, [activeSubMenu]);

  // Data khusus sub-submenu aktif (LKPM / WLKP / SIINAS) atau Semua Laporan bila diaktifkan
  const daftarSubMenuAktif = useMemo(() => {
    return recordsTerhitung
      .filter((r) => (viewAllReports ? true : r.jenis === activeSubMenu))
      .sort((a, b) => {
        const sA = a.sisaHari ?? 999999;
        const sB = b.sisaHari ?? 999999;
        return sA - sB;
      });
  }, [recordsTerhitung, activeSubMenu, viewAllReports]);

  // Daftar opsi Periode Pelaporan unik untuk dropdown filter Periode
  const daftarPeriodeTersedia = useMemo(() => {
    const setPeriode = new Set<string>();
    daftarSubMenuAktif.forEach((item) => {
      if (item.periodePelaporan) setPeriode.add(item.periodePelaporan);
    });
    return Array.from(setPeriode);
  }, [daftarSubMenuAktif]);

  // Jumlah per status untuk lencana pada tombol filter Status
  const statusCounts = useMemo<
    Record<'SEMUA' | StatusPelaporanPerusahaan, number>
  >(() => {
    const counts: Record<'SEMUA' | StatusPelaporanPerusahaan, number> = {
      SEMUA: daftarSubMenuAktif.length,
      'Sudah Dilaporkan': 0,
      'Dalam Proses': 0,
      'Mendekati Tenggat': 0,
      'Belum Dilaporkan': 0,
      Terlambat: 0,
    };
    daftarSubMenuAktif.forEach((item) => {
      counts[item.statusOtomatis] = (counts[item.statusOtomatis] || 0) + 1;
    });
    return counts;
  }, [daftarSubMenuAktif]);

  // Statistik Dashboard untuk Sub-Submenu Aktif
  const statistik = useMemo(() => {
    const total = daftarSubMenuAktif.length;
    const sudahDilaporkan = daftarSubMenuAktif.filter(
      (d) => d.statusOtomatis === 'Sudah Dilaporkan'
    ).length;
    const mendekatiTenggat = daftarSubMenuAktif.filter(
      (d) => d.statusOtomatis === 'Mendekati Tenggat'
    ).length;
    const belumDilaporkan = daftarSubMenuAktif.filter(
      (d) =>
        d.statusOtomatis === 'Belum Dilaporkan' ||
        d.statusOtomatis === 'Dalam Proses'
    ).length;
    const terlambat = daftarSubMenuAktif.filter(
      (d) => d.statusOtomatis === 'Terlambat'
    ).length;
    const persenKepatuhan =
      total > 0 ? Math.round((sudahDilaporkan / total) * 100) : 100;

    return {
      total,
      sudahDilaporkan,
      mendekatiTenggat,
      belumDilaporkan,
      terlambat,
      persenKepatuhan,
    };
  }, [daftarSubMenuAktif]);

  // Statistik Terpusat "Dashboard Pelaporan" untuk seluruh 3 Sub-Laporan (LKPM, WLKP, SIINAS)
  const statistikTerpusat = useMemo(() => {
    const hitungRingkasan = (items: PelaporanPerusahaanTerhitung[]) => {
      const totalKewajiban = items.length;
      const statusSelesai = items.filter(
        (d) => d.statusOtomatis === 'Sudah Dilaporkan'
      ).length;
      const mendekatiTenggat = items.filter(
        (d) => d.statusOtomatis === 'Mendekati Tenggat'
      ).length;
      const terlambat = items.filter(
        (d) => d.statusOtomatis === 'Terlambat'
      ).length;
      const segeraJatuhTempo = mendekatiTenggat + terlambat;
      const dalamProsesBelumLapor = items.filter(
        (d) =>
          d.statusOtomatis === 'Dalam Proses' ||
          d.statusOtomatis === 'Belum Dilaporkan'
      ).length;
      const persenSelesai =
        totalKewajiban > 0
          ? Math.round((statusSelesai / totalKewajiban) * 100)
          : 100;

      return {
        totalKewajiban,
        statusSelesai,
        mendekatiTenggat,
        terlambat,
        segeraJatuhTempo,
        dalamProsesBelumLapor,
        persenSelesai,
      };
    };

    const semua = hitungRingkasan(recordsTerhitung);
    const perJenis: Record<
      SubMenuPelaporanPerusahaanId,
      ReturnType<typeof hitungRingkasan>
    > = {
      LKPM: hitungRingkasan(
        recordsTerhitung.filter((r) => r.jenis === 'LKPM')
      ),
      WLKP: hitungRingkasan(
        recordsTerhitung.filter((r) => r.jenis === 'WLKP')
      ),
      SIINAS: hitungRingkasan(
        recordsTerhitung.filter((r) => r.jenis === 'SIINAS')
      ),
    };

    return {
      semua,
      perJenis,
    };
  }, [recordsTerhitung]);

  // Daftar kewajiban yang terlambat / mendekati tenggat untuk Notifikasi Keterlambatan
  const daftarPeringatanAktif = useMemo(() => {
    return daftarSubMenuAktif.filter(
      (d) =>
        d.statusOtomatis === 'Terlambat' ||
        d.statusOtomatis === 'Mendekati Tenggat'
    );
  }, [daftarSubMenuAktif]);

  // Daftar yang sudah difilter untuk tabel
  const daftarTersaring = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return daftarSubMenuAktif.filter((item) => {
      if (statusFilter !== 'SEMUA' && item.statusOtomatis !== statusFilter) {
        return false;
      }
      if (
        periodeFilter !== 'SEMUA' &&
        item.periodePelaporan !== periodeFilter
      ) {
        return false;
      }
      if (plantFilter !== 'SEMUA' && item.entitasPlant !== plantFilter) {
        return false;
      }
      if (tahunFilter !== 'SEMUA' && item.tahunPeriode !== tahunFilter) {
        return false;
      }
      if (q) {
        return (
          item.kodeLaporan.toLowerCase().includes(q) ||
          item.namaKewajiban.toLowerCase().includes(q) ||
          item.periodePelaporan.toLowerCase().includes(q) ||
          item.entitasPlant.toLowerCase().includes(q) ||
          item.pic.toLowerCase().includes(q) ||
          item.nomorBuktiPelaporan.toLowerCase().includes(q) ||
          (item.lampiranDokumen?.namaFile.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [
    daftarSubMenuAktif,
    searchQuery,
    statusFilter,
    periodeFilter,
    plantFilter,
    tahunFilter,
  ]);

  // State Modal Tambah / Edit Data Pelaporan
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'tambah' | 'edit'>('tambah');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formKodeLaporan, setFormKodeLaporan] = useState<string>('');
  const [formNamaKewajiban, setFormNamaKewajiban] = useState<string>('');
  const [formEntitasPlant, setFormEntitasPlant] = useState<string>(
    DAFTAR_PLANT_PELAPORAN[0]
  );
  const [formPeriodePelaporan, setFormPeriodePelaporan] = useState<string>('');
  const [formTahunPeriode, setFormTahunPeriode] = useState<string>('2026');
  const [formTenggatWaktu, setFormTenggatWaktu] =
    useState<string>('2026-11-15');
  const [formPic, setFormPic] = useState<string>('Budi Santoso');
  const [formStatusManual, setFormStatusManual] = useState<
    'Sudah Dilaporkan' | 'Dalam Proses' | 'Belum Dilaporkan'
  >('Belum Dilaporkan');
  const [formTanggalPenyampaian, setFormTanggalPenyampaian] =
    useState<string>('');
  const [formNomorBukti, setFormNomorBukti] = useState<string>('');
  const [formLampiran, setFormLampiran] =
    useState<LampiranPelaporanPerusahaan | null>(null);
  const [formCatatan, setFormCatatan] = useState<string>('');

  // State Modal Pratinjau Bukti & Lampiran Dokumen
  const [previewRecord, setPreviewRecord] =
    useState<PelaporanPerusahaanTerhitung | null>(null);

  const showToast = (msg: string) => {
    setToastBanner(msg);
    setTimeout(() => {
      setToastBanner((prev) => (prev === msg ? null : prev));
    }, 5000);
  };

  const handleOpenAddModal = () => {
    const urut = daftarSubMenuAktif.length + 1;
    const defaultPeriode =
      activeSubMenu === 'LKPM'
        ? 'Triwulan IV 2026 (Okt–Des)'
        : activeSubMenu === 'WLKP'
        ? 'Periode Tahunan 2026–2027'
        : 'Semester II 2026 (Jul–Des)';

    setModalMode('tambah');
    setEditingId(null);
    setFormError(null);
    setFormKodeLaporan(
      `${activeSubMenu}-2026-${String(urut).padStart(2, '0')}`
    );
    setFormNamaKewajiban(
      `Kewajiban Pelaporan ${activeSubMenu} — ${defaultPeriode}`
    );
    setFormEntitasPlant(DAFTAR_PLANT_PELAPORAN[0]);
    setFormPeriodePelaporan(defaultPeriode);
    setFormTahunPeriode('2026');
    setFormTenggatWaktu('2026-11-30');
    setFormPic(namaPenggunaAktif || 'Budi Santoso');
    setFormStatusManual('Belum Dilaporkan');
    setFormTanggalPenyampaian('');
    setFormNomorBukti('');
    setFormLampiran(null);
    setFormCatatan('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: PelaporanPerusahaanTerhitung) => {
    setModalMode('edit');
    setEditingId(item.id);
    setFormError(null);
    setFormKodeLaporan(item.kodeLaporan);
    setFormNamaKewajiban(item.namaKewajiban);
    setFormEntitasPlant(item.entitasPlant);
    setFormPeriodePelaporan(item.periodePelaporan);
    setFormTahunPeriode(item.tahunPeriode);
    setFormTenggatWaktu(item.tenggatWaktu);
    setFormPic(item.pic);
    setFormStatusManual(item.statusManual);
    setFormTanggalPenyampaian(item.tanggalPenyampaian || '');
    setFormNomorBukti(
      item.nomorBuktiPelaporan === '-' ? '' : item.nomorBuktiPelaporan
    );
    setFormLampiran(item.lampiranDokumen);
    setFormCatatan(item.catatan);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Ukuran berkas lampiran maksimal 10 MB.');
      return;
    }
    setFormError(null);
    const nowStr =
      typeof tanggalAcuan === 'string'
        ? tanggalAcuan
        : tanggalAcuan.toISOString().slice(0, 10);
    setFormLampiran({
      namaFile: file.name,
      ukuranBytes: file.size,
      tipeMime: file.type || 'application/pdf',
      waktuUnggah: `${nowStr} WIB`,
      diunggahOleh: namaPenggunaAktif,
    });
  };

  const handleSimpanForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formNamaKewajiban.trim()) {
      setFormError('Nama kewajiban pelaporan wajib diisi.');
      return;
    }
    if (!formPeriodePelaporan.trim()) {
      setFormError('Periode pelaporan wajib diisi.');
      return;
    }
    if (!formTenggatWaktu.trim()) {
      setFormError('Tenggat waktu wajib diisi.');
      return;
    }
    if (!formPic.trim()) {
      setFormError('Nama PIC wajib diisi.');
      return;
    }

    const isSudahLapor =
      formStatusManual === 'Sudah Dilaporkan' ||
      Boolean(formTanggalPenyampaian.trim());

    if (isSudahLapor && !formNomorBukti.trim()) {
      setFormError(
        'Nomor Bukti Pelaporan / Tanda Terima wajib diisi untuk laporan yang berstatus Sudah Dilaporkan.'
      );
      return;
    }

    const payload: PelaporanPerusahaanRecord = {
      id:
        modalMode === 'edit' && editingId
          ? editingId
          : `${activeSubMenu.toLowerCase()}-${Date.now()}`,
      jenis: activeSubMenu,
      kodeLaporan:
        formKodeLaporan.trim() || `${activeSubMenu}-${Date.now().toString().slice(-4)}`,
      namaKewajiban: formNamaKewajiban.trim(),
      entitasPlant: formEntitasPlant,
      periodePelaporan: formPeriodePelaporan.trim(),
      tahunPeriode: formTahunPeriode.trim() || '2026',
      tenggatWaktu: formTenggatWaktu.trim(),
      pic: formPic.trim(),
      statusManual: isSudahLapor ? 'Sudah Dilaporkan' : formStatusManual,
      tanggalPenyampaian: isSudahLapor
        ? formTanggalPenyampaian.trim() ||
          (typeof tanggalAcuan === 'string'
            ? tanggalAcuan
            : tanggalAcuan.toISOString().slice(0, 10))
        : null,
      nomorBuktiPelaporan: formNomorBukti.trim() || '-',
      lampiranDokumen: formLampiran,
      catatan: formCatatan.trim(),
    };

    if (modalMode === 'tambah') {
      tambah(payload);
      onCatatAudit?.(
        'TAMBAH_PELAPORAN_PERUSAHAAN',
        `Menambahkan kewajiban ${activeSubMenu} [${payload.kodeLaporan}] ${payload.namaKewajiban} (${payload.periodePelaporan})`
      );
      showToast(
        `Data kewajiban pelaporan ${activeSubMenu} [${payload.kodeLaporan}] berhasil ditambahkan.`
      );
    } else if (editingId) {
      ubah(editingId, payload);
      onCatatAudit?.(
        'UBAH_PELAPORAN_PERUSAHAAN',
        `Memperbarui pelaporan ${activeSubMenu} [${payload.kodeLaporan}] Status: ${payload.statusManual}, Bukti: ${payload.nomorBuktiPelaporan}`
      );
      showToast(
        `Data kewajiban pelaporan ${activeSubMenu} [${payload.kodeLaporan}] berhasil diperbarui.`
      );
    }

    setIsModalOpen(false);
  };

  // Ekspor ke Excel (CSV dengan UTF-8 BOM agar kolom langsung rapi saat dibuka di Microsoft Excel)
  const handleExportExcel = () => {
    const headers = [
      'Kode Laporan',
      'Jenis Pelaporan',
      'Nama Kewajiban',
      'Plant / Entitas',
      'Periode Pelaporan',
      'Tenggat Waktu',
      'Indikator Tenggat (H-x)',
      'PIC',
      'Status Kepatuhan',
      'Tanggal Penyampaian',
      'Nomor Bukti Pelaporan',
      'Lampiran Dokumen',
      'Catatan',
    ];

    const escapeCsv = (val: string) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = daftarTersaring.map((item) => [
      item.kodeLaporan,
      item.jenis,
      item.namaKewajiban,
      item.entitasPlant,
      item.periodePelaporan,
      item.tenggatWaktu,
      item.indikatorHx,
      item.pic,
      item.statusOtomatis,
      item.tanggalPenyampaian || '-',
      item.nomorBuktiPelaporan || '-',
      item.lampiranDokumen?.namaFile || 'Belum ada lampiran',
      item.catatan || '-',
    ]);

    const csvContent =
      '\uFEFF' +
      [
        headers.map(escapeCsv).join(','),
        ...rows.map((r) => r.map(escapeCsv).join(',')),
      ].join('\r\n');

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const tglStr =
      typeof tanggalAcuan === 'string'
        ? tanggalAcuan
        : tanggalAcuan.toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute(
      'download',
      `Laporan_Monitoring_${activeSubMenu}_MYIPG_${tglStr}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onCatatAudit?.(
      'EKSPOR_EXCEL_PELAPORAN',
      `Mengekspor tabel monitoring ${activeSubMenu} ke Excel/CSV (${daftarTersaring.length} baris)`
    );
    showToast(
      `Berkas Excel (.csv) untuk ${activeSubMenu} (${daftarTersaring.length} baris) berhasil diunduh.`
    );
  };

  // Ekspor ke PDF Resmi Manajerial menggunakan jsPDF
  const handleExportPdf = () => {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const tglCetak =
      typeof tanggalAcuan === 'string'
        ? formatTanggalTampil(tanggalAcuan)
        : formatTanggalTampil(tanggalAcuan.toISOString().slice(0, 10));

    // Header Kop Korporat MY IPG - L-PRO
    doc.setFillColor(30, 58, 138);
    doc.rect(0, 0, 297, 26, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(
      `PT INDOPRIMA GEMILANG — L-PRO PELAPORAN PERUSAHAAN (${activeSubMenu})`,
      14,
      11
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      `${metaAktif.judulLengkap} · Instansi: ${metaAktif.instansiTujuan}`,
      14,
      17
    );
    doc.text(
      `Tanggal Cetak: ${tglCetak} · Dicetak oleh: ${namaPenggunaAktif}`,
      14,
      22
    );

    // Ringkasan Statistik
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      `Ringkasan Kepatuhan ${activeSubMenu}: Total ${statistik.total} | Sudah Dilaporkan: ${statistik.sudahDilaporkan} (${statistik.persenKepatuhan}%) | Mendekati Tenggat: ${statistik.mendekatiTenggat} | Belum Dilaporkan: ${statistik.belumDilaporkan} | Terlambat: ${statistik.terlambat}`,
      14,
      34
    );

    // Header Tabel PDF
    let y = 42;
    doc.setFillColor(239, 246, 255);
    doc.rect(14, y - 5, 269, 8, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(29, 78, 216);
    doc.text('Kode', 16, y);
    doc.text('Kewajiban & Plant', 44, y);
    doc.text('Periode Pelaporan', 112, y);
    doc.text('Tenggat & H-x', 152, y);
    doc.text('PIC', 188, y);
    doc.text('Status', 214, y);
    doc.text('Tgl Lapor', 242, y);
    doc.text('No. Bukti Pelaporan', 262, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);

    daftarTersaring.forEach((item, idx) => {
      if (y > 190) {
        doc.addPage();
        y = 20;
      }
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y - 4.5, 269, 7.5, 'F');
      }
      doc.setFontSize(7.5);
      doc.text(item.kodeLaporan.slice(0, 16), 16, y);
      doc.text(
        `${item.namaKewajiban.slice(0, 36)} (${item.entitasPlant.slice(0, 18)})`,
        44,
        y
      );
      doc.text(item.periodePelaporan.slice(0, 22), 112, y);
      doc.text(`${item.tenggatWaktu} (${item.indikatorHx.slice(0, 12)})`, 152, y);
      doc.text(item.pic.slice(0, 15), 188, y);
      doc.text(item.statusOtomatis, 214, y);
      doc.text(item.tanggalPenyampaian || '-', 242, y);
      doc.text(item.nomorBuktiPelaporan.slice(0, 18), 262, y);
      y += 7.5;
    });

    const rawDate =
      typeof tanggalAcuan === 'string'
        ? tanggalAcuan
        : tanggalAcuan.toISOString().slice(0, 10);
    doc.save(`Arsip_Pelaporan_Perusahaan_${activeSubMenu}_${rawDate}.pdf`);

    onCatatAudit?.(
      'EKSPOR_PDF_PELAPORAN',
      `Mengekspor laporan PDF resmi ${activeSubMenu} (${daftarTersaring.length} baris)`
    );
    showToast(`Laporan PDF resmi ${activeSubMenu} berhasil diunduh.`);
  };

  const lencanaSemuaSubMenu = useMemo(
    () =>
      hitungLencanaPelaporanPerusahaan(
        recordsTerhitung,
        tanggalAcuan
      ),
    [recordsTerhitung, tanggalAcuan]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Banner Toast Konfirmasi */}
      {toastBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastBanner(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DASHBOARD PELAPORAN TERPUSAT (LKPM, WLKP & SIINAS) */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold uppercase tracking-wider">
                Ringkasan Terpusat L-PRO
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                LKPM · WLKP · SIINAS
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
              Dashboard Pelaporan Perusahaan
            </h2>
            <p className="text-xs text-slate-500">
              Pemantauan cepat kewajiban pelaporan korporat lintas instansi (BKPM/OSS, Kemnaker, dan Kemenperin).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              Tingkat Penyelesaian Korporat:{' '}
              <strong className="text-[#1D4ED8] font-extrabold">
                {statistikTerpusat.semua.persenSelesai}%
              </strong>
            </div>
          </div>
        </div>

        {/* 4 Kartu Statistik Utama Lintas Sub-Laporan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-slate-500">
                Total Kewajiban
              </span>
              <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                {statistikTerpusat.semua.totalKewajiban}
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                Laporan Wajib
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-600 font-semibold">
              <span>LKPM: {statistikTerpusat.perJenis.LKPM.totalKewajiban}</span>
              <span>·</span>
              <span>WLKP: {statistikTerpusat.perJenis.WLKP.totalKewajiban}</span>
              <span>·</span>
              <span>SIINAS: {statistikTerpusat.perJenis.SIINAS.totalKewajiban}</span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-emerald-800">
                Status Selesai
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-emerald-900 tabular-nums">
                {statistikTerpusat.semua.statusSelesai}
              </span>
              <span className="text-[11px] font-bold text-emerald-700">
                ({statistikTerpusat.semua.persenSelesai}% Terlapor)
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-emerald-200/70 flex items-center justify-between text-[11px] text-emerald-800 font-semibold">
              <span>LKPM: {statistikTerpusat.perJenis.LKPM.statusSelesai}</span>
              <span>·</span>
              <span>WLKP: {statistikTerpusat.perJenis.WLKP.statusSelesai}</span>
              <span>·</span>
              <span>SIINAS: {statistikTerpusat.perJenis.SIINAS.statusSelesai}</span>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-amber-900">
                Segera Jatuh Tempo
              </span>
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-amber-950 tabular-nums">
                {statistikTerpusat.semua.segeraJatuhTempo}
              </span>
              <span className="text-[11px] font-bold text-rose-700">
                ({statistikTerpusat.semua.mendekatiTenggat} H-x ·{' '}
                {statistikTerpusat.semua.terlambat} Terlambat)
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-amber-200/70 flex items-center justify-between text-[11px] text-amber-900 font-semibold">
              <span>LKPM: {statistikTerpusat.perJenis.LKPM.segeraJatuhTempo}</span>
              <span>·</span>
              <span>WLKP: {statistikTerpusat.perJenis.WLKP.segeraJatuhTempo}</span>
              <span>·</span>
              <span>SIINAS: {statistikTerpusat.perJenis.SIINAS.segeraJatuhTempo}</span>
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase text-blue-900">
                Dalam Proses / Belum Lapor
              </span>
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-blue-950 tabular-nums">
                {statistikTerpusat.semua.dalamProsesBelumLapor}
              </span>
              <span className="text-[11px] font-semibold text-blue-700">
                Menunggu Penyampaian
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-blue-200/70 flex items-center justify-between text-[11px] text-blue-900 font-semibold">
              <span>LKPM: {statistikTerpusat.perJenis.LKPM.dalamProsesBelumLapor}</span>
              <span>·</span>
              <span>WLKP: {statistikTerpusat.perJenis.WLKP.dalamProsesBelumLapor}</span>
              <span>·</span>
              <span>SIINAS: {statistikTerpusat.perJenis.SIINAS.dalamProsesBelumLapor}</span>
            </div>
          </div>
        </div>

        {/* Kartu Ringkasan Cepat Per Sub-Laporan (LKPM, WLKP, SIINAS) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
          {SUBMENU_PELAPORAN_PERUSAHAAN.map((sub) => {
            const statSub = statistikTerpusat.perJenis[sub.id];
            const isSelected = activeSubMenu === sub.id;

            return (
              <div
                key={`dashboard-card-${sub.id}`}
                onClick={() => onChangeSubMenu(sub.id)}
                className={`rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 box-border ${
                  isSelected
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]/65 ring-2 ring-[#1D4ED8]/20 shadow-[0_8px_24px_-6px_rgba(29,78,216,0.14)]'
                    : 'border-slate-200/90 bg-white/90 hover:border-blue-300 hover:bg-slate-50/70 shadow-2xs'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2.5 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold tracking-tight shrink-0 ${
                          isSelected
                            ? 'bg-[#1D4ED8] text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-800 border border-slate-200/80'
                        }`}
                      >
                        {sub.label}
                      </span>
                      <span
                        className="text-[11.5px] font-semibold text-slate-500 truncate min-w-0 flex-1"
                        title={sub.frekuensiStandar}
                      >
                        {sub.frekuensiStandar}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-blue-50/90 border border-blue-200/80 text-[11px] font-bold text-[#1D4ED8] tabular-nums whitespace-nowrap shrink-0">
                      {statSub.persenSelesai}% Selesai
                    </span>
                  </div>

                  {/* Progress Bar Kepatuhan Sub-Laporan */}
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#1D4ED8] to-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${statSub.persenSelesai}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center items-stretch">
                  <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 py-2.5 px-2 flex flex-col justify-between items-center min-h-[62px]">
                    <div className="text-[10.5px] font-semibold text-slate-500 leading-tight">
                      Total Kewajiban
                    </div>
                    <div className="text-base font-extrabold text-slate-900 tabular-nums leading-none mt-1.5">
                      {statSub.totalKewajiban}
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-50/75 border border-emerald-200/80 py-2.5 px-2 flex flex-col justify-between items-center min-h-[62px]">
                    <div className="text-[10.5px] font-semibold text-emerald-700 leading-tight">
                      Status Selesai
                    </div>
                    <div className="text-base font-extrabold text-emerald-800 tabular-nums leading-none mt-1.5">
                      {statSub.statusSelesai}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50/85 border border-amber-200/80 py-2.5 px-2 flex flex-col justify-between items-center min-h-[62px]">
                    <div className="text-[10.5px] font-semibold text-amber-800 leading-tight">
                      Segera Jatuh Tempo
                    </div>
                    <div className="text-base font-extrabold text-rose-700 tabular-nums leading-none mt-1.5">
                      {statSub.segeraJatuhTempo}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigasi Tab Sub-Submenu (LKPM | WLKP | SIINAS) Tersinkron dengan Sidebar L-PRO */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                L-PRO · Pelaporan Perusahaan → {metaAktif.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                Frekuensi: {metaAktif.frekuensiStandar}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {metaAktif.judulLengkap}
            </h1>
            <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
              {metaAktif.deskripsi}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-500">
              <span>
                <strong className="text-slate-700">Instansi Tujuan:</strong>{' '}
                {metaAktif.instansiTujuan}
              </span>
              <span>·</span>
              <span>
                <strong className="text-slate-700">Portal Resmi:</strong>{' '}
                {metaAktif.portalResmi}
              </span>
            </div>
          </div>

          {/* Tombol Aksi: Ekspor Excel, Ekspor PDF, & Tambah Data Pelaporan */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer"
              title={`Ekspor Tabel ${activeSubMenu} ke Excel (.csv)`}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Ekspor Excel</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              title={`Ekspor Laporan ${activeSubMenu} ke PDF`}
            >
              <Printer className="w-4 h-4 text-lpro-primary" />
              <span>Ekspor PDF</span>
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#1E40AF] to-[#2563EB] hover:opacity-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Data {activeSubMenu}</span>
              </button>
            )}
          </div>
        </div>

        {/* Switcher 3 Sub-Submenu: LKPM | WLKP | SIINAS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SUBMENU_PELAPORAN_PERUSAHAAN.map((sub) => {
            const isSelected = activeSubMenu === sub.id;
            const badgeCount = lencanaSemuaSubMenu[sub.id] ?? 0;
            const totalPerJenis = recordsTerhitung.filter(
              (r) => r.jenis === sub.id
            ).length;

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onChangeSubMenu(sub.id)}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white border-[#1D4ED8] shadow-sm'
                    : 'bg-slate-50/80 hover:bg-[#EFF6FF] text-slate-800 border-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold tracking-tight">
                      {sub.label}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {totalPerJenis} Kewajiban
                    </span>
                  </div>
                  <div
                    className={`text-[11px] truncate mt-0.5 ${
                      isSelected ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {sub.judulLengkap.replace(`${sub.label} — `, '')}
                  </div>
                </div>

                {badgeCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                      isSelected
                        ? 'bg-amber-300 text-slate-950'
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}
                    title={`${badgeCount} kewajiban ${sub.label} mendekati tenggat / terlambat`}
                  >
                    {badgeCount} Perhatian
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* NOTIFIKASI KETERLAMBATAN & EARLY WARNING H-x OTOMATIS */}
      {daftarPeringatanAktif.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 via-amber-50/70 to-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-extrabold text-rose-950">
                  Notifikasi Keterlambatan &amp; Indikator Tenggat Otomatis ({activeSubMenu})
                </h2>
                <p className="text-[11px] text-rose-800">
                  Terdapat{' '}
                  <strong>
                    {
                      daftarPeringatanAktif.filter(
                        (d) => d.statusOtomatis === 'Terlambat'
                      ).length
                    }{' '}
                    kewajiban terlambat
                  </strong>{' '}
                  dan{' '}
                  <strong>
                    {
                      daftarPeringatanAktif.filter(
                        (d) => d.statusOtomatis === 'Mendekati Tenggat'
                      ).length
                    }{' '}
                    kewajiban mendekati tenggat (H-14 s/d H-0)
                  </strong>{' '}
                  yang memerlukan penyampaian bukti lapor segera.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {statistik.terlambat > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) =>
                      prev === 'Terlambat' ? 'SEMUA' : 'Terlambat'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  {statusFilter === 'Terlambat'
                    ? 'Tampilkan Semua'
                    : `Filter Terlambat (${statistik.terlambat})`}
                </button>
              )}
              {statistik.mendekatiTenggat > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) =>
                      prev === 'Mendekati Tenggat'
                        ? 'SEMUA'
                        : 'Mendekati Tenggat'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  {statusFilter === 'Mendekati Tenggat'
                    ? 'Tampilkan Semua'
                    : `Filter H-x (${statistik.mendekatiTenggat})`}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {daftarPeringatanAktif.map((item) => {
              const isOverdue = item.statusOtomatis === 'Terlambat';
              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-3 bg-white ${
                    isOverdue ? 'border-rose-300' : 'border-amber-300'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold font-mono ${
                          isOverdue
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {item.indikatorHx}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-slate-700">
                        {item.kodeLaporan}
                      </span>
                      <span className="text-[11px] text-slate-500 truncate">
                        · {item.periodePelaporan}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {item.namaKewajiban}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {item.entitasPlant} · Tenggat:{' '}
                      <strong className="font-mono text-slate-800">
                        {formatTanggalTampil(item.tenggatWaktu)}
                      </strong>{' '}
                      · PIC: <strong>{item.pic}</strong>
                    </div>
                  </div>

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(item)}
                      className="px-3 py-1.5 rounded-lg bg-lpro-primary-tint hover:bg-blue-100 text-lpro-primary text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Input Bukti Lapor
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DASHBOARD STATISTIK PELAPORAN PERUSAHAAN */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 items-stretch">
        <button
          type="button"
          onClick={() => setStatusFilter('SEMUA')}
          className={`lpro-kpi-card border-t-[3px] border-t-lpro-primary p-4 text-left cursor-pointer transition-all ${
            statusFilter === 'SEMUA'
              ? 'ring-2 ring-lpro-primary/25 bg-blue-50/20'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase text-slate-500">
              Total Kewajiban {activeSubMenu}
            </span>
            <FileText className="w-4 h-4 text-lpro-primary shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {statistik.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Kepatuhan:{' '}
            <strong className="text-lpro-primary">
              {statistik.persenKepatuhan}%
            </strong>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === 'Sudah Dilaporkan' ? 'SEMUA' : 'Sudah Dilaporkan'
            )
          }
          className={`lpro-kpi-card border-t-[3px] border-t-emerald-600 p-4 text-left cursor-pointer transition-all ${
            statusFilter === 'Sudah Dilaporkan'
              ? 'ring-2 ring-emerald-500/30 bg-emerald-50/30'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase text-emerald-700">
              Sudah Dilaporkan
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {statistik.sudahDilaporkan}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">
            Bukti lapor terverifikasi
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === 'Mendekati Tenggat' ? 'SEMUA' : 'Mendekati Tenggat'
            )
          }
          className={`lpro-kpi-card border-t-[3px] border-t-amber-500 p-4 text-left cursor-pointer transition-all ${
            statusFilter === 'Mendekati Tenggat'
              ? 'ring-2 ring-amber-500/30 bg-amber-50/30'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase text-amber-800">
              Mendekati Tenggat
            </span>
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {statistik.mendekatiTenggat}
          </div>
          <div className="text-[11px] text-amber-800 font-semibold mt-1">
            Indikator H-14 s/d H-0
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === 'Belum Dilaporkan' ? 'SEMUA' : 'Belum Dilaporkan'
            )
          }
          className={`lpro-kpi-card border-t-[3px] border-t-sky-600 p-4 text-left cursor-pointer transition-all ${
            statusFilter === 'Belum Dilaporkan' ||
            statusFilter === 'Dalam Proses'
              ? 'ring-2 ring-sky-500/30 bg-sky-50/30'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase text-sky-800">
              Belum / Dalam Proses
            </span>
            <RefreshCw className="w-4 h-4 text-sky-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {statistik.belumDilaporkan}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Menunggu jadwal / proses
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === 'Terlambat' ? 'SEMUA' : 'Terlambat'
            )
          }
          className={`lpro-kpi-card border-t-[3px] border-t-rose-600 p-4 text-left cursor-pointer transition-all ${
            statusFilter === 'Terlambat'
              ? 'ring-2 ring-rose-500/30 bg-rose-50/30'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase text-rose-700">
              Terlambat (Overdue)
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700 tabular-nums">
            {statistik.terlambat}
          </div>
          <div className="text-[11px] text-rose-700 font-semibold mt-1">
            Melewati batas tenggat H+x
          </div>
        </button>
      </div>

      {/* FILTER STATUS, PERIODE, & TAMPILAN SUB-LAPORAN (LKPM / WLKP / SIINAS) */}
      <PelaporanFilterBar
        activeSubMenu={activeSubMenu}
        onChangeSubMenu={onChangeSubMenu}
        viewAllReports={viewAllReports}
        onToggleViewAllReports={setViewAllReports}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        periodeFilter={periodeFilter}
        onPeriodeFilterChange={setPeriodeFilter}
        availablePeriodes={daftarPeriodeTersedia}
        plantFilter={plantFilter}
        onPlantFilterChange={setPlantFilter}
        tahunFilter={tahunFilter}
        onTahunFilterChange={setTahunFilter}
        statusCounts={statusCounts}
        onResetFilters={() => {
          setSearchQuery('');
          setStatusFilter('SEMUA');
          setPeriodeFilter('SEMUA');
          setPlantFilter('SEMUA');
          setTahunFilter('SEMUA');
          setViewAllReports(false);
        }}
      />

      {/* TABEL MONITORING KEWAJIBAN PELAPORAN (LKPM / WLKP / SIINAS) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-bold text-slate-800">
            Tabel Monitoring Kewajiban Pelaporan {activeSubMenu} (
            {daftarTersaring.length} dari {daftarSubMenuAktif.length} Data)
          </div>
          <div className="text-[11px] text-slate-500">
            Dasar Hukum: <span className="font-medium">{metaAktif.dasarHukum}</span>
          </div>
        </div>

        {daftarTersaring.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileCheck2 className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-800">
              Tidak Ada Data Pelaporan {activeSubMenu} yang Sesuai Filter
            </div>
            <p className="text-xs text-slate-500">
              Ubah kriteria pencarian/filter atau klik tombol{' '}
              <strong>+ Tambah Data {activeSubMenu}</strong> di kanan atas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Kewajiban &amp; Plant</th>
                  <th className="py-3.5 px-4">Periode Pelaporan</th>
                  <th className="py-3.5 px-4">Tenggat Waktu &amp; H-x</th>
                  <th className="py-3.5 px-4">PIC</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Tanggal Penyampaian</th>
                  <th className="py-3.5 px-4">Nomor Bukti Pelaporan</th>
                  <th className="py-3.5 px-4">Lampiran Dokumen</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 align-top">
                {daftarTersaring.map((item) => {
                  const isOverdue = item.statusOtomatis === 'Terlambat';
                  const isWarning = item.statusOtomatis === 'Mendekati Tenggat';

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isOverdue
                          ? 'bg-rose-50/40 hover:bg-rose-50/80'
                          : isWarning
                          ? 'bg-amber-50/30 hover:bg-amber-50/60'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {/* 1. Kewajiban & Plant */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-lpro-primary-tint text-lpro-primary font-mono text-[10px] font-extrabold">
                            {item.kodeLaporan}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {item.entitasPlant}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 mt-1">
                          {item.namaKewajiban}
                        </div>
                        {item.catatan && (
                          <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs line-clamp-2">
                            {item.catatan}
                          </p>
                        )}
                      </td>

                      {/* 2. Periode Pelaporan */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">
                          {item.periodePelaporan}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Tahun Buku {item.tahunPeriode}
                        </div>
                      </td>

                      {/* 3. Tenggat Waktu & Indikator Otomatis H-x */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">
                          {formatTanggalTampil(item.tenggatWaktu)}
                        </div>
                        <div className="mt-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold font-mono ${
                              isOverdue
                                ? 'bg-rose-600 text-white'
                                : isWarning
                                ? 'bg-amber-500 text-white'
                                : item.statusOtomatis === 'Sudah Dilaporkan'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-blue-50 text-lpro-primary border border-blue-200'
                            }`}
                          >
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{item.indikatorHx}</span>
                          </span>
                        </div>
                      </td>

                      {/* 4. PIC */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                          <UserCheck className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
                          <span>{item.pic}</span>
                        </div>
                      </td>

                      {/* 5. Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            STATUS_BADGE_CLASS[item.statusOtomatis]
                          }`}
                        >
                          {item.statusOtomatis}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {item.ketepatanWaktuLabel}
                        </div>
                      </td>

                      {/* 6. Tanggal Penyampaian */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono">
                        {item.tanggalPenyampaian ? (
                          <span className="font-bold text-emerald-700">
                            {formatTanggalTampil(item.tanggalPenyampaian)}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">
                            Belum disampaikan
                          </span>
                        )}
                      </td>

                      {/* 7. Nomor Bukti Pelaporan */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.nomorBuktiPelaporan &&
                        item.nomorBuktiPelaporan !== '-' ? (
                          <span className="px-2 py-1 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] font-bold text-slate-900">
                            {item.nomorBuktiPelaporan}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* 8. Lampiran Dokumen */}
                      <td className="py-3.5 px-4">
                        {item.lampiranDokumen ? (
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(item)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-blue-200 text-[11px] font-bold transition-colors cursor-pointer max-w-[210px]"
                            title={`Lihat Lampiran: ${item.lampiranDokumen.namaFile}`}
                          >
                            <Paperclip className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {item.lampiranDokumen.namaFile}
                            </span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            Belum diunggah
                          </span>
                        )}
                      </td>

                      {/* 9. Aksi */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                            title="Lihat Detail & Bukti Pelaporan"
                          >
                            <Eye className="w-3.5 h-3.5 text-lpro-primary" />
                            <span>Detail</span>
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-lpro-primary-tint hover:bg-blue-100 text-lpro-primary text-xs font-bold cursor-pointer"
                              title="Edit Data / Unggah Bukti Pelaporan"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL FORMULIR TAMBAH / EDIT DATA PELAPORAN PERUSAHAAN */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-8">
            <div className="px-6 py-4 bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-white/20">
                  L-PRO · Pelaporan Perusahaan → {activeSubMenu}
                </span>
                <h3 className="text-base font-extrabold mt-1">
                  {modalMode === 'tambah'
                    ? `Tambah Kewajiban Pelaporan ${activeSubMenu}`
                    : `Edit Kewajiban & Bukti Pelaporan ${activeSubMenu}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSimpanForm} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Laporan {activeSubMenu} *
                  </label>
                  <input
                    type="text"
                    value={formKodeLaporan}
                    onChange={(e) => setFormKodeLaporan(e.target.value)}
                    placeholder={`Contoh: ${activeSubMenu}-2026-Q4-P1`}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono font-bold text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Plant / Entitas Perusahaan *
                  </label>
                  <select
                    value={formEntitasPlant}
                    onChange={(e) => setFormEntitasPlant(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    {DAFTAR_PLANT_PELAPORAN.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Kewajiban Pelaporan *
                </label>
                <input
                  type="text"
                  value={formNamaKewajiban}
                  onChange={(e) => setFormNamaKewajiban(e.target.value)}
                  placeholder={`Masukkan deskripsi kewajiban pelaporan ${activeSubMenu}...`}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-semibold text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Periode Pelaporan *
                  </label>
                  <input
                    type="text"
                    value={formPeriodePelaporan}
                    onChange={(e) => setFormPeriodePelaporan(e.target.value)}
                    placeholder="Contoh: Triwulan IV 2026"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tahun Periode *
                  </label>
                  <select
                    value={formTahunPeriode}
                    onChange={(e) => setFormTahunPeriode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="2026">2026</option>
                    <option value="2027">2027</option>
                    <option value="2025">2025</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tenggat Waktu (Batas Akhir) *
                  </label>
                  <input
                    type="date"
                    value={formTenggatWaktu}
                    onChange={(e) => setFormTenggatWaktu(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    PIC Penanggung Jawab *
                  </label>
                  <input
                    type="text"
                    value={formPic}
                    onChange={(e) => setFormPic(e.target.value)}
                    placeholder="Nama PIC IR-Legal / GA"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Penyampaian *
                  </label>
                  <select
                    value={formStatusManual}
                    onChange={(e) =>
                      setFormStatusManual(
                        e.target.value as
                          | 'Sudah Dilaporkan'
                          | 'Dalam Proses'
                          | 'Belum Dilaporkan'
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="Belum Dilaporkan">Belum Dilaporkan</option>
                    <option value="Dalam Proses">Dalam Proses Penyusunan</option>
                    <option value="Sudah Dilaporkan">Sudah Dilaporkan</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-lpro-primary" />
                  <span>Data Bukti Penyampaian &amp; Lampiran Dokumen Resmi</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tanggal Penyampaian (Realisasi Lapor)
                    </label>
                    <input
                      type="date"
                      value={formTanggalPenyampaian}
                      onChange={(e) => {
                        setFormTanggalPenyampaian(e.target.value);
                        if (e.target.value) {
                          setFormStatusManual('Sudah Dilaporkan');
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nomor Bukti Pelaporan / Tanda Terima
                    </label>
                    <input
                      type="text"
                      value={formNomorBukti}
                      onChange={(e) => setFormNomorBukti(e.target.value)}
                      placeholder={`Contoh: ${
                        activeSubMenu === 'LKPM'
                          ? 'OSS-LKPM/2026/Q4/009120'
                          : activeSubMenu === 'WLKP'
                          ? 'WLKP-KEMNAKER/3578/XI/2026/0512'
                          : 'SIINAS-KEMENPERIN/2026/S2/88104'
                      }`}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lampiran Dokumen Bukti Lapor (PDF / JPG / PNG, Maks. 10 MB)
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-lpro-primary bg-white hover:bg-blue-50 text-lpro-primary font-bold cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Pilih Berkas Lampiran</span>
                    </button>

                    {formLampiran ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
                        <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {formLampiran.namaFile} (
                          {formatBytes(formLampiran.ukuranBytes)})
                        </span>
                        <button
                          type="button"
                          onClick={() => setFormLampiran(null)}
                          className="text-rose-600 hover:text-rose-800 ml-1 cursor-pointer"
                          title="Hapus Lampiran"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        Belum ada berkas dipilih.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan / Keterangan Monitoring
                </label>
                <textarea
                  rows={2}
                  value={formCatatan}
                  onChange={(e) => setFormCatatan(e.target.value)}
                  placeholder="Catatan tambahan terkait progres verifikasi instansi atau kendala pelaporan..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold cursor-pointer"
                >
                  {modalMode === 'tambah'
                    ? `Simpan Data ${activeSubMenu}`
                    : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU DETAIL & LAMPIRAN BUKTI PELAPORAN */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden my-8">
            <div className="px-6 py-4 bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-white/20">
                  Detail Kewajiban &amp; Bukti Pelaporan {previewRecord.jenis}
                </span>
                <h3 className="text-base font-extrabold mt-1">
                  {previewRecord.kodeLaporan} — {previewRecord.periodePelaporan}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-slate-200">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    STATUS_BADGE_CLASS[previewRecord.statusOtomatis]
                  }`}
                >
                  {previewRecord.statusOtomatis}
                </span>
                <span className="font-mono font-bold text-lpro-primary">
                  Indikator Tenggat: {previewRecord.indikatorHx}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block">Nama Kewajiban:</span>
                  <strong className="text-slate-900">
                    {previewRecord.namaKewajiban}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    Plant / Entitas:
                  </span>
                  <strong className="text-slate-900">
                    {previewRecord.entitasPlant}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    Periode Pelaporan:
                  </span>
                  <strong className="text-slate-900">
                    {previewRecord.periodePelaporan}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Tenggat Waktu:</span>
                  <strong className="font-mono text-slate-900">
                    {formatTanggalTampil(previewRecord.tenggatWaktu)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    Tanggal Penyampaian:
                  </span>
                  <strong className="font-mono text-emerald-700">
                    {previewRecord.tanggalPenyampaian
                      ? formatTanggalTampil(previewRecord.tanggalPenyampaian)
                      : 'Belum disampaikan'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">
                    Nomor Bukti Pelaporan:
                  </span>
                  <strong className="font-mono text-slate-900">
                    {previewRecord.nomorBuktiPelaporan}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">PIC:</span>
                  <strong className="text-slate-900">
                    {previewRecord.pic}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Instansi Tujuan:</span>
                  <strong className="text-slate-900">
                    {metaAktif.instansiTujuan}
                  </strong>
                </div>
              </div>

              {/* Detail Lampiran Dokumen */}
              <div className="p-4 rounded-xl border border-blue-200 bg-[#EFF6FF]/60 space-y-2">
                <div className="font-bold text-[#1D4ED8] flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4" />
                  <span>Lampiran Dokumen Tanda Terima / Bukti Pelaporan</span>
                </div>
                {previewRecord.lampiranDokumen ? (
                  <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-lg border border-blue-200">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">
                        {previewRecord.lampiranDokumen.namaFile}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Ukuran:{' '}
                        {formatBytes(previewRecord.lampiranDokumen.ukuranBytes)}{' '}
                        · Diunggah oleh{' '}
                        {previewRecord.lampiranDokumen.diunggahOleh} pada{' '}
                        {previewRecord.lampiranDokumen.waktuUnggah}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                      Tersimpan
                    </span>
                  </div>
                ) : (
                  <p className="text-slate-500 italic">
                    Belum ada lampiran dokumen yang diunggah untuk periode ini.
                  </p>
                )}
              </div>

              {previewRecord.catatan && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block mb-0.5">
                    Catatan Monitoring:
                  </span>
                  <p className="text-slate-700">{previewRecord.catatan}</p>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewRecord;
                      setPreviewRecord(null);
                      handleOpenEditModal(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit / Perbarui Bukti Lapor</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewRecord(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
