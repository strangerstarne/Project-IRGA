import React, { useMemo, useState } from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Zap,
  Layers,
  Building2,
  DollarSign,
  Wrench,
  ArrowRight,
  RotateCcw,
  TrendingUp,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  SigapSok,
  SigapSokStatus,
  ALL_SIGAP_SOK_STATUSES,
} from '../icrew/sigapTypes';
import { INITIAL_SIGAP_SOK_SEED } from '../icrew/sigapSeeder';

export interface SigapDashboardProps {
  sokList?: SigapSok[];
  selectedStatus?: SigapSokStatus | 'ALL';
  onSelectStatus?: (status: SigapSokStatus | 'ALL') => void;
  onOpenPhaseTab?: (
    tab:
      | 'DASHBOARD'
      | 'M1_PENERBITAN'
      | 'M2_TRIASE_ASESMEN'
      | 'M3_KEPUTUSAN_HC'
      | 'M0_MASTER_KEBIJAKAN'
  ) => void;
}

interface StatusMetaConfig {
  status: SigapSokStatus;
  phaseGroup: 'M1_PENGAJUAN' | 'M2_TRIASE_ASESMEN' | 'M3_KEPUTUSAN_HC' | 'EKSEKUSI_PENUTUPAN';
  phaseLabel: string;
  badgeClass: string;
  cardBorderClass: string;
  dotClass: string;
  shortDesc: string;
}

