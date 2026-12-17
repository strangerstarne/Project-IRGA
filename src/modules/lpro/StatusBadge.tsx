import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  FileQuestion,
  Ban,
  LucideIcon,
} from 'lucide-react';
import { StatusDokumenLegal, TahapAlarm } from '../../types/lpro';
import {
  HasilHitungStatusDokumen,
  StatusDokumenFondasi,
} from './hitungStatus';

export interface InfoStatusMeta {
  kode: StatusDokumenFondasi;
  label: string;
  warna: 'hijau' | 'kuning' | 'merah' | 'abu-abu' | 'ungu';
  hexColor: string;
  icon: LucideIcon;
  badgeClass: string;
  cardBorderClass: string;
  cardActiveClass: string;
  iconColorClass: string;
}

/**
 * 3) STATUS_META:
 *    aktif=hijau/CheckCircle2;
 *    akan_expired=kuning/Clock;
 *    expired=merah/XCircle;
 *    belum_diajukan=abu-abu/FileQuestion;
 *    tidak_berlaku=ungu/Ban.
 *    Label: Aktif, Akan Expired, Expired, Belum Diajukan, Tidak Berlaku.
 */
export const STATUS_META: Record<StatusDokumenFondasi, InfoStatusMeta> = {
  aktif: {
    kode: 'aktif',
    label: 'Aktif',
    warna: 'hijau',
    hexColor: '#10B981',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cardBorderClass: 'border-emerald-200 hover:border-emerald-400',
    cardActiveClass: 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500',
    iconColorClass: 'text-emerald-600',
  },
  akan_expired: {
    kode: 'akan_expired',
    label: 'Akan Expired',
    warna: 'kuning',
    hexColor: '#F59E0B',
    icon: Clock,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    cardBorderClass: 'border-amber-200 hover:border-amber-400',
    cardActiveClass: 'bg-amber-50 border-amber-500 ring-1 ring-amber-500',
    iconColorClass: 'text-amber-600',
  },
  expired: {
    kode: 'expired',
    label: 'Expired',
    warna: 'merah',
    hexColor: '#EF4444',
    icon: XCircle,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    cardBorderClass: 'border-rose-200 hover:border-rose-400',
    cardActiveClass: 'bg-rose-50 border-rose-500 ring-1 ring-rose-500',
    iconColorClass: 'text-rose-600',
  },
  belum_diajukan: {
    kode: 'belum_diajukan',
    label: 'Belum Diajukan',
    warna: 'abu-abu',
    hexColor: '#64748B',
    icon: FileQuestion,
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-300',
    cardBorderClass: 'border-slate-200 hover:border-slate-400',
    cardActiveClass: 'bg-slate-100 border-slate-500 ring-1 ring-slate-500',
    iconColorClass: 'text-slate-500',
  },
  tidak_berlaku: {
    kode: 'tidak_berlaku',
    label: 'Tidak Berlaku',
    warna: 'ungu',
    hexColor: '#9333EA',
    icon: Ban,
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    cardBorderClass: 'border-purple-200 hover:border-purple-400',
    cardActiveClass: 'bg-purple-50 border-purple-500 ring-1 ring-purple-500',
    iconColorClass: 'text-purple-600',
  },
};

export const URUTAN_STATUS_FONDASI: StatusDokumenFondasi[] = [
  'aktif',
  'akan_expired',
  'expired',
  'belum_diajukan',
  'tidak_berlaku',
];

function petakanStatusKeFondasi(
  status?: StatusDokumenFondasi | StatusDokumenLegal
): StatusDokumenFondasi {
  if (!status) return 'aktif';
  if (status in STATUS_META) return status as StatusDokumenFondasi;
  if (status === 'akan_berakhir' || status === 'dalam_proses_perpanjangan') {
    return 'akan_expired';
  }
  if (status === 'kedaluwarsa') {
    return 'expired';
  }
  return 'aktif';
}

export interface LProStatusBadgeProps {
  status?: StatusDokumenFondasi | StatusDokumenLegal;
  tahapAlarm?: TahapAlarm | null;
  labelH?: string;
  hasilHitung?: HasilHitungStatusDokumen;
  tampilkanSisaHari?: boolean;
  ukuran?: 'sm' | 'md';
}

/**
 * Komponen StatusBadge bersama untuk menampilkan status terhitung dengan ikon & warna dari STATUS_META.
 */
export const StatusBadge: React.FC<LProStatusBadgeProps> = ({
  status,
  hasilHitung,
  ukuran = 'sm',
}) => {
  const kodeStatus = hasilHitung
    ? hasilHitung.statusFondasi
    : petakanStatusKeFondasi(status);
  const meta = STATUS_META[kodeStatus] ?? STATUS_META.aktif;
  const Icon = meta.icon;

  const kelasUkuran =
    ukuran === 'md'
      ? 'px-3 py-1 text-xs gap-1.5'
      : 'px-2.5 py-0.5 text-[11px] gap-1';

  return (
    <span
      className={`inline-flex items-center font-bold rounded-full border whitespace-nowrap ${kelasUkuran} ${meta.badgeClass}`}
    >
      <Icon className={ukuran === 'md' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
      <span>{meta.label}</span>
    </span>
  );
};
