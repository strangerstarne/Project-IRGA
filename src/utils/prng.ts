/**
 * Deterministic Pseudo-Random Number Generator (PRNG) & Asia/Jakarta (WIB) Time Utilities
 * Uses string hash -> Mulberry32 so the same date (YYYY-MM-DD) always produces identical data.
 */

export function hashDate(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function randFloat(rng: () => number, min: number, max: number, decimals = 1): number {
  const val = rng() * (max - min) + min;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function randChoice<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle<T>(rng: () => number, arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export interface WibParts {
  year: number;
  month: number;
  day: number;
  weekdayName: string;
  monthName: string;
  monthShortName: string;
  dayOfWeekIndex: number; // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  hour: number;
  minute: number;
  second: number;
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:MM:SS
  shortTimeStr: string; // HH:MM
  fullDisplayLabel: string; // e.g., "Kamis, 22 Oktober 2026 · 14:32:05 WIB"
  hourFloat: number; // e.g., 14.53
  totalMinutes: number; // hour * 60 + minute
}

const HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const BULAN_SHORT_INDO = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const wibFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getWibParts(date: Date): WibParts {
  const parts = wibFormatter.formatToParts(date);
  let year = 2026;
  let month = 10;
  let day = 22;
  let hour = 9;
  let minute = 0;
  let second = 0;
  let weekdayShort = 'Thu';

  for (const p of parts) {
    if (p.type === 'year') year = parseInt(p.value, 10);
    else if (p.type === 'month') month = parseInt(p.value, 10);
    else if (p.type === 'day') day = parseInt(p.value, 10);
    else if (p.type === 'hour') {
      const h = parseInt(p.value, 10);
      hour = h === 24 ? 0 : h;
    } else if (p.type === 'minute') minute = parseInt(p.value, 10);
    else if (p.type === 'second') second = parseInt(p.value, 10);
    else if (p.type === 'weekday') weekdayShort = p.value;
  }

  const dayOfWeekIndex = WEEKDAY_MAP[weekdayShort] ?? 4;
  const weekdayName = HARI_INDO[dayOfWeekIndex];
  const monthName = BULAN_INDO[month - 1] || 'Oktober';
  const monthShortName = BULAN_SHORT_INDO[month - 1] || 'Okt';

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
  const timeStr = `${pad2(hour)}:${pad2(minute)}:${pad2(second)}`;
  const shortTimeStr = `${pad2(hour)}:${pad2(minute)}`;
  const fullDisplayLabel = `${weekdayName}, ${day} ${monthName} ${year} · ${timeStr} WIB`;
  const hourFloat = hour + minute / 60 + second / 3600;
  const totalMinutes = hour * 60 + minute;

  return {
    year,
    month,
    day,
    weekdayName,
    monthName,
    monthShortName,
    dayOfWeekIndex,
    hour,
    minute,
    second,
    dateStr,
    timeStr,
    shortTimeStr,
    fullDisplayLabel,
    hourFloat,
    totalMinutes,
  };
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  return (parseInt(hStr || '0', 10) || 0) * 60 + (parseInt(mStr || '0', 10) || 0);
}

/**
 * Given a YYYY-MM-DD string, returns a new YYYY-MM-DD string shifted by deltaDays.
 */
export function addDaysYYYYMMDD(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}
