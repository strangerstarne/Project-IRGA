import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  AmbangTahapAlarm,
  DokumenLegal,
  JenisMasaBerlaku,
  KategoriDokumenLegal,
  RiwayatVersiPerizinan,
  TingkatDampak,
} from '../../types/lpro';
import {
  DEFAULT_AMBANG_TAHAP_ALARM,
  INITIAL_DOKUMEN_LEGAL_SEED,
} from '../../data/lproSeed';
import {
  ambilVersiAktif,
  BerkasVersiDokumen,
  DokumenTerpadu,
  HasilHitungStatusDokumen,
  hitungDetailStatus,
  hitungSelisihHariWIB,
  hitungStatus,
  ModulDokumenId,
  normalisasiTanggalSimpan,
  StatusDokumenFondasi,
  VersiDokumen,
} from './hitungStatus';
import { fileService } from './fileService';
import { SEED_LOKASI_ASET_AWAL, hitungIndikatorLokasi } from './lokasiStore';

const STORAGE_KEY_DOKUMEN = 'lpro_dokumen_terpadu_store_v4';
const STORAGE_KEY_AMBANG = 'lpro_ambang_akan_expired_v1';
const STORAGE_KEY_AUDIT = 'lpro_dokumen_audit_log_v1';
const STORAGE_KEY_NOTIF = 'lpro_dokumen_notifikasi_v1';

export const ENTITAS_PERJANJIAN_SUBMENU = [
  'Plant 1',
  'Plant 2',
  'Plant 5',
  'Plant 6',
  'PT Exedy Prima Indonesia',
  'Indoprima Group',
  'Eksternal',
] as const;

export type EntitasPerjanjianSubMenu = (typeof ENTITAS_PERJANJIAN_SUBMENU)[number];

export const SUBMENU_INDUSTRIAL_RELATION = [
  { id: 'INTERNAL', label: 'Internal', modul: 'ir_internal' as const },
  { id: 'EKSTERNAL', label: 'Eksternal', modul: 'ir_eksternal' as const },
] as const;

export type SubMenuIndustrialRelationId = 'INTERNAL' | 'EKSTERNAL';

export interface CatatanAuditDokumen {
  id: string;
  siapa: string;
  kapan: string;
  aksi:
    | 'DOKUMEN_BARU_TERBIT'
    | 'PERPANJANGAN_DOKUMEN'
    | 'SET_TIDAK_BERLAKU'
    | 'ARSIP_DOKUMEN'
    | 'PEMETAAN_LOKASI_ASET';
  dokumen: string;
  kodeDokumen: string;
  versi: number;
  namaFile: string;
  ringkasan: string;
}

export interface NotifikasiInAppDokumen {
  id: string;
  waktu: string;
  modul: ModulDokumenId;
  kodeDokumen: string;
  judulDokumen: string;
  nomorDokumen: string;
  versi: number;
  namaFile: string;
  aksi: 'DOKUMEN_BARU_TERBIT' | 'PERPANJANGAN_DOKUMEN';
  diunggahOleh: string;
  judulNotifikasi: string;
  pesanNotifikasi: string;
  penerimaRoles: Array<'MANAJERIAL_IRGA' | 'TOP_MANAGEMENT'>;
}

export interface DokumenTerpaduTerhitung extends DokumenTerpadu {
  status: StatusDokumenFondasi;
  sisaHari: number | null;
  versiAktif: VersiDokumen | null;
  hasilStatus: HasilHitungStatusDokumen;
}

export interface DokumenTerhitung extends DokumenLegal {
  id: string;
  kode: string;
  dokumenTerpadu: DokumenTerpadu;
  hasilStatus: HasilHitungStatusDokumen;
}

export interface InputBuatDokumenTerpadu {
  modul?: ModulDokumenId;
  kode?: string;
  judul: string;
  kategori: string;
  entitas: string;
  pihak: string;
  jenisPihak?: string;
  nomor: string;
  tanggalTerbit: string;
  tanggalBerakhir: string | null;
  tanpaBatasWaktu?: boolean;
  wajib?: boolean;
  picNama: string;
  catatan?: string;
  terkaitId?: string | null;
  lokasiAsetId?: string | null;
  isDemo?: boolean;
  file?: BerkasVersiDokumen | null;
  lampiran?: BerkasVersiDokumen[];
}

export interface InputPerpanjangDokumenTerpadu {
  nomor: string;
  tanggalTerbit: string;
  tanggalBerakhir: string | null;
  tanpaBatasWaktu?: boolean;
  file: BerkasVersiDokumen | null;
  lampiran?: BerkasVersiDokumen[];
  catatan?: string;
  lokasiAsetId?: string | null;
}

export interface InputSimpanDokumen {
  kategori: KategoriDokumenLegal;
  no_urut?: number;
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
  lampiran?: string;
  ukuran_file_bytes?: number;
  tipe_file?: string;
  sedang_diperpanjang?: boolean;
  dinonaktifkan?: boolean;
}

function formatKodeLegacy(kategori: KategoriDokumenLegal, noUrut: number): string {
  return `${kategori}-${String(noUrut).padStart(2, '0')}`;
}

function formatTimestampWIB(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;
}

/**
 * Adapter non-destruktif: konversi DokumenLegal lama ke MODEL satu DokumenTerpadu
 * tanpa menyimpan field status.
 */
export function adaptLegacyKeDokumenTerpadu(doc: DokumenLegal): DokumenTerpadu {
  const kode = doc.kode || formatKodeLegacy(doc.kategori, doc.no_urut);
  const tglTerbit = normalisasiTanggalSimpan(doc.tanggal_terbit) ?? '2026-01-01';
  const tanpaBatasWaktu = doc.jenis_masa_berlaku === 'sekali';
  const tglBerakhir = tanpaBatasWaktu
    ? null
    : normalisasiTanggalSimpan(doc.tanggal_daluwarsa);

  const namaLampiran = doc.lampiran || `${kode}_Dokumen_Resmi.pdf`;
  const fileDefault: BerkasVersiDokumen | null =
    doc.lampiran === ''
      ? null
      : fileService.simpanSinkron({
          nama: namaLampiran,
          tipe: 'application/pdf',
          ukuran: 268400,
          url: `/berkas-lpro/${encodeURIComponent(namaLampiran)}`,
        });

  const versiDariLegacy: VersiDokumen[] =
    doc.riwayat_versi && doc.riwayat_versi.length > 0
      ? doc.riwayat_versi.map((rv, idx) => {
          const vNo =
            Number(String(rv.versi).replace(/[^\d]/g, '')) ||
            doc.riwayat_versi!.length - idx;
          const vTerbit = normalisasiTanggalSimpan(rv.tanggal_terbit) ?? tglTerbit;
          const vBerakhir = tanpaBatasWaktu
            ? null
            : normalisasiTanggalSimpan(rv.tanggal_kedaluwarsa);
          const vNamaFile = rv.nama_file || namaLampiran;
          return {
            no: vNo,
            nomor: rv.nomor_izin || doc.nomor_dokumen,
            tanggalTerbit: vTerbit,
            tanggalBerakhir: vBerakhir,
            file: vNamaFile
              ? fileService.simpanSinkron({
                  nama: vNamaFile,
                  tipe: 'application/pdf',
                  ukuran: 268400,
                })
              : null,
            diunggahOleh: rv.diunggah_oleh || doc.pic || 'Budi Santoso',
            diunggahPada: normalisasiTanggalSimpan(rv.waktu_unggah) ?? vTerbit,
            status: rv.status_versi === 'Aktif' ? 'aktif' : 'digantikan',
          };
        })
      : [
          {
            no: 1,
            nomor: doc.nomor_dokumen,
            tanggalTerbit: tglTerbit,
            tanggalBerakhir: tglBerakhir,
            file: fileDefault,
            diunggahOleh: doc.pic || 'Budi Santoso',
            diunggahPada: tglTerbit,
            status: 'aktif',
          },
        ];

  return {
    id: `lpro-doc-${kode.toLowerCase()}`,
    modul: 'perizinan',
    kode,
    judul: doc.nama_dokumen,
    kategori: doc.kategori,
    entitas: doc.plant_lokasi || 'PT Indoprima Gemilang',
    pihak: doc.penerbit || 'Instansi Pemerintah',
    jenisPihak: 'Instansi / Regulator',
    nomor: doc.nomor_dokumen,
    tanggalTerbit: tglTerbit,
    tanggalBerakhir: tglBerakhir,
    tanpaBatasWaktu,
    wajib: doc.tingkat_dampak === 'kritis' || doc.tingkat_dampak === 'tinggi',
    tidakBerlaku:
      doc.status === 'tidak_berlaku'
        ? {
            aktif: true,
            alasan: 'Dokumen dinonaktifkan / digantikan regulasi terbaru',
            tanggal: tglTerbit,
          }
        : null,
    picNama: doc.pic || 'Budi Santoso',
    catatan: [doc.hal_diverifikasi, doc.dasar_hukum, doc.implikasi_hukum]
      .filter(Boolean)
      .join(' | '),
    terkaitId: doc.dokumen_induk || null,
    diarsipkan: Boolean(doc.diarsipkan),
    isDemo: true,
    versi: versiDariLegacy,
  };
}

/**
 * Adapter balik dari DokumenTerpadu ke DokumenLegal agar fitur lama tetap kompatibel 100%.
 */
export function adaptDokumenTerpaduKeLegacy(
  dok: DokumenTerpadu,
  tanggalAcuan: Date | string = '2026-10-29',
  ambang: AmbangTahapAlarm = DEFAULT_AMBANG_TAHAP_ALARM
): DokumenTerhitung {
  const hasilStatus = hitungDetailStatus(
    dok as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
    tanggalAcuan,
    ambang
  );
  const kodeAtauKat = (dok.kategori || dok.kode || 'A').trim().toUpperCase();
  const katMatch: KategoriDokumenLegal = kodeAtauKat.startsWith('EI') || kodeAtauKat.startsWith('EKSPOR')
    ? 'F'
    : (['A', 'B', 'C', 'D', 'E', 'F'].find((k) => kodeAtauKat.startsWith(k)) as KategoriDokumenLegal) || 'A';
  const noUrutMatch = Number(dok.kode.split('-')[1]) || 1;
  const versiAktif = ambilVersiAktif(dok);

  const riwayatVersiLegacy: RiwayatVersiPerizinan[] = dok.versi.map((v) => ({
    versi: `v${v.no}.0`,
    nomor_izin: v.nomor,
    tanggal_terbit: v.tanggalTerbit,
    tanggal_kedaluwarsa: v.tanggalBerakhir,
    diunggah_oleh: v.diunggahOleh,
    waktu_unggah: v.diunggahPada,
    nama_file: v.file?.nama,
    status_versi: v.status === 'aktif' ? 'Aktif' : 'Digantikan',
  }));

  const partsCatatan = (dok.catatan || '').split('|').map((s) => s.trim());

  return {
    id: dok.id,
    kode: dok.kode,
    kategori: katMatch,
    no_urut: noUrutMatch,
    nama_dokumen: dok.judul,
    nomor_dokumen: dok.nomor,
    penerbit: dok.pihak,
    plant_lokasi: dok.entitas,
    pic: dok.picNama,
    hal_diverifikasi: partsCatatan[0] || dok.catatan || 'Verifikasi dokumen resmi',
    tanggal_terbit: resultadoTanggalSimpan(dok.tanggalTerbit),
    tanggal_daluwarsa: dok.tanpaBatasWaktu ? null : dok.tanggalBerakhir,
    jenis_masa_berlaku: dok.tanpaBatasWaktu ? 'sekali' : 'berjangka',
    lead_time_perpanjangan_hari: 60,
    dasar_hukum: partsCatatan[1] || 'Regulasi Korporat MY IPG',
    implikasi_hukum: partsCatatan[2] || 'Kepatuhan operasional',
    tingkat_dampak: dok.wajib ? 'kritis' : 'sedang',
    dokumen_induk: dok.terkaitId,
    status: hasilStatus.status,
    lampiran: versiAktif?.file?.nama,
    diarsipkan: dok.diarsipkan,
    alasan_arsip: dok.tidakBerlaku?.alasan ?? null,
    waktu_arsip: dok.tidakBerlaku?.tanggal ?? null,
    diarsipkan_oleh: dok.picNama,
    riwayat_versi: riwayatVersiLegacy,
    dokumenTerpadu: dok,
    hasilStatus,
  };
}

