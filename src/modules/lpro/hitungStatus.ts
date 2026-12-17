import {
  AmbangTahapAlarm,
  HasilTahapAlarm,
  StatusDokumenLegal,
  TahapAlarm,
} from '../../types/lpro';
import { DEFAULT_AMBANG_TAHAP_ALARM } from '../../data/lproSeed';

export type ModulDokumenId =
  | 'perizinan'
  | 'perjanjian'
  | 'ir_internal'
  | 'ir_eksternal'
  | 'aset';

export type StatusDokumenFondasi =
  | 'aktif'
  | 'akan_expired'
  | 'expired'
  | 'belum_diajukan'
  | 'tidak_berlaku';

export interface BerkasVersiDokumen {
  nama: string;
  tipe: string;
  ukuran: number;
  url: string;
}

export interface VersiDokumen {
  no: number;
  nomor: string;
  tanggalTerbit: string;
  tanggalBerakhir: string | null;
  file: BerkasVersiDokumen | null;
  lampiran?: BerkasVersiDokumen[];
  diunggahOleh: string;
  diunggahPada: string;
  status: 'aktif' | 'digantikan';
}

export interface InfoTidakBerlaku {
  aktif: boolean;
  alasan: string;
  tanggal: string;
}

/**
 * MODEL SATU UNTUK SEMUA MODUL L-PRO
 * Status TIDAK disimpan pada model ini, melainkan dihitung dinamis melalui hitungStatus().
 */
export interface DokumenTerpadu {
  id: string;
  modul: ModulDokumenId;
  kode: string;
  judul: string;
  kategori: string;
  entitas: string;
  pihak: string;
  jenisPihak: string;
  nomor: string;
  tanggalTerbit: string;
  tanggalBerakhir: string | null;
  tanpaBatasWaktu: boolean;
  wajib: boolean;
  tidakBerlaku: InfoTidakBerlaku | null;
  picNama: string;
  catatan: string;
  terkaitId: string | null;
  lokasiAsetId?: string | null;
  diarsipkan: boolean;
  isDemo: boolean;
  versi: VersiDokumen[];
}

const BULAN_PENDEK_INDO = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const BULAN_MAP_INDO: Record<string, number> = {
  jan: 1,
  januari: 1,
  feb: 2,
  februari: 2,
  mar: 3,
  maret: 3,
  apr: 4,
  april: 4,
  mei: 5,
  jun: 6,
  juni: 6,
  jul: 7,
  juli: 7,
  agu: 8,
  agustus: 8,
  ags: 8,
  sep: 9,
  september: 9,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  des: 12,
  desember: 12,
};

export interface KomponenTanggalLokal {
  tahun: number;
  bulan: number; // 1 - 12
  tanggal: number; // 1 - 31
}

/**
 * Ekstrak komponen tahun-bulan-tanggal lokal (WIB / Asia/Jakarta) dari Date atau string tanggal.
 * Dilarang memanggil new Date('YYYY-MM-DD') langsung karena akan diinterpretasikan sebagai UTC.
 */
export function ekstrakKomponenTanggalWIB(
  input?: Date | string | null
): KomponenTanggalLokal | null {
  if (input === null || input === undefined) return null;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const parts = formatter.formatToParts(input);
      const y = Number(parts.find((p) => p.type === 'year')?.value);
      const m = Number(parts.find((p) => p.type === 'month')?.value);
      const d = Number(parts.find((p) => p.type === 'day')?.value);
      if (y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return { tahun: y, bulan: m, tanggal: d };
      }
    } catch {
      // Fallback ke getter lokal
    }
    return {
      tahun: input.getFullYear(),
      bulan: input.getMonth() + 1,
      tanggal: input.getDate(),
    };
  }

  const cleaned = String(input)
    .replace(/\s*\(DUMMY\)\s*/gi, '')
    .trim();
  if (!cleaned || cleaned === '-') return null;

  // Format YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const tahun = Number(isoMatch[1]);
    const bulan = Number(isoMatch[2]);
    const tanggal = Number(isoMatch[3]);
    if (tahun >= 1900 && bulan >= 1 && bulan <= 12 && tanggal >= 1 && tanggal <= 31) {
      return { tahun, bulan, tanggal };
    }
  }

  // Format DD/MM/YYYY atau DD-MM-YYYY
  const dmySlash = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmySlash) {
    const tanggal = Number(dmySlash[1]);
    const bulan = Number(dmySlash[2]);
    const tahun = Number(dmySlash[3]);
    if (tahun >= 1900 && bulan >= 1 && bulan <= 12 && tanggal >= 1 && tanggal <= 31) {
      return { tahun, bulan, tanggal };
    }
  }

  // Format DD MMM YYYY atau DD MMMM YYYY (Indonesia)
  const indoMatch = cleaned.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (indoMatch) {
    const tanggal = Number(indoMatch[1]);
    const namaBulan = indoMatch[2].toLowerCase();
    const tahun = Number(indoMatch[3]);
    const bulan = BULAN_MAP_INDO[namaBulan];
    if (bulan && tahun >= 1900 && tanggal >= 1 && tanggal <= 31) {
      return { tahun, bulan, tanggal };
    }
  }

  return null;
}

