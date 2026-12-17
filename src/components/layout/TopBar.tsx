import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Bell,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Clock,
  Car,
  Menu,
  ArrowLeft,
  X,
  Compass,
} from 'lucide-react';
import {
  UserRole,
  UserProfile,
  NotificationItem,
  ROLE_LABELS,
} from '../../types';
import { SimulationSpeed } from '../../hooks/useNow';
import { canAccessIrgaSubDivision, isIMoveMenuAllowedForRole } from '../../utils/rbac';

interface TopBarProps {
  currentMenu?: string;
  onSelectMenu?: (menu: string) => void;
  currentRole: UserRole;
  loggedInRole?: UserRole;
  userProfile: UserProfile;
  onChangeRole: (role: UserRole) => void;
  onOpenCreateOrder: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  notifications: NotificationItem[];
  onSelectNotification: (notif: NotificationItem) => void;
  onMarkAllNotificationsRead: () => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  wibFullLabel?: string;
  lastEvaluatedTimeStr?: string;
  simSpeed?: SimulationSpeed;
  onChangeSimSpeed?: (speed: SimulationSpeed) => void;
  isSimulated?: boolean;
  isOutsideOperationalHours?: boolean;
  onJumpToMorningWib?: () => void;
  onResetToRealTime?: () => void;
  onNavigateMyIpg?: () => void;
  onNavigateIrga?: () => void;
  onOpenMobileMenu?: () => void;
}

