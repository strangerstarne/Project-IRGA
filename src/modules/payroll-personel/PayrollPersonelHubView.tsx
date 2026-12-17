import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  Receipt,
  TrendingUp,
  SlidersHorizontal,
  FileSpreadsheet,
  UserCheck,
  GitCommitHorizontal,
  FolderLock,
  FileEdit,
  ChevronRight,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  Calendar,
  Building2,
  MapPin,
  Briefcase,
  Clock,
  CheckCircle2,
  Send,
  Paperclip,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { UserProfile, UserRole } from '../../types';
import { useSession } from '../../context/SessionContext';
import { useRealtimeClock } from '../../hooks/useNow';
import {
  BuktiPotongPph21Record,
  DokumenPersonelRecord,
  PayrollPersonelMenuKey,
  PayslipRecord,
  PengajuanPerubahanDataRecord,
} from './types';
import { PayrollService, PersonelService } from './services';

export interface PayrollPersonelHubViewProps {
  userProfile: UserProfile;
  currentRole: UserRole;
  onBack?: () => void;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatWibNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;
}

const MENU_CARDS: Array<{
  key: PayrollPersonelMenuKey;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconGradient: string;
  iconShadow: string;
}> = [
  {
    key: 'slip-gaji',
    title: 'SLIP GAJI',
    subtitle: 'Pilih periode, rincian pendapatan & potongan, take-home pay & viewer hanya-lihat',
    icon: Receipt,
    iconGradient: 'from-[#2563EB] to-[#1D4ED8]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(37,99,235,0.42)]',
  },
  {
    key: 'riwayat-gaji',
    title: 'RIWAYAT GAJI',
    subtitle: 'Daftar 12 periode terakhir (2025-10 s/d 2026-09) & grafik tren take-home pay',
    icon: TrendingUp,
    iconGradient: 'from-[#0284C7] to-[#0369A1]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(2,132,199,0.42)]',
  },
  {
    key: 'komponen-potongan',
    title: 'KOMPONEN & POTONGAN',
    subtitle: 'Tabel rincian komponen per periode beserta penjelasan tiap komponen gaji',
    icon: SlidersHorizontal,
    iconGradient: 'from-[#1D4ED8] to-[#1E3A8A]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(29,78,216,0.42)]',
  },
  {
    key: 'bukti-potong-pph21',
    title: 'BUKTI POTONG PPH 21',
    subtitle: 'Daftar bukti potong tahunan (1721-A1) milik NIK sesi dalam viewer hanya-lihat',
    icon: FileSpreadsheet,
    iconGradient: 'from-[#3B82F6] to-[#1D4ED8]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(59,130,246,0.42)]',
  },
  {
    key: 'profil-personel',
    title: 'PROFIL PERSONEL',
    subtitle: 'NIK, nama, jabatan, level, departemen, plant, tanggal masuk, status & atasan',
    icon: UserCheck,
    iconGradient: 'from-[#2563EB] to-[#1D4ED8]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(37,99,235,0.42)]',
  },
  {
    key: 'riwayat-jabatan',
    title: 'RIWAYAT JABATAN',
    subtitle: 'Linimasa mutasi, penempatan kerja, dan promosi milik NIK sesi aktif',
    icon: GitCommitHorizontal,
    iconGradient: 'from-[#0284C7] to-[#0369A1]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(2,132,199,0.42)]',
  },
  {
    key: 'dokumen-personel',
    title: 'DOKUMEN PERSONEL',
    subtitle: 'Daftar dokumen kepegawaian (SK, surat) milik NIK sesi dalam viewer hanya-lihat',
    icon: FolderLock,
    iconGradient: 'from-[#1D4ED8] to-[#1E3A8A]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(29,78,216,0.42)]',
  },
  {
    key: 'pengajuan-perubahan',
    title: 'PENGAJUAN PERUBAHAN DATA',
    subtitle: 'Formulir pengajuan perubahan data personel & status verifikasi pengajuan Anda',
    icon: FileEdit,
    iconGradient: 'from-[#3B82F6] to-[#1D4ED8]',
    iconShadow: 'shadow-[0_10px_20px_-4px_rgba(59,130,246,0.42)]',
  },
];