/**
 * Konversi ke format simpan standar YYYY-MM-DD.
 */
export function normalisasiTanggalSimpan(
  input?: Date | string | null
): string | null {
  const komp = ekstrakKomponenTanggalWIB(input);
  if (!komp) return null;
  const y = String(komp.tahun).padStart(4, '0');
  const m = String(komp.bulan).padStart(2, '0');
  const d = String(komp.tanggal).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Konversi ke format tampil standar DD MMM YYYY (bahasa Indonesia).
 */
export function formatTanggalTampil(input?: Date | string | null): string {
  const komp = ekstrakKomponenTanggalWIB(input);
  if (!komp) return '-';
  const dd = String(komp.tanggal).padStart(2, '0');
  const mmm = BULAN_PENDEK_INDO[komp.bulan - 1] ?? 'Jan';
  return `${dd} ${mmm} ${komp.tahun}`;
}

/**
 * Hitung selisih hari bulat dari komponen tahun-bulan-tanggal lokal (WIB)
 * antara tanggalAcuan (hari ini) dan tanggalTarget (tanggal berakhir).
 */
export function hitungSelisihHariWIB(
  tanggalTarget?: Date | string | null,
  tanggalAcuan: Date | string = '2026-10-29'
): number | null {
  const target = ekstrakKomponenTanggalWIB(tanggalTarget);
  const acuan =
    ekstrakKomponenTanggalWIB(tanggalAcuan) ?? {
      tahun: 2026,
      bulan: 10,
      tanggal: 29,
    };
  if (!target) return null;

  const utcTarget = Date.UTC(target.tahun, target.bulan - 1, target.tanggal);
  const utcAcuan = Date.UTC(acuan.tahun, acuan.bulan - 1, acuan.tanggal);
  return Math.round((utcTarget - utcAcuan) / 86_400_000);
}

/**
 * Ambil versi aktif dari dokumen terpadu.
 */
export function ambilVersiAktif(
  dok: Partial<DokumenTerpadu> | Record<string, unknown>
): VersiDokumen | null {
  const versiList = Array.isArray((dok as DokumenTerpadu).versi)
    ? ((dok as DokumenTerpadu).versi as VersiDokumen[])
    : null;
  if (!versiList || versiList.length === 0) return null;
  return versiList.find((v) => v.status === 'aktif') ?? versiList[0] ?? null;
}

/**
 * 2) hitungStatus(dok, hariIni, ambang) dengan urutan TETAP:
 *    1. tidakBerlaku.aktif → 'tidak_berlaku'
 *    2. versi aktif tanpa file → 'belum_diajukan'
 *    3. tanpaBatasWaktu → 'aktif'
 *    4. sisaHari < 0 → 'expired'
 *    5. sisaHari <= ambang → 'akan_expired'
 *    6. else → 'aktif'
 */
export function hitungStatus(
  dokInput: DokumenTerpadu | Partial<DokumenTerpadu> | Record<string, unknown>,
  hariIni: Date | string = '2026-10-29',
  ambang: number | AmbangTahapAlarm = 90
): StatusDokumenFondasi {
  const dok = dokInput as Partial<DokumenTerpadu> & Record<string, unknown>;
  const ambangHari =
    typeof ambang === 'number'
      ? ambang
      : typeof ambang?.ambangAkanExpired === 'number'
      ? ambang.ambangAkanExpired
      : typeof ambang?.Waspada === 'number'
      ? ambang.Waspada
      : 90;

  // 1. tidakBerlaku.aktif → tidak_berlaku
  const tidakBerlakuObj = dok.tidakBerlaku as InfoTidakBerlaku | null | undefined;
  if (tidakBerlakuObj?.aktif === true || dok.dinonaktifkan === true) {
    return 'tidak_berlaku';
  }

  // 2. versi aktif tanpa file → belum_diajukan
  if (Array.isArray(dok.versi)) {
    const versiAktif = dok.versi.find((v) => v.status === 'aktif');
    if (!versiAktif || !versiAktif.file) {
      return 'belum_diajukan';
    }
  } else if ('lampiran' in dok && dok.lampiran === null) {
    return 'belum_diajukan';
  }

  // 3. tanpaBatasWaktu → aktif
  const tanpaBatas =
    dok.tanpaBatasWaktu === true || dok.jenis_masa_berlaku === 'sekali';
  if (tanpaBatas) {
    return 'aktif';
  }

  // 4 & 5 & 6. Hitung sisaHari dari tanggalBerakhir
  const versiAktif = ambilVersiAktif(dok);
  const rawBerakhir =
    (dok.tanggalBerakhir as string | null | undefined) ??
    versiAktif?.tanggalBerakhir ??
    (dok.tanggal_daluwarsa as string | null | undefined) ??
    null;

  const sisaHari = hitungSelisihHariWIB(rawBerakhir, hariIni);
  if (sisaHari === null) {
    return 'aktif';
  }
  if (sisaHari < 0) {
    return 'expired';
  }
  if (sisaHari <= ambangHari) {
    return 'akan_expired';
  }
  return 'aktif';
}

export interface HasilHitungStatusDokumen {
  statusFondasi: StatusDokumenFondasi;
  status: StatusDokumenLegal;
  tahapAlarm: TahapAlarm | null;
  sisaHari: number | null;
  labelH: string;
  tanggalTerbitSimpan: string;
  tanggalBerakhirSimpan: string | null;
  tanggalTerbitTampil: string;
  tanggalBerakhirTampil: string;
  alarmDetail: HasilTahapAlarm;
}

/**
 * Konversi StatusDokumenFondasi ke StatusDokumenLegal legacy agar komponen lama tetap sinkron.
 */
export function konversiKeStatusLegacy(
  statusFondasi: StatusDokumenFondasi,
  sedangDiperpanjang?: boolean
): StatusDokumenLegal {
  if (statusFondasi === 'tidak_berlaku') return 'tidak_berlaku';
  if (statusFondasi === 'expired') return 'kedaluwarsa';
  if (sedangDiperpanjang) return 'dalam_proses_perpanjangan';
  if (statusFondasi === 'akan_expired' || statusFondasi === 'belum_diajukan') {
    return 'akan_berakhir';
  }
  return 'aktif';
}

/**
 * Fungsi detail status untuk kebutuhan badge, alarm, dan adapter legacy.
 */
export function hitungDetailStatus(
  dokumenInput: DokumenTerpadu | Partial<DokumenTerpadu> | Record<string, unknown>,
  tanggalAcuan: Date | string = '2026-10-29',
  ambang: AmbangTahapAlarm = DEFAULT_AMBANG_TAHAP_ALARM
): HasilHitungStatusDokumen {
  const dokumen = dokumenInput as Partial<DokumenTerpadu> & Record<string, unknown>;
  const ambangAkanExpired = ambang.ambangAkanExpired ?? ambang.Waspada ?? 90;
  const statusFondasi = hitungStatus(dokumen, tanggalAcuan, ambangAkanExpired);

  const rawTerbit =
    (dokumen.tanggalTerbit as string | undefined) ??
    (dokumen.tanggal_terbit as string | undefined) ??
    '2026-01-01';
  const tanpaBatas =
    dokumen.tanpaBatasWaktu === true || dokumen.jenis_masa_berlaku === 'sekali';
  const rawBerakhir = tanpaBatas
    ? null
    : ((dokumen.tanggalBerakhir as string | null | undefined) ??
      (dokumen.tanggal_daluwarsa as string | null | undefined) ??
      null);

  const tglTerbitIso = normalisasiTanggalSimpan(rawTerbit) ?? '2026-01-01';
  const tglBerakhirIso = tanpaBatas ? null : normalisasiTanggalSimpan(rawBerakhir);
  const sisaHari = tglBerakhirIso
    ? hitungSelisihHariWIB(tglBerakhirIso, tanggalAcuan)
    : null;

  let tahapAlarm: TahapAlarm | null = null;
  if (sisaHari !== null && statusFondasi !== 'tidak_berlaku') {
    if (sisaHari <= ambang.Kedaluwarsa) {
      tahapAlarm = 'Kedaluwarsa';
    } else if (sisaHari <= ambang.Darurat) {
      tahapAlarm = 'Darurat';
    } else if (sisaHari <= ambang.Kritis) {
      tahapAlarm = 'Kritis';
    } else if (sisaHari <= ambang.Siaga) {
      tahapAlarm = 'Siaga';
    } else if (sisaHari <= ambangAkanExpired) {
      tahapAlarm = 'Waspada';
    } else if (sisaHari <= ambang.Info) {
      tahapAlarm = 'Info';
    }
  }

  const labelH =
    sisaHari === null
      ? 'Tanpa Batas'
      : sisaHari < 0
      ? `${sisaHari} hari`
      : `${sisaHari} hari`;

  const statusLegacy = konversiKeStatusLegacy(
    statusFondasi,
    Boolean(dokumen.sedang_diperpanjang)
  );

  const leadTime = Number(dokumen.lead_time_perpanjangan_hari || 30);
  const prosesPerpanjanganBelumDimulai =
    sisaHari !== null &&
    sisaHari > ambang.Kedaluwarsa &&
    sisaHari <= leadTime &&
    statusLegacy !== 'dalam_proses_perpanjangan';

  const penerimaTahap: HasilTahapAlarm['penerimaTahap'] =
    tahapAlarm === 'Kedaluwarsa' || tahapAlarm === 'Darurat'
      ? ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL', 'MANAJERIAL_IRGA', 'TOP_MANAGEMENT']
      : tahapAlarm === 'Kritis' || tahapAlarm === 'Siaga' || tahapAlarm === 'Waspada'
      ? ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL', 'MANAJERIAL_IRGA']
      : tahapAlarm === 'Info'
      ? ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL']
      : [];

  const penerimaPerpanjangan: HasilTahapAlarm['penerimaPerpanjangan'] =
    prosesPerpanjanganBelumDimulai
      ? ['STAFF_IRLEGAL', 'ADMIN_IRLEGAL', 'MANAJERIAL_IRGA']
      : [];

  const alarmDetail: HasilTahapAlarm = {
    sisaHari,
    tanggalDaluwarsaISO: tglBerakhirIso,
    tahap: tahapAlarm,
    labelH,
    penerimaTahap,
    prosesPerpanjanganBelumDimulai,
    penerimaPerpanjangan,
    semuaPenerima: Array.from(new Set([...penerimaTahap, ...penerimaPerpanjangan])),
  };

  return {
    statusFondasi,
    status: statusLegacy,
    tahapAlarm,
    sisaHari,
    labelH,
    tanggalTerbitSimpan: tglTerbitIso,
    tanggalBerakhirSimpan: tglBerakhirIso,
    tanggalTerbitTampil: formatTanggalTampil(tglTerbitIso),
    tanggalBerakhirTampil: tanpaBatas
      ? 'Tanpa Batas Waktu'
      : formatTanggalTampil(tglBerakhirIso),
    alarmDetail,
  };
}

export interface ButirUjiHitungStatus {
  nama: string;
  diharapkan: StatusDokumenFondasi;
  aktual: StatusDokumenFondasi;
  lulus: boolean;
}

/**
 * UJI (fungsi dev-only, hariIni=2026-10-29, ambang=90):
 * - berakhir 2027-01-27 → akan_expired
 * - berakhir 2027-01-28 → aktif
 * - berakhir 2026-10-28 → expired
 * Serta pengujian urutan tetap tidakBerlaku, belum_diajukan, dan tanpaBatasWaktu.
 */
export function jalankanUjiHitungStatusDev(): {
  lulusSemua: boolean;
  gagal: ButirUjiHitungStatus[];
  hasil: ButirUjiHitungStatus[];
} {
  const hariIni = '2026-10-29';
  const ambang = 90;

  const buatDokUji = (
    overrides: Partial<DokumenTerpadu>
  ): DokumenTerpadu => ({
    id: 'uji-1',
    modul: 'perizinan',
    kode: 'PER-UJI-001',
    judul: 'Dokumen Uji',
    kategori: 'A',
    entitas: 'PT Indoprima Gemilang',
    pihak: 'Kementerian / Instansi',
    jenisPihak: 'Pemerintah',
    nomor: '001/UJI/2026',
    tanggalTerbit: '2026-01-01',
    tanggalBerakhir: '2027-01-28',
    tanpaBatasWaktu: false,
    wajib: true,
    tidakBerlaku: null,
    picNama: 'Budi Santoso',
    catatan: '',
    terkaitId: null,
    diarsipkan: false,
    isDemo: true,
    versi: [
      {
        no: 1,
        nomor: '001/UJI/2026',
        tanggalTerbit: '2026-01-01',
        tanggalBerakhir: overrides.tanggalBerakhir ?? '2027-01-28',
        file: {
          nama: 'dokumen_uji.pdf',
          tipe: 'application/pdf',
          ukuran: 120000,
          url: '/berkas-lpro/dokumen_uji.pdf',
        },
        diunggahOleh: 'Budi Santoso',
        diunggahPada: '2026-01-01',
        status: 'aktif',
      },
    ],
    ...overrides,
  });

  const skenario: Array<{
    nama: string;
    dok: DokumenTerpadu;
    diharapkan: StatusDokumenFondasi;
  }> = [
    {
      nama: 'berakhir 2027-01-27 (sisa 90 hari) → akan_expired',
      dok: buatDokUji({ tanggalBerakhir: '2027-01-27' }),
      diharapkan: 'akan_expired',
    },
    {
      nama: 'berakhir 2027-01-28 (sisa 91 hari) → aktif',
      dok: buatDokUji({ tanggalBerakhir: '2027-01-28' }),
      diharapkan: 'aktif',
    },
    {
      nama: 'berakhir 2026-10-28 (sisa -1 hari) → expired',
      dok: buatDokUji({ tanggalBerakhir: '2026-10-28' }),
      diharapkan: 'expired',
    },
    {
      nama: 'tidakBerlaku.aktif → tidak_berlaku',
      dok: buatDokUji({
        tanggalBerakhir: '2026-10-28',
        tidakBerlaku: {
          aktif: true,
          alasan: 'Izin digantikan regulasi baru',
          tanggal: '2026-10-15',
        },
      }),
      diharapkan: 'tidak_berlaku',
    },
    {
      nama: 'versi aktif tanpa file → belum_diajukan',
      dok: buatDokUji({
        tanggalBerakhir: '2027-01-28',
        versi: [
          {
            no: 1,
            nomor: '001/UJI/2026',
            tanggalTerbit: '2026-01-01',
            tanggalBerakhir: '2027-01-28',
            file: null,
            diunggahOleh: 'Budi Santoso',
            diunggahPada: '2026-01-01',
            status: 'aktif',
          },
        ],
      }),
      diharapkan: 'belum_diajukan',
    },
    {
      nama: 'tanpaBatasWaktu → aktif',
      dok: buatDokUji({
        tanggalBerakhir: null,
        tanpaBatasWaktu: true,
      }),
      diharapkan: 'aktif',
    },
  ];

  const hasil: ButirUjiHitungStatus[] = skenario.map((item) => {
    const aktual = hitungStatus(item.dok, hariIni, ambang);
    return {
      nama: item.nama,
      diharapkan: item.diharapkan,
      aktual,
      lulus: aktual === item.diharapkan,
    };
  });

  const gagal = hasil.filter((h) => !h.lulus);
  return {
    lulusSemua: gagal.length === 0,
    gagal,
    hasil,
  };
}
