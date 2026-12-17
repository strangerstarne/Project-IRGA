import { useEffect, useState, useCallback } from 'react';
import {
  DokumenTerpadu,
  hitungStatus,
  StatusDokumenFondasi,
} from './hitungStatus';

export type StatusPenguasaanAset =
  | 'Belum Diisi'
  | 'Milik'
  | 'Sewa'
  | 'Pinjam Pakai'
  | 'Dalam Proses';

export type StatusPenguasaanLokasi = StatusPenguasaanAset;

export type TingkatIndikatorLokasi = 'merah' | 'kuning' | 'hijau' | 'abu_abu';

export interface HasilIndikatorLokasi {
  lokasiId: string;
  indikator: TingkatIndikatorLokasi;
  labelIndikator: 'Merah' | 'Kuning' | 'Hijau' | 'Abu-abu';
  warna: TingkatIndikatorLokasi;
  label: 'Merah' | 'Kuning' | 'Hijau' | 'Abu-abu';
  badgeClass: string;
  dotClass: string;
  prioritasUrut: number; // Merah=3, Kuning=2, Hijau=1, Abu-abu=0
  totalDokumen: number;
  total: number;
  perluPerhatian: number; // Expired + Akan Expired + Belum Diajukan
  perStatus: Record<StatusDokumenFondasi, number>;
  aktif: number;
  akan_expired: number;
  expired: number;
  belum_diajukan: number;
  tidak_berlaku: number;
}

/**
 * 4) INDIKATOR LOKASI (fungsi tunggal hitungIndikatorLokasi):
 * - Merah = ada Expired;
 * - Kuning = ada Akan Expired atau Belum Diajukan;
 * - Hijau = ada dokumen dan semuanya Aktif/Tidak Berlaku;
 * - Abu-abu = tidak ada dokumen.
 * "Perlu Perhatian" = jumlah Expired + Akan Expired + Belum Diajukan.
 * Dokumen diarsipkan tidak dihitung.
 */
export function hitungIndikatorLokasi(
  lokasiId: string,
  daftarDokumen: DokumenTerpadu[],
  tanggalAcuan: Date | string = '2026-10-29',
  ambang = 90
): HasilIndikatorLokasi {
  const perStatus: Record<StatusDokumenFondasi, number> = {
    aktif: 0,
    akan_expired: 0,
    expired: 0,
    belum_diajukan: 0,
    tidak_berlaku: 0,
  };

  let totalDokumen = 0;
  daftarDokumen.forEach((dok) => {
    if (dok.diarsipkan) return;
    if ((dok.lokasiAsetId ?? null) !== lokasiId) return;
    totalDokumen += 1;
    const st = hitungStatus(
      dok as unknown as Partial<DokumenTerpadu> & Record<string, unknown>,
      tanggalAcuan,
      ambang
    );
    perStatus[st] = (perStatus[st] || 0) + 1;
  });

  const perluPerhatian =
    perStatus.expired + perStatus.akan_expired + perStatus.belum_diajukan;

  let indikator: TingkatIndikatorLokasi = 'abu_abu';
  let labelIndikator: 'Merah' | 'Kuning' | 'Hijau' | 'Abu-abu' = 'Abu-abu';
  let badgeClass = 'bg-slate-100 text-slate-600 border-slate-300';
  let dotClass = 'bg-slate-400';
  let prioritasUrut = 0;

  if (totalDokumen === 0) {
    indikator = 'abu_abu';
    labelIndikator = 'Abu-abu';
    badgeClass = 'bg-slate-100 text-slate-600 border-slate-300';
    dotClass = 'bg-slate-400';
    prioritasUrut = 0;
  } else if (perStatus.expired > 0) {
    indikator = 'merah';
    labelIndikator = 'Merah';
    badgeClass = 'bg-rose-100 text-rose-800 border-rose-300';
    dotClass = 'bg-rose-600';
    prioritasUrut = 3;
  } else if (perStatus.akan_expired > 0 || perStatus.belum_diajukan > 0) {
    indikator = 'kuning';
    labelIndikator = 'Kuning';
    badgeClass = 'bg-amber-100 text-amber-800 border-amber-300';
    dotClass = 'bg-amber-500';
    prioritasUrut = 2;
  } else {
    indikator = 'hijau';
    labelIndikator = 'Hijau';
    badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    dotClass = 'bg-emerald-500';
    prioritasUrut = 1;
  }

  return {
    lokasiId,
    indikator,
    labelIndikator,
    warna: indikator,
    label: labelIndikator,
    badgeClass,
    dotClass,
    prioritasUrut,
    totalDokumen,
    total: totalDokumen,
    perluPerhatian,
    perStatus,
    aktif: perStatus.aktif,
    akan_expired: perStatus.akan_expired,
    expired: perStatus.expired,
    belum_diajukan: perStatus.belum_diajukan,
    tidak_berlaku: perStatus.tidak_berlaku,
  };
}