function resultadoTanggalSimpan(tgl: string): string {
  return normalisasiTanggalSimpan(tgl) ?? '2026-01-01';
}

/**
 * DATA DEMO (isDemo=true, nomor berawalan "DEMO-", hanya bila store kosong; hari ini 29 Okt 2026):
 * Perizinan (6):
 * - A-01 NIB (tanpa batas) -> aktif
 * - B-02 Izin TPS Limbah B3 (berakhir 20 Jan 2027) -> akan_expired
 * - B-03 Izin Pembuangan Air Limbah (03 Sep 2026) -> expired
 * - D-02 SLF Gedung (10 Mar 2028) -> aktif
 * - D-04 PKKPR Lahan Tambahan (wajib, tanpa file) -> belum_diajukan
 * - EI-02 Persetujuan Impor Mesin (Tidak Berlaku, alasan: digantikan ketentuan baru) -> tidak_berlaku
 *
 * Perjanjian (5):
 * - PJ-01 Plant 1 Kerja Sama Limbah (31 Des 2026, Eksternal) -> akan_expired
 * - PJ-02 Plant 2 Sewa Forklift (15 Okt 2026, Eksternal) -> expired
 * - PJ-03 PT Exedy Prima Indonesia Fasilitas Bersama (31 Des 2027, Internal Group) -> aktif
 * - PJ-04 Indoprima Group Pinjam Pakai Aset (draft, tanpa file) -> belum_diajukan
 * - PJ-05 Eksternal Magang (Tidak Berlaku, dibatalkan para pihak) -> tidak_berlaku
 */
