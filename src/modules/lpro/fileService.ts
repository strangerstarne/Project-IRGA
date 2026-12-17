export interface BerkasDokumenTersimpan {
  nama: string;
  tipe: string;
  ukuran: number;
  url: string;
}

const STORAGE_KEY_FILES = 'lpro_file_registry_v1';

function bacaRegistriFile(): Record<string, BerkasDokumenTersimpan> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_FILES);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, BerkasDokumenTersimpan>;
  } catch {
    return {};
  }
}

function simpanRegistriFile(registry: Record<string, BerkasDokumenTersimpan>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(registry));
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

/**
 * fileService.simpan(file) sebagai satu pintu penyimpanan file seluruh modul dokumen L-PRO.
 */
export const fileService = {
  async simpan(
    file:
      | File
      | {
          nama?: string;
          name?: string;
          tipe?: string;
          type?: string;
          ukuran?: number;
          size?: number;
          url?: string;
        }
  ): Promise<BerkasDokumenTersimpan> {
    const nama =
      ('name' in file && file.name ? file.name : undefined) ||
      ('nama' in file && file.nama ? file.nama : undefined) ||
      'Dokumen_LPRO.pdf';
    const tipe =
      ('type' in file && file.type ? file.type : undefined) ||
      ('tipe' in file && file.tipe ? file.tipe : undefined) ||
      'application/pdf';
    const ukuran =
      ('size' in file && typeof file.size === 'number' ? file.size : undefined) ??
      ('ukuran' in file && typeof file.ukuran === 'number' ? file.ukuran : undefined) ??
      245760;

    let url = 'url' in file && file.url ? file.url : '';
    if (!url && typeof window !== 'undefined' && typeof URL !== 'undefined' && file instanceof Blob) {
      try {
        url = URL.createObjectURL(file);
      } catch {
        url = `/berkas-lpro/${encodeURIComponent(nama)}`;
      }
    }
    if (!url) {
      url = `/berkas-lpro/${encodeURIComponent(nama)}`;
    }

    const hasil: BerkasDokumenTersimpan = {
      nama,
      tipe,
      ukuran,
      url,
    };

    const registry = bacaRegistriFile();
    registry[nama] = hasil;
    simpanRegistriFile(registry);

    return hasil;
  },

  simpanSinkron(input: {
    nama: string;
    tipe?: string;
    ukuran?: number;
    url?: string;
  }): BerkasDokumenTersimpan {
    const hasil: BerkasDokumenTersimpan = {
      nama: input.nama,
      tipe: input.tipe || 'application/pdf',
      ukuran: typeof input.ukuran === 'number' ? input.ukuran : 245760,
      url: input.url || `/berkas-lpro/${encodeURIComponent(input.nama)}`,
    };
    const registry = bacaRegistriFile();
    registry[hasil.nama] = hasil;
    simpanRegistriFile(registry);
    return hasil;
  },

  ambil(namaAtauUrl: string): BerkasDokumenTersimpan | null {
    const registry = bacaRegistriFile();
    return registry[namaAtauUrl] || null;
  },
};