export const DAFTAR_STATUS_PENGUASAAN_ASET: StatusPenguasaanAset[] = [
  'Belum Diisi',
  'Milik',
  'Sewa',
  'Pinjam Pakai',
  'Dalam Proses',
];

export const STATUS_PENGUASAAN_LIST = DAFTAR_STATUS_PENGUASAAN_ASET;

export interface LokasiAset {
  id: string;
  nama: string;
  alamat: string | null;
  luasM2: number | null;
  statusPenguasaan: StatusPenguasaanAset;
  plantTerkait: string | null;
  catatan: string;
  isDemo: boolean;
}

export interface InputSimpanLokasiAset {
  nama: string;
  alamat?: string | null;
  luasM2?: number | null;
  statusPenguasaan?: StatusPenguasaanAset;
  plantTerkait?: string | null;
  catatan?: string;
}

const STORAGE_KEY_LOKASI_ASET = 'lpro_lokasi_aset_store_v1';

/**
 * 1) MASTER LOKASI: Isi awal 10 lokasi
 * (statusPenguasaan 'Belum Diisi', luas/alamat kosong, isDemo=true):
 * Gardu Induk PLN No 5 | Margomulyo C-1 | Margomulyo 51 | Margomulyo Permai 32 |
 * Banjarsugihan | Surya Cipta Utama | Nganjuk | Buntaran | Martadinata | Sikatan
 */