export const SIGAP_STATUS_META_LPRO: Record<SigapSokStatus, StatusMetaConfig> = {
  Draft: {
    status: 'Draft',
    phaseGroup: 'M1_PENGAJUAN',
    phaseLabel: 'M1 Penerbitan',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    cardBorderClass: 'border-slate-200 bg-slate-50/60',
    dotClass: 'bg-slate-400',
    shortDesc: 'Belum diajukan / dikembalikan untuk revisi Pemohon',
  },
  Diajukan: {
    status: 'Diajukan',
    phaseGroup: 'M1_PENGAJUAN',
    phaseLabel: 'M1 Persetujuan Atasan',
    badgeClass: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
    cardBorderClass: 'border-blue-200 bg-blue-50/40',
    dotClass: 'bg-[#1D4ED8]',
    shortDesc: 'Menunggu persetujuan Atasan Pemohon (Setuju/Kembalikan)',
  },
  Triase: {
    status: 'Triase',
    phaseGroup: 'M2_TRIASE_ASESMEN',
    phaseLabel: 'M2 Triase GA',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    cardBorderClass: 'border-amber-200 bg-amber-50/40',
    dotClass: 'bg-amber-500',
    shortDesc: 'Validasi scope & klasifikasi oleh Staff GA Operational',
  },
  Asesmen: {
    status: 'Asesmen',
    phaseGroup: 'M2_TRIASE_ASESMEN',
    phaseLabel: 'M2 Asesmen & RAB',
    badgeClass: 'bg-amber-100/80 text-amber-900 border-amber-300',
    cardBorderClass: 'border-amber-200 bg-amber-50/50',
    dotClass: 'bg-amber-600',
    shortDesc: 'Penyusunan WBS jam-orang standar, material & RAB otomatis',
  },
  'Menunggu Keputusan': {
    status: 'Menunggu Keputusan',
    phaseGroup: 'M3_KEPUTUSAN_HC',
    phaseLabel: 'M3 Keputusan IRGA',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    cardBorderClass: 'border-purple-200 bg-purple-50/40',
    dotClass: 'bg-purple-600',
    shortDesc: 'Menunggu keputusan Terima/Tolak & anggaran Manajer IRGA',
  },
  Diterima: {
    status: 'Diterima',
    phaseGroup: 'M3_KEPUTUSAN_HC',
    phaseLabel: 'M3 Disetujui IRGA',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardBorderClass: 'border-emerald-200 bg-emerald-50/40',
    dotClass: 'bg-emerald-600',
    shortDesc: 'SOK & RAB disetujui (atau lolos Jalur Cepat)',
  },
  Ditolak: {
    status: 'Ditolak',
    phaseGroup: 'M3_KEPUTUSAN_HC',
    phaseLabel: 'M3 Penolakan IRGA',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    cardBorderClass: 'border-rose-200 bg-rose-50/40',
    dotClass: 'bg-rose-600',
    shortDesc: 'Ditolak dengan alasan terstruktur & alternatif wajib',
  },
  'Dialihkan ke HC/Vendor': {
    status: 'Dialihkan ke HC/Vendor',
    phaseGroup: 'M3_KEPUTUSAN_HC',
    phaseLabel: 'M3 Alih HC/Vendor',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    cardBorderClass: 'border-indigo-200 bg-indigo-50/50',
    dotClass: 'bg-indigo-600',
    shortDesc: 'Diproses outsourcing/vendor oleh HC & tetap dipantau',
  },
  Terjadwal: {
    status: 'Terjadwal',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Terjadwal',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    cardBorderClass: 'border-cyan-200 bg-cyan-50/30',
    dotClass: 'bg-cyan-600',
    shortDesc: 'Telah dijadwalkan ke sisa kapasitas pekerja',
  },
  Berjalan: {
    status: 'Berjalan',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Eksekusi Lapangan',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    cardBorderClass: 'border-blue-200 bg-blue-50/30',
    dotClass: 'bg-blue-600',
    shortDesc: 'Pekerjaan sedang berlangsung di lapangan',
  },
  'Menunggu Verifikasi': {
    status: 'Menunggu Verifikasi',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Verifikasi Pemohon',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    cardBorderClass: 'border-amber-200 bg-amber-50/30',
    dotClass: 'bg-amber-500',
    shortDesc: 'Menunggu verifikasi hasil & rating dari Pemohon',
  },
  Selesai: {
    status: 'Selesai',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Selesai Diverifikasi',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardBorderClass: 'border-emerald-200 bg-emerald-50/30',
    dotClass: 'bg-emerald-500',
    shortDesc: 'Hasil kerja telah diverifikasi sesuai harapan Pemohon',
  },
  Ditutup: {
    status: 'Ditutup',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Arsip Ditutup',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    cardBorderClass: 'border-teal-200 bg-teal-50/30',
    dotClass: 'bg-teal-600',
    shortDesc: 'SOK telah ditutup resmi oleh Staff GA Operational',
  },
  Ditunda: {
    status: 'Ditunda',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Ditunda Sementara',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    cardBorderClass: 'border-slate-200 bg-slate-50/50',
    dotClass: 'bg-slate-500',
    shortDesc: 'Ditunda menunggu ketersediaan material/akses lokasi',
  },
  Dibatalkan: {
    status: 'Dibatalkan',
    phaseGroup: 'EKSEKUSI_PENUTUPAN',
    phaseLabel: 'Dibatalkan',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    cardBorderClass: 'border-rose-200 bg-rose-50/30',
    dotClass: 'bg-rose-400',
    shortDesc: 'Dibatalkan atas permohonan resmi',
  },
};

function formatRupiahRingkas(val: number): string {
  return Math.round(val || 0).toLocaleString('id-ID');
}