const IMOVE_QUICK_MENUS: {
  id: string;
  label: string;
  group: string;
  desc: string;
  allowedRoles: UserRole[];
}[] = [
  {
    id: 'Dashboard',
    label: 'Dashboard & Ringkasan Armada',
    group: 'UTAMA',
    desc: 'KPI utilisasi armada, status perjalanan aktif, dan ringkasan eksekutif',
    allowedRoles: ['TOP_MANAGEMENT', 'MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Buat Order Baru',
    label: 'Buat Order Baru (Pemesanan Kendaraan)',
    group: 'UTAMA',
    desc: 'Formulir pengajuan kendaraan operasional dinas dan jadwal keberangkatan',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA', 'PEMESAN', 'IR_LEGAL_STAFF'],
  },
  {
    id: 'Order Masuk',
    label: 'Order Masuk / Order Saya / Tugas Saya',
    group: 'UTAMA',
    desc: 'Daftar order kendaraan, approval berjenjang, dan SPJ perjalanan',
    allowedRoles: [
      'MANAJERIAL_IRGA_UP',
      'ADMIN_GA',
      'STAF_GA',
      'DRIVER',
      'PEMESAN',
      'IR_LEGAL_STAFF',
    ],
  },
  {
    id: 'Smart Assignment',
    label: 'Smart Assignment (Rekomendasi Armada & Driver)',
    group: 'OPERASIONAL',
    desc: 'Penugasan cerdas kendaraan dan pengemudi berdasarkan kapasitas & rute',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Peta Jadwal Per Jam',
    label: 'Peta Jadwal Per Jam (Timeline Armada)',
    group: 'OPERASIONAL',
    desc: 'Visualisasi timeline jadwal keberangkatan seluruh unit kendaraan per jam',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Cek Kesediaan',
    label: 'Cek Kesediaan Armada & Driver',
    group: 'OPERASIONAL',
    desc: 'Pemeriksaan ketersediaan unit kendaraan dan driver pada tanggal/jam tertentu',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Multi-Trip & Rute',
    label: 'Multi-Trip & Optimasi Rute',
    group: 'OPERASIONAL',
    desc: 'Penggabungan tujuan searah dan efisiensi rute perjalanan dinas',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Live Tracking',
    label: 'Live Tracking GPS Armada',
    group: 'OPERASIONAL',
    desc: 'Pemantauan posisi kendaraan secara langsung di peta operasional',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Tugas Tak Terduga',
    label: 'Tugas Tak Terduga (Ad-Hoc / Darurat)',
    group: 'OPERASIONAL',
    desc: 'Penanganan kebutuhan armada mendadak di luar jadwal reguler',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Data Kendaraan',
    label: 'Data Kendaraan (Inventaris Armada)',
    group: 'ARMADA & PEMELIHARAAN',
    desc: 'Daftar unit kendaraan, spesifikasi, kapasitas, pajak/STNK, dan status',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Data Driver',
    label: 'Data Driver (Personel Pengemudi)',
    group: 'ARMADA & PEMELIHARAAN',
    desc: 'Data personel driver, SIM, jam terbang, dan status kesiapan',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Checksheet Kendaraan',
    label: 'Checksheet Kendaraan (Inspeksi Harian P2H)',
    group: 'ARMADA & PEMELIHARAAN',
    desc: 'Pemeriksaan kelaikan kendaraan sebelum keberangkatan (OK / NG)',
    allowedRoles: ['ADMIN_GA', 'STAF_GA', 'DRIVER'],
  },
  {
    id: 'Defect Ticket',
    label: 'Defect Ticket (Laporan Kerusakan)',
    group: 'ARMADA & PEMELIHARAAN',
    desc: 'Tiket temuan kerusakan kendaraan dan tindak lanjut perbaikan',
    allowedRoles: ['ADMIN_GA', 'STAF_GA', 'DRIVER'],
  },
  {
    id: 'Pengingat Preventif',
    label: 'Pengingat Preventif & Servis Berkala',
    group: 'ARMADA & PEMELIHARAAN',
    desc: 'Jadwal servis berkala, ganti oli, ban, dan perpanjangan STNK/KIR',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Work Order & Service',
    label: 'Work Order & Service Bengkel',
    group: 'ARMADA & PEMELIHARAAN',
    desc: 'Surat perintah kerja perawatan dan riwayat servis bengkel rekanan',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Laporan & Analitik',
    label: 'Laporan & Analitik Operasional',
    group: 'ANALISIS & LAPORAN',
    desc: 'Analitik utilisasi armada, ketepatan waktu, dan efisiensi biaya',
    allowedRoles: ['TOP_MANAGEMENT', 'MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Kepuasan & Keluhan',
    label: 'Kepuasan & Keluhan Penumpang',
    group: 'ANALISIS & LAPORAN',
    desc: 'Evaluasi rating layanan driver dan umpan balik penumpang',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
  },
  {
    id: 'Master Data',
    label: 'Master Data I-MOVE',
    group: 'PENGATURAN SISTEM',
    desc: 'Konfigurasi referensi lokasi, kategori kendaraan, dan standar layanan',
    allowedRoles: ['ADMIN_GA'],
  },
  {
    id: 'Role & Hak Akses',
    label: 'Role & Hak Akses (RBAC Matrix)',
    group: 'PENGATURAN SISTEM',
    desc: 'Matriks otorisasi peran pengguna di dalam modul I-MOVE',
    allowedRoles: ['ADMIN_GA'],
  },
  {
    id: 'Aturan Sistem',
    label: 'Aturan Sistem & SLA Operasional',
    group: 'PENGATURAN SISTEM',
    desc: 'Pengaturan parameter SLA persetujuan dan aturan penjadwalan',
    allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA'],
  },
  {
    id: 'Audit Log',
    label: 'Audit Log & Jejak Aktivitas',
    group: 'PENGATURAN SISTEM',
    desc: 'Rekam jejak seluruh perubahan data, approval, dan penugasan',
    allowedRoles: ['ADMIN_GA', 'STAF_GA'],
  },
];

export const TopBar: React.FC<TopBarProps> = ({
  currentMenu = 'Dashboard',
  onSelectMenu,
  currentRole,
  userProfile,
  onOpenCreateOrder,
  searchQuery,
  onSearchChange,
  notifications,
  onSelectNotification,
  onMarkAllNotificationsRead,
  selectedDate,
  onChangeDate,
  wibFullLabel,
  lastEvaluatedTimeStr,
  simSpeed = 1,
  isSimulated = false,
  onNavigateMyIpg,
  onNavigateIrga,
  onOpenMobileMenu,
}) => {
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [modalQuery, setModalQuery] = useState('');

  const notifRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifMenu(false);
      }
      if (dateRef.current && !dateRef.current.contains(event.target as Node)) {
        setShowDateMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsQuickSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const canCreateOrder = isIMoveMenuAllowedForRole('Buat Order Baru', currentRole);
  const canAccessGaOpSubDivision = canAccessIrgaSubDivision(currentRole, 'GA OPERATIONAL');

  const permittedMenus = useMemo(
    () =>
      IMOVE_QUICK_MENUS.filter(
        (m) =>
          m.allowedRoles.includes(currentRole) &&
          isIMoveMenuAllowedForRole(m.id, currentRole)
      ),
    [currentRole]
  );

  const filteredQuickMenus = useMemo(() => {
    const q = modalQuery.trim().toLowerCase();
    if (!q) return permittedMenus;
    return permittedMenus.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q) ||
        m.desc.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
    );
  }, [permittedMenus, modalQuery]);

  const userInitial = userProfile.name
    .replace(/^(Ir\.|Drs\.|H\.)\s*/i, '')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <>
      <header className="min-h-16 h-auto py-2.5 bg-lpro-surface border-b border-lpro-border px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0 z-[var(--z-header)]">
        {/* Left: Mobile Menu Toggle + Active Menu Title & Breadcrumb Subtitle (Identik dengan IR LEGAL) */}
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-lg text-lpro-body hover:bg-lpro-bg border border-lpro-border cursor-pointer"
              title="Buka Menu Navigasi I-MOVE"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-semibold text-lpro-title lpro-heading truncate">
                {currentMenu}
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-lpro-primary-tint text-lpro-primary">
                I-MOVE · GA OP
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-lpro-muted truncate">
              {onNavigateMyIpg && (
                <button
                  type="button"
                  onClick={onNavigateMyIpg}
                  className="hover:text-lpro-primary transition-colors cursor-pointer"
                >
                  MY IPG
                </button>
              )}
              {canAccessGaOpSubDivision && onNavigateIrga && (
                <>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={onNavigateIrga}
                    className="hover:text-lpro-primary transition-colors cursor-pointer truncate"
                  >
                    Divisi IRGA — Sub-Divisi GA Operational
                  </button>
                </>
              )}
              <span>/</span>
              <span className="text-lpro-body font-medium truncate">{currentMenu}</span>
            </div>
          </div>
        </div>

        {/* Right: Quick Search (Ctrl+K) + Quick Filter + LIVE Clock Pill + Notif Bell + User Identity Pill (Identik dengan IR LEGAL) */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          {/* Quick Search Button (Ctrl+K) — Identik dengan IR LEGAL */}
          <button
            type="button"
            onClick={() => {
              setModalQuery(searchQuery);
              setIsQuickSearchOpen(true);
            }}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lpro-bg hover:bg-lpro-primary-tint border border-lpro-border text-xs text-lpro-muted hover:text-lpro-title transition-colors cursor-pointer"
            title="Cari cepat menu I-MOVE, order, nopol, atau driver (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 text-lpro-primary" />
            <span className="hidden md:inline">
              {searchQuery ? `Filter: "${searchQuery}"` : 'Cari menu / armada...'}
            </span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-lpro-surface border border-lpro-border rounded-full text-lpro-muted">
              Ctrl+K
            </kbd>
          </button>

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="px-2.5 py-1 rounded-full bg-lpro-primary-tint text-lpro-primary text-[11px] font-semibold hover:opacity-85 cursor-pointer flex items-center gap-1"
              title="Reset filter pencarian"
            >
              <span>Reset Filter</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {/* Jam & Tanggal Realtime (WIB) Pill — Identik dengan IR LEGAL */}
          <div className="relative" ref={dateRef}>
            <button
              type="button"
              onClick={() => setShowDateMenu((prev) => !prev)}
              className="hidden xl:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-lpro-bg border border-lpro-border text-xs font-mono font-bold text-lpro-primary tabular-nums cursor-pointer hover:border-lpro-primary/40 transition-colors"
              title={`Zona Waktu WIB · Terakhir diperbarui ${lastEvaluatedTimeStr || '09:00:00'}`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
              <Clock className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
              <span>{wibFullLabel || selectedDate}</span>
              {(simSpeed > 1 || isSimulated) && (
                <span className="px-1.5 py-0.2 rounded bg-lpro-primary-tint text-lpro-primary text-[9px] font-bold">
                  {simSpeed}x
                </span>
              )}
              <ChevronDown className="w-3 h-3 text-lpro-muted shrink-0" />
            </button>

            {showDateMenu && (
              <div className="absolute top-full right-0 mt-2 w-72 rounded-xl bg-lpro-surface shadow-lpro-modal border border-lpro-border p-3 z-[var(--z-dropdown)] space-y-2">
                <div className="flex items-center justify-between border-b border-lpro-border pb-2">
                  <div>
                    <div className="text-xs font-semibold text-lpro-title">
                      Jam &amp; Horizon Jadwal (WIB)
                    </div>
                    <div className="text-[11px] text-lpro-muted">
                      Update: {lastEvaluatedTimeStr || '09:00:00'} WIB
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary text-[10px] font-bold">
                    LIVE
                  </span>
                </div>
                <div className="space-y-1">
                  {[
                    `Hari Ini (${wibFullLabel ? wibFullLabel.split('·')[0].trim() : 'WIB'})`,
                    'Besok (H+1)',
                    'Semua Jadwal Pekan Ini',
                  ].map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        onChangeDate(item);
                        setShowDateMenu(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg transition-colors flex items-center justify-between cursor-pointer ${
                        selectedDate === item
                          ? 'bg-lpro-primary-tint text-lpro-primary font-semibold'
                          : 'text-lpro-body hover:bg-lpro-bg'
                      }`}
                    >
                      <span className="truncate">{item}</span>
                      {selectedDate === item && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Button: "+ Buat Order" */}
          {canCreateOrder && (
            <button
              type="button"
              onClick={onOpenCreateOrder}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white hover:opacity-95 text-xs font-semibold transition-opacity shadow-[0_6px_16px_-4px_rgba(29,78,216,0.4)] shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Buat Order</span>
            </button>
          )}

          {/* Notification Bell Button — Identik dengan IR LEGAL */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifMenu((prev) => !prev)}
              className="relative w-9 h-9 rounded-full border border-lpro-border bg-lpro-surface hover:bg-lpro-primary-tint flex items-center justify-center text-lpro-body transition-colors cursor-pointer"
              title="Notifikasi Sistem I-MOVE"
            >
              <Bell className="w-4 h-4 text-lpro-primary" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-lpro-danger text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifMenu && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-lpro-surface border border-lpro-border rounded-xl shadow-lpro-modal z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-lpro-border flex items-center justify-between bg-lpro-bg">
                  <div>
                    <span className="text-xs font-semibold text-lpro-title lpro-heading block">
                      Notifikasi &amp; Alert Armada
                    </span>
                    <span className="text-[11px] text-lpro-muted">
                      {unreadCount} belum dibaca
                    </span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="text-xs font-semibold text-lpro-primary hover:underline cursor-pointer"
                    >
                      Tandai semua dibaca
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto scrollbar-thin divide-y divide-lpro-border">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        onSelectNotification(n);
                        setShowNotifMenu(false);
                      }}
                      className={`p-3 hover:bg-lpro-bg transition-colors cursor-pointer ${
                        n.unread ? 'bg-lpro-primary-tint/35' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 shrink-0">
                          {n.type === 'defect' ? (
                            <AlertCircle className="w-4 h-4 text-lpro-danger" />
                          ) : n.type === 'preventive' ? (
                            <Car className="w-4 h-4 text-lpro-info" />
                          ) : (
                            <Clock className="w-4 h-4 text-lpro-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-lpro-title truncate">
                              {n.title}
                            </p>
                            <span className="text-[10px] font-mono text-lpro-muted shrink-0">
                              {n.time}
                            </span>
                          </div>
                          <p className="text-xs text-lpro-body mt-1 line-clamp-2">
                            {n.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Identitas Sesi Aktif MY IPG — Identik dengan IR LEGAL (LProView) */}
          <div className="flex items-center gap-2.5 bg-lpro-surface border border-lpro-border rounded-full pl-1.5 pr-2.5 py-1 shadow-2xs">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#1E40AF] to-[#2563EB] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <div className="text-left leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-lpro-title truncate max-w-[140px]">
                  {userProfile.name}
                </span>
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-lpro-primary-tint text-lpro-primary">
                  {ROLE_LABELS[currentRole]}
                </span>
              </div>
              <div className="text-[10px] text-lpro-muted truncate max-w-[200px]">
                {userProfile.roleTitle || userProfile.department} · NIK {userProfile.nik}
              </div>
            </div>
            {(onNavigateIrga || onNavigateMyIpg) && (
              <button
                type="button"
                onClick={canAccessGaOpSubDivision ? onNavigateIrga : onNavigateMyIpg}
                className="ml-1 px-2.5 py-1 rounded-full bg-lpro-bg hover:bg-lpro-primary-tint text-lpro-primary border border-lpro-border text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                title="Kembali ke Portal MY IPG / Sub-Divisi IRGA"
              >
                <ArrowLeft className="w-3 h-3" />
                <span className="hidden md:inline">Portal MY IPG</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* =====================================================================
          MODAL PENCARIAN CEPAT & NAVIGASI I-MOVE (Ctrl+K) — Identik dengan IR LEGAL
         ===================================================================== */}
      {isQuickSearchOpen && (
        <div className="fixed inset-0 z-[var(--z-modal)] bg-lpro-title/50 backdrop-blur-xs flex items-start justify-center p-4 pt-16">
          <div className="bg-lpro-surface border border-lpro-border rounded-2xl shadow-lpro-modal max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-4 py-3 border-b border-lpro-border flex items-center justify-between bg-lpro-bg">
              <div className="flex items-center gap-2 text-xs font-semibold text-lpro-title">
                <Compass className="w-4 h-4 text-lpro-primary" />
                <span>Navigasi Cepat &amp; Pencarian I-MOVE (Ctrl+K)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickSearchOpen(false)}
                className="p-1 rounded-lg text-lpro-muted hover:text-lpro-title cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-lpro-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={modalQuery}
                  onChange={(e) => {
                    setModalQuery(e.target.value);
                    onSearchChange(e.target.value);
                  }}
                  placeholder="Ketik nama menu I-MOVE, nomor order, nopol armada, atau nama driver..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-lpro-border bg-lpro-bg focus:bg-lpro-surface text-xs font-medium text-lpro-title focus:outline-none focus:border-lpro-primary"
                />
              </div>

              <div className="max-h-72 overflow-y-auto scrollbar-thin divide-y divide-lpro-border">
                <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-lpro-muted">
                  Lompat ke Menu I-MOVE ({filteredQuickMenus.length} Menu Tersedia)
                </div>
                {filteredQuickMenus.map((item) => {
                  const isCurrent = currentMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectMenu?.(item.id);
                        setIsQuickSearchOpen(false);
                      }}
                      className={`w-full text-left py-2.5 px-3 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isCurrent ? 'bg-lpro-primary-tint/50' : 'hover:bg-lpro-bg'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-lpro-title truncate">
                            {item.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-lpro-bg border border-lpro-border text-lpro-muted">
                            {item.group}
                          </span>
                        </div>
                        <p className="text-[11px] text-lpro-muted truncate mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-lpro-primary-tint text-lpro-primary text-[10px] font-bold shrink-0">
                        {isCurrent ? 'Aktif' : 'Buka'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-lpro-border flex items-center justify-between text-[11px] text-lpro-muted">
                <span>
                  Kata kunci juga memfilter tabel order, armada, &amp; driver secara langsung.
                </span>
                <span className="font-mono">ESC untuk tutup</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