export const SEED_LOKASI_ASET_AWAL: LokasiAset[] = [
  {
    id: 'lok-gardu-induk-pln-5',
    nama: 'Gardu Induk PLN No 5',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-margomulyo-c1',
    nama: 'Margomulyo C-1',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-margomulyo-51',
    nama: 'Margomulyo 51',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-margomulyo-permai-32',
    nama: 'Margomulyo Permai 32',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-banjarsugihan',
    nama: 'Banjarsugihan',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-surya-cipta-utama',
    nama: 'Surya Cipta Utama',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-nganjuk',
    nama: 'Nganjuk',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-buntaran',
    nama: 'Buntaran',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-martadinata',
    nama: 'Martadinata',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
  {
    id: 'lok-sikatan',
    nama: 'Sikatan',
    alamat: null,
    luasM2: null,
    statusPenguasaan: 'Belum Diisi',
    plantTerkait: null,
    catatan: '',
    isDemo: true,
  },
];

class LokasiAsetStoreManager {
  private records: LokasiAset[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.muatDariStorage();
  }

  private muatDariStorage(): void {
    const seedAwal = SEED_LOKASI_ASET_AWAL.map((item) => ({ ...item }));
    if (typeof window === 'undefined') {
      this.records = seedAwal;
      return;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_LOKASI_ASET);
      if (!raw) {
        this.records = seedAwal;
        this.simpanKeStorage();
        return;
      }

      const parsed = JSON.parse(raw) as LokasiAset[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Insert-if-absent untuk memastikan 10 lokasi awal selalu tersedia tanpa menimpa perubahan pengguna
        const byId = new Map<string, LokasiAset>();
        parsed.forEach((item) => {
          if (item && item.id) {
            byId.set(item.id, {
              id: item.id,
              nama: item.nama || '',
              alamat: item.alamat ?? null,
              luasM2:
                typeof item.luasM2 === 'number' && !Number.isNaN(item.luasM2)
                  ? item.luasM2
                  : null,
              statusPenguasaan: item.statusPenguasaan || 'Belum Diisi',
              plantTerkait: item.plantTerkait ?? null,
              catatan: item.catatan ?? '',
              isDemo: Boolean(item.isDemo),
            });
          }
        });
        seedAwal.forEach((seed) => {
          if (!byId.has(seed.id)) {
            byId.set(seed.id, seed);
          }
        });
        this.records = Array.from(byId.values());
      } else {
        this.records = seedAwal;
        this.simpanKeStorage();
      }
    } catch {
      this.records = seedAwal;
    }
  }

  private simpanKeStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_LOKASI_ASET,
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

  public list(): LokasiAset[] {
    return this.records;
  }

  public getById(idOrNama: string | null | undefined): LokasiAset | null {
    if (!idOrNama) return null;
    const norm = idOrNama.trim().toLowerCase();
    return (
      this.records.find(
        (r) =>
          r.id.toLowerCase() === norm || r.nama.trim().toLowerCase() === norm
      ) ?? null
    );
  }

  public tambah(input: InputSimpanLokasiAset): LokasiAset {
    const namaBersih = input.nama.trim();
    if (!namaBersih) {
      throw new Error('Nama lokasi aset wajib diisi.');
    }
    const duplikat = this.records.find(
      (r) => r.nama.trim().toLowerCase() === namaBersih.toLowerCase()
    );
    if (duplikat) {
      throw new Error(`Lokasi "${namaBersih}" sudah terdaftar.`);
    }

    const slug = namaBersih
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const idBaru = `lok-${slug || 'aset'}-${Date.now()}`;

    const lokasiBaru: LokasiAset = {
      id: idBaru,
      nama: namaBersih,
      alamat: input.alamat?.trim() ? input.alamat.trim() : null,
      luasM2:
        input.luasM2 !== undefined &&
        input.luasM2 !== null &&
        !Number.isNaN(Number(input.luasM2)) &&
        Number(input.luasM2) > 0
          ? Number(input.luasM2)
          : null,
      statusPenguasaan: input.statusPenguasaan || 'Belum Diisi',
      plantTerkait: input.plantTerkait?.trim()
        ? input.plantTerkait.trim()
        : null,
      catatan: input.catatan?.trim() || '',
      isDemo: false,
    };

    this.records = [...this.records, lokasiBaru];
    this.emit();
    return lokasiBaru;
  }

  public ubah(id: string, input: Partial<InputSimpanLokasiAset>): LokasiAset {
    const target = this.records.find((r) => r.id === id);
    if (!target) {
      throw new Error(`Lokasi dengan ID "${id}" tidak ditemukan.`);
    }

    const namaBaru =
      input.nama !== undefined ? input.nama.trim() : target.nama;
    if (!namaBaru) {
      throw new Error('Nama lokasi aset tidak boleh kosong.');
    }

    let hasilTerubah: LokasiAset = target;
    this.records = this.records.map((r) => {
      if (r.id !== id) return r;
      hasilTerubah = {
        ...r,
        nama: namaBaru,
        alamat:
          input.alamat !== undefined
            ? input.alamat?.trim()
              ? input.alamat.trim()
              : null
            : r.alamat,
        luasM2:
          input.luasM2 !== undefined
            ? input.luasM2 !== null &&
              !Number.isNaN(Number(input.luasM2)) &&
              Number(input.luasM2) > 0
              ? Number(input.luasM2)
              : null
            : r.luasM2,
        statusPenguasaan: input.statusPenguasaan ?? r.statusPenguasaan,
        plantTerkait:
          input.plantTerkait !== undefined
            ? input.plantTerkait?.trim()
              ? input.plantTerkait.trim()
              : null
            : r.plantTerkait,
        catatan:
          input.catatan !== undefined ? input.catatan.trim() : r.catatan,
      };
      return hasilTerubah;
    });

    this.emit();
    return hasilTerubah;
  }
}

export const lokasiStore = new LokasiAsetStoreManager();

export function useLokasiStore() {
  const [daftarLokasi, setDaftarLokasi] = useState<LokasiAset[]>(() =>
    lokasiStore.list()
  );

  useEffect(() => {
    return lokasiStore.subscribe(() => {
      setDaftarLokasi([...lokasiStore.list()]);
    });
  }, []);

  const tambahLokasi = useCallback((input: InputSimpanLokasiAset) => {
    return lokasiStore.tambah(input);
  }, []);

  const ubahLokasi = useCallback(
    (id: string, input: Partial<InputSimpanLokasiAset>) => {
      return lokasiStore.ubah(id, input);
    },
    []
  );

  const getLokasiById = useCallback((idOrNama: string | null | undefined) => {
    return lokasiStore.getById(idOrNama);
  }, []);

  return {
    daftarLokasi,
    tambahLokasi,
    ubahLokasi,
    getLokasiById,
  };
}