export const SigapDashboard: React.FC<SigapDashboardProps> = ({
  sokList = INITIAL_SIGAP_SOK_SEED,
  selectedStatus = 'ALL',
  onSelectStatus,
  onOpenPhaseTab,
}) => {
  // Hitung statistik SOK per status & per kelompok tahap (M1, M2, M3, Eksekusi)
  const stats = useMemo(() => {
    const byStatus: Record<SigapSokStatus, number> = {
      Draft: 0,
      Diajukan: 0,
      Triase: 0,
      Asesmen: 0,
      'Menunggu Keputusan': 0,
      Diterima: 0,
      Ditolak: 0,
      'Dialihkan ke HC/Vendor': 0,
      Terjadwal: 0,
      Berjalan: 0,
      'Menunggu Verifikasi': 0,
      Selesai: 0,
      Ditutup: 0,
      Ditunda: 0,
      Dibatalkan: 0,
    };

    let totalJamOrang = 0;
    let totalRabRp = 0;
    let countBerisikoShe = 0;
    let countJalurCepat = 0;

    sokList.forEach((s) => {
      byStatus[s.status] = (byStatus[s.status] || 0) + 1;
      if (s.asesmen_rab) {
        totalJamOrang += s.asesmen_rab.total_jam_orang_standar || 0;
        totalRabRp += s.asesmen_rab.total_rab_rp || 0;
        if (s.asesmen_rab.is_pekerjaan_berisiko) countBerisikoShe += 1;
        if (s.asesmen_rab.is_jalur_cepat) countJalurCepat += 1;
      }
    });

    const totalSok = sokList.length;
    const tahapM1 = byStatus.Draft + byStatus.Diajukan;
    const tahapM2 = byStatus.Triase + byStatus.Asesmen;
    const tahapM3Menunggu = byStatus['Menunggu Keputusan'];
    const diterimaDanAktif =
      byStatus.Diterima +
      byStatus.Terjadwal +
      byStatus.Berjalan +
      byStatus['Menunggu Verifikasi'] +
      byStatus.Selesai +
      byStatus.Ditutup;
    const ditolakDanDialihkanHc =
      byStatus.Ditolak + byStatus['Dialihkan ke HC/Vendor'];

    const sudahAsesmenCount = sokList.filter((s) => Boolean(s.asesmen_rab)).length;
    const persenTerkelola =
      totalSok > 0
        ? Math.round(
            ((diterimaDanAktif + byStatus['Dialihkan ke HC/Vendor']) / totalSok) *
              100
          )
        : 100;

    return {
      totalSok,
      byStatus,
      tahapM1,
      tahapM2,
      tahapM3Menunggu,
      diterimaDanAktif,
      ditolakDanDialihkanHc,
      totalJamOrang: Math.round(totalJamOrang * 100) / 100,
      totalRabRp,
      countBerisikoShe,
      countJalurCepat,
      sudahAsesmenCount,
      persenTerkelola,
    };
  }, [sokList]);

  // 3 Kartu Ringkasan Tahap Fase 1 (Seragam dengan 3 kartu LKPM / WLKP / SIINAS di L-PRO)
  const fase1ModulesSummary = useMemo(
    () => [
      {
        id: 'M1_PENERBITAN' as const,
        kode: 'M1 · PENERBITAN SOK',
        frekuensi: 'Nomor Otomatis SOK/IRGA/THN/BLN/URUT',
        total: stats.tahapM1,
        labelSatu: 'Draft SOK',
        nilaiSatu: stats.byStatus.Draft,
        labelDua: 'Diajukan (Atasan)',
        nilaiDua: stats.byStatus.Diajukan,
        persen:
          stats.totalSok > 0
            ? Math.round(((stats.totalSok - stats.tahapM1) / stats.totalSok) * 100)
            : 100,
        persenLabel: 'Lolos Verifikasi Awal',
      },
      {
        id: 'M2_TRIASE_ASESMEN' as const,
        kode: 'M2 · TRIASE & ASESMEN',
        frekuensi: 'Validasi Scope, WBS & RAB Otomatis',
        total: stats.tahapM2,
        labelSatu: 'Antrean Triase',
        nilaiSatu: stats.byStatus.Triase,
        labelDua: 'Proses Asesmen/RAB',
        nilaiDua: stats.byStatus.Asesmen,
        persen:
          stats.totalSok > 0
            ? Math.round((stats.sudahAsesmenCount / stats.totalSok) * 100)
            : 100,
        persenLabel: 'Terasesmen WBS/RAB',
      },
      {
        id: 'M3_KEPUTUSAN_HC' as const,
        kode: 'M3 · KEPUTUSAN & HC/VENDOR',
        frekuensi: 'Terima/Tolak Berjenjang & Alih HC',
        total:
          stats.tahapM3Menunggu +
          stats.byStatus.Diterima +
          stats.ditolakDanDialihkanHc,
        labelSatu: 'Diterima IRGA',
        nilaiSatu: stats.byStatus.Diterima,
        labelDua: 'Dialihkan HC/Vendor',
        nilaiDua: stats.ditolakDanDialihkanHc,
        persen: stats.persenTerkelola,
        persenLabel: 'Terkelola IRGA/HC',
      },
    ],
    [stats]
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
      {/* Header Seragam dengan Dashboard Terpusat L-PRO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold uppercase tracking-wider">
              Ringkasan Terpusat SIGAP
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              M1 Penerbitan · M2 Triase &amp; Asesmen · M3 Keputusan &amp; HC/Vendor
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
            Dashboard Monitoring Surat Order Kerja (SOK)
          </h2>
          <p className="text-xs text-slate-500">
            Statistik real-time jumlah SOK per status, total beban jam-orang WBS,
            akumulasi RAB otomatis, dan pantauan pengalihan ke HC/Vendor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {selectedStatus !== 'ALL' && onSelectStatus && (
            <button
              type="button"
              onClick={() => onSelectStatus('ALL')}
              className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-extrabold text-[#1D4ED8] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter ({selectedStatus})</span>
            </button>
          )}
          <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
            Total Beban Terukur:{' '}
            <strong className="text-[#1D4ED8] font-extrabold tabular-nums">
              {stats.totalJamOrang} Jam-Orang
            </strong>{' '}
            · RAB:{' '}
            <strong className="text-emerald-700 font-extrabold tabular-nums">
              Rp {formatRupiahRingkas(stats.totalRabRp)}
            </strong>
          </div>
        </div>
      </div>

      {/* 4 Kartu Statistik Utama (Gaya Seragam L-PRO) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Kartu 1: Total SOK */}
        <div
          onClick={() => onSelectStatus?.('ALL')}
          className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col justify-between cursor-pointer hover:border-blue-300 transition-all"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase text-slate-500">
              Total SOK Terdaftar
            </span>
            <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalSok}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              Surat Order Kerja
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-600 font-semibold">
            <span>M1: {stats.tahapM1}</span>
            <span>·</span>
            <span>M2: {stats.tahapM2}</span>
            <span>·</span>
            <span>M3: {stats.tahapM3Menunggu}</span>
          </div>
        </div>

        {/* Kartu 2: Diterima & Siap/Sedang Eksekusi */}
        <div
          onClick={() => onSelectStatus?.('Diterima')}
          className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 flex flex-col justify-between cursor-pointer hover:border-emerald-400 transition-all"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase text-emerald-800">
              Status Diterima &amp; Selesai
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-900 tabular-nums">
              {stats.diterimaDanAktif}
            </span>
            <span className="text-[11px] font-bold text-emerald-700">
              (Jalur Cepat: {stats.countJalurCepat})
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-emerald-200/70 flex items-center justify-between text-[11px] text-emerald-800 font-semibold">
            <span>Diterima: {stats.byStatus.Diterima}</span>
            <span>·</span>
            <span>Berjalan: {stats.byStatus.Berjalan}</span>
            <span>·</span>
            <span>Selesai: {stats.byStatus.Selesai + stats.byStatus.Ditutup}</span>
          </div>
        </div>

        {/* Kartu 3: Antrean Triase, Asesmen & Keputusan */}
        <div
          onClick={() => onSelectStatus?.('Triase')}
          className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 flex flex-col justify-between cursor-pointer hover:border-amber-400 transition-all"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase text-amber-900">
              Menunggu Proses (M1–M3)
            </span>
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-amber-950 tabular-nums">
              {stats.tahapM1 + stats.tahapM2 + stats.tahapM3Menunggu}
            </span>
            <span className="text-[11px] font-bold text-rose-700">
              ({stats.countBerisikoShe} Wajib Izin SHE)
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-amber-200/70 flex items-center justify-between text-[11px] text-amber-900 font-semibold">
            <span>Diajukan: {stats.byStatus.Diajukan}</span>
            <span>·</span>
            <span>Triase/Asesmen: {stats.tahapM2}</span>
            <span>·</span>
            <span>Keputusan: {stats.tahapM3Menunggu}</span>
          </div>
        </div>

        {/* Kartu 4: Ditolak & Dialihkan ke HC/Vendor */}
        <div
          onClick={() => onSelectStatus?.('Dialihkan ke HC/Vendor')}
          className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 flex flex-col justify-between cursor-pointer hover:border-indigo-400 transition-all"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase text-indigo-900">
              Dialihkan ke HC / Vendor
            </span>
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-indigo-950 tabular-nums">
              {stats.ditolakDanDialihkanHc}
            </span>
            <span className="text-[11px] font-semibold text-indigo-700">
              Tetap Dipantau
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-indigo-200/70 flex items-center justify-between text-[11px] text-indigo-900 font-semibold">
            <span>Ditolak IRGA: {stats.byStatus.Ditolak}</span>
            <span>·</span>
            <span>
              Diproses HC/Vendor: {stats.byStatus['Dialihkan ke HC/Vendor']}
            </span>
          </div>
        </div>
      </div>

      {/* 3 Kartu Ringkasan Cepat Per Tahap Fase 1 (Seragam dengan Kartu LKPM, WLKP, SIINAS di L-PRO) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
        {fase1ModulesSummary.map((mod) => (
          <div
            key={mod.id}
            onClick={() => onOpenPhaseTab?.(mod.id)}
            className="rounded-2xl border border-slate-200/90 bg-white/90 hover:border-blue-300 hover:bg-slate-50/70 p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-2xs box-border"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white text-xs font-extrabold tracking-tight shrink-0 shadow-2xs">
                    {mod.kode}
                  </span>
                  <span
                    className="text-[11.5px] font-semibold text-slate-500 truncate min-w-0 flex-1"
                    title={mod.frekuensi}
                  >
                    {mod.frekuensi}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-50/90 border border-blue-200/80 text-[11px] font-bold text-[#1D4ED8] tabular-nums whitespace-nowrap shrink-0">
                  {mod.persen}% Selesai
                </span>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#1D4ED8] to-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${mod.persen}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center items-stretch">
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/80 py-2.5 px-2 flex flex-col justify-between items-center min-h-[62px]">
                <div className="text-[10.5px] font-semibold text-slate-500 leading-tight">
                  Total Tahap Ini
                </div>
                <div className="text-base font-extrabold text-slate-900 tabular-nums leading-none mt-1.5">
                  {mod.total}
                </div>
              </div>
              <div className="rounded-xl bg-blue-50/75 border border-blue-200/80 py-2.5 px-2 flex flex-col justify-between items-center min-h-[62px]">
                <div className="text-[10.5px] font-semibold text-blue-700 leading-tight">
                  {mod.labelSatu}
                </div>
                <div className="text-base font-extrabold text-blue-900 tabular-nums leading-none mt-1.5">
                  {mod.nilaiSatu}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50/75 border border-emerald-200/80 py-2.5 px-2 flex flex-col justify-between items-center min-h-[62px]">
                <div className="text-[10.5px] font-semibold text-emerald-700 leading-tight">
                  {mod.labelDua}
                </div>
                <div className="text-base font-extrabold text-emerald-900 tabular-nums leading-none mt-1.5">
                  {mod.nilaiDua}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Matriks Statistik Ringkas SOK per Status (Seluruh 15 Status Resmi SIGAP) */}
      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#1D4ED8]" />
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
              Rincian Jumlah SOK per Status (15 Status Siklus Hidup SOK)
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Klik salah satu status di bawah untuk memfilter daftar SOK
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {ALL_SIGAP_SOK_STATUSES.map((st) => {
            const count = stats.byStatus[st] || 0;
            const meta = SIGAP_STATUS_META_LPRO[st];
            const isSelected = selectedStatus === st;

            return (
              <button
                key={st}
                type="button"
                onClick={() =>
                  onSelectStatus?.(isSelected ? 'ALL' : st)
                }
                className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]/80 ring-2 ring-[#1D4ED8]/25 shadow-2xs'
                    : count > 0
                    ? `${meta.cardBorderClass} hover:border-blue-300`
                    : 'border-slate-200/70 bg-slate-50/40 hover:bg-slate-50 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${meta.badgeClass}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`}
                    />
                    <span className="truncate">{st}</span>
                  </span>
                  <span className="text-base font-extrabold text-slate-900 tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="mt-2 pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-bold text-slate-600">
                    {meta.phaseLabel}
                  </span>
                  <span>{count > 0 ? `${count} SOK` : '0 SOK'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SigapDashboard;