export const PayrollPersonelHubView: React.FC<PayrollPersonelHubViewProps> = ({
  userProfile,
  onBack,
}) => {
  const session = useSession();
  const realtimeClock = useRealtimeClock();

  // Sesi identitas menggunakan NIK & nama pengguna yang sedang aktif di MY IPG
  const activeNik = useMemo(() => {
    return (userProfile?.nik || session.currentUser?.nik || '').trim();
  }, [userProfile?.nik, session.currentUser?.nik]);

  const activeName = useMemo(() => {
    return (userProfile?.name || session.currentUser?.nama || '').trim();
  }, [userProfile?.name, session.currentUser?.nama]);

  // Navigasi sub-menu (null = menampilkan 8 kartu menu utama Payroll & Personel)
  const [selectedMenu, setSelectedMenu] = useState<PayrollPersonelMenuKey | null>(null);

  // Periode terpilih untuk Slip Gaji & Komponen (default: periode terbaru 2026-09)
  const [selectedPeriode, setSelectedPeriode] = useState<string>('2026-09');

  // Masking nominal default tersembunyi (••••) + auto-close 60 detik
  const [isNominalOpen, setIsNominalOpen] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(60);

  // Timestamp watermark dinamis
  const [watermarkTime, setWatermarkTime] = useState<string>(() => formatWibNow());

  // State viewer hanya-lihat untuk Bukti Potong 1721-A1 & Dokumen Personel
  const [activeBuktiPotong, setActiveBuktiPotong] =
    useState<BuktiPotongPph21Record | null>(null);
  const [activeDokumenPersonel, setActiveDokumenPersonel] =
    useState<DokumenPersonelRecord | null>(null);

  // State formulir Pengajuan Perubahan Data
  const [jenisDataInput, setJenisDataInput] = useState<string>('Alamat Domisili');
  const [nilaiBaruInput, setNilaiBaruInput] = useState<string>('');
  const [alasanInput, setAlasanInput] = useState<string>('');
  const [lampiranInput, setLampiranInput] = useState<string>('');
  const [pengajuanFeedback, setPengajuanFeedback] = useState<string | null>(null);
  const [pengajuanVersion, setPengajuanVersion] = useState<number>(0);

  // Reset saat berganti pengguna / NIK sesi
  useEffect(() => {
    setIsNominalOpen(false);
    setRemainingSeconds(60);
    setSelectedPeriode('2026-09');
    setActiveBuktiPotong(null);
    setActiveDokumenPersonel(null);
    setPengajuanFeedback(null);
    setWatermarkTime(formatWibNow());
  }, [activeNik]);

  // Timer otomatis menutup nominal setelah 60 detik dibuka
  useEffect(() => {
    if (!isNominalOpen) {
      setRemainingSeconds(60);
      return;
    }

    setRemainingSeconds(60);
    const intervalId = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsNominalOpen(false);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isNominalOpen]);

  // Perbarui waktu watermark secara berkala
  useEffect(() => {
    const timer = window.setInterval(() => {
      setWatermarkTime(formatWibNow());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Ambil data HANYA milik NIK sesi dari PayrollService & PersonelService (tanpa fallback)
  const payslips: PayslipRecord[] = useMemo(() => {
    return PayrollService.getPayslipsByNik(activeNik);
  }, [activeNik]);

  const currentPayslip: PayslipRecord | null = useMemo(() => {
    return (
      PayrollService.getPayslipByPeriod(activeNik, selectedPeriode) ||
      payslips[0] ||
      null
    );
  }, [activeNik, selectedPeriode, payslips]);

  const komponenPenjelasan = useMemo(() => {
    return PayrollService.getKomponenPenjelasan();
  }, []);

  const buktiPotongList = useMemo(() => {
    return PayrollService.getBuktiPotongPph21ByNik(activeNik);
  }, [activeNik]);

  const profilPersonel = useMemo(() => {
    return PersonelService.getProfilByNik(activeNik);
  }, [activeNik]);

  const riwayatJabatanList = useMemo(() => {
    return PersonelService.getRiwayatJabatanByNik(activeNik);
  }, [activeNik]);

  const dokumenPersonelList = useMemo(() => {
    return PersonelService.getDokumenPersonelByNik(activeNik);
  }, [activeNik]);

  const pengajuanList: PengajuanPerubahanDataRecord[] = useMemo(() => {
    return PersonelService.getPengajuanPerubahanByNik(activeNik);
  }, [activeNik, pengajuanVersion]);

  // Pilih item pertama untuk viewer Bukti Potong & Dokumen Personel bila belum dipilih
  useEffect(() => {
    if (buktiPotongList.length > 0 && !activeBuktiPotong) {
      setActiveBuktiPotong(buktiPotongList[0]);
    }
  }, [buktiPotongList, activeBuktiPotong]);

  useEffect(() => {
    if (dokumenPersonelList.length > 0 && !activeDokumenPersonel) {
      setActiveDokumenPersonel(dokumenPersonelList[0]);
    }
  }, [dokumenPersonelList, activeDokumenPersonel]);

  const renderNominal = (value: number): string => {
    return isNominalOpen ? formatIdr(value) : 'Rp ••••••••';
  };

  // Data grafik tren 12 periode (diurutkan kronologis dari 2025-10 ke 2026-09)
  const chartData = useMemo(() => {
    return [...payslips]
      .sort((a, b) => a.periode.localeCompare(b.periode))
      .map((item) => ({
        periode: item.periode,
        labelSingkat: item.periodeLabel.slice(0, 3) + ' ' + item.periode.slice(2, 4),
        periodeLabel: item.periodeLabel,
        takeHomePay: item.takeHomePay,
        totalPendapatan: item.totalPendapatan,
        totalPotongan: item.totalPotongan,
      }));
  }, [payslips]);

  const activeMenuMeta = useMemo(() => {
    return MENU_CARDS.find((m) => m.key === selectedMenu) || null;
  }, [selectedMenu]);

  const handleToggleNominal = () => {
    setWatermarkTime(formatWibNow());
    setIsNominalOpen((prev) => !prev);
  };

  const handleSubmitPengajuan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nilaiBaruInput.trim() || !alasanInput.trim()) return;
    PersonelService.submitPengajuanPerubahan(activeNik, {
      jenisData: jenisDataInput,
      nilaiBaru: nilaiBaruInput,
      alasan: alasanInput,
      lampiranOpsional: lampiranInput,
    });
    setNilaiBaruInput('');
    setAlasanInput('');
    setLampiranInput('');
    setPengajuanVersion((v) => v + 1);
    setPengajuanFeedback(
      `Pengajuan perubahan "${jenisDataInput}" untuk NIK ${activeNik} berhasil tercatat dengan status "diajukan".`
    );
  };

  const renderEmptyState = () => (
    <div className="bg-white rounded-3xl p-8 text-center border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-2">
      <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
        <Lock className="w-6 h-6" />
      </div>
      <h4 className="text-base font-extrabold text-[#0F172A]">
        Belum ada data atas nama Anda
      </h4>
      <p className="text-xs text-[#64748B] max-w-md mx-auto">
        Layanan Payroll &amp; Personel hanya menampilkan data milik NIK sesi aktif ({activeNik || 'Tanpa NIK'}) tanpa fallback ke data pengguna lain.
      </p>
    </div>
  );

  // Komponen overlay watermark dinamis untuk dokumen & slip hanya-lihat
  const renderDynamicWatermark = () => (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-10 flex flex-col justify-around opacity-[0.07]"
    >
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className="flex items-center justify-around whitespace-nowrap -rotate-12 text-xs sm:text-sm font-extrabold tracking-widest text-[#0F172A] uppercase"
        >
          <span>
            {activeName} · {activeNik} · {realtimeClock.fullLabel}
          </span>
          <span>
            HANYA LIHAT · {activeName} ({activeNik}) · {realtimeClock.fullLabel}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Proteksi @media print agar dokumen/slip tidak dapat dicetak */}
      <style>{`
        @media print {
          .payroll-view-only-protected {
            display: none !important;
          }
          .payroll-print-blocked-notice {
            display: block !important;
            padding: 32px !important;
            text-align: center !important;
            font-weight: 700 !important;
            color: #B91C1C !important;
          }
        }
      `}</style>
      <div className="hidden payroll-print-blocked-notice">
        DOKUMEN RAHASIA PAYROLL &amp; PERSONEL ({activeName} - {activeNik}) — DILINDUNGI DARI PENCETAKAN (VIEW-ONLY).
      </div>

      {/* Header Banner Breadcrumb & Identitas Sesi Aktif */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] shadow-[0_10px_20px_-4px_rgba(59,130,246,0.42)] text-white flex items-center justify-center shrink-0">
            <Wallet className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1D4ED8] flex-wrap">
              <span>MY IPG</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <button
                type="button"
                onClick={onBack}
                className="hover:underline cursor-pointer"
              >
                IRGA
              </button>
              <ChevronRight className="w-3.5 h-3.5" />
              <button
                type="button"
                onClick={() => setSelectedMenu(null)}
                className={`cursor-pointer ${
                  selectedMenu ? 'hover:underline' : 'underline underline-offset-4'
                }`}
              >
                Payroll &amp; Personel
              </button>
              {activeMenuMeta && (
                <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="underline underline-offset-4">
                    {activeMenuMeta.title}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight truncate mt-0.5">
              {activeMenuMeta
                ? activeMenuMeta.title
                : 'PAYROLL & PERSONEL'}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] truncate">
              Sesi Aktif: <strong className="text-[#0F172A]">{activeName}</strong> · NIK{' '}
              <strong className="text-[#1D4ED8] font-mono">{activeNik}</strong> · Data Pribadi Terisolasi (Strict NIK Scope)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Tombol Mata (Buka/Tutup Nominal) dengan Auto-Mask 60 Detik */}
          <button
            type="button"
            onClick={handleToggleNominal}
            title={
              isNominalOpen
                ? 'Sembunyikan Nominal Gaji (••••)'
                : 'Tampilkan Nominal Gaji (Otomatis tertutup dalam 60 detik)'
            }
            className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer border ${
              isNominalOpen
                ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                : 'bg-[#F4F7FB] hover:bg-[#EFF6FF] text-[#0F172A] border-slate-200'
            }`}
          >
            {isNominalOpen ? (
              <>
                <EyeOff className="w-4 h-4 text-[#1D4ED8]" />
                <span>Sembunyikan Nominal ({remainingSeconds}d)</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 text-[#1D4ED8]" />
                <span>Tampilkan Nominal (••••)</span>
              </>
            )}
          </button>

          {selectedMenu ? (
            <button
              type="button"
              onClick={() => setSelectedMenu(null)}
              className="px-4 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Daftar Menu Payroll &amp; Personel</span>
            </button>
          ) : (
            onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Sub-Divisi IRGA</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* ===================================================================
          DAFTAR 8 KARTU MENU (SAMA PERSIS DENGAN GAYA KARTU HUB IRGA)
         =================================================================== */}
      {!selectedMenu && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {MENU_CARDS.map((card) => {
            const IconComp = card.icon;
            return (
              <div
                key={card.key}
                onClick={() => setSelectedMenu(card.key)}
                className="h-full min-h-[116px] min-w-0 bg-white rounded-3xl p-6 border border-slate-200/80 transition-all flex items-center justify-between gap-4 box-border shadow-[0_14px_34px_-8px_rgba(37,99,235,0.14)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.24)] cursor-pointer group hover:border-[#2563EB]/40 hover:-translate-y-0.5 hover:z-10"
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${card.iconGradient} ${card.iconShadow} text-white flex items-center justify-center shrink-0`}
                  >
                    <IconComp className="w-7 h-7 shrink-0" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                  <ChevronRight className="w-5 h-5 shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================
          NAVIGASI CEPAT ANTAR SUB-FITUR SAAT DI DALAM MENU
         =================================================================== */}
      {selectedMenu && (
        <div className="bg-white rounded-3xl p-3 border border-slate-200/80 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.05)] flex items-center gap-2 overflow-x-auto">
          {MENU_CARDS.map((item) => {
            const ItemIcon = item.icon;
            const isActive = selectedMenu === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSelectedMenu(item.key)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white shadow-xs'
                    : 'bg-[#F4F7FB] text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                <ItemIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ===================================================================
          1. SLIP GAJI (PILIH PERIODE, PENDAPATAN, POTONGAN, TAKE-HOME PAY, VIEWER HANYA-LIHAT)
         =================================================================== */}
      {selectedMenu === 'slip-gaji' && (
        <div className="space-y-5">
          {!currentPayslip ? (
            renderEmptyState()
          ) : (
            <>
              {/* Bar Pemilih Periode & Info Keamanan */}
              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="select-periode-slip"
                    className="text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5"
                  >
                    <Calendar className="w-4 h-4 text-[#1D4ED8]" />
                    <span>Pilih Periode Slip Gaji:</span>
                  </label>
                  <select
                    id="select-periode-slip"
                    value={currentPayslip.periode}
                    onChange={(e) => setSelectedPeriode(e.target.value)}
                    className="px-4 py-2 rounded-2xl border border-slate-200 bg-[#F4F7FB] text-xs font-extrabold text-[#0F172A] focus:outline-none focus:border-[#2563EB] cursor-pointer"
                  >
                    {payslips.map((slip) => (
                      <option key={slip.id} value={slip.periode}>
                        {slip.periodeLabel} ({slip.periode})
                      </option>
                    ))}
                  </select>

                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold">
                    {currentPayslip.badgeDemo}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>
                    Mode <strong className="text-[#0F172A]">HANYA LIHAT</strong> · Tanpa Unduh/Cetak · Watermark Aktif
                  </span>
                </div>
              </div>

              {/* VIEWER SLIP GAJI HANYA-LIHAT DENGAN WATERMARK DINAMIS & PROTEKSI SALIN/CETAK */}
              <div
                onCopy={(e) => e.preventDefault()}
                onCut={(e) => e.preventDefault()}
                onContextMenu={(e) => e.preventDefault()}
                className="payroll-view-only-protected relative bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#BFDBFE] shadow-[0_16px_40px_-10px_rgba(37,99,235,0.14)] select-none overflow-hidden space-y-6"
              >
                {renderDynamicWatermark()}

                {/* Kop Slip Gaji */}
                <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                        E-PAYSLIP RESMI · HANYA LIHAT
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold">
                        {currentPayslip.badgeDemo}
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A] mt-1.5">
                      PT INDOPRIMA GEMILANG — SLIP GAJI KARYAWAN
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Periode: <strong className="text-[#0F172A]">{currentPayslip.periodeLabel} ({currentPayslip.periode})</strong> · Tanggal Terbit: {currentPayslip.tanggalTerbit}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleNominal}
                    className="px-4 py-2 rounded-2xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-extrabold flex items-center gap-2 self-start sm:self-center cursor-pointer"
                  >
                    {isNominalOpen ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span>Tutup Nominal ({remainingSeconds}d)</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        <span>Buka Nominal</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Identitas Penerima Slip */}
                <div className="relative z-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#F4F7FB] rounded-2xl p-4 border border-slate-200/70 text-xs">
                  <div>
                    <span className="text-[#64748B] block">Nama / NIK</span>
                    <span className="font-extrabold text-[#0F172A]">
                      {currentPayslip.nama} ({currentPayslip.nik})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Jabatan / Level</span>
                    <span className="font-bold text-[#0F172A]">
                      {currentPayslip.jabatan} · {currentPayslip.level}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Departemen / Plant</span>
                    <span className="font-bold text-[#0F172A]">
                      {currentPayslip.departemen} · {currentPayslip.plant}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Status &amp; Jam Lembur</span>
                    <span className="font-bold text-[#1D4ED8]">
                      {currentPayslip.statusKepegawaian} · {currentPayslip.jamLembur} Jam
                    </span>
                  </div>
                </div>

                {/* Dua Kolom: Pendapatan & Potongan */}
                <div className="relative z-20 grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Kolom Pendapatan */}
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-white/90">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <h4 className="text-sm font-extrabold text-[#0F172A] uppercase tracking-wide">
                        A. KOMPONEN PENDAPATAN
                      </h4>
                      <span className="text-[11px] font-bold text-[#047857] bg-[#ECFDF5] px-2.5 py-0.5 rounded-full">
                        Penambah Bruto
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">1. Gaji Pokok</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.pendapatan.gajiPokok)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">2. Tunjangan Jabatan</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.pendapatan.tunjanganJabatan)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">3. Tunjangan Transport dan Makan</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.pendapatan.tunjanganTransportMakan)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">
                          4. Lembur ({currentPayslip.jamLembur} Jam)
                        </span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.pendapatan.lembur)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#0F172A] bg-[#F4F7FB] p-3 rounded-xl">
                      <span>Total Pendapatan (A)</span>
                      <span className="text-[#1D4ED8] tabular-nums">
                        {renderNominal(currentPayslip.totalPendapatan)}
                      </span>
                    </div>
                  </div>

                  {/* Kolom Potongan */}
                  <div className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-white/90">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <h4 className="text-sm font-extrabold text-[#0F172A] uppercase tracking-wide">
                        B. KOMPONEN POTONGAN
                      </h4>
                      <span className="text-[11px] font-bold text-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 rounded-full">
                        Pengurang Gaji
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">1. BPJS Ketenagakerjaan (JHT &amp; JP)</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.potongan.bpjsKetenagakerjaan)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">2. BPJS Kesehatan</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.potongan.bpjsKesehatan)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">3. PPh 21</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.potongan.pph21)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                        <span className="text-[#334155]">4. Potongan Lain</span>
                        <span className="font-extrabold text-[#0F172A] tabular-nums">
                          {renderNominal(currentPayslip.potongan.potonganLain)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#0F172A] bg-[#F4F7FB] p-3 rounded-xl">
                      <span>Total Potongan (B)</span>
                      <span className="text-[#B91C1C] tabular-nums">
                        {renderNominal(currentPayslip.totalPotongan)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Take-Home Pay Otomatis */}
                <div className="relative z-20 rounded-2xl bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/80 block">
                      TAKE-HOME PAY (GAJI BERSIH DITERIMA = A − B)
                    </span>
                    <div className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">
                      {renderNominal(currentPayslip.takeHomePay)}
                    </div>
                  </div>

                  <div className="text-xs text-white/90 sm:text-right space-y-0.5">
                    <div className="font-bold">
                      Watermark Sesi: {currentPayslip.nama} ({currentPayslip.nik})
                    </div>
                    <div className="text-[11px] text-white/75">
                      Waktu Akses: {watermarkTime} · Dokumen Hanya-Lihat (Tanpa Unduh/Cetak)
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================================================================
          2. RIWAYAT GAJI (12 PERIODE TERAKHIR + GRAFIK TREN TAKE-HOME PAY)
         =================================================================== */}
      {selectedMenu === 'riwayat-gaji' && (
        <div className="space-y-6">
          {payslips.length === 0 ? (
            renderEmptyState()
          ) : (
            <>
              {/* Grafik Tren Take-Home Pay 12 Periode */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                      Grafik Tren Take-Home Pay — 12 Periode Terakhir (2025-10 s/d 2026-09)
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Milik {activeName} ({activeNik}) · Variasi bulanan mencerminkan realisasi jam lembur
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold self-start sm:self-center">
                    DATA DEMO - nilai fiktif
                  </span>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
                    >
                      <defs>
                        <linearGradient id="thpBlueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" />
                      <XAxis
                        dataKey="labelSingkat"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        tickFormatter={(val: number) =>
                          isNominalOpen
                            ? `${(val / 1000000).toFixed(1)}Jt`
                            : '••••'
                        }
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '14px',
                          border: '1px solid #E5E9F2',
                          boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                          fontSize: '12px',
                        }}
                        formatter={(value, name) => [
                          isNominalOpen ? formatIdr(Number(value ?? 0)) : 'Rp ••••••••',
                          name === 'takeHomePay'
                            ? 'Take-Home Pay'
                            : name === 'totalPendapatan'
                            ? 'Total Pendapatan'
                            : 'Total Potongan',
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                      <Area
                        type="monotone"
                        dataKey="takeHomePay"
                        name="Take-Home Pay"
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        fill="url(#thpBlueFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tabel Daftar 12 Periode Terakhir */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    Daftar Riwayat Gaji 12 Periode Terakhir ({activeNik})
                  </h3>
                  <span className="text-xs text-[#64748B]">
                    Klik &ldquo;Lihat Slip&rdquo; untuk membuka viewer hanya-lihat periode terkait
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B] bg-[#F4F7FB]">
                        <th className="py-3 px-4 font-bold rounded-tl-xl">Periode</th>
                        <th className="py-3 px-4 font-bold">Tanggal Terbit</th>
                        <th className="py-3 px-4 font-bold">Jam Lembur</th>
                        <th className="py-3 px-4 font-bold">Total Pendapatan</th>
                        <th className="py-3 px-4 font-bold">Total Potongan</th>
                        <th className="py-3 px-4 font-bold">Take-Home Pay</th>
                        <th className="py-3 px-4 font-bold rounded-tr-xl text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payslips.map((slip) => (
                        <tr key={slip.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3 px-4 font-extrabold text-[#0F172A]">
                            {slip.periodeLabel}{' '}
                            <span className="text-[#64748B] font-mono font-normal">
                              ({slip.periode})
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#334155] tabular-nums">
                            {slip.tanggalTerbit}
                          </td>
                          <td className="py-3 px-4 text-[#334155] tabular-nums">
                            {slip.jamLembur} Jam
                          </td>
                          <td className="py-3 px-4 font-bold text-[#0F172A] tabular-nums">
                            {renderNominal(slip.totalPendapatan)}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#B91C1C] tabular-nums">
                            {renderNominal(slip.totalPotongan)}
                          </td>
                          <td className="py-3 px-4 font-extrabold text-[#1D4ED8] tabular-nums">
                            {renderNominal(slip.takeHomePay)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPeriode(slip.periode);
                                setSelectedMenu('slip-gaji');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#2563EB] text-[#1D4ED8] hover:text-white text-xs font-extrabold transition-colors cursor-pointer"
                            >
                              Lihat Slip
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================================================================
          3. KOMPONEN & POTONGAN (TABEL RINCIAN PER PERIODE + PENJELASAN TIAP KOMPONEN)
         =================================================================== */}
      {selectedMenu === 'komponen-potongan' && (
        <div className="space-y-6">
          {!currentPayslip ? (
            renderEmptyState()
          ) : (
            <>
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                      Tabel Rincian Komponen &amp; Potongan Gaji per Periode
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Rincian struktur gaji milik {currentPayslip.nama} ({currentPayslip.nik}) pada periode {currentPayslip.periodeLabel}
                    </p>
                  </div>

                  <select
                    value={currentPayslip.periode}
                    onChange={(e) => setSelectedPeriode(e.target.value)}
                    className="px-4 py-2 rounded-2xl border border-slate-200 bg-[#F4F7FB] text-xs font-extrabold text-[#0F172A] focus:outline-none focus:border-[#2563EB] cursor-pointer self-start sm:self-center"
                  >
                    {payslips.map((slip) => (
                      <option key={slip.id} value={slip.periode}>
                        {slip.periodeLabel} ({slip.periode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#64748B] bg-[#F4F7FB]">
                        <th className="py-3 px-4 font-bold rounded-tl-xl">Kode</th>
                        <th className="py-3 px-4 font-bold">Nama Komponen</th>
                        <th className="py-3 px-4 font-bold">Kategori</th>
                        <th className="py-3 px-4 font-bold">Dasar Perhitungan</th>
                        <th className="py-3 px-4 font-bold rounded-tr-xl text-right">
                          Nominal ({currentPayslip.periode})
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        {
                          kode: 'INC-01',
                          nama: 'Gaji Pokok',
                          kategori: 'Pendapatan',
                          dasar: 'Tetap Bulanan',
                          nilai: currentPayslip.pendapatan.gajiPokok,
                        },
                        {
                          kode: 'INC-02',
                          nama: 'Tunjangan Jabatan',
                          kategori: 'Pendapatan',
                          dasar: `Level ${currentPayslip.level}`,
                          nilai: currentPayslip.pendapatan.tunjanganJabatan,
                        },
                        {
                          kode: 'INC-03',
                          nama: 'Tunjangan Transport dan Makan',
                          kategori: 'Pendapatan',
                          dasar: 'Kehadiran Operasional Bulanan',
                          nilai: currentPayslip.pendapatan.tunjanganTransportMakan,
                        },
                        {
                          kode: 'INC-04',
                          nama: 'Lembur',
                          kategori: 'Pendapatan',
                          dasar: `${currentPayslip.jamLembur} Jam Lembur Terverifikasi`,
                          nilai: currentPayslip.pendapatan.lembur,
                        },
                        {
                          kode: 'DED-01',
                          nama: 'BPJS Ketenagakerjaan',
                          kategori: 'Potongan',
                          dasar: '3% Pekerja (JHT 2% + JP 1%)',
                          nilai: currentPayslip.potongan.bpjsKetenagakerjaan,
                        },
                        {
                          kode: 'DED-02',
                          nama: 'BPJS Kesehatan',
                          kategori: 'Potongan',
                          dasar: '1% Pekerja (JKN Korporat)',
                          nilai: currentPayslip.potongan.bpjsKesehatan,
                        },
                        {
                          kode: 'DED-03',
                          nama: 'PPh 21',
                          kategori: 'Potongan',
                          dasar: 'Pajak Penghasilan Pasal 21',
                          nilai: currentPayslip.potongan.pph21,
                        },
                        {
                          kode: 'DED-04',
                          nama: 'Potongan Lain',
                          kategori: 'Potongan',
                          dasar: 'Koperasi Karyawan / Iuran Resmi',
                          nilai: currentPayslip.potongan.potonganLain,
                        },
                      ].map((row) => (
                        <tr key={row.kode} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 font-mono font-bold text-[#1D4ED8]">
                            {row.kode}
                          </td>
                          <td className="py-3 px-4 font-extrabold text-[#0F172A]">
                            {row.nama}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                row.kategori === 'Pendapatan'
                                  ? 'bg-[#ECFDF5] text-[#047857]'
                                  : 'bg-[#FFFBEB] text-[#B45309]'
                              }`}
                            >
                              {row.kategori}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#64748B]">{row.dasar}</td>
                          <td className="py-3 px-4 text-right font-extrabold text-[#0F172A] tabular-nums">
                            {renderNominal(row.nilai)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Penjelasan Singkat Tiap Komponen */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-4">
                <div className="flex items-center gap-2">
                  <Info className="w-5 h-5 text-[#1D4ED8]" />
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                    Penjelasan Singkat Komponen Pendapatan &amp; Potongan
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {komponenPenjelasan.map((item) => (
                    <div
                      key={item.kode}
                      className="p-4 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 space-y-1.5 flex flex-col justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#0F172A]">
                            {item.kode} · {item.nama}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              item.kategori === 'Pendapatan'
                                ? 'bg-[#ECFDF5] text-[#047857]'
                                : 'bg-[#FFFBEB] text-[#B45309]'
                            }`}
                          >
                            {item.kategori}
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed">
                          {item.penjelasan}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-200/70 text-[11px] font-semibold text-[#1D4ED8]">
                        Acuan: {item.rumusSingkat}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================================================================
          4. BUKTI POTONG PPH 21 (1721-A1 MILIK NIK SESI + VIEWER HANYA-LIHAT)
         =================================================================== */}
      {selectedMenu === 'bukti-potong-pph21' && (
        <div className="space-y-6">
          {buktiPotongList.length === 0 ? (
            renderEmptyState()
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Daftar Bukti Potong Tahunan */}
              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-3">
                <h3 className="text-sm font-extrabold text-[#0F172A] uppercase tracking-wider">
                  Daftar Formulir 1721-A1 ({activeNik})
                </h3>
                <div className="space-y-2.5">
                  {buktiPotongList.map((bp) => {
                    const isSelected = activeBuktiPotong?.id === bp.id;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => setActiveBuktiPotong(bp)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#EFF6FF] border-[#2563EB] shadow-xs'
                            : 'bg-[#F4F7FB] border-slate-200/80 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#1D4ED8]">
                            Tahun Pajak {bp.tahunPajak}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#0F172A] text-[10px] font-bold border border-slate-200">
                            1721-A1
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#0F172A] mt-1 truncate">
                          {bp.nomorFormulir}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          Terbit: {bp.tanggalTerbit} · {bp.statusDokumen}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Viewer Hanya-Lihat Bukti Potong 1721-A1 */}
              {activeBuktiPotong && (
                <div
                  onCopy={(e) => e.preventDefault()}
                  onCut={(e) => e.preventDefault()}
                  onContextMenu={(e) => e.preventDefault()}
                  className="payroll-view-only-protected lg:col-span-2 relative bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#BFDBFE] shadow-[0_16px_40px_-10px_rgba(37,99,235,0.14)] select-none overflow-hidden space-y-5"
                >
                  {renderDynamicWatermark()}

                  <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                        FORMULIR 1721-A1 · VIEWER HANYA-LIHAT
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] mt-1">
                        BUKTI PEMOTONGAN PAJAK PENGHASILAN PASAL 21 — TAHUN {activeBuktiPotong.tahunPajak}
                      </h3>
                      <p className="text-xs text-[#64748B] font-mono">
                        Nomor: {activeBuktiPotong.nomorFormulir} · Masa: {activeBuktiPotong.masaPerolehan}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold self-start">
                      DATA DEMO - nilai fiktif
                    </span>
                  </div>

                  <div className="relative z-20 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F4F7FB] p-4 rounded-2xl border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-[#64748B] block">Identitas Penerima Penghasilan</span>
                      <span className="font-extrabold text-[#0F172A]">
                        {activeBuktiPotong.nama} (NIK: {activeBuktiPotong.nik})
                      </span>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">NPWP / Status PTKP / Jabatan</span>
                      <span className="font-bold text-[#0F172A]">
                        {activeBuktiPotong.npwpMasked} · PTKP ({activeBuktiPotong.statusPtkp}) · {activeBuktiPotong.jabatan}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-20 space-y-2 text-xs">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-[#334155]">1. Jumlah Penghasilan Bruto Setahun</span>
                      <span className="font-extrabold text-[#0F172A] tabular-nums">
                        {renderNominal(activeBuktiPotong.penghasilanBrutoTahunan)}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-[#334155]">
                        2. Pengurangan (Biaya Jabatan &amp; Iuran JHT/JP Pekerja)
                      </span>
                      <span className="font-extrabold text-[#B45309] tabular-nums">
                        {renderNominal(activeBuktiPotong.pengurangJabatanDanBpjs)}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-[#334155]">3. Jumlah Penghasilan Neto</span>
                      <span className="font-extrabold text-[#0F172A] tabular-nums">
                        {renderNominal(activeBuktiPotong.penghasilanNetoTahunan)}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-[#334155]">
                        4. Penghasilan Tidak Kena Pajak (PTKP {activeBuktiPotong.statusPtkp})
                      </span>
                      <span className="font-extrabold text-[#0F172A] tabular-nums">
                        {renderNominal(activeBuktiPotong.ptkpTahunan)}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-[#334155]">5. Penghasilan Kena Pajak (PKP)</span>
                      <span className="font-extrabold text-[#0F172A] tabular-nums">
                        {renderNominal(activeBuktiPotong.pkpTahunan)}
                      </span>
                    </div>
                    <div className="flex justify-between py-2.5 px-3.5 rounded-xl bg-[#EFF6FF] font-extrabold text-[#1D4ED8]">
                      <span>6. PPh Pasal 21 Terutang &amp; Telah Dipotong Perusahaan</span>
                      <span className="tabular-nums">
                        {renderNominal(activeBuktiPotong.pph21TelahDipotong)}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-20 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span>
                      Pemotong Pajak: PT Indoprima Gemilang · Status: {activeBuktiPotong.statusDokumen}
                    </span>
                    <span>
                      Watermark: {activeName} · {activeNik} · {watermarkTime}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          5. PROFIL PERSONEL (DIAMBIL DARI DATA PENGGUNA YANG SUDAH ADA)
         =================================================================== */}
      {selectedMenu === 'profil-personel' && (
        <div className="space-y-6">
          {!profilPersonel ? (
            renderEmptyState()
          ) : (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
                    {profilPersonel.nama.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                      REKAM DATA PERSONEL RESMI
                    </span>
                    <h3 className="text-xl font-extrabold text-[#0F172A] mt-1">
                      {profilPersonel.nama}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      NIK: <strong className="text-[#1D4ED8] font-mono">{profilPersonel.nik}</strong> · Email: {profilPersonel.emailKorporat}
                    </p>
                  </div>
                </div>

                <span className="px-3.5 py-1.5 rounded-full bg-[#ECFDF5] text-[#047857] text-xs font-extrabold self-start sm:self-center">
                  {profilPersonel.statusKepegawaian}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'Nomor Induk Karyawan (NIK)', value: profilPersonel.nik, icon: ShieldCheck },
                  { label: 'Nama Lengkap', value: profilPersonel.nama, icon: UserCheck },
                  { label: 'Jabatan', value: profilPersonel.jabatan, icon: Briefcase },
                  { label: 'Level Jabatan', value: profilPersonel.level, icon: SlidersHorizontal },
                  { label: 'Departemen / Unit Kerja', value: profilPersonel.departemen, icon: Building2 },
                  { label: 'Plant / Lokasi Kerja', value: profilPersonel.plant, icon: MapPin },
                  { label: 'Tanggal Masuk', value: profilPersonel.tanggalMasuk, icon: Calendar },
                  { label: 'Status Kepegawaian', value: profilPersonel.statusKepegawaian, icon: CheckCircle2 },
                  { label: 'Atasan Langsung', value: profilPersonel.atasanLangsung, icon: UserCheck },
                ].map((field) => {
                  const FieldIcon = field.icon;
                  return (
                    <div
                      key={field.label}
                      className="p-4 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#64748B]">
                        <FieldIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        <span>{field.label}</span>
                      </div>
                      <div className="text-sm font-extrabold text-[#0F172A] [overflow-wrap:anywhere]">
                        {field.value}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          6. RIWAYAT JABATAN (LINIMASA MUTASI DAN PROMOSI MILIK NIK SESI)
         =================================================================== */}
      {selectedMenu === 'riwayat-jabatan' && (
        <div className="space-y-6">
          {riwayatJabatanList.length === 0 ? (
            renderEmptyState()
          ) : (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-6">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                  Linimasa Riwayat Jabatan, Mutasi &amp; Promosi ({activeName} · {activeNik})
                </h3>
                <p className="text-xs text-[#64748B]">
                  Rekam jejak karier resmi berdasarkan Surat Keputusan (SK) HR/IRGA PT Indoprima Gemilang
                </p>
              </div>

              <div className="relative pl-6 border-l-2 border-[#BFDBFE] space-y-6">
                {riwayatJabatanList.map((item, index) => (
                  <div key={item.id} className="relative">
                    <div
                      className={`w-4 h-4 rounded-full absolute -left-[33px] top-1.5 border-2 border-white ${
                        index === 0 ? 'bg-[#2563EB] ring-4 ring-[#DBEAFE]' : 'bg-[#64748B]'
                      }`}
                    />
                    <div className="p-5 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                            {item.jenisPerubahan}
                          </span>
                          <span className="text-xs font-mono font-bold text-[#64748B]">
                            {item.nomorSk}
                          </span>
                        </div>
                        <span className="text-xs font-extrabold text-[#0F172A] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          Efektif: {item.tanggalEfektif}
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-extrabold text-[#0F172A]">
                        {item.jabatan} · <span className="text-[#1D4ED8]">{item.level}</span>
                      </h4>
                      <div className="text-xs font-semibold text-[#334155]">
                        Unit Kerja: {item.departemen} · Lokasi: {item.plant}
                      </div>
                      <p className="text-xs text-[#64748B]">{item.catatan}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          7. DOKUMEN PERSONEL (DAFTAR SK & SURAT MILIK NIK SESI + VIEWER HANYA-LIHAT)
         =================================================================== */}
      {selectedMenu === 'dokumen-personel' && (
        <div className="space-y-6">
          {dokumenPersonelList.length === 0 ? (
            renderEmptyState()
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Daftar Dokumen Kepegawaian */}
              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-3">
                <h3 className="text-sm font-extrabold text-[#0F172A] uppercase tracking-wider">
                  Arsip Dokumen Personel ({activeNik})
                </h3>
                <div className="space-y-2.5">
                  {dokumenPersonelList.map((dok) => {
                    const isSelected = activeDokumenPersonel?.id === dok.id;
                    return (
                      <button
                        key={dok.id}
                        type="button"
                        onClick={() => setActiveDokumenPersonel(dok)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#EFF6FF] border-[#2563EB] shadow-xs'
                            : 'bg-[#F4F7FB] border-slate-200/80 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-[#1D4ED8]">
                            {dok.jenisDokumen}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-[10px] font-bold">
                            {dok.statusBerlaku}
                          </span>
                        </div>
                        <div className="text-xs font-extrabold text-[#0F172A] mt-1 line-clamp-2">
                          {dok.judulDokumen}
                        </div>
                        <div className="text-[11px] text-[#64748B] font-mono mt-1">
                          {dok.nomorDokumen} · {dok.tanggalTerbit}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Viewer Hanya-Lihat Dokumen Personel */}
              {activeDokumenPersonel && (
                <div
                  onCopy={(e) => e.preventDefault()}
                  onCut={(e) => e.preventDefault()}
                  onContextMenu={(e) => e.preventDefault()}
                  className="payroll-view-only-protected lg:col-span-2 relative bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#BFDBFE] shadow-[0_16px_40px_-10px_rgba(37,99,235,0.14)] select-none overflow-hidden space-y-5"
                >
                  {renderDynamicWatermark()}

                  <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                        {activeDokumenPersonel.jenisDokumen.toUpperCase()} · HANYA LIHAT
                      </span>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] mt-1">
                        {activeDokumenPersonel.judulDokumen}
                      </h3>
                      <p className="text-xs text-[#64748B] font-mono">
                        Nomor Dokumen: {activeDokumenPersonel.nomorDokumen} · Tanggal Terbit: {activeDokumenPersonel.tanggalTerbit}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#ECFDF5] text-[#047857] text-xs font-extrabold self-start">
                      {activeDokumenPersonel.statusBerlaku}
                    </span>
                  </div>

                  <div className="relative z-20 p-5 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 space-y-3 text-xs sm:text-sm text-[#334155] leading-relaxed">
                    <div className="font-extrabold text-[#0F172A]">
                      KUTIPAN ISI RESMI DOKUMEN KEPEGAWAIAN:
                    </div>
                    <p>{activeDokumenPersonel.ringkasanIsi}</p>
                    <div className="pt-3 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[#64748B] block">Pemilik Dokumen (Sesi Aktif)</span>
                        <span className="font-extrabold text-[#0F172A]">
                          {activeDokumenPersonel.namaKaryawan} ({activeDokumenPersonel.nik})
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Pejabat Penandatangan</span>
                        <span className="font-bold text-[#0F172A]">
                          {activeDokumenPersonel.pejabatPenandatangan}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span>
                      Dokumen kepegawaian hanya dapat dilihat di layar (tanpa tombol unduh/cetak).
                    </span>
                    <span>
                      Watermark: {activeName} · {activeNik} · {watermarkTime}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          8. PENGAJUAN PERUBAHAN DATA (FORMULIR & DAFTAR PENGAJUAN MILIK NIK SESI)
         =================================================================== */}
      {selectedMenu === 'pengajuan-perubahan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulir Pengajuan Perubahan Data */}
          <form
            onSubmit={handleSubmitPengajuan}
            className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-4"
          >
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                EMPLOYEE SELF-SERVICE
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] mt-1">
                Formulir Pengajuan Perubahan Data Personel
              </h3>
              <p className="text-xs text-[#64748B]">
                Pengajuan atas nama <strong>{activeName}</strong> ({activeNik})
              </p>
            </div>

            {pengajuanFeedback && (
              <div className="p-3.5 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#047857]">
                {pengajuanFeedback}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#0F172A] block">
                Jenis Data yang Diubah
              </label>
              <select
                value={jenisDataInput}
                onChange={(e) => setJenisDataInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F4F7FB] text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="Alamat Domisili">Alamat Domisili</option>
                <option value="Status Pernikahan & Tanggungan (PTKP)">
                  Status Pernikahan &amp; Tanggungan (PTKP)
                </option>
                <option value="Nomor Rekening Payroll">Nomor Rekening Payroll</option>
                <option value="Kontak Darurat & Nomor Telepon">
                  Kontak Darurat &amp; Nomor Telepon
                </option>
                <option value="Data Pendidikan & Sertifikasi">
                  Data Pendidikan &amp; Sertifikasi
                </option>
                <option value="NPWP / Identitas Perpajakan">
                  NPWP / Identitas Perpajakan
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#0F172A] block">
                Nilai Baru
              </label>
              <input
                type="text"
                required
                value={nilaiBaruInput}
                onChange={(e) => setNilaiBaruInput(e.target.value)}
                placeholder="Masukkan data/nilai baru yang diajukan..."
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F4F7FB] focus:bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#0F172A] block">
                Alasan Perubahan
              </label>
              <textarea
                rows={3}
                required
                value={alasanInput}
                onChange={(e) => setAlasanInput(e.target.value)}
                placeholder="Jelaskan alasan pembaruan data personel..."
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F4F7FB] focus:bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Lampiran Pendukung (Opsional)</span>
              </label>
              <input
                type="text"
                value={lampiranInput}
                onChange={(e) => setLampiranInput(e.target.value)}
                placeholder="Contoh: KK_Terbaru_2026.pdf / Sertifikat.pdf (Opsional)"
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F4F7FB] focus:bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:opacity-95 text-white text-xs font-extrabold shadow-[0_8px_18px_-4px_rgba(37,99,235,0.4)] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Kirim Pengajuan Perubahan Data</span>
            </button>
          </form>

          {/* Daftar Riwayat Pengajuan Milik Pengguna Beserta Status (diajukan, diproses, selesai) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                  Daftar Pengajuan Perubahan Data Saya ({activeNik})
                </h3>
                <p className="text-xs text-[#64748B]">
                  Menampilkan pengajuan milik NIK sesi aktif beserta status verifikasi IRGA
                </p>
              </div>
            </div>

            {pengajuanList.length === 0 ? (
              renderEmptyState()
            ) : (
              <div className="space-y-3">
                {pengajuanList.map((req) => {
                  const badgeStyle =
                    req.status === 'selesai'
                      ? 'bg-[#ECFDF5] text-[#047857]'
                      : req.status === 'diproses'
                      ? 'bg-[#FFFBEB] text-[#B45309]'
                      : 'bg-[#EFF6FF] text-[#1D4ED8]';

                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#1D4ED8]">
                            {req.id}
                          </span>
                          <span className="text-xs font-extrabold text-[#0F172A]">
                            {req.jenisData}
                          </span>
                        </div>
                        <span
                          className={`px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${badgeStyle}`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="text-xs text-[#0F172A]">
                        <span className="text-[#64748B]">Nilai Baru: </span>
                        <strong>{req.nilaiBaru}</strong>
                      </div>
                      <div className="text-xs text-[#334155]">
                        <span className="text-[#64748B]">Alasan: </span>
                        {req.alasan}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                        <span>Tanggal Pengajuan: {req.tanggalPengajuan}</span>
                        {req.lampiranOpsional && (
                          <span className="font-mono text-[#1D4ED8]">
                            Lampiran: {req.lampiranOpsional}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
