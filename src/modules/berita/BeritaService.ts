import {
  BeritaItem,
  PlantAchievementMetric,
  PlantCode,
} from './types';
import {
  INITIAL_BERITA_SEED,
  INITIAL_PLANT_METRICS_SEED,
} from './seedData';

const STORAGE_KEY_BERITA = 'myipg_berita_items_v1';
const STORAGE_KEY_PLANT_METRICS = 'myipg_berita_plant_metrics_v1';

export const BeritaService = {
  getAllBerita(): BeritaItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BERITA);
      if (!raw) {
        localStorage.setItem(
          STORAGE_KEY_BERITA,
          JSON.stringify(INITIAL_BERITA_SEED)
        );
        return [...INITIAL_BERITA_SEED];
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // fallback to seed
    }
    return [...INITIAL_BERITA_SEED];
  },

  saveAllBerita(items: BeritaItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY_BERITA, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  },

  addBerita(
    payload: Omit<BeritaItem, 'id' | 'diarsipkan' | 'isDemoData'>
  ): BeritaItem[] {
    const current = this.getAllBerita();
    const newItem: BeritaItem = {
      ...payload,
      id: `berita-${Date.now()}`,
      diarsipkan: false,
      isDemoData: true,
    };
    const next = [newItem, ...current];
    this.saveAllBerita(next);
    return next;
  },

  updateBerita(
    id: string,
    updates: Partial<Omit<BeritaItem, 'id'>>
  ): BeritaItem[] {
    const current = this.getAllBerita();
    const next = current.map((item) =>
      item.id === id ? { ...item, ...updates } : item
    );
    this.saveAllBerita(next);
    return next;
  },

  togglePinBerita(id: string): BeritaItem[] {
    const current = this.getAllBerita();
    const next = current.map((item) =>
      item.id === id ? { ...item, disematkan: !item.disematkan } : item
    );
    this.saveAllBerita(next);
    return next;
  },

  toggleArchiveBerita(id: string): BeritaItem[] {
    const current = this.getAllBerita();
    const next = current.map((item) =>
      item.id === id ? { ...item, diarsipkan: !item.diarsipkan } : item
    );
    this.saveAllBerita(next);
    return next;
  },

  getPlantMetrics(): PlantAchievementMetric[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PLANT_METRICS);
      if (!raw) {
        localStorage.setItem(
          STORAGE_KEY_PLANT_METRICS,
          JSON.stringify(INITIAL_PLANT_METRICS_SEED)
        );
        return [...INITIAL_PLANT_METRICS_SEED];
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // fallback to seed
    }
    return [...INITIAL_PLANT_METRICS_SEED];
  },

  updatePlantMetric(params: {
    plant: PlantCode;
    periode: string;
    target: number;
    aktual: number;
  }): PlantAchievementMetric[] {
    const current = this.getPlantMetrics();
    const safeTarget = Math.max(1, Number(params.target) || 1);
    const safeAktual = Math.max(0, Number(params.aktual) || 0);
    const persenCapaian = Math.min(
      150,
      Math.round((safeAktual / safeTarget) * 100)
    );

    const next = current.map((item) =>
      item.plant === params.plant
        ? {
            ...item,
            periode: params.periode.trim() || item.periode,
            target: safeTarget,
            aktual: safeAktual,
            persenCapaian,
          }
        : item
    );

    try {
      localStorage.setItem(STORAGE_KEY_PLANT_METRICS, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    return next;
  },

  /**
   * Kompresi gambar di sisi klien (client-side) agar ukuran <= 500 KB
   */
  async compressImageFile(file: File, maxBytes = 500 * 1024): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak valid.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 1100;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Gagal memproses kanvas gambar.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.82;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length * 0.75 > maxBytes && quality > 0.3) {
            quality -= 0.12;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  },
};