export function buatSeedAwalTerpadu(): DokumenTerpadu[] {
  const demoPerizinan: DokumenTerpadu[] = [
    {
      id: 'lpro-doc-a-01',
      modul: 'perizinan',
      kode: 'A-01',
      judul: 'NIB (Nomor Induk Berusaha)',
      kategori: 'A Legalitas Badan Usaha',
      entitas: 'PT Indoprima Gemilang',
      pihak: 'Kementerian Investasi / BKPM (OSS RBA)',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-NIB-912010884001',
      tanggalTerbit: '2022-01-10',
      tanggalBerakhir: null,
      tanpaBatasWaktu: true,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Legalitas usaha utama berbasis risiko (berlaku selama perusahaan menjalankan kegiatan usaha)',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-NIB-912010884001',
          tanggalTerbit: '2022-01-10',
          tanggalBerakhir: null,
          file: fileService.simpanSinkron({
            nama: 'A-01_NIB_Indoprima_Gemilang.pdf',
            tipe: 'application/pdf',
            ukuran: 312000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2022-01-10',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-b-02',
      modul: 'perizinan',
      kode: 'B-02',
      judul: 'Izin TPS Limbah B3',
      kategori: 'B Lingkungan Hidup & Limbah',
      entitas: 'Plant 1',
      pihak: 'Dinas Lingkungan Hidup Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-TPSB3-503/02/2025',
      tanggalTerbit: '2025-01-20',
      tanggalBerakhir: '2027-01-20',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Rincian teknis penyimpanan sementara Limbah B3 area pabrik',
      terkaitId: 'A-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-TPSB3-503/02/2025',
          tanggalTerbit: '2025-01-20',
          tanggalBerakhir: '2027-01-20',
          file: fileService.simpanSinkron({
            nama: 'B-02_Izin_TPS_Limbah_B3.pdf',
            tipe: 'application/pdf',
            ukuran: 428000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2025-01-20',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-b-03',
      modul: 'perizinan',
      kode: 'B-03',
      judul: 'Izin Pembuangan Air Limbah',
      kategori: 'B Lingkungan Hidup & Limbah',
      entitas: 'Plant 2',
      pihak: 'Dinas Lingkungan Hidup Provinsi Jawa Timur',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-IPAL-503/03/2023',
      tanggalTerbit: '2023-09-03',
      tanggalBerakhir: '2026-09-03',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Persetujuan teknis pemenuhan baku mutu air limbah (perlu perpanjangan segera)',
      terkaitId: 'A-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-IPAL-503/03/2023',
          tanggalTerbit: '2023-09-03',
          tanggalBerakhir: '2026-09-03',
          file: fileService.simpanSinkron({
            nama: 'B-03_Izin_Pembuangan_Air_Limbah.pdf',
            tipe: 'application/pdf',
            ukuran: 389000,
          }),
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2023-09-03',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-d-02',
      modul: 'perizinan',
      kode: 'D-02',
      judul: 'SLF Gedung',
      kategori: 'D Aset Tanah/Bangunan/Tata Ruang',
      entitas: 'Plant 1',
      lokasiAsetId: 'lok-margomulyo-c1',
      pihak: 'Dinas Perumahan Rakyat dan Kawasan Permukiman & Cipta Karya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-SLF-640/10/2023',
      tanggalTerbit: '2023-03-10',
      tanggalBerakhir: '2028-03-10',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Sertifikat Laik Fungsi gedung produksi utama dan kantor operasional',
      terkaitId: 'A-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-SLF-640/10/2023',
          tanggalTerbit: '2023-03-10',
          tanggalBerakhir: '2028-03-10',
          file: fileService.simpanSinkron({
            nama: 'D-02_SLF_Gedung.pdf',
            tipe: 'application/pdf',
            ukuran: 512000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2023-03-10',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-d-04',
      modul: 'perizinan',
      kode: 'D-04',
      judul: 'PKKPR Lahan Tambahan',
      kategori: 'D Aset Tanah/Bangunan/Tata Ruang',
      entitas: 'Plant 5',
      lokasiAsetId: 'lok-nganjuk',
      pihak: 'Kementerian ATR/BPN & OSS RBA',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-PKKPR-D04/2026',
      tanggalTerbit: '2026-10-01',
      tanggalBerakhir: '2029-10-01',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Persetujuan Kesesuaian Kegiatan Pemanfaatan Ruang lahan ekspansi (berkas resmi belum diajukan)',
      terkaitId: 'A-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PKKPR-D04/2026',
          tanggalTerbit: '2026-10-01',
          tanggalBerakhir: '2029-10-01',
          file: null, // Tanpa file -> belum_diajukan
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2026-10-01',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-ei-02',
      modul: 'perizinan',
      kode: 'EI-02',
      judul: 'Persetujuan Impor Mesin',
      kategori: 'Ekspor-Impor',
      entitas: 'PT Indoprima Gemilang',
      pihak: 'Kementerian Perdagangan RI',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-PI-04.PI-22.26.0089',
      tanggalTerbit: '2025-05-12',
      tanggalBerakhir: '2026-05-12',
      tanpaBatasWaktu: false,
      wajib: false,
      tidakBerlaku: {
        aktif: true,
        alasan: 'digantikan ketentuan baru',
        tanggal: '2026-08-15',
      },
      picNama: 'Budi Santoso',
      catatan: 'Persetujuan impor mesin lini lama telah digantikan ketentuan baru',
      terkaitId: 'A-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PI-04.PI-22.26.0089',
          tanggalTerbit: '2025-05-12',
          tanggalBerakhir: '2026-05-12',
          file: fileService.simpanSinkron({
            nama: 'EI-02_Persetujuan_Impor_Mesin.pdf',
            tipe: 'application/pdf',
            ukuran: 295000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2025-05-12',
          status: 'aktif',
        },
      ],
    },
  ];

  const demoPerjanjian: DokumenTerpadu[] = [
    {
      id: 'lpro-doc-pj-01',
      modul: 'perjanjian',
      kode: 'PJ-01',
      judul: 'Plant 1 Kerja Sama Limbah',
      kategori: 'Kerja Sama Pengelolaan Limbah',
      entitas: 'Plant 1',
      pihak: 'PT Prasadha Pamunah Limbah Industri',
      jenisPihak: 'Eksternal',
      nomor: 'DEMO-PJ-01/P1-LIMBAH/2026',
      tanggalTerbit: '2026-01-01',
      tanggalBerakhir: '2026-12-31',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Perjanjian kerja sama pengangkutan dan pemusnahan limbah B3 Plant 1',
      terkaitId: 'B-02',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PJ-01/P1-LIMBAH/2026',
          tanggalTerbit: '2026-01-01',
          tanggalBerakhir: '2026-12-31',
          file: fileService.simpanSinkron({
            nama: 'PJ-01_Plant1_Kerja_Sama_Limbah.pdf',
            tipe: 'application/pdf',
            ukuran: 410000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2026-01-01',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-pj-02',
      modul: 'perjanjian',
      kode: 'PJ-02',
      judul: 'Plant 2 Sewa Forklift',
      kategori: 'Sewa Peralatan & Material Handling',
      entitas: 'Plant 2',
      pihak: 'PT Traktor Nusantara Rental',
      jenisPihak: 'Eksternal',
      nomor: 'DEMO-PJ-02/P2-FORKLIFT/2025',
      tanggalTerbit: '2025-10-15',
      tanggalBerakhir: '2026-10-15',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Perjanjian sewa unit forklift elektrik operasional gudang Plant 2',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PJ-02/P2-FORKLIFT/2025',
          tanggalTerbit: '2025-10-15',
          tanggalBerakhir: '2026-10-15',
          file: fileService.simpanSinkron({
            nama: 'PJ-02_Plant2_Sewa_Forklift.pdf',
            tipe: 'application/pdf',
            ukuran: 365000,
          }),
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2025-10-15',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-pj-03',
      modul: 'perjanjian',
      kode: 'PJ-03',
      judul: 'PT Exedy Prima Indonesia Fasilitas Bersama',
      kategori: 'Kemitraan & Fasilitas Bersama',
      entitas: 'PT Exedy Prima Indonesia',
      pihak: 'PT Exedy Prima Indonesia',
      jenisPihak: 'Internal Group',
      nomor: 'DEMO-PJ-03/EPI-FASILITAS/2026',
      tanggalTerbit: '2026-01-01',
      tanggalBerakhir: '2027-12-31',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Perjanjian pemanfaatan utilitas dan fasilitas bersama di lingkungan grup',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PJ-03/EPI-FASILITAS/2026',
          tanggalTerbit: '2026-01-01',
          tanggalBerakhir: '2027-12-31',
          file: fileService.simpanSinkron({
            nama: 'PJ-03_Exedy_Fasilitas_Bersama.pdf',
            tipe: 'application/pdf',
            ukuran: 480000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2026-01-01',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-pj-04',
      modul: 'perjanjian',
      kode: 'PJ-04',
      judul: 'Indoprima Group Pinjam Pakai Aset',
      kategori: 'Pinjam Pakai & Aset Korporat',
      entitas: 'Indoprima Group',
      lokasiAsetId: 'lok-banjarsugihan',
      pihak: 'Holding Indoprima Group',
      jenisPihak: 'Internal Group',
      nomor: 'DEMO-PJ-04/IPG-PINJAM/2026',
      tanggalTerbit: '2026-10-10',
      tanggalBerakhir: '2028-10-10',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Draft perjanjian pinjam pakai aset antar entitas Indoprima Group (belum diunggah berkas final)',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PJ-04/IPG-PINJAM/2026',
          tanggalTerbit: '2026-10-10',
          tanggalBerakhir: '2028-10-10',
          file: null, // Draft tanpa file -> belum_diajukan
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2026-10-10',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-pj-05',
      modul: 'perjanjian',
      kode: 'PJ-05',
      judul: 'Eksternal Magang',
      kategori: 'Pendidikan & Vokasi Eksternal',
      entitas: 'Eksternal',
      pihak: 'Konsorsium Lembaga Vokasi Industri',
      jenisPihak: 'Eksternal',
      nomor: 'DEMO-PJ-05/EKS-MAGANG/2026',
      tanggalTerbit: '2026-02-01',
      tanggalBerakhir: '2027-02-01',
      tanpaBatasWaktu: false,
      wajib: false,
      tidakBerlaku: {
        aktif: true,
        alasan: 'dibatalkan para pihak',
        tanggal: '2026-09-20',
      },
      picNama: 'Budi Santoso',
      catatan: 'Perjanjian program pemagangan eksternal dihentikan berdasarkan kesepakatan bersama para pihak',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PJ-05/EKS-MAGANG/2026',
          tanggalTerbit: '2026-02-01',
          tanggalBerakhir: '2027-02-01',
          file: fileService.simpanSinkron({
            nama: 'PJ-05_Eksternal_Magang.pdf',
            tipe: 'application/pdf',
            ukuran: 254000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2026-02-01',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-pj-06',
      modul: 'perjanjian',
      kode: 'PJ-06',
      judul: 'Sewa Lahan Gudang Penyimpanan',
      kategori: 'Pinjam Pakai & Aset Korporat',
      entitas: 'Eksternal',
      lokasiAsetId: 'lok-surya-cipta-utama',
      pihak: 'PT Surya Cipta Logistik',
      jenisPihak: 'Eksternal',
      nomor: 'DEMO-PJ-06/EKS-SEWALAHAN/2026',
      tanggalTerbit: '2026-03-01',
      tanggalBerakhir: '2027-02-28',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Perjanjian sewa lahan gudang penyimpanan eksternal area Surya Cipta Utama',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PJ-06/EKS-SEWALAHAN/2026',
          tanggalTerbit: '2026-03-01',
          tanggalBerakhir: '2027-02-28',
          file: fileService.simpanSinkron({
            nama: 'PJ-06_Sewa_Lahan_Gudang_Surya_Cipta_Utama.pdf',
            tipe: 'application/pdf',
            ukuran: 378000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2026-03-01',
          status: 'aktif',
        },
      ],
    },
  ];

  const demoIRInternal: DokumenTerpadu[] = [
    {
      id: 'lpro-doc-iri-01',
      modul: 'ir_internal',
      kode: 'IRI-01',
      judul: 'Naskah Peraturan Perusahaan',
      kategori: 'Peraturan Perusahaan/PKB',
      entitas: 'Seluruh Divisi / Korporat',
      pihak: 'Manajemen & Perwakilan Pekerja PT Indoprima Gemilang',
      jenisPihak: 'Internal Perusahaan',
      nomor: 'DEMO-PP-01/IRGA-IPG/2025',
      tanggalTerbit: '2025-01-15',
      tanggalBerakhir: '2027-01-15',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Peraturan Perusahaan periode 2025-2027 yang mengatur hak, kewajiban, dan syarat kerja internal',
      terkaitId: 'IRE-02',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-PP-01/IRGA-IPG/2025',
          tanggalTerbit: '2025-01-15',
          tanggalBerakhir: '2027-01-15',
          file: fileService.simpanSinkron({
            nama: 'IRI-01_Naskah_Peraturan_Perusahaan.pdf',
            tipe: 'application/pdf',
            ukuran: 540000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2025-01-15',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-iri-02',
      modul: 'ir_internal',
      kode: 'IRI-02',
      judul: 'SOP Disiplin',
      kategori: 'SOP Kedisiplinan & Personalia',
      entitas: 'Divisi IRGA & Operasional Plant',
      pihak: 'Departemen IR-Legal & HRD',
      jenisPihak: 'Internal Perusahaan',
      nomor: 'DEMO-SOP-IR-02/2025',
      tanggalTerbit: '2025-08-31',
      tanggalBerakhir: '2027-08-31',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Prosedur pembinaan disiplin kerja, surat peringatan bertahap, dan tata tertib pabrik',
      terkaitId: 'IRI-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-SOP-IR-02/2025',
          tanggalTerbit: '2025-08-31',
          tanggalBerakhir: '2027-08-31',
          file: fileService.simpanSinkron({
            nama: 'IRI-02_SOP_Disiplin_Karyawan.pdf',
            tipe: 'application/pdf',
            ukuran: 325000,
          }),
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2025-08-31',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-iri-03',
      modul: 'ir_internal',
      kode: 'IRI-03',
      judul: 'Kebijakan Lembur',
      kategori: 'Kebijakan/Surat Edaran',
      entitas: 'Divisi Produksi & Plant 1-6',
      pihak: 'Direksi & Manajemen Operasional',
      jenisPihak: 'Internal Perusahaan',
      nomor: 'DEMO-SE-IR-03/2025',
      tanggalTerbit: '2025-09-30',
      tanggalBerakhir: '2026-09-30',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Surat edaran pengendalian jam kerja lembur dan indeks kompensasi shift produksi',
      terkaitId: 'IRI-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-SE-IR-03/2025',
          tanggalTerbit: '2025-09-30',
          tanggalBerakhir: '2026-09-30',
          file: fileService.simpanSinkron({
            nama: 'IRI-03_Kebijakan_Lembur_Produksi.pdf',
            tipe: 'application/pdf',
            ukuran: 280000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2025-09-30',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-iri-04',
      modul: 'ir_internal',
      kode: 'IRI-04',
      judul: 'SOP Mutasi',
      kategori: 'SOP Kedisiplinan & Personalia',
      entitas: 'Divisi HR & Personalia',
      pihak: 'Departemen Personalia & Kepala Divisi',
      jenisPihak: 'Internal Perusahaan',
      nomor: 'DEMO-SOP-IR-04/2026',
      tanggalTerbit: '2026-10-15',
      tanggalBerakhir: '2028-10-15',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Rancangan SOP mutasi dan rotasi lintas plant (belum disahkan, tanpa file)',
      terkaitId: 'IRI-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-SOP-IR-04/2026',
          tanggalTerbit: '2026-10-15',
          tanggalBerakhir: '2028-10-15',
          file: null, // Belum disahkan, tanpa file -> belum_diajukan
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2026-10-15',
          status: 'aktif',
        },
      ],
    },
  ];

  const demoIREksternal: DokumenTerpadu[] = [
    {
      id: 'lpro-doc-ire-01',
      modul: 'ir_eksternal',
      kode: 'IRE-01',
      judul: 'Bukti Wajib Lapor Ketenagakerjaan 2026',
      kategori: 'Wajib Lapor Ketenagakerjaan',
      entitas: 'PT Indoprima Gemilang',
      pihak: 'Kemnaker RI / Disnaker Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-WLKP-3578.2026.01',
      tanggalTerbit: '2026-01-05',
      tanggalBerakhir: '2026-12-31',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Pelaporan berkala WLKP tahunan melalui portal Sisnaker Kemnaker RI Tahun 2026',
      terkaitId: 'A-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-WLKP-3578.2026.01',
          tanggalTerbit: '2026-01-05',
          tanggalBerakhir: '2026-12-31',
          file: fileService.simpanSinkron({
            nama: 'IRE-01_Bukti_WLKP_2026.pdf',
            tipe: 'application/pdf',
            ukuran: 342000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2026-01-05',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-ire-02',
      modul: 'ir_eksternal',
      kode: 'IRE-02',
      judul: 'Pengesahan LKS Bipartit',
      kategori: 'LKS Bipartit',
      entitas: 'PT Indoprima Gemilang',
      pihak: 'Disnakertrans Provinsi Jawa Timur',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-560/LKS-BIP/2025',
      tanggalTerbit: '2025-03-12',
      tanggalBerakhir: '2028-03-12',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Tanda bukti pencatatan dan pengesahan kepengurusan Lembaga Kerja Sama (LKS) Bipartit',
      terkaitId: 'IRI-01',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-560/LKS-BIP/2025',
          tanggalTerbit: '2025-03-12',
          tanggalBerakhir: '2028-03-12',
          file: fileService.simpanSinkron({
            nama: 'IRE-02_Pengesahan_LKS_Bipartit.pdf',
            tipe: 'application/pdf',
            ukuran: 398000,
          }),
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2025-03-12',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-ire-03',
      modul: 'ir_eksternal',
      kode: 'IRE-03',
      judul: 'Surat Rekomendasi Disnaker Lama',
      kategori: 'Pengesahan/Pencatatan Disnaker',
      entitas: 'PT Indoprima Gemilang',
      pihak: 'Dinas Tenaga Kerja Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-560/REK-DISNAKER/2024',
      tanggalTerbit: '2024-06-10',
      tanggalBerakhir: '2026-06-10',
      tanpaBatasWaktu: false,
      wajib: false,
      tidakBerlaku: {
        aktif: true,
        alasan: 'digantikan',
        tanggal: '2026-08-10',
      },
      picNama: 'Budi Santoso',
      catatan: 'Surat rekomendasi pencatatan hubungan industrial periode lama (digantikan dokumen pengesahan baru)',
      terkaitId: 'IRE-02',
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-560/REK-DISNAKER/2024',
          tanggalTerbit: '2024-06-10',
          tanggalBerakhir: '2026-06-10',
          file: fileService.simpanSinkron({
            nama: 'IRE-03_Surat_Rekomendasi_Disnaker_Lama.pdf',
            tipe: 'application/pdf',
            ukuran: 264000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2024-06-10',
          status: 'aktif',
        },
      ],
    },
  ];

  const demoAset: DokumenTerpadu[] = [
    {
      id: 'lpro-doc-as-01',
      modul: 'aset',
      kode: 'AS-01',
      judul: 'Sertifikat HGB',
      kategori: 'Sertifikat Tanah (SHM/HGB/HGU)',
      entitas: 'Margomulyo C-1',
      lokasiAsetId: 'lok-margomulyo-c1',
      pihak: 'Kantor Pertanahan / BPN Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-AS-01/HGB-MC1/2016',
      tanggalTerbit: '2016-05-14',
      tanggalBerakhir: '2036-05-14',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Sertifikat Hak Guna Bangunan (HGB) atas lahan industri Margomulyo C-1',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-AS-01/HGB-MC1/2016',
          tanggalTerbit: '2016-05-14',
          tanggalBerakhir: '2036-05-14',
          file: fileService.simpanSinkron({
            nama: 'AS-01_Sertifikat_HGB_Margomulyo_C1.pdf',
            tipe: 'application/pdf',
            ukuran: 486000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2016-05-14',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-as-02',
      modul: 'aset',
      kode: 'AS-02',
      judul: 'Sertifikat HGB',
      kategori: 'Sertifikat Tanah (SHM/HGB/HGU)',
      entitas: 'Margomulyo 51',
      lokasiAsetId: 'lok-margomulyo-51',
      pihak: 'Kantor Pertanahan / BPN Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-AS-02/HGB-M51/2006',
      tanggalTerbit: '2006-11-20',
      tanggalBerakhir: '2026-11-20',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Sertifikat Hak Guna Bangunan (HGB) lokasi Margomulyo 51 (akan berakhir 20 Nov 2026)',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-AS-02/HGB-M51/2006',
          tanggalTerbit: '2006-11-20',
          tanggalBerakhir: '2026-11-20',
          file: fileService.simpanSinkron({
            nama: 'AS-02_Sertifikat_HGB_Margomulyo_51.pdf',
            tipe: 'application/pdf',
            ukuran: 512000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2006-11-20',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-as-03',
      modul: 'aset',
      kode: 'AS-03',
      judul: 'Akta/Bukti Perolehan',
      kategori: 'Akta/Bukti Perolehan',
      entitas: 'Nganjuk',
      lokasiAsetId: 'lok-nganjuk',
      pihak: 'PPAT / Notaris Kabupaten Nganjuk',
      jenisPihak: 'Pejabat Pembuat Akta Tanah',
      nomor: 'DEMO-AS-03/AKTA-NGJ/2024',
      tanggalTerbit: '2024-03-15',
      tanggalBerakhir: null,
      tanpaBatasWaktu: true,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Akta Jual Beli dan bukti perolehan lahan aset Nganjuk (berlaku tetap tanpa batas waktu)',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-AS-03/AKTA-NGJ/2024',
          tanggalTerbit: '2024-03-15',
          tanggalBerakhir: null,
          file: fileService.simpanSinkron({
            nama: 'AS-03_Akta_Bukti_Perolehan_Nganjuk.pdf',
            tipe: 'application/pdf',
            ukuran: 394000,
          }),
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2024-03-15',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-as-04',
      modul: 'aset',
      kode: 'AS-04',
      judul: 'Sertifikat HGB',
      kategori: 'Sertifikat Tanah (SHM/HGB/HGU)',
      entitas: 'Buntaran',
      lokasiAsetId: 'lok-buntaran',
      pihak: 'Kantor Pertanahan / BPN Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-AS-04/HGB-BNT/2006',
      tanggalTerbit: '2006-09-30',
      tanggalBerakhir: '2026-09-30',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Budi Santoso',
      catatan: 'Sertifikat Hak Guna Bangunan (HGB) lokasi Buntaran (telah berakhir 30 Sep 2026)',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-AS-04/HGB-BNT/2006',
          tanggalTerbit: '2006-09-30',
          tanggalBerakhir: '2026-09-30',
          file: fileService.simpanSinkron({
            nama: 'AS-04_Sertifikat_HGB_Buntaran.pdf',
            tipe: 'application/pdf',
            ukuran: 468000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2006-09-30',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-as-05',
      modul: 'aset',
      kode: 'AS-05',
      judul: 'Sertifikat (dalam proses, tanpa file)',
      kategori: 'Sertifikat Tanah (SHM/HGB/HGU)',
      entitas: 'Sikatan',
      lokasiAsetId: 'lok-sikatan',
      pihak: 'Kantor Pertanahan / BPN Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-AS-05/SRT-SKT/2026',
      tanggalTerbit: '2026-10-01',
      tanggalBerakhir: '2046-10-01',
      tanpaBatasWaktu: false,
      wajib: true,
      tidakBerlaku: null,
      picNama: 'Siti Rahmawati',
      catatan: 'Sertifikat tanah lokasi Sikatan sedang dalam proses penerbitan BPN (berkas belum diunggah)',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-AS-05/SRT-SKT/2026',
          tanggalTerbit: '2026-10-01',
          tanggalBerakhir: '2046-10-01',
          file: null, // Tanpa file -> belum_diajukan
          diunggahOleh: 'Siti Rahmawati',
          diunggahPada: '2026-10-01',
          status: 'aktif',
        },
      ],
    },
    {
      id: 'lpro-doc-as-06',
      modul: 'aset',
      kode: 'AS-06',
      judul: 'Sertifikat HGB lama',
      kategori: 'Sertifikat Tanah (SHM/HGB/HGU)',
      entitas: 'Martadinata',
      lokasiAsetId: 'lok-martadinata',
      pihak: 'Kantor Pertanahan / BPN Kota Surabaya',
      jenisPihak: 'Instansi Pemerintah',
      nomor: 'DEMO-AS-06/HGB-MRT/2005',
      tanggalTerbit: '2005-04-10',
      tanggalBerakhir: '2025-04-10',
      tanpaBatasWaktu: false,
      wajib: false,
      tidakBerlaku: {
        aktif: true,
        alasan: 'diganti sertifikat baru',
        tanggal: '2026-10-10',
      },
      picNama: 'Budi Santoso',
      catatan: 'Sertifikat HGB lama lokasi Martadinata dinyatakan tidak berlaku karena diganti sertifikat baru',
      terkaitId: null,
      diarsipkan: false,
      isDemo: true,
      versi: [
        {
          no: 1,
          nomor: 'DEMO-AS-06/HGB-MRT/2005',
          tanggalTerbit: '2005-04-10',
          tanggalBerakhir: '2025-04-10',
          file: fileService.simpanSinkron({
            nama: 'AS-06_Sertifikat_HGB_Lama_Martadinata.pdf',
            tipe: 'application/pdf',
            ukuran: 430000,
          }),
          diunggahOleh: 'Budi Santoso',
          diunggahPada: '2005-04-10',
          status: 'aktif',
        },
      ],
    },
  ];

  // Pertahankan referensi INITIAL_DOKUMEN_LEGAL_SEED untuk adapter legacy tanpa mencampurnya ke seed demo kosong
  void INITIAL_DOKUMEN_LEGAL_SEED;

  return [
    ...demoPerizinan,
    ...demoPerjanjian,
    ...demoIRInternal,
    ...demoIREksternal,
    ...demoAset,
  ];
}

class DokumenStoreManager {
  private records: DokumenTerpadu[] = [];
  private ambangAkanExpired: number = 90;
  private auditLogs: CatatanAuditDokumen[] = [];
  private notifikasiInApp: NotifikasiInAppDokumen[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.muatDariStorage();
  }

  private muatDariStorage(): void {
    const seedAwal = buatSeedAwalTerpadu();
    if (typeof window === 'undefined') {
      this.records = seedAwal;
      return;
    }

    try {
      const savedAmbang = window.localStorage.getItem(STORAGE_KEY_AMBANG);
      if (savedAmbang) {
        const parsedAmbang = Number(savedAmbang);
        if (!Number.isNaN(parsedAmbang) && parsedAmbang > 0) {
          this.ambangAkanExpired = parsedAmbang;
        }
      }

      const rawAudit = window.localStorage.getItem(STORAGE_KEY_AUDIT);
      if (rawAudit) {
        const parsedAudit = JSON.parse(rawAudit) as CatatanAuditDokumen[];
        if (Array.isArray(parsedAudit)) {
          this.auditLogs = parsedAudit;
        }
      }

      const rawNotif = window.localStorage.getItem(STORAGE_KEY_NOTIF);
      if (rawNotif) {
        const parsedNotif = JSON.parse(rawNotif) as NotifikasiInAppDokumen[];
        if (Array.isArray(parsedNotif)) {
          this.notifikasiInApp = parsedNotif;
        }
      }

      const raw = window.localStorage.getItem(STORAGE_KEY_DOKUMEN);
      if (!raw) {
        this.records = seedAwal;
        this.simpanKeStorage();
        return;
      }

      const parsed = JSON.parse(raw) as DokumenTerpadu[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Muat data dari store bila tidak kosong; pastikan field status tidak pernah disimpan.
        // Insert-if-absent per id untuk dokumen demo baru & isi lokasiAsetId pada dokumen demo lama jika masih kosong (data non-demo tidak disentuh).
        const seedById = new Map<string, DokumenTerpadu>();
        seedAwal.forEach((s) => seedById.set(s.id, s));

        let adaPerubahanDemo = false;
        const existingCleaned = parsed.map((item) => {
          const { ...cleanItem } = item as DokumenTerpadu & { status?: unknown };
          delete (cleanItem as { status?: unknown }).status;
          const pasanganSeed = seedById.get(cleanItem.id);
          if (
            cleanItem.isDemo &&
            pasanganSeed?.lokasiAsetId &&
            !cleanItem.lokasiAsetId
          ) {
            cleanItem.lokasiAsetId = pasanganSeed.lokasiAsetId;
            adaPerubahanDemo = true;
          }
          return cleanItem;
        });

        const existingIds = new Set(existingCleaned.map((r) => r.id));
        const tambahanSeed = seedAwal.filter((s) => !existingIds.has(s.id));
        if (tambahanSeed.length > 0 || adaPerubahanDemo) {
          this.records = [...existingCleaned, ...tambahanSeed];
          this.simpanKeStorage();
        } else {
          this.records = existingCleaned;
        }
      } else {
        // Hanya bila store kosong, isi dengan DATA DEMO
        this.records = seedAwal;
        this.simpanKeStorage();
      }
    } catch {
      this.records = seedAwal;
    }
  }

  private sedangDalamUjiSnapshot = false;

  private simpanKeStorage(): void {
    if (this.sedangDalamUjiSnapshot) return;
    if (typeof window === 'undefined') return;
    try {
      // Pastikan status tidak pernah disimpan ke storage
      const bersih = this.records.map((r) => {
        const salinan = { ...r } as DokumenTerpadu & { status?: unknown };
        delete salinan.status;
        return salinan;
      });
      window.localStorage.setItem(STORAGE_KEY_DOKUMEN, JSON.stringify(bersih));
      window.localStorage.setItem(
        STORAGE_KEY_AMBANG,
        String(this.ambangAkanExpired)
      );
      window.localStorage.setItem(
        STORAGE_KEY_AUDIT,
        JSON.stringify(this.auditLogs)
      );
      window.localStorage.setItem(
        STORAGE_KEY_NOTIF,
        JSON.stringify(this.notifikasiInApp)
      );
    } catch {
      // Abaikan jika storage penuh
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    if (this.sedangDalamUjiSnapshot) return;
    this.simpanKeStorage();
    this.listeners.forEach((fn) => fn());
  }

  public getAmbangAkanExpired(): number {
    return this.ambangAkanExpired;
  }

  public setAmbangAkanExpired(nilai: number): void {
    const valid = Math.max(1, Math.round(Number(nilai) || 90));
    this.ambangAkanExpired = valid;
    this.emit();
  }

  public getRawRecords(): DokumenTerpadu[] {
    return this.records;
  }

  public getAuditLogs(): CatatanAuditDokumen[] {
    return this.auditLogs;
  }

  public getNotifikasiInApp(): NotifikasiInAppDokumen[] {
    return this.notifikasiInApp;
  }

  private catatAuditInternal(params: Omit<CatatanAuditDokumen, 'id' | 'kapan'>): CatatanAuditDokumen {
    const entry: CatatanAuditDokumen = {
      id: `audit-dok-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kapan: formatTimestampWIB(),
      ...params,
    };
    this.auditLogs = [entry, ...this.auditLogs];
    return entry;
  }

  private kirimNotifikasiInternal(
    dok: DokumenTerpadu,
    aksi: 'DOKUMEN_BARU_TERBIT' | 'PERPANJANGAN_DOKUMEN',
    versiNo: number,
    namaFile: string,
    aktor: string
  ): NotifikasiInAppDokumen {
    const labelAksi =
      aksi === 'DOKUMEN_BARU_TERBIT'
        ? 'Dokumen Baru Terbit'
        : 'Perpanjangan Dokumen';
    const notif: NotifikasiInAppDokumen = {
      id: `notif-dok-${dok.kode}-${versiNo}-${Date.now()}`,
      waktu: formatTimestampWIB(),
      modul: dok.modul,
      kodeDokumen: dok.kode,
      judulDokumen: dok.judul,
      nomorDokumen: dok.nomor,
      versi: versiNo,
      namaFile,
      aksi,
      diunggahOleh: aktor,
      judulNotifikasi: `[${labelAksi}] [${dok.kode}] ${dok.judul}`,
      pesanNotifikasi: `${labelAksi} (${dok.nomor}, Versi #${versiNo}, berkas: ${namaFile}) telah disimpan oleh ${aktor}. Masa berlaku: ${
        dok.tanpaBatasWaktu
          ? 'Tanpa Batas Waktu'
          : `${dok.tanggalTerbit} s/d ${dok.tanggalBerakhir}`
      }.`,
      penerimaRoles: ['MANAJERIAL_IRGA', 'TOP_MANAGEMENT'],
    };
    this.notifikasiInApp = [notif, ...this.notifikasiInApp];
    return notif;
  }

  /**
   * Cek apakah ada dokumen aktif dengan kombinasi nomor + pihak yang sama.
   */
  public cariDuplikatNomorPihak(
    nomor: string,
    pihak: string,
    modul?: ModulDokumenId
  ): DokumenTerpadu | null {
    const normNomor = nomor.trim().toLowerCase();
    const normPihak = pihak.trim().toLowerCase();
    if (!normNomor || !normPihak) return null;
    return (
      this.records.find((r) => {
        if (r.diarsipkan) return false;
        if (modul && r.modul !== modul) return false;
        return (
          r.nomor.trim().toLowerCase() === normNomor &&
          r.pihak.trim().toLowerCase() === normPihak
        );
      }) ?? null
    );
  }

  /**
   * Sinkronisasi non-destruktif dari state legacy LProView.
   */
  public syncFromLegacyList(legacyDocs: DokumenLegal[]): void {
    const mappedLegacy = legacyDocs.map(adaptLegacyKeDokumenTerpadu);
    const byKode = new Map<string, DokumenTerpadu>();
    this.records.forEach((r) => byKode.set(r.kode, r));
    mappedLegacy.forEach((item) => {
      const existing = byKode.get(item.kode);
      if (existing) {
        byKode.set(item.kode, {
          ...existing,
          judul: item.judul,
          kategori: item.kategori,
          entitas: item.entitas,
          pihak: item.pihak,
          nomor: item.nomor,
          tanggalTerbit: item.tanggalTerbit,
          tanggalBerakhir: item.tanggalBerakhir,
          tanpaBatasWaktu: item.tanpaBatasWaktu,
          tidakBerlaku: item.tidakBerlaku,
          picNama: item.picNama,
          diarsipkan: item.diarsipkan,
        });
      } else {
        byKode.set(item.kode, item);
      }
    });
    this.records = Array.from(byKode.values());
    this.emit();
  }

  /**
   * 5) dokumenService.list
   */
  public list(filter?: {
    modul?: ModulDokumenId;
    termasukArsip?: boolean;
  }): DokumenTerpadu[] {
    return this.records.filter((r) => {
      if (filter?.modul && r.modul !== filter.modul) return false;
      if (!filter?.termasukArsip && r.diarsipkan) return false;
      return true;
    });
  }

  /**
   * 5) dokumenService.get
   */
  public get(idOrKode: string): DokumenTerpadu | null {
    return (
      this.records.find((r) => r.id === idOrKode || r.kode === idOrKode) ?? null
    );
  }

  /**
   * 5) dokumenService.create
   * Validasi: tanggal berakhir tidak boleh sebelum tanggal terbit.
   * Menyimpan dokumen baru + versi 1 'aktif', mencatat ke Audit Log, dan mengirim notifikasi in-app.
   */
  public create(
    input: InputBuatDokumenTerpadu,
    aktor = 'Budi Santoso'
  ): DokumenTerpadu {
    const modul: ModulDokumenId = input.modul ?? 'perizinan';
    const rawKat = (input.kategori || 'A').trim();
    const prefixPerizinan = rawKat.toLowerCase().startsWith('ekspor')
      ? 'EI'
      : rawKat.split(' ')[0]?.toUpperCase() || 'A';
    const prefix =
      modul === 'perizinan'
        ? prefixPerizinan
        : modul === 'perjanjian'
        ? 'PJ'
        : modul === 'ir_internal'
        ? 'IRI'
        : modul === 'ir_eksternal'
        ? 'IRE'
        : 'AS';

    const tglTerbit = normalisasiTanggalSimpan(input.tanggalTerbit) ?? '2026-10-29';
    const tanpaBatasWaktu = Boolean(input.tanpaBatasWaktu);
    const tglBerakhir = tanpaBatasWaktu
      ? null
      : normalisasiTanggalSimpan(input.tanggalBerakhir);

    if (modul === 'aset' && !input.lokasiAsetId?.trim()) {
      throw new Error('Lokasi Aset wajib dipilih untuk dokumen Asset Management.');
    }
    if (
      modul === 'perizinan' &&
      rawKat.toUpperCase().startsWith('D') &&
      !input.lokasiAsetId?.trim()
    ) {
      throw new Error(
        'Lokasi Aset wajib dipilih untuk Perizinan Kategori D (Aset Tanah/Bangunan/Tata Ruang).'
      );
    }

    if (!tanpaBatasWaktu) {
      if (!tglBerakhir) {
        throw new Error('Tanggal berakhir wajib diisi untuk dokumen berbatas waktu.');
      }
      const selisihTerbitBerakhir = hitungSelisihHariWIB(tglBerakhir, tglTerbit);
      if (selisihTerbitBerakhir !== null && selisihTerbitBerakhir < 0) {
        throw new Error(
          `Tanggal berakhir (${tglBerakhir}) tidak boleh sebelum tanggal terbit (${tglTerbit}).`
        );
      }
    }

    const urutBerikutnya =
      this.records.filter((r) => r.kode.startsWith(`${prefix}-`)).length + 1;
    const kode =
      input.kode?.trim() || `${prefix}-${String(urutBerikutnya).padStart(2, '0')}`;

    const fileTersimpan = input.file
      ? fileService.simpanSinkron(input.file)
      : null;
    const lampiranTersimpan = (input.lampiran ?? [])
      .slice(0, 4)
      .map((l) => fileService.simpanSinkron(l));

    const baru: DokumenTerpadu = {
      id: `lpro-doc-${kode.toLowerCase()}-${Date.now()}`,
      modul,
      kode,
      judul: input.judul.trim(),
      kategori: input.kategori.trim() || 'A',
      entitas: input.entitas.trim() || 'PT Indoprima Gemilang',
      pihak: input.pihak.trim() || 'Instansi Terkait',
      jenisPihak: input.jenisPihak?.trim() || 'Instansi / Mitra',
      nomor: input.nomor.trim(),
      tanggalTerbit: tglTerbit,
      tanggalBerakhir: tglBerakhir,
      tanpaBatasWaktu,
      wajib: input.wajib ?? true,
      tidakBerlaku: null,
      picNama: input.picNama.trim() || aktor,
      catatan: input.catatan?.trim() || '',
      terkaitId: input.terkaitId?.trim() || null,
      lokasiAsetId: input.lokasiAsetId?.trim() || null,
      diarsipkan: false,
      isDemo: input.isDemo ?? false,
      versi: [
        {
          no: 1,
          nomor: input.nomor.trim(),
          tanggalTerbit: tglTerbit,
          tanggalBerakhir: tglBerakhir,
          file: fileTersimpan,
          lampiran: lampiranTersimpan.length > 0 ? lampiranTersimpan : undefined,
          diunggahOleh: aktor,
          diunggahPada: tglTerbit,
          status: 'aktif',
        },
      ],
    };

    this.records = [baru, ...this.records];

    const namaFileUtama = fileTersimpan?.nama || 'Tanpa Berkas';
    this.catatAuditInternal({
      siapa: aktor,
      aksi: 'DOKUMEN_BARU_TERBIT',
      dokumen: `[${baru.kode}] ${baru.judul} (${baru.nomor})`,
      kodeDokumen: baru.kode,
      versi: 1,
      namaFile: namaFileUtama,
      ringkasan: `${aktor} menerbitkan dokumen baru [${baru.kode}] ${baru.judul} (Versi #1, File: ${namaFileUtama})`,
    });
    this.kirimNotifikasiInternal(
      baru,
      'DOKUMEN_BARU_TERBIT',
      1,
      namaFileUtama,
      aktor
    );

    this.emit();
    return baru;
  }

  /**
   * 5) dokumenService.perpanjang
   * Validasi:
   * - berakhir tidak boleh sebelum terbit
   * - perpanjangan harus berakhir SETELAH masa berlaku lama
   * - versi lama 'digantikan' (file tidak dihapus), versi baru 'aktif'
   */
  public perpanjang(
    idOrKode: string,
    input: InputPerpanjangDokumenTerpadu,
    aktor = 'Budi Santoso'
  ): DokumenTerpadu | null {
    const target = this.get(idOrKode);
    if (!target) {
      throw new Error(`Dokumen dengan kode/ID "${idOrKode}" tidak ditemukan.`);
    }

    const tglTerbit = normalisasiTanggalSimpan(input.tanggalTerbit) ?? '2026-10-29';
    const tanpaBatas = Boolean(input.tanpaBatasWaktu);
    const tglBerakhir = tanpaBatas
      ? null
      : normalisasiTanggalSimpan(input.tanggalBerakhir);

    if (!tanpaBatas) {
      if (!tglBerakhir) {
        throw new Error('Tanggal berakhir baru wajib diisi untuk perpanjangan.');
      }
      const selisihTerbitBerakhir = hitungSelisihHariWIB(tglBerakhir, tglTerbit);
      if (selisihTerbitBerakhir !== null && selisihTerbitBerakhir < 0) {
        throw new Error(
          `Tanggal berakhir baru (${tglBerakhir}) tidak boleh sebelum tanggal terbit baru (${tglTerbit}).`
        );
      }

      const versiAktifLama = ambilVersiAktif(target);
      const berakhirLama = target.tanggalBerakhir ?? versiAktifLama?.tanggalBerakhir ?? null;
      if (berakhirLama) {
        const selisihKeMasaLama = hitungSelisihHariWIB(tglBerakhir, berakhirLama);
        if (selisihKeMasaLama === null || selisihKeMasaLama <= 0) {
          throw new Error(
            `Tanggal berakhir perpanjangan (${tglBerakhir}) harus setelah masa berlaku lama (${berakhirLama}).`
          );
        }
      }
    }

    const lokasiEfektifPerpanjang =
      input.lokasiAsetId !== undefined
        ? input.lokasiAsetId?.trim() || null
        : target.lokasiAsetId ?? null;

    if (
      target.modul === 'perizinan' &&
      (target.kategori || '').trim().toUpperCase().startsWith('D') &&
      !lokasiEfektifPerpanjang
    ) {
      throw new Error(
        'Lokasi Aset wajib dipilih saat memperpanjang Perizinan Kategori D (Aset Tanah/Bangunan/Tata Ruang).'
      );
    }

    const fileTersimpan = input.file
      ? fileService.simpanSinkron(input.file)
      : null;
    const lampiranTersimpan = (input.lampiran ?? [])
      .slice(0, 4)
      .map((l) => fileService.simpanSinkron(l));

    let hasil: DokumenTerpadu | null = null;
    let noVersiBaru = 1;

    this.records = this.records.map((r) => {
      if (r.id !== idOrKode && r.kode !== idOrKode) return r;
      const maxNo = r.versi.reduce((acc, v) => Math.max(acc, v.no), 0);
      noVersiBaru = maxNo + 1;
      const versiBaru: VersiDokumen = {
        no: noVersiBaru,
        nomor: input.nomor.trim() || r.nomor,
        tanggalTerbit: tglTerbit,
        tanggalBerakhir: tglBerakhir,
        file: fileTersimpan,
        lampiran: lampiranTersimpan.length > 0 ? lampiranTersimpan : undefined,
        diunggahOleh: aktor,
        diunggahPada: tglTerbit,
        status: 'aktif',
      };

      // Versi lama 'digantikan', file lama TIDAK dihapus
      const versiLamaDigantikan: VersiDokumen[] = r.versi.map((v) => ({
        ...v,
        file: v.file,
        status: 'digantikan',
      }));

      hasil = {
        ...r,
        nomor: versiBaru.nomor,
        tanggalTerbit: tglTerbit,
        tanggalBerakhir: tglBerakhir,
        tanpaBatasWaktu: tanpaBatas,
        tidakBerlaku: null,
        lokasiAsetId: lokasiEfektifPerpanjang,
        catatan: input.catatan !== undefined ? input.catatan.trim() : r.catatan,
        versi: [versiBaru, ...versiLamaDigantikan],
      };
      return hasil;
    });

    if (hasil) {
      const dokHasil = hasil as DokumenTerpadu;
      const namaFileBaru = fileTersimpan?.nama || 'Tanpa Berkas';
      this.catatAuditInternal({
        siapa: aktor,
        aksi: 'PERPANJANGAN_DOKUMEN',
        dokumen: `[${dokHasil.kode}] ${dokHasil.judul} (${dokHasil.nomor})`,
        kodeDokumen: dokHasil.kode,
        versi: noVersiBaru,
        namaFile: namaFileBaru,
        ringkasan: `${aktor} memperpanjang dokumen [${dokHasil.kode}] ${dokHasil.judul} ke Versi #${noVersiBaru} (File: ${namaFileBaru})`,
      });
      this.kirimNotifikasiInternal(
        dokHasil,
        'PERPANJANGAN_DOKUMEN',
        noVersiBaru,
        namaFileBaru,
        aktor
      );
      this.emit();
    }
    return hasil;
  }

  /**
   * 5) dokumenService.setTidakBerlaku
   */
  public setTidakBerlaku(
    idOrKode: string,
    input: { aktif: boolean; alasan: string; tanggal?: string }
  ): DokumenTerpadu | null {
    let hasil: DokumenTerpadu | null = null;
    const tgl = normalisasiTanggalSimpan(input.tanggal) ?? '2026-10-29';

    this.records = this.records.map((r) => {
      if (r.id !== idOrKode && r.kode !== idOrKode) return r;
      hasil = {
        ...r,
        tidakBerlaku: input.aktif
          ? {
              aktif: true,
              alasan: input.alasan.trim() || 'Dokumen dinyatakan tidak berlaku',
              tanggal: tgl,
            }
          : null,
      };
      return hasil;
    });

    if (hasil) this.emit();
    return hasil;
  }

  /**
   * 5) dokumenService.arsipkan
   */
  public arsipkan(
    idOrKode: string,
    alasan = 'Diarsipkan melalui ModulDokumen',
    aktor = 'Budi Santoso'
  ): DokumenTerpadu | null {
    let hasil: DokumenTerpadu | null = null;
    this.records = this.records.map((r) => {
      if (r.id !== idOrKode && r.kode !== idOrKode) return r;
      hasil = {
        ...r,
        diarsipkan: true,
        catatan: r.catatan
          ? `${r.catatan} | [Arsip oleh ${aktor}: ${alasan}]`
          : `[Arsip oleh ${aktor}: ${alasan}]`,
      };
      return hasil;
    });
    if (hasil) this.emit();
    return hasil;
  }

  public pulihkan(idOrKode: string): DokumenTerpadu | null {
    let hasil: DokumenTerpadu | null = null;
    this.records = this.records.map((r) => {
      if (r.id !== idOrKode && r.kode !== idOrKode) return r;
      hasil = {
        ...r,
        diarsipkan: false,
      };
      return hasil;
    });
    if (hasil) this.emit();
    return hasil;
  }

  public ubahLokasiAset(
    idOrKode: string,
    lokasiAsetId: string | null,
    aktor = 'Budi Santoso'
  ): DokumenTerpadu | null {
    let hasil: DokumenTerpadu | null = null;
    const normLokasi = lokasiAsetId?.trim() || null;

    this.records = this.records.map((r) => {
      if (r.id !== idOrKode && r.kode !== idOrKode) return r;
      if (
        r.modul === 'perizinan' &&
        (r.kategori || '').trim().toUpperCase().startsWith('D') &&
        !normLokasi
      ) {
        throw new Error(
          'Lokasi Aset wajib dipilih untuk Perizinan Kategori D.'
        );
      }
      hasil = {
        ...r,
        lokasiAsetId: normLokasi,
      };
      return hasil;
    });

    if (hasil) {
      const dok = hasil as DokumenTerpadu;
      this.catatAuditInternal({
        siapa: aktor,
        aksi: 'PEMETAAN_LOKASI_ASET',
        dokumen: `[${dok.kode}] ${dok.judul}`,
        kodeDokumen: dok.kode,
        versi: ambilVersiAktif(dok)?.no ?? 1,
        namaFile: ambilVersiAktif(dok)?.file?.nama || 'Tanpa Berkas',
        ringkasan: `${aktor} memperbarui pemetaan lokasi aset [${dok.kode}] ke ${normLokasi || 'Belum dipetakan'}`,
      });
      this.emit();
    }
    return hasil;
  }

  // Adapter kompatibilitas method lama
  public tambahDokumen(input: InputSimpanDokumen, diunggahOleh: string): DokumenTerpadu {
    const file = input.lampiran
      ? fileService.simpanSinkron({
          nama: input.lampiran,
          tipe: input.tipe_file || 'application/pdf',
          ukuran: input.ukuran_file_bytes || 245760,
        })
      : null;

    return this.create(
      {
        modul: 'perizinan',
        judul: input.nama_dokumen,
        kategori: input.kategori,
        entitas: input.plant_lokasi,
        pihak: input.penerbit,
        jenisPihak: 'Instansi Pemerintah',
        nomor: input.nomor_dokumen,
        tanggalTerbit: input.tanggal_terbit,
        tanggalBerakhir: input.tanggal_daluwarsa,
        tanpaBatasWaktu: input.jenis_masa_berlaku === 'sekali',
        wajib:
          input.tingkat_dampak === 'kritis' || input.tingkat_dampak === 'tinggi',
        picNama: input.pic,
        catatan: [input.hal_diverifikasi, input.dasar_hukum, input.implikasi_hukum]
          .filter(Boolean)
          .join(' | '),
        terkaitId: input.dokumen_induk,
        file,
      },
      diunggahOleh
    );
  }

  public ubahDokumen(
    idOrKode: string,
    input: Partial<InputSimpanDokumen>,
    diubahOleh: string
  ): DokumenTerpadu | null {
    const existing = this.get(idOrKode);
    if (!existing) return null;

    const file = input.lampiran
      ? fileService.simpanSinkron({
          nama: input.lampiran,
          tipe: input.tipe_file || 'application/pdf',
          ukuran: input.ukuran_file_bytes || 245760,
        })
      : ambilVersiAktif(existing)?.file ?? null;

    return this.perpanjang(
      idOrKode,
      {
        nomor: input.nomor_dokumen ?? existing.nomor,
        tanggalTerbit: input.tanggal_terbit ?? existing.tanggalTerbit,
        tanggalBerakhir:
          input.jenis_masa_berlaku === 'sekali'
            ? null
            : input.tanggal_daluwarsa !== undefined
            ? input.tanggal_daluwarsa
            : existing.tanggalBerakhir,
        tanpaBatasWaktu:
          input.jenis_masa_berlaku !== undefined
            ? input.jenis_masa_berlaku === 'sekali'
            : existing.tanpaBatasWaktu,
        file,
        catatan:
          input.hal_diverifikasi !== undefined
            ? [
                input.hal_diverifikasi,
                input.dasar_hukum ?? '',
                input.implikasi_hukum ?? '',
              ]
                .filter(Boolean)
                .join(' | ')
            : existing.catatan,
      },
      diubahOleh
    );
  }
  /**
   * Menjalankan fungsi pengujian dev dengan memulihkan snapshot state store
   * agar pengujian otomatis tidak mengotori jumlah dokumen di UI.
   */
  public jalankanDenganSnapshotUji<T>(fn: () => T): T {
    const snapRecords = this.records.map((r) => ({
      ...r,
      versi: r.versi.map((v) => ({ ...v })),
    }));
    const snapAudit = [...this.auditLogs];
    const snapNotif = [...this.notifikasiInApp];
    const snapAmbang = this.ambangAkanExpired;
    const prevSnapshotFlag = this.sedangDalamUjiSnapshot;
    this.sedangDalamUjiSnapshot = true;
    try {
      return fn();
    } finally {
      this.records = snapRecords;
      this.auditLogs = snapAudit;
      this.notifikasiInApp = snapNotif;
      this.ambangAkanExpired = snapAmbang;
      this.sedangDalamUjiSnapshot = prevSnapshotFlag;
    }
  }
}

export const dokumenStore = new DokumenStoreManager();

/**
 * 5) dokumenService (list, get, create, perpanjang, setTidakBerlaku, arsipkan)
 */
export const dokumenService = {
  list: (filter?: { modul?: ModulDokumenId; termasukArsip?: boolean }) =>
    dokumenStore.list(filter),
  get: (idOrKode: string) => dokumenStore.get(idOrKode),
  create: (input: InputBuatDokumenTerpadu, aktor?: string) =>
    dokumenStore.create(input, aktor),
  perpanjang: (
    idOrKode: string,
    input: InputPerpanjangDokumenTerpadu,
    aktor?: string
  ) => dokumenStore.perpanjang(idOrKode, input, aktor),
  setTidakBerlaku: (
    idOrKode: string,
    input: { aktif: boolean; alasan: string; tanggal?: string }
  ) => dokumenStore.setTidakBerlaku(idOrKode, input),
  arsipkan: (idOrKode: string, alasan?: string, aktor?: string) =>
    dokumenStore.arsipkan(idOrKode, alasan, aktor),
  pulihkan: (idOrKode: string) => dokumenStore.pulihkan(idOrKode),
  ubahLokasiAset: (
    idOrKode: string,
    lokasiAsetId: string | null,
    aktor?: string
  ) => dokumenStore.ubahLokasiAset(idOrKode, lokasiAsetId, aktor),
  cariDuplikatNomorPihak: (
    nomor: string,
    pihak: string,
    modul?: ModulDokumenId
  ) => dokumenStore.cariDuplikatNomorPihak(nomor, pihak, modul),
  getAuditLogs: () => dokumenStore.getAuditLogs(),
  getNotifikasiInApp: () => dokumenStore.getNotifikasiInApp(),
  getAmbangAkanExpired: () => dokumenStore.getAmbangAkanExpired(),
  setAmbangAkanExpired: (nilai: number) =>
    dokumenStore.setAmbangAkanExpired(nilai),
};

export function useDokumenStore(
  tanggalAcuan: Date | string = '2026-10-29',
  ambang: AmbangTahapAlarm = DEFAULT_AMBANG_TAHAP_ALARM
) {
  const [records, setRecords] = useState<DokumenTerpadu[]>(() =>
    dokumenStore.getRawRecords()
  );
  const [ambangAkanExpired, setAmbangState] = useState<number>(() =>
    dokumenStore.getAmbangAkanExpired()
  );
  const [auditLogs, setAuditLogs] = useState<CatatanAuditDokumen[]>(() =>
    dokumenStore.getAuditLogs()
  );
  const [notifikasiInApp, setNotifikasiInApp] = useState<NotifikasiInAppDokumen[]>(() =>
    dokumenStore.getNotifikasiInApp()
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return dokumenStore.subscribe(() => {
      setRecords([...dokumenStore.getRawRecords()]);
      setAmbangState(dokumenStore.getAmbangAkanExpired());
      setAuditLogs([...dokumenStore.getAuditLogs()]);
      setNotifikasiInApp([...dokumenStore.getNotifikasiInApp()]);
    });
  }, []);

  const effectiveAmbang =
    ambang.ambangAkanExpired ?? ambangAkanExpired ?? ambang.Waspada ?? 90;

  const daftarTerpaduTerhitung = useMemo<DokumenTerpaduTerhitung[]>(() => {
    return records.map((r) => {
      const status = hitungStatus(
        r as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
        tanggalAcuan,
        effectiveAmbang
      );
      const sisaHari = r.tanpaBatasWaktu
        ? null
        : hitungSelisihHariWIB(r.tanggalBerakhir, tanggalAcuan);
      const versiAktif = ambilVersiAktif(r);
      const hasilStatus = hitungDetailStatus(
        r as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
        tanggalAcuan,
        {
          ...ambang,
          ambangAkanExpired: effectiveAmbang,
        }
      );
      return {
        ...r,
        status,
        sisaHari,
        versiAktif,
        hasilStatus,
      };
    });
  }, [records, tanggalAcuan, ambang, effectiveAmbang]);

  const dokumenTerhitung = useMemo<DokumenTerhitung[]>(() => {
    return records
      .filter((r) => r.modul === 'perizinan')
      .map((r) =>
        adaptDokumenTerpaduKeLegacy(r, tanggalAcuan, {
          ...ambang,
          ambangAkanExpired: effectiveAmbang,
        })
      );
  }, [records, tanggalAcuan, ambang, effectiveAmbang]);

  const muatUlang = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setTimeout(() => {
      try {
        setRecords([...dokumenStore.getRawRecords()]);
        setIsLoading(false);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dokumen L-PRO.'
        );
        setIsLoading(false);
      }
    }, 150);
  }, []);

  return {
    records,
    daftarTerpaduTerhitung,
    dokumenTerhitung,
    auditLogs,
    notifikasiInApp,
    ambangAkanExpired: effectiveAmbang,
    setAmbangAkanExpired: (nilai: number) =>
      dokumenStore.setAmbangAkanExpired(nilai),
    isLoading,
    error,
    setError,
    muatUlang,
    create: (input: InputBuatDokumenTerpadu, aktor?: string) =>
      dokumenService.create(input, aktor),
    perpanjang: (
      idOrKode: string,
      input: InputPerpanjangDokumenTerpadu,
      aktor?: string
    ) => dokumenService.perpanjang(idOrKode, input, aktor),
    setTidakBerlaku: (
      idOrKode: string,
      input: { aktif: boolean; alasan: string; tanggal?: string }
    ) => dokumenService.setTidakBerlaku(idOrKode, input),
    arsipkan: (idOrKode: string, alasan?: string, aktor?: string) =>
      dokumenService.arsipkan(idOrKode, alasan, aktor),
    pulihkan: (idOrKode: string) => dokumenService.pulihkan(idOrKode),
    ubahLokasiAset: (
      idOrKode: string,
      lokasiAsetId: string | null,
      aktor?: string
    ) => dokumenService.ubahLokasiAset(idOrKode, lokasiAsetId, aktor),
    tambahDokumen: (input: InputSimpanDokumen, aktor: string) =>
      dokumenStore.tambahDokumen(input, aktor),
    ubahDokumen: (
      idOrKode: string,
      input: Partial<InputSimpanDokumen>,
      aktor: string
    ) => dokumenStore.ubahDokumen(idOrKode, input, aktor),
    arsipkanDokumen: (
      idOrKode: string,
      alasan: string,
      aktor: string
    ) => dokumenStore.arsipkan(idOrKode, alasan, aktor),
    pulihkanDokumen: (idOrKode: string) => dokumenStore.pulihkan(idOrKode),
    syncFromLegacyList: (legacyDocs: DokumenLegal[]) =>
      dokumenStore.syncFromLegacyList(legacyDocs),
  };
}

/**
 * Menghitung lencana angka di tiap sub-sub menu Perjanjian:
 * Lencana angka = jumlah (Akan Expired + Expired) untuk entitas itu.
 */
export function hitungLencanaEntitasPerjanjian(
  daftarDokumen: DokumenTerpadu[],
  tanggalAcuan: Date | string = '2026-10-29',
  ambang = 90
): Record<string, number> {
  const hasil: Record<string, number> = {};
  ENTITAS_PERJANJIAN_SUBMENU.forEach((ent) => {
    hasil[ent] = 0;
  });

  daftarDokumen.forEach((dok) => {
    if (dok.modul !== 'perjanjian' || dok.diarsipkan) return;
    const status = hitungStatus(
      dok as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
      tanggalAcuan,
      ambang
    );
    if (status === 'akan_expired' || status === 'expired') {
      hasil[dok.entitas] = (hasil[dok.entitas] || 0) + 1;
    }
  });

  return hasil;
}

export function hitungLencanaIndustrialRelation(
  daftarDokumen: DokumenTerpadu[],
  tanggalAcuan: Date | string = '2026-10-29',
  ambang = 90
): { INTERNAL: number; EKSTERNAL: number; total: number } {
  let internalCount = 0;
  let eksternalCount = 0;

  daftarDokumen.forEach((dok) => {
    if (dok.diarsipkan) return;
    if (dok.modul !== 'ir_internal' && dok.modul !== 'ir_eksternal') return;
    const status = hitungStatus(
      dok as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
      tanggalAcuan,
      ambang
    );
    if (status === 'akan_expired' || status === 'expired') {
      if (dok.modul === 'ir_internal') internalCount += 1;
      if (dok.modul === 'ir_eksternal') eksternalCount += 1;
    }
  });

  return {
    INTERNAL: internalCount,
    EKSTERNAL: eksternalCount,
    total: internalCount + eksternalCount,
  };
}

/**
 * Menghitung lencana angka di tiap lokasi Asset Management:
 * Lencana angka di tiap lokasi = jumlah dokumen aset dengan status Akan Expired + Expired.
 */
export function hitungLencanaLokasiAset(
  daftarDokumen: DokumenTerpadu[],
  daftarLokasiIds: string[],
  tanggalAcuan: Date | string = '2026-10-29',
  ambang = 90
): { perLokasi: Record<string, number>; totalSemua: number; semua: number } {
  const perLokasi: Record<string, number> = {};
  daftarLokasiIds.forEach((id) => {
    perLokasi[id] = 0;
  });
  let totalSemua = 0;

  daftarDokumen.forEach((dok) => {
    if (dok.modul !== 'aset' || dok.diarsipkan) return;
    const status = hitungStatus(
      dok as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
      tanggalAcuan,
      ambang
    );
    if (status === 'akan_expired' || status === 'expired') {
      totalSemua += 1;
      if (dok.lokasiAsetId) {
        perLokasi[dok.lokasiAsetId] = (perLokasi[dok.lokasiAsetId] || 0) + 1;
      }
    }
  });

  return {
    perLokasi,
    totalSemua,
    semua: totalSemua,
  };
}

export interface ButirUjiSambunganModul {
  nama: string;
  lulus: boolean;
  keterangan: string;
}

/**
 * UJI DEV-ONLY (angka acuan bila data demo yang tampil; hari ini 29 Okt 2026):
 * - Perizinan: Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1.
 * - Perjanjian (semua entitas): Total 5 | Aktif 1 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1.
 * - Plant 5 & Plant 6 tampil state kosong (bukan error); entitas lain masing-masing 1 baris.
 * - Industrial Relation Internal: Total 4 | Aktif 1 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 0.
 * - Industrial Relation Eksternal: Total 3 | Aktif 1 | Akan Expired 1 | Expired 0 | Belum Diajukan 0 | Tidak Berlaku 1.
 * - Asset Management ("Semua Lokasi"): Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1.
 */
export function jalankanUjiSambunganPerizinanPerjanjianDev(
  tanggalAcuan: Date | string = '2026-10-29',
  ambang = 90
): {
  lulusSemua: boolean;
  gagal: ButirUjiSambunganModul[];
  hasil: ButirUjiSambunganModul[];
} {
  const seedDemo = buatSeedAwalTerpadu();
  const hasil: ButirUjiSambunganModul[] = [];

  const hitungRingkasan = (items: DokumenTerpadu[]) => {
    const r: Record<StatusDokumenFondasi, number> = {
      aktif: 0,
      akan_expired: 0,
      expired: 0,
      belum_diajukan: 0,
      tidak_berlaku: 0,
    };
    items.forEach((d) => {
      if (d.diarsipkan) return;
      const st = hitungStatus(
        d as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
        tanggalAcuan,
        ambang
      );
      r[st] = (r[st] || 0) + 1;
    });
    return {
      total: items.filter((d) => !d.diarsipkan).length,
      ...r,
    };
  };

  // 1) Uji Perizinan: Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1
  const perizinanDemo = seedDemo.filter((d) => d.modul === 'perizinan');
  const statPerizinan = hitungRingkasan(perizinanDemo);
  const lulusPerizinan =
    statPerizinan.total === 6 &&
    statPerizinan.aktif === 2 &&
    statPerizinan.akan_expired === 1 &&
    statPerizinan.expired === 1 &&
    statPerizinan.belum_diajukan === 1 &&
    statPerizinan.tidak_berlaku === 1 &&
    perizinanDemo.every((d) => d.isDemo && d.nomor.startsWith('DEMO-'));

  hasil.push({
    nama: 'Perizinan: Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1',
    lulus: lulusPerizinan,
    keterangan: `Total=${statPerizinan.total}, Aktif=${statPerizinan.aktif}, AkanExpired=${statPerizinan.akan_expired}, Expired=${statPerizinan.expired}, BelumDiajukan=${statPerizinan.belum_diajukan}, TidakBerlaku=${statPerizinan.tidak_berlaku}`,
  });

  // 2) Uji Perjanjian (semua entitas): Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1
  const perjanjianDemo = seedDemo.filter((d) => d.modul === 'perjanjian');
  const statPerjanjian = hitungRingkasan(perjanjianDemo);
  const lulusPerjanjian =
    statPerjanjian.total === 6 &&
    statPerjanjian.aktif === 2 &&
    statPerjanjian.akan_expired === 1 &&
    statPerjanjian.expired === 1 &&
    statPerjanjian.belum_diajukan === 1 &&
    statPerjanjian.tidak_berlaku === 1 &&
    perjanjianDemo.every((d) => d.isDemo && d.nomor.startsWith('DEMO-'));

  hasil.push({
    nama: 'Perjanjian (semua entitas): Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1',
    lulus: lulusPerjanjian,
    keterangan: `Total=${statPerjanjian.total}, Aktif=${statPerjanjian.aktif}, AkanExpired=${statPerjanjian.akan_expired}, Expired=${statPerjanjian.expired}, BelumDiajukan=${statPerjanjian.belum_diajukan}, TidakBerlaku=${statPerjanjian.tidak_berlaku}`,
  });

  // 3) Plant 5 & Plant 6 tampil state kosong (0 baris, bukan error); Eksternal=2, entitas lain masing-masing 1 baris
  const perEntitasCount: Record<string, number> = {};
  ENTITAS_PERJANJIAN_SUBMENU.forEach((ent) => {
    perEntitasCount[ent] = perjanjianDemo.filter((d) => d.entitas === ent).length;
  });
  const lulusEntitasBaris =
    perEntitasCount['Plant 5'] === 0 &&
    perEntitasCount['Plant 6'] === 0 &&
    perEntitasCount['Plant 1'] === 1 &&
    perEntitasCount['Plant 2'] === 1 &&
    perEntitasCount['PT Exedy Prima Indonesia'] === 1 &&
    perEntitasCount['Indoprima Group'] === 1 &&
    perEntitasCount['Eksternal'] === 2;

  hasil.push({
    nama: 'Plant 5 & Plant 6 tampil state kosong; Eksternal 2 baris & entitas lain 1 baris',
    lulus: lulusEntitasBaris,
    keterangan: JSON.stringify(perEntitasCount),
  });

  // 4) Lencana angka sub-sub menu Perjanjian = Akan Expired + Expired entitas itu
  const lencana = hitungLencanaEntitasPerjanjian(perjanjianDemo, tanggalAcuan, ambang);
  const lulusLencana =
    lencana['Plant 1'] === 1 &&
    lencana['Plant 2'] === 1 &&
    lencana['Plant 5'] === 0 &&
    lencana['Plant 6'] === 0 &&
    lencana['PT Exedy Prima Indonesia'] === 0 &&
    lencana['Indoprima Group'] === 0 &&
    lencana['Eksternal'] === 0;

  hasil.push({
    nama: 'Lencana angka sub-sub menu Perjanjian = jumlah Akan Expired + Expired entitas itu',
    lulus: lulusLencana,
    keterangan: JSON.stringify(lencana),
  });

  // 5) Uji Industrial Relation Internal: Total 4 | Aktif 1 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 0
  const irInternalDemo = seedDemo.filter((d) => d.modul === 'ir_internal');
  const statIRInternal = hitungRingkasan(irInternalDemo);
  const lulusIRInternal =
    statIRInternal.total === 4 &&
    statIRInternal.aktif === 1 &&
    statIRInternal.akan_expired === 1 &&
    statIRInternal.expired === 1 &&
    statIRInternal.belum_diajukan === 1 &&
    statIRInternal.tidak_berlaku === 0 &&
    irInternalDemo.every((d) => d.isDemo && d.nomor.startsWith('DEMO-'));

  hasil.push({
    nama: 'IR Internal: Total 4 | Aktif 1 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 0',
    lulus: lulusIRInternal,
    keterangan: `Total=${statIRInternal.total}, Aktif=${statIRInternal.aktif}, AkanExpired=${statIRInternal.akan_expired}, Expired=${statIRInternal.expired}, BelumDiajukan=${statIRInternal.belum_diajukan}, TidakBerlaku=${statIRInternal.tidak_berlaku}`,
  });

  // 6) Uji Industrial Relation Eksternal: Total 3 | Aktif 1 | Akan Expired 1 | Expired 0 | Belum Diajukan 0 | Tidak Berlaku 1
  const irEksternalDemo = seedDemo.filter((d) => d.modul === 'ir_eksternal');
  const statIREksternal = hitungRingkasan(irEksternalDemo);
  const lulusIREksternal =
    statIREksternal.total === 3 &&
    statIREksternal.aktif === 1 &&
    statIREksternal.akan_expired === 1 &&
    statIREksternal.expired === 0 &&
    statIREksternal.belum_diajukan === 0 &&
    statIREksternal.tidak_berlaku === 1 &&
    irEksternalDemo.every((d) => d.isDemo && d.nomor.startsWith('DEMO-'));

  hasil.push({
    nama: 'IR Eksternal: Total 3 | Aktif 1 | Akan Expired 1 | Expired 0 | Belum Diajukan 0 | Tidak Berlaku 1',
    lulus: lulusIREksternal,
    keterangan: `Total=${statIREksternal.total}, Aktif=${statIREksternal.aktif}, AkanExpired=${statIREksternal.akan_expired}, Expired=${statIREksternal.expired}, BelumDiajukan=${statIREksternal.belum_diajukan}, TidakBerlaku=${statIREksternal.tidak_berlaku}`,
  });

  // 7) Uji Dashboard Analisa Terpadu (Tab Semua 5 modul): Total 25 | Aktif 8 | Akan Expired 5 | Expired 4 | Belum Diajukan 4 | Tidak Berlaku 4. Skor Kepatuhan = 8 ÷ 21 = 38%; Perlu Tindakan = 9 baris
  const statSemua = hitungSkorKepatuhan(
    seedDemo,
    tanggalAcuan,
    ambang
  );
  const perluTindakanCount = statSemua.expired + statSemua.akan_expired;
  const lulusDashboardSemua =
    statSemua.total === 25 &&
    statSemua.aktif === 8 &&
    statSemua.akan_expired === 5 &&
    statSemua.expired === 4 &&
    statSemua.belum_diajukan === 4 &&
    statSemua.tidak_berlaku === 4 &&
    statSemua.penyebut === 21 &&
    statSemua.persen === 38 &&
    perluTindakanCount === 9;

  hasil.push({
    nama: 'Dashboard Semua: Total 25 | Aktif 8 | Akan Expired 5 | Expired 4 | Belum Diajukan 4 | Tidak Berlaku 4 | Skor Kepatuhan 8 ÷ 21 = 38% | Perlu Tindakan 9 baris',
    lulus: lulusDashboardSemua,
    keterangan: `Total=${statSemua.total}, Aktif=${statSemua.aktif}, AkanExpired=${statSemua.akan_expired}, Expired=${statSemua.expired}, BelumDiajukan=${statSemua.belum_diajukan}, TidakBerlaku=${statSemua.tidak_berlaku}, Skor=${statSemua.rumusTeks}, PerluTindakan=${perluTindakanCount}`,
  });

  // 8) Uji Asset Management ("Semua Lokasi"): Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1; Buntaran=1; Gardu Induk PLN No 5=0; Lencana Margomulyo 51=1 & Buntaran=1 & 8 lokasi lain=0
  const asetDemo = seedDemo.filter((d) => d.modul === 'aset');
  const statAset = hitungRingkasan(asetDemo);
  const sepuluhIdLokasi = SEED_LOKASI_ASET_AWAL.map((l) => l.id);
  const lencanaAset = hitungLencanaLokasiAset(
    asetDemo,
    sepuluhIdLokasi,
    tanggalAcuan,
    ambang
  );
  const barisBuntaran = asetDemo.filter(
    (d) => d.lokasiAsetId === 'lok-buntaran'
  ).length;
  const barisGarduInduk = asetDemo.filter(
    (d) => d.lokasiAsetId === 'lok-gardu-induk-pln-5'
  ).length;
  const delapanLokasiLainNol = sepuluhIdLokasi
    .filter((id) => id !== 'lok-margomulyo-51' && id !== 'lok-buntaran')
    .every((id) => lencanaAset.perLokasi[id] === 0);

  const lulusAset =
    statAset.total === 6 &&
    statAset.aktif === 2 &&
    statAset.akan_expired === 1 &&
    statAset.expired === 1 &&
    statAset.belum_diajukan === 1 &&
    statAset.tidak_berlaku === 1 &&
    barisBuntaran === 1 &&
    barisGarduInduk === 0 &&
    lencanaAset.perLokasi['lok-margomulyo-51'] === 1 &&
    lencanaAset.perLokasi['lok-buntaran'] === 1 &&
    delapanLokasiLainNol &&
    asetDemo.every((d) => d.isDemo && d.nomor.startsWith('DEMO-'));

  hasil.push({
    nama: 'Asset Management (Semua Lokasi): Total 6 | Aktif 2 | Akan Expired 1 | Expired 1 | Belum Diajukan 1 | Tidak Berlaku 1 | Buntaran=1 | Gardu Induk=0 | Lencana Margomulyo 51=1 & Buntaran=1',
    lulus: lulusAset,
    keterangan: `Total=${statAset.total}, Aktif=${statAset.aktif}, AkanExpired=${statAset.akan_expired}, Expired=${statAset.expired}, BelumDiajukan=${statAset.belum_diajukan}, TidakBerlaku=${statAset.tidak_berlaku}, Buntaran=${barisBuntaran}, GarduInduk=${barisGarduInduk}`,
  });

  // 9) Uji Kesehatan & Gabungan Dokumen per Lokasi (10 Lokasi, Total Terhubung=10, Merah=1 Buntaran, Kuning=4, Hijau=3, Abu-abu=2)
  const indikatorList = SEED_LOKASI_ASET_AWAL.map((lok) => ({
    lok,
    ind: hitungIndikatorLokasi(lok.id, seedDemo, tanggalAcuan, ambang),
  }));
  const byIdInd = Object.fromEntries(indikatorList.map((x) => [x.lok.id, x.ind]));
  const totalTerhubung = indikatorList.reduce((acc, x) => acc + x.ind.total, 0);
  const jmlMerah = indikatorList.filter((x) => x.ind.warna === 'merah').length;
  const jmlKuning = indikatorList.filter((x) => x.ind.warna === 'kuning').length;
  const jmlHijau = indikatorList.filter((x) => x.ind.warna === 'hijau').length;
  const jmlAbu = indikatorList.filter((x) => x.ind.warna === 'abu_abu').length;
  const urutKesehatan = [...indikatorList].sort((a, b) => {
    if (b.ind.perluPerhatian !== a.ind.perluPerhatian) {
      return b.ind.perluPerhatian - a.ind.perluPerhatian;
    }
    return b.ind.prioritasUrut - a.ind.prioritasUrut;
  });

  const lulusIndikatorLokasi =
    totalTerhubung === 10 &&
    byIdInd['lok-margomulyo-c1']?.total === 2 &&
    byIdInd['lok-nganjuk']?.total === 2 &&
    byIdInd['lok-margomulyo-51']?.total === 1 &&
    byIdInd['lok-banjarsugihan']?.total === 1 &&
    byIdInd['lok-surya-cipta-utama']?.total === 1 &&
    byIdInd['lok-buntaran']?.total === 1 &&
    byIdInd['lok-martadinata']?.total === 1 &&
    byIdInd['lok-sikatan']?.total === 1 &&
    byIdInd['lok-gardu-induk-pln-5']?.total === 0 &&
    byIdInd['lok-margomulyo-permai-32']?.total === 0 &&
    jmlMerah === 1 &&
    byIdInd['lok-buntaran']?.warna === 'merah' &&
    jmlKuning === 4 &&
    jmlHijau === 3 &&
    jmlAbu === 2 &&
    urutKesehatan[0]?.lok.id === 'lok-buntaran';

  hasil.push({
    nama: 'Kesehatan per Lokasi: Total terhubung=10 | Merah=1 (Buntaran teratas) | Kuning=4 | Hijau=3 | Abu-abu=2',
    lulus: lulusIndikatorLokasi,
    keterangan: `TotalTerhubung=${totalTerhubung}, Merah=${jmlMerah}, Kuning=${jmlKuning}, Hijau=${jmlHijau}, Abu=${jmlAbu}, Teratas=${urutKesehatan[0]?.lok.nama}`,
  });

  const gagal = hasil.filter((h) => !h.lulus);
  return {
    lulusSemua: gagal.length === 0,
    gagal,
    hasil,
  };
}

export interface HasilSkorKepatuhan {
  total: number;
  aktif: number;
  akan_expired: number;
  expired: number;
  belum_diajukan: number;
  tidak_berlaku: number;
  penyebut: number;
  persen: number;
  persenDesimal: number;
  rumusTeks: string;
}

/**
 * 4) Skor Kepatuhan = Aktif ÷ (Total − Tidak Berlaku)
 * Dokumen diarsipkan tidak dihitung.
 */
export function hitungSkorKepatuhan(
  daftarDokumen: DokumenTerpadu[],
  tanggalAcuan: Date | string = '2026-10-29',
  ambang = 90
): HasilSkorKepatuhan {
  const counts: Record<StatusDokumenFondasi, number> = {
    aktif: 0,
    akan_expired: 0,
    expired: 0,
    belum_diajukan: 0,
    tidak_berlaku: 0,
  };
  let total = 0;

  daftarDokumen.forEach((dok) => {
    if (dok.diarsipkan) return;
    total += 1;
    const st = hitungStatus(
      dok as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
      tanggalAcuan,
      ambang
    );
    counts[st] = (counts[st] || 0) + 1;
  });

  const penyebut = Math.max(0, total - counts.tidak_berlaku);
  const persen = penyebut > 0 ? Math.round((counts.aktif / penyebut) * 100) : 0;
  const persenDesimal =
    penyebut > 0 ? Math.round((counts.aktif / penyebut) * 1000) / 10 : 0;

  return {
    total,
    aktif: counts.aktif,
    akan_expired: counts.akan_expired,
    expired: counts.expired,
    belum_diajukan: counts.belum_diajukan,
    tidak_berlaku: counts.tidak_berlaku,
    penyebut,
    persen,
    persenDesimal,
    rumusTeks: `${counts.aktif} ÷ (${total} − ${counts.tidak_berlaku}) = ${counts.aktif} ÷ ${penyebut} = ${persen}%`,
  };
}


