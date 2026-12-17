import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  LayoutDashboard,
  FolderKanban,
  CalendarClock,
  ShieldAlert,
  FileSpreadsheet,
  FileSignature,
  BarChart3,
  Settings,
  FileCheck2,
  History,
  Menu,
  X,
  ArrowLeft,
  Clock,
  Search,
  Plus,
  Pencil,
  Check,
  FileText,
  Filter,
  Bell,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Eye,
  Lock,
  ShieldCheck,
  UserCheck,
  Printer,
  Archive,
  RotateCcw,
  LogOut,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { UserRole, UserProfile } from '../types';
import {
  DokumenLegal,
  SanitizedDokumenLegal,
  KategoriDokumenLegal,
  JenisMasaBerlaku,
  TingkatDampak,
  StatusDokumenLegal,
  LProRole,
  LevelJabatan,
  LPRO_ROLE_LIST,
  LProPermissionKey,
  PERMISSIONS,
  ROLE_ALLOWED_ACTIONS,
  hasLProPermission,
  hasLProAction,
  LProMenuId,
  TahapAlarm,
  HasilTahapAlarm,
  JenisKontrakKaryawan,
  StatusKontrakKaryawan,
  DemoEmployeeUser,
  KontrakKaryawan,
  AuditLogEntry,
  AmbangTahapAlarm,
  StatusPelaporanBerkala,
  KewajibanPelaporanBerkalaItem,
  getInitialMenuForRole,
} from '../types/lpro';
import {
  INITIAL_CATEGORY_NAMES,
  INITIAL_DOKUMEN_LEGAL_SEED,
  hitungTahapAlarm,
  hitungStatusDokumenOtomatis,
  DEMO_EMPLOYEE_USERS,
  INITIAL_KONTRAK_KARYAWAN_SEED,
  getKontrakUntukPengguna,
  hitungSisaMasaKontrak,
  DEFAULT_AMBANG_TAHAP_ALARM,
  INITIAL_KEWAJIBAN_PELAPORAN_BERKALA_SEED,
  extractIsoDate,
  formatTanggalIndo,
  IS_DEMO_SEED_ACTIVE,
  DEMO_SEED_REFERENCE_DATE,
} from '../data/lproSeed';
import {
  LProPermitModal,
  PermitModalMode,
} from '../components/LProPermitModal';
import {
  SessionContext,
  SessionProvider,
  useSession,
} from '../context/SessionContext';
import { useRealtimeClock } from '../hooks/useNow';
import {
  CONFIG_MODUL_ASET,
  CONFIG_MODUL_IR_EKSTERNAL,
  CONFIG_MODUL_IR_INTERNAL,
  CONFIG_MODUL_PERIZINAN,
  CONFIG_MODUL_PERJANJIAN,
  DashboardAnalisaTerpadu,
  dokumenStore,
  ENTITAS_PERJANJIAN_SUBMENU,
  hitungLencanaEntitasPerjanjian,
  hitungLencanaIndustrialRelation,
  hitungLencanaLokasiAset,
  hitungLencanaPelaporanPerusahaan,
  ModulDokumen,
  PelaporanPerusahaanView,
  SUBMENU_INDUSTRIAL_RELATION,
  SubMenuIndustrialRelationId,
  SUBMENU_PELAPORAN_PERUSAHAAN,
  SubMenuPelaporanPerusahaanId,
  useDokumenStore,
  useLokasiStore,
  usePelaporanPerusahaanStore,
} from '../modules/lpro';

interface LProViewProps {
  currentRole?: UserRole;
  userProfile?: UserProfile;
  wibDateStr?: string;
  onBackToIrga?: () => void;
  initialMenu?: LProMenuId;
}

type LProSidebarGroup =
  | 'Analisa'
  | 'Operasional'
  | 'Administrasi'
  | 'Kontrak';

interface LProMenuItem {
  id: LProMenuId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permissionKey: LProPermissionKey;
  sidebarGroup: LProSidebarGroup;
  isDomainMenu: boolean;
}

interface LProAlarmNotification {
  id: string;
  docKey: string;
  doc: DokumenLegal;
  alarm: HasilTahapAlarm;
  jenisNotifikasi: 'TAHAP_TENGGAT' | 'PERPANJANGAN_BELUM_DIMULAI' | 'PERIZINAN_UPDATE';
  judul: string;
  pesan: string;
  penerimaRoles: LProRole[];
}

const KATEGORI_LIST: KategoriDokumenLegal[] = ['A', 'B', 'C', 'D', 'E', 'F'];

const STATUS_LABELS: Record<StatusDokumenLegal, string> = {
  aktif: 'Aktif',
  akan_berakhir: 'Akan Berakhir',
  dalam_proses_perpanjangan: 'Dalam Proses Perpanjangan',
  kedaluwarsa: 'Kedaluwarsa',
  tidak_berlaku: 'Tidak Berlaku',
};

const STATUS_BADGE_STYLES: Record<StatusDokumenLegal, string> = {
  aktif: 'bg-lpro-success-tint text-lpro-success rounded-full font-bold',
  akan_berakhir: 'bg-lpro-warning-tint text-lpro-warning rounded-full font-bold',
  dalam_proses_perpanjangan: 'bg-lpro-primary-tint text-lpro-primary rounded-full font-bold',
  kedaluwarsa: 'bg-lpro-danger-tint text-lpro-danger rounded-full font-bold',
  tidak_berlaku: 'bg-lpro-bg text-lpro-muted rounded-full font-bold',
};

const TAHAP_ALARM_LIST: TahapAlarm[] = [
  'Info',
  'Waspada',
  'Siaga',
  'Kritis',
  'Darurat',
  'Kedaluwarsa',
];

const TAHAP_ALARM_THRESHOLD_LABELS: Record<TahapAlarm, string> = {
  Info: 'Info (H-180)',
  Waspada: 'Waspada (H-90)',
  Siaga: 'Siaga (H-60)',
  Kritis: 'Kritis (H-30)',
  Darurat: 'Darurat (H-7)',
  Kedaluwarsa: 'Kedaluwarsa (H+0 ke atas)',
};

const TAHAP_ALARM_BADGE_STYLES: Record<TahapAlarm, string> = {
  Info: 'bg-lpro-alarm-info-tint text-lpro-alarm-info rounded-full font-bold',
  Waspada: 'bg-lpro-alarm-waspada-tint text-lpro-alarm-waspada rounded-full font-bold',
  Siaga: 'bg-lpro-alarm-siaga-tint text-lpro-alarm-siaga rounded-full font-bold',
  Kritis: 'bg-lpro-alarm-kritis-tint text-lpro-alarm-kritis rounded-full font-bold',
  Darurat: 'bg-lpro-alarm-darurat-tint text-lpro-alarm-darurat rounded-full font-bold',
  Kedaluwarsa: 'bg-lpro-alarm-kedaluwarsa-tint text-lpro-alarm-kedaluwarsa rounded-full font-bold',
};

const TAHAP_ALARM_CALENDAR_CELL_STYLES: Record<TahapAlarm, string> = {
  Info: 'bg-lpro-alarm-info-tint border-lpro-border text-lpro-alarm-info',
  Waspada: 'bg-lpro-alarm-waspada-tint border-lpro-border text-lpro-alarm-waspada',
  Siaga: 'bg-lpro-alarm-siaga-tint border-lpro-border text-lpro-alarm-siaga',
  Kritis: 'bg-lpro-alarm-kritis-tint border-lpro-border text-lpro-alarm-kritis',
  Darurat: 'bg-lpro-alarm-darurat-tint border-lpro-border text-lpro-alarm-darurat',
  Kedaluwarsa: 'bg-lpro-alarm-kedaluwarsa-tint border-lpro-border text-lpro-alarm-kedaluwarsa',
};

const TAHAP_ALARM_PILL_SOLID_STYLES: Record<TahapAlarm, string> = {
  Info: 'bg-lpro-alarm-info text-white',
  Waspada: 'bg-lpro-alarm-waspada text-white',
  Siaga: 'bg-lpro-alarm-siaga text-white',
  Kritis: 'bg-lpro-alarm-kritis text-white',
  Darurat: 'bg-lpro-alarm-darurat text-white',
  Kedaluwarsa: 'bg-lpro-alarm-kedaluwarsa text-white',
};

const TAHAP_ALARM_PRIORITY: Record<TahapAlarm, number> = {
  Kedaluwarsa: 6,
  Darurat: 5,
  Kritis: 4,
  Siaga: 3,
  Waspada: 2,
  Info: 1,
};

const NAMA_BULAN_ID = [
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

const DAMPAK_LABELS: Record<TingkatDampak, string> = {
  kritis: 'Kritis',
  tinggi: 'Tinggi',
  sedang: 'Sedang',
  rendah: 'Rendah',
};

const DAMPAK_TEXT_STYLES: Record<TingkatDampak, string> = {
  kritis: 'text-lpro-danger font-bold',
  tinggi: 'text-lpro-warning font-bold',
  sedang: 'text-lpro-primary font-semibold',
  rendah: 'text-lpro-muted font-medium',
};

const KONTRAK_STATUS_LABELS: Record<StatusKontrakKaryawan, string> = {
  Aktif: 'Aktif',
  'Akan Berakhir': 'Akan Berakhir',
  'Dalam Proses Perpanjangan': 'Dalam Proses Perpanjangan',
  Berakhir: 'Berakhir',
};

const KONTRAK_STATUS_BADGE_STYLES: Record<StatusKontrakKaryawan, string> = {
  Aktif: 'bg-lpro-success-tint text-lpro-success rounded-full font-bold',
  'Akan Berakhir': 'bg-lpro-warning-tint text-lpro-warning rounded-full font-bold',
  'Dalam Proses Perpanjangan': 'bg-lpro-primary-tint text-lpro-primary rounded-full font-bold',
  Berakhir: 'bg-lpro-bg text-lpro-muted rounded-full font-bold',
};

const LPRO_MENU_ITEMS: LProMenuItem[] = [
  // Kelompok Kontrak (Menu tersendiri di grup IR-LEGAL tepat di bawah L-PRO)
  {
    id: 'Kontrak Saya',
    label: 'Kontrak saya',
    icon: FileCheck2,
    permissionKey: 'kontrak_saya',
    sidebarGroup: 'Kontrak',
    isDomainMenu: false,
  },
  {
    id: 'Riwayat Kontrak',
    label: 'Riwayat Kontrak',
    icon: History,
    permissionKey: 'riwayat_kontrak',
    sidebarGroup: 'Kontrak',
    isDomainMenu: false,
  },
  {
    id: 'Manajemen Kontrak',
    label: 'Inventory (Manajemen Kontrak)',
    icon: FileSignature,
    permissionKey: 'manajemen_kontrak',
    sidebarGroup: 'Kontrak',
    isDomainMenu: false,
  },
  // Kelompok Analisa (MANAJERIAL_IRGA, TOP_MANAGEMENT, STAFF_IRLEGAL, ADMIN_IRLEGAL)
  {
    id: 'Laporan Eksekutif',
    label: 'Dashboard Analisa',
    icon: BarChart3,
    permissionKey: 'dashboard_analisa',
    sidebarGroup: 'Analisa',
    isDomainMenu: true,
  },
  {
    id: 'Dashboard L-PRO',
    label: 'Dashboard L-PRO',
    icon: LayoutDashboard,
    permissionKey: 'dashboard_operasional',
    sidebarGroup: 'Analisa',
    isDomainMenu: true,
  },
  {
    id: 'Notifikasi Tenggat',
    label: 'Notifikasi Tenggat',
    icon: Bell,
    permissionKey: 'notifikasi_tenggat',
    sidebarGroup: 'Analisa',
    isDomainMenu: true,
  },
  // Kelompok Operasional IR-Legal (Khusus STAFF_IRLEGAL & ADMIN_IRLEGAL)
  {
    id: 'Inventory Dokumen',
    label: 'Inventory Dokumen',
    icon: FolderKanban,
    permissionKey: 'inventory_dokumen',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Perjanjian',
    label: 'Perjanjian',
    icon: FileSignature,
    permissionKey: 'inventory_dokumen',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Industrial Relation',
    label: 'Industrial Relation',
    icon: Users,
    permissionKey: 'inventory_dokumen',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Asset Management',
    label: 'Asset Management',
    icon: FolderKanban,
    permissionKey: 'inventory_dokumen',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Kalender dan Early Warning',
    label: 'Kalender dan Early Warning',
    icon: CalendarClock,
    permissionKey: 'kalender_early_warning',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Matriks Implikasi Hukum',
    label: 'Matriks Implikasi Hukum',
    icon: ShieldAlert,
    permissionKey: 'matriks_implikasi',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Pelaporan Perusahaan',
    label: 'Pelaporan Perusahaan',
    icon: FileSpreadsheet,
    permissionKey: 'pelaporan_perusahaan',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  {
    id: 'Kewajiban Pelaporan Berkala',
    label: 'Kewajiban Pelaporan Berkala',
    icon: FileSpreadsheet,
    permissionKey: 'pelaporan_berkala',
    sidebarGroup: 'Operasional',
    isDomainMenu: true,
  },
  // Kelompok Administrasi (Tampil untuk STAFF_IRLEGAL dan ADMIN_IRLEGAL — izin keduanya identik)
  {
    id: 'Pengaturan dan Audit',
    label: 'Pengaturan, Audit & Role',
    icon: Settings,
    permissionKey: 'pengaturan_audit',
    sidebarGroup: 'Administrasi',
    isDomainMenu: true,
  },
];

// Fungsi sanitasi data dokumen untuk MANAJERIAL_IRGA & TOP_MANAGEMENT:
// HANYA menyertakan kode, nama_dokumen, kategori, tanggal_daluwarsa, status, tingkat_dampak, plant
// Lampiran, uraian_ai, nomor_dokumen, dasar_hukum, dan implikasi_hukum dibuang di fungsi sanitasi sebelum dikirim ke komponen.
function toSanitizedDokumen(doc: DokumenLegal): SanitizedDokumenLegal {
  const sanitized: SanitizedDokumenLegal = {
    kode: formatDocCode(doc),
    nama_dokumen: doc.nama_dokumen,
    kategori: doc.kategori,
    tanggal_daluwarsa: doc.tanggal_daluwarsa,
    status: doc.status,
    tingkat_dampak: doc.tingkat_dampak,
    plant: doc.plant_lokasi,
  };
  return sanitized;
}

function sanitizeDokumenForRole(doc: DokumenLegal, role: LProRole): DokumenLegal {
  if (role === 'MANAJERIAL_IRGA' || role === 'TOP_MANAGEMENT') {
    const s = toSanitizedDokumen(doc);
    const result: DokumenLegal = {
      kode: s.kode,
      nama_dokumen: s.nama_dokumen,
      kategori: s.kategori,
      tanggal_daluwarsa: s.tanggal_daluwarsa,
      status: s.status,
      tingkat_dampak: s.tingkat_dampak,
      plant_lokasi: s.plant,
      no_urut: doc.no_urut,
      nomor_dokumen: '',
      penerbit: '',
      pic: '',
      hal_diverifikasi: '',
      tanggal_terbit: '',
      jenis_masa_berlaku: doc.jenis_masa_berlaku,
      lead_time_perpanjangan_hari: doc.lead_time_perpanjangan_hari,
      dasar_hukum: '',
      implikasi_hukum: '',
      dokumen_induk: null,
    };
    delete result.lampiran;
    delete result.uraian_ai;
    return result;
  }
  return doc;
}

function mapMyIpgRoleToLProRole(role?: UserRole): LProRole {
  switch (role) {
    case 'TOP_MANAGEMENT':
      return 'TOP_MANAGEMENT';
    case 'MANAJERIAL_IRGA_UP':
      return 'MANAJERIAL_IRGA';
    case 'IR_LEGAL_STAFF':
      return 'STAFF_IRLEGAL';
    case 'ADMIN_GA':
    case 'STAF_GA':
      return 'STAFF_GA_OPERATIONAL';
    case 'PEMESAN':
    case 'DRIVER':
      return 'KARYAWAN';
    default:
      return 'KARYAWAN';
  }
}

function getDocKey(doc: DokumenLegal): string {
  return `${doc.kategori}-${doc.no_urut}-${doc.nama_dokumen}`;
}

function formatDocCode(doc: DokumenLegal): string {
  return doc.kode || `${doc.kategori}-${String(doc.no_urut).padStart(2, '0')}`;
}

function parseParentDocNames(dokumenInduk: string | null): string[] {
  if (!dokumenInduk) return [];
  return dokumenInduk
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const LProView: React.FC<LProViewProps> = (props) => {
  const existingSession = React.useContext(SessionContext);
  if (existingSession) {
    return <LProWorkspaceInner {...props} />;
  }
  return (
    <SessionProvider>
      <LProWorkspaceInner {...props} />
    </SessionProvider>
  );
};

const LProWorkspaceInner: React.FC<LProViewProps> = ({
  onBackToIrga,
  initialMenu,
  userProfile,
  currentRole,
}) => {
  const realtimeClock = useRealtimeClock();

  // Tanggal referensi hariIni untuk perhitungan alarm dan status otomatis
  const hariIni = useMemo(
    () => (IS_DEMO_SEED_ACTIVE ? DEMO_SEED_REFERENCE_DATE : new Date()),
    []
  );

  // SATU SUMBER KEBENARAN SESI: SessionContext.currentUser (sinkron dengan userProfile login MY IPG)
  const session = useSession();

  useEffect(() => {
    if (userProfile?.nik && session.currentUser?.nik !== userProfile.nik) {
      session.login(userProfile.nik);
    }
  }, [userProfile?.nik, session]);

  const activeRole: LProRole = useMemo(() => {
    if (currentRole) {
      if (
        currentRole === 'IR_LEGAL_STAFF' &&
        session.currentUser?.role === 'ADMIN_IRLEGAL'
      ) {
        return 'ADMIN_IRLEGAL';
      }
      return mapMyIpgRoleToLProRole(currentRole);
    }
    return session.currentUser?.role ?? 'KARYAWAN';
  }, [currentRole, session.currentUser?.role]);

  const currentUser: DemoEmployeeUser | null = useMemo(() => {
    if (session.currentUser) {
      return {
        ...session.currentUser,
        role: activeRole,
      };
    }
    if (userProfile) {
      return {
        id: `sso-${userProfile.nik}`,
        nik: userProfile.nik,
        nama: userProfile.name,
        role: activeRole,
        level_jabatan:
          activeRole === 'TOP_MANAGEMENT'
            ? 'TOP'
            : activeRole === 'MANAJERIAL_IRGA'
            ? 'MANAJER'
            : activeRole === 'ADMIN_IRLEGAL'
            ? 'SUPERVISOR'
            : 'STAF',
        jabatan: userProfile.department || 'Personel MY IPG',
        departemen: userProfile.department || 'Operasional',
        plant: 'Korporat',
        status_kerja: 'PKWTT',
        tanggal_masuk: '2022-01-01',
        defaultRole: activeRole,
      };
    }
    return null;
  }, [session.currentUser, userProfile, activeRole]);

  const penggunaLProList = session.users;
  const setPenggunaLProList = session.updateUsersList;

  // State lokal untuk data DokumenLegal (disimpan di state lokal, belum Firebase)
  const [rawDokumenLegalList, setDokumenLegalList] = useState<DokumenLegal[]>(
    INITIAL_DOKUMEN_LEGAL_SEED
  );

  // State Pengaturan Ambang Hari Tiap Tahap Alarm (dapat diatur Admin di Pengaturan dan Audit)
  const [ambangAlarm, setAmbangAlarm] = useState<AmbangTahapAlarm>(
    DEFAULT_AMBANG_TAHAP_ALARM
  );
  const [draftAmbangAlarm, setDraftAmbangAlarm] = useState<AmbangTahapAlarm>(
    DEFAULT_AMBANG_TAHAP_ALARM
  );
  const [ambangSavedMessage, setAmbangSavedMessage] = useState<string | null>(
    null
  );

  // Semua dokumen aktif (tidak diarsipkan) dengan status otomatis dan sanitasi sesuai role
  const allComputedDokumenList = useMemo<DokumenLegal[]>(() => {
    return rawDokumenLegalList.map((doc) => ({
      ...doc,
      lampiran: doc.lampiran ?? `berkas_internal_${formatDocCode(doc).toLowerCase()}.pdf`,
      uraian_ai:
        doc.uraian_ai ??
        `Ringkasan kepatuhan internal IR-Legal untuk dokumen ${doc.nama_dokumen}.`,
      status: hitungStatusDokumenOtomatis(doc, hariIni, ambangAlarm),
    }));
  }, [rawDokumenLegalList, hariIni, ambangAlarm]);

  // Daftar dokumen aktif (belum diarsipkan) yang sudah disanitasi untuk MANAJERIAL_IRGA & TOP_MANAGEMENT
  const dokumenLegalList = useMemo<DokumenLegal[]>(() => {
    return allComputedDokumenList
      .filter((doc) => !doc.diarsipkan)
      .map((doc) => sanitizeDokumenForRole(doc, activeRole));
  }, [allComputedDokumenList, activeRole]);

  // Daftar dokumen di tab "Arsip" (soft delete) — hanya untuk STAFF_IRLEGAL dan ADMIN_IRLEGAL
  const archivedDokumenLegalList = useMemo<DokumenLegal[]>(() => {
    if (!hasLProPermission(activeRole, 'hapus_arsip_dokumen')) return [];
    return allComputedDokumenList.filter((doc) => !!doc.diarsipkan);
  }, [allComputedDokumenList, activeRole]);

  // Data murni tersanitasi (7 field) untuk pemeriksaan dan Kartu Ringkasan Read-Only
  const sanitizedDocsForExecutiveRoles = useMemo<SanitizedDokumenLegal[]>(() => {
    return dokumenLegalList.map((doc) => toSanitizedDokumen(doc));
  }, [dokumenLegalList]);

  // Peta hasil alarm per dokumen
  const alarmByDocKey = useMemo<Record<string, HasilTahapAlarm>>(() => {
    const map: Record<string, HasilTahapAlarm> = {};
    for (const doc of dokumenLegalList) {
      map[getDocKey(doc)] = hitungTahapAlarm(doc, hariIni, ambangAlarm);
    }
    return map;
  }, [dokumenLegalList, hariIni, ambangAlarm]);

  // State lokal untuk nama kategori (Tab C dapat diubah oleh Admin)
  const [categoryNames, setCategoryNames] = useState<Record<KategoriDokumenLegal, string>>(
    INITIAL_CATEGORY_NAMES
  );
  const [isEditingCategoryC, setIsEditingCategoryC] = useState(false);
  const [tempCategoryCName, setTempCategoryCName] = useState(INITIAL_CATEGORY_NAMES.C);

  const canAccessLProMenus =
    activeRole === 'ADMIN_IRLEGAL' ||
    activeRole === 'STAFF_IRLEGAL' ||
    activeRole === 'MANAJERIAL_IRGA' ||
    activeRole === 'TOP_MANAGEMENT';

  // State menu aktif (diarahkan otomatis sesuai role sesi atau initialMenu)
  const [activeMenu, setActiveMenu] = useState<LProMenuId>(() => {
    if (!canAccessLProMenus) {
      return initialMenu === 'Riwayat Kontrak' ? 'Riwayat Kontrak' : 'Kontrak Saya';
    }
    return (
      initialMenu ||
      (currentUser ? getInitialMenuForRole(currentUser.role) : 'Dashboard L-PRO')
    );
  });

  useEffect(() => {
    if (!canAccessLProMenus) {
      if (activeMenu !== 'Kontrak Saya' && activeMenu !== 'Riwayat Kontrak') {
        setActiveMenu('Kontrak Saya');
      }
      return;
    }
    if (initialMenu) {
      setActiveMenu(initialMenu);
    }
  }, [initialMenu, canAccessLProMenus, activeMenu]);

  // State drawer sidebar mobile
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // State lonceng notifikasi & Acknowledge per role
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [showAcknowledgedNotifs, setShowAcknowledgedNotifs] = useState(false);
  const [acknowledgedNotifIds, setAcknowledgedNotifIds] = useState<Record<string, boolean>>({});

  // Otomatis aktifkan Mode Fokus saat pengguna membuka fitur L-PRO (Dashboard Analisa, Dashboard L-PRO, Notifikasi Tenggat, dll.)
  useEffect(() => {
    session.setIsFocusMode(true);
  }, [activeMenu, session.setIsFocusMode]);

  useEffect(() => {
    if (isNotificationOpen) {
      session.setIsFocusMode(true);
    }
  }, [isNotificationOpen, session.setIsFocusMode]);

  // State Filter Halaman Dashboard L-PRO
  const [dashboardPlantFilter, setDashboardPlantFilter] = useState<string>('SEMUA');
  const [dashboardDampakFilter, setDashboardDampakFilter] = useState<'SEMUA' | TingkatDampak>(
    'SEMUA'
  );

  // State Halaman Kalender dan Early Warning (Bulan & Tahun)
  const [calendarYear, setCalendarYear] = useState<number>(() => hariIni.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState<number>(() => hariIni.getMonth());
  const [selectedCalendarDateISO, setSelectedCalendarDateISO] = useState<string | null>(null);

  // State halaman Inventory Dokumen
  const [activeCategory, setActiveCategory] = useState<KategoriDokumenLegal>('A');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'SEMUA' | StatusDokumenLegal>('SEMUA');
  const [selectedDocKey, setSelectedDocKey] = useState<string | null>(null);

  // State Modal Tambah / Ubah Dokumen
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'tambah' | 'ubah'>('tambah');
  const [editingOriginalKey, setEditingOriginalKey] = useState<string | null>(null);
  const [formData, setFormData] = useState<DokumenLegal>({
    kategori: 'A',
    no_urut: 1,
    nama_dokumen: '',
    nomor_dokumen: 'DUMMY-',
    penerbit: 'DUMMY - ',
    plant_lokasi: 'Head Office Surabaya',
    pic: 'Staf IR-Legal',
    hal_diverifikasi: '',
    tanggal_terbit: '2026-01-01 (DUMMY)',
    tanggal_daluwarsa: '2027-01-01 (DUMMY)',
    jenis_masa_berlaku: 'berjangka',
    lead_time_perpanjangan_hari: 30,
    dasar_hukum: '',
    implikasi_hukum: '',
    tingkat_dampak: 'tinggi',
    dokumen_induk: null,
    status: 'aktif',
  });

  // State Modal Tambah Perizinan Baru Terbit / Perpanjangan Perizinan
  const [isPermitModalOpen, setIsPermitModalOpen] = useState(false);
  const [permitModalMode, setPermitModalMode] = useState<PermitModalMode>('baru');
  const [isAddDropdownOpen, setIsAddDropdownOpen] = useState(false);
  const [detailDocTab, setDetailDocTab] = useState<'DETAIL' | 'RIWAYAT_VERSI'>('DETAIL');
  const [permitUpdateNotifications, setPermitUpdateNotifications] = useState<
    LProAlarmNotification[]
  >([]);
  const [permitSuccessBanner, setPermitSuccessBanner] = useState<string | null>(null);

  // State tab Inventory: 'MODUL_DOKUMEN' (ModulDokumen Terpadu Perizinan), 'KATEGORI' (A-F Legacy), atau 'ARSIP' (Soft-Delete)
  const [inventoryViewTab, setInventoryViewTab] = useState<
    'KATEGORI' | 'ARSIP' | 'MODUL_DOKUMEN'
  >('MODUL_DOKUMEN');

  // State Accordion Sub-sub Menu L-PRO (hanya satu terbuka pada satu waktu) & Entitas Perjanjian / Sub-menu IR aktif
  const [openSubMenuAccordion, setOpenSubMenuAccordion] = useState<
    string | null
  >(null);
  const [perjanjianEntitas, setPerjanjianEntitas] = useState<string>('SEMUA');
  const [irSubMenu, setIrSubMenu] =
    useState<SubMenuIndustrialRelationId>('INTERNAL');
  const [asetLokasiId, setAsetLokasiId] = useState<string>('SEMUA');
  const [pelaporanSubMenu, setPelaporanSubMenu] =
    useState<SubMenuPelaporanPerusahaanId>('LKPM');

  const { daftarLokasi: daftarLokasiAset } = useLokasiStore();
  const { rawRecords: pelaporanPerusahaanRecords } =
    usePelaporanPerusahaanStore('2026-10-31');

  const lencanaPelaporanPerusahaan = useMemo(
    () =>
      hitungLencanaPelaporanPerusahaan(
        pelaporanPerusahaanRecords,
        '2026-10-31'
      ),
    [pelaporanPerusahaanRecords]
  );

  const {
    records: dokumenTerpaduRecords,
    ambangAkanExpired: ambangStoreAktif,
  } = useDokumenStore('2026-10-29', ambangAlarm);

  const lencanaPerjanjianPerEntitas = useMemo(
    () =>
      hitungLencanaEntitasPerjanjian(
        dokumenTerpaduRecords,
        '2026-10-29',
        ambangStoreAktif
      ),
    [dokumenTerpaduRecords, ambangStoreAktif]
  );

  const lencanaIndustrialRelation = useMemo(
    () =>
      hitungLencanaIndustrialRelation(
        dokumenTerpaduRecords,
        '2026-10-29',
        ambangStoreAktif
      ),
    [dokumenTerpaduRecords, ambangStoreAktif]
  );

  const lencanaLokasiAset = useMemo(
    () =>
      hitungLencanaLokasiAset(
        dokumenTerpaduRecords,
        daftarLokasiAset.map((l) => l.id),
        '2026-10-29',
        ambangStoreAktif
      ),
    [dokumenTerpaduRecords, daftarLokasiAset, ambangStoreAktif]
  );

  const handleBukaLokasiAset = (lokasiId: string) => {
    setActiveMenu('Asset Management');
    setOpenSubMenuAccordion('Asset Management');
    setAsetLokasiId(lokasiId);
    setSelectedDocKey(null);
  };

  // State Modal Arsipkan Dokumen (Soft Delete dengan alasan wajib)
  const [archivingDoc, setArchivingDoc] = useState<DokumenLegal | null>(null);
  const [archiveReasonInput, setArchiveReasonInput] = useState<string>('');
  const [archiveErrorMsg, setArchiveErrorMsg] = useState<string | null>(null);

  // State Kartu Ringkasan Read-Only (khusus MANAJERIAL_IRGA & TOP_MANAGEMENT saat klik grafik/baris)
  const [sanitizedSummaryDoc, setSanitizedSummaryDoc] = useState<{
    sanitized: SanitizedDokumenLegal;
    alarm: HasilTahapAlarm | null;
  } | null>(null);

  // State Modal Pencarian Cepat (Shortcut Ctrl+K — khusus role dengan izin pencarian_cepat)
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState<boolean>(false);
  const [quickSearchInput, setQuickSearchInput] = useState<string>('');

  // Hak akses terpetakan per role dan aksi melalui konstanta PERMISSIONS & ROLE_ALLOWED_ACTIONS
  const canCreateOrEdit =
    hasLProPermission(activeRole, 'inventory_dokumen') &&
    hasLProAction(activeRole, 'inventory_dokumen', 'update');
  const isAdminIrLegal = hasLProPermission(activeRole, 'pengaturan_audit');
  const canManageRoles = hasLProPermission(activeRole, 'kelola_role');
  const canArchiveOrRestore =
    hasLProPermission(activeRole, 'hapus_arsip_dokumen') &&
    hasLProAction(activeRole, 'hapus_arsip_dokumen', 'archive');
  const canUseQuickSearch = hasLProPermission(activeRole, 'pencarian_cepat');
  const isSanitizedRole =
    activeRole === 'MANAJERIAL_IRGA' || activeRole === 'TOP_MANAGEMENT';

  // Handler klik dokumen pada grafik / baris tabel / notifikasi:
  // Untuk MANAJERIAL_IRGA dan TOP_MANAGEMENT membuka Kartu Ringkasan Read-Only (bukan halaman detail)
  const handleSelectOrInspectDoc = (doc: DokumenLegal, docKey?: string) => {
    const resolvedKey = docKey || getDocKey(doc);
    if (isSanitizedRole) {
      setSanitizedSummaryDoc({
        sanitized: toSanitizedDokumen(doc),
        alarm: alarmByDocKey[resolvedKey] || null,
      });
      return;
    }
    if (hasLProPermission(activeRole, 'inventory_dokumen')) {
      setInventoryViewTab('KATEGORI');
      setActiveCategory(doc.kategori);
      setSelectedDocKey(resolvedKey);
      setActiveMenu('Inventory Dokumen');
    }
  };

  // =========================================================================
  // STATE KONTRAK KARYAWAN, VIEWER VIEW-ONLY, & AUDIT LOG
  // =========================================================================
  const [kontrakList, setKontrakList] = useState<KontrakKaryawan[]>(
    INITIAL_KONTRAK_KARYAWAN_SEED
  );

  // State array audit_log (user, aksi, objek, waktu) — APPEND-ONLY
  const [audit_log, setAuditLog] = useState<AuditLogEntry[]>([]);

  const formatWaktuAudit = (_dateObj?: Date): string => {
    return `${realtimeClock.wib.dateStr} ${realtimeClock.wib.timeStr} WIB (${realtimeClock.wib.weekdayName})`;
  };

  const recordAuditLog = (userLabel: string, aksi: string, objek: string) => {
    const waktu = formatWaktuAudit();
    const entry: AuditLogEntry = {
      user: userLabel,
      aksi,
      objek,
      waktu,
    };
    setAuditLog((prev) => [entry, ...prev]);
  };

  // Catat pembukaan dokumen legal di Inventory Dokumen ke audit_log
  useEffect(() => {
    if (!selectedDocKey || !currentUser) return;
    const openedDoc = rawDokumenLegalList.find(
      (d) => getDocKey(d) === selectedDocKey
    );
    if (openedDoc) {
      recordAuditLog(
        `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
        'BUKA_DOKUMEN_LEGAL',
        `${openedDoc.nama_dokumen} (${openedDoc.nomor_dokumen})`
      );
    }
  }, [selectedDocKey]);

  // State Viewer Dokumen Kontrak VIEW-ONLY
  const [viewingKontrakId, setViewingKontrakId] = useState<string | null>(null);
  const [viewerOpenedAt, setViewerOpenedAt] = useState<string>('');
  const [isTabBlurred, setIsTabBlurred] = useState<boolean>(false);
  const [simulateBlurTest, setSimulateBlurTest] = useState<boolean>(false);

  const viewingKontrak = useMemo<KontrakKaryawan | null>(
    () =>
      viewingKontrakId
        ? kontrakList.find((k) => k.id === viewingKontrakId) || null
        : null,
    [kontrakList, viewingKontrakId]
  );

  // Deteksi saat tab / window kehilangan fokus untuk mem-blur dokumen VIEW-ONLY
  useEffect(() => {
    const handleWindowBlur = () => setIsTabBlurred(true);
    const handleWindowFocus = () => setIsTabBlurred(false);
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsTabBlurred(true);
      } else {
        setIsTabBlurred(false);
      }
    };

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleOpenKontrakViewer = (kontrak: KontrakKaryawan) => {
    if (!currentUser) return;
    const waktuBuka = formatWaktuAudit(new Date());
    setViewerOpenedAt(waktuBuka);
    setIsTabBlurred(false);
    setSimulateBlurTest(false);
    setViewingKontrakId(kontrak.id);

    const openerIdentity = `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`;

    recordAuditLog(
      openerIdentity,
      'BUKA_DOKUMEN_KONTRAK_VIEW_ONLY',
      `${kontrak.jenis_kontrak} - ${kontrak.nomor_kontrak} (${kontrak.nama_karyawan})`
    );
  };

  // State Pencarian & Filter di Manajemen Kontrak
  const [kontrakSearchQuery, setKontrakSearchQuery] = useState<string>('');
  const [kontrakJenisFilter, setKontrakJenisFilter] = useState<
    'SEMUA' | JenisKontrakKaryawan
  >('SEMUA');
  const [kontrakUserFilter, setKontrakUserFilter] = useState<string>('SEMUA');

  // State Modal Tambah / Ubah Kontrak (Manajemen Kontrak)
  const [isKontrakModalOpen, setIsKontrakModalOpen] = useState<boolean>(false);
  const [kontrakModalMode, setKontrakModalMode] = useState<'tambah' | 'ubah'>(
    'tambah'
  );
  const [editingKontrakId, setEditingKontrakId] = useState<string | null>(null);
  const [kontrakFormData, setKontrakFormData] = useState<KontrakKaryawan>({
    id: '',
    user_id: DEMO_EMPLOYEE_USERS[0].id,
    nama_karyawan: DEMO_EMPLOYEE_USERS[0].nama,
    nik: DEMO_EMPLOYEE_USERS[0].nik,
    judul_kontrak: `PKWT - ${DEMO_EMPLOYEE_USERS[0].jabatan}`,
    jabatan: DEMO_EMPLOYEE_USERS[0].jabatan,
    departemen: DEMO_EMPLOYEE_USERS[0].departemen,
    plant_lokasi: DEMO_EMPLOYEE_USERS[0].plant,
    jenis_kontrak: 'PKWT',
    nomor_kontrak: '048/PKWT/IPG-HR/X/2026',
    periode_ke: 1,
    tanggal_mulai: '2026-10-01',
    tanggal_berakhir: '2027-03-31',
    status: 'Aktif',
    level_jabatan: DEMO_EMPLOYEE_USERS[0].level_jabatan,
    ringkasan_klausul:
      'Perjanjian Kerja Waktu Tertentu (PKWT) yang dibuat melalui Manajemen Kontrak PT Indoprima Gemilang.',
  });

  const handleOpenAddKontrakModal = () => {
    if (!canCreateOrEdit) return;
    const defaultEmp = DEMO_EMPLOYEE_USERS[0];
    setKontrakModalMode('tambah');
    setEditingKontrakId(null);
    setKontrakFormData({
      id: `kontrak-${Date.now()}`,
      user_id: defaultEmp.id,
      nama_karyawan: defaultEmp.nama,
      nik: defaultEmp.nik,
      judul_kontrak: `PKWT - ${defaultEmp.jabatan}`,
      jabatan: defaultEmp.jabatan,
      level_jabatan: defaultEmp.level_jabatan,
      departemen: defaultEmp.departemen,
      plant_lokasi: defaultEmp.plant,
      jenis_kontrak: 'PKWT',
      nomor_kontrak: `${String(kontrakList.length + 1).padStart(
        3,
        '0'
      )}/PKWT/IPG-HR/X/2026`,
      periode_ke: 1,
      tanggal_mulai: '2026-10-01',
      tanggal_berakhir: '2027-03-31',
      status: 'Aktif',
      ringkasan_klausul:
        'Kontrak kerja baru yang ditambahkan oleh IR-Legal melalui Manajemen Kontrak.',
    });
    setIsKontrakModalOpen(true);
  };

  const handleOpenEditKontrakModal = (kontrak: KontrakKaryawan) => {
    if (!canCreateOrEdit) return;
    setKontrakModalMode('ubah');
    setEditingKontrakId(kontrak.id);
    setKontrakFormData({
      ...kontrak,
    });
    setIsKontrakModalOpen(true);
  };

  const handleSaveKontrak = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateOrEdit) return;
    if (!kontrakFormData.nomor_kontrak.trim()) return;

    const matchedEmp = DEMO_EMPLOYEE_USERS.find(
      (u) => u.id === kontrakFormData.user_id
    );

    const cleaned: KontrakKaryawan = {
      ...kontrakFormData,
      nama_karyawan: matchedEmp
        ? matchedEmp.nama
        : kontrakFormData.nama_karyawan.trim(),
      nik: matchedEmp
        ? matchedEmp.nik
        : kontrakFormData.nik.trim(),
      judul_kontrak:
        kontrakFormData.judul_kontrak.trim() ||
        `${kontrakFormData.jenis_kontrak} - ${kontrakFormData.jabatan.trim()}`,
      nomor_kontrak: kontrakFormData.nomor_kontrak.trim(),
      tanggal_mulai: kontrakFormData.tanggal_mulai.trim(),
      tanggal_berakhir:
        kontrakFormData.jenis_kontrak === 'PKWTT' ||
        !kontrakFormData.tanggal_berakhir?.trim()
          ? null
          : kontrakFormData.tanggal_berakhir.trim(),
      periode_ke:
        kontrakFormData.jenis_kontrak === 'PKWTT'
          ? null
          : Number(kontrakFormData.periode_ke) || 1,
      ringkasan_klausul: kontrakFormData.ringkasan_klausul.trim(),
    };

    if (kontrakModalMode === 'tambah') {
      setKontrakList((prev) => [cleaned, ...prev]);
    } else if (editingKontrakId) {
      setKontrakList((prev) =>
        prev.map((item) => (item.id === editingKontrakId ? cleaned : item))
      );
    }

    setIsKontrakModalOpen(false);
  };

  // =========================================================================
  // STATE LAPORAN EKSEKUTIF, MATRIKS IMPLIKASI HUKUM, KEWAJIBAN PELAPORAN, & PENGATURAN
  // =========================================================================
  // 1. Filter Laporan Eksekutif (Plant/Lokasi dan Kategori)
  const [execPlantFilter, setExecPlantFilter] = useState<string>('SEMUA');
  const [execKategoriFilter, setExecKategoriFilter] = useState<
    'SEMUA' | KategoriDokumenLegal
  >('SEMUA');

  // 2. State Matriks Implikasi Hukum (pencarian, filter, & inline edit implikasi_hukum)
  const [matriksKategoriFilter, setMatriksKategoriFilter] = useState<
    'SEMUA' | KategoriDokumenLegal
  >('SEMUA');
  const [matriksDampakFilter, setMatriksDampakFilter] = useState<
    'SEMUA' | TingkatDampak
  >('SEMUA');
  const [matriksSearchQuery, setMatriksSearchQuery] = useState<string>('');
  const [editingImplikasiKey, setEditingImplikasiKey] = useState<string | null>(
    null
  );
  const [tempImplikasiText, setTempImplikasiText] = useState<string>('');
  const [tempDasarHukumText, setTempDasarHukumText] = useState<string>('');

  const handleStartEditImplikasi = (doc: DokumenLegal) => {
    if (!canCreateOrEdit) return;
    setEditingImplikasiKey(getDocKey(doc));
    setTempImplikasiText(doc.implikasi_hukum);
    setTempDasarHukumText(doc.dasar_hukum);
  };

  const handleSaveImplikasi = (doc: DokumenLegal) => {
    if (!canCreateOrEdit) return;
    const targetKey = getDocKey(doc);
    const trimmedImplikasi = tempImplikasiText.trim();
    const trimmedDasar = tempDasarHukumText.trim();

    setDokumenLegalList((prev) =>
      prev.map((item) =>
        getDocKey(item) === targetKey
          ? {
              ...item,
              implikasi_hukum: trimmedImplikasi,
              dasar_hukum: trimmedDasar,
            }
          : item
      )
    );
    if (currentUser) {
      recordAuditLog(
        `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
        'UBAH_IMPLIKASI_HUKUM',
        `${doc.nama_dokumen} (${doc.nomor_dokumen})`
      );
    }
    setEditingImplikasiKey(null);
  };

  // 3. State Kewajiban Pelaporan Berkala
  const [kewajibanBerkalaList, setKewajibanBerkalaList] = useState<
    KewajibanPelaporanBerkalaItem[]
  >(INITIAL_KEWAJIBAN_PELAPORAN_BERKALA_SEED);
  const [kewajibanStatusFilter, setKewajibanStatusFilter] = useState<
    'SEMUA' | StatusPelaporanBerkala
  >('SEMUA');
  const [kewajibanSearchQuery, setKewajibanSearchQuery] = useState<string>('');

  const handleUpdateStatusPelaporan = (
    id: string,
    nextStatus: StatusPelaporanBerkala
  ) => {
    if (!canCreateOrEdit || !currentUser) return;
    const target = kewajibanBerkalaList.find((k) => k.id === id);
    setKewajibanBerkalaList((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const todayIso = `${hariIni.getFullYear()}-${String(
          hariIni.getMonth() + 1
        ).padStart(2, '0')}-${String(hariIni.getDate()).padStart(
          2,
          '0'
        )} (DUMMY)`;
        return {
          ...item,
          status_pelaporan: nextStatus,
          tanggal_lapor_terakhir:
            nextStatus === 'Sudah Dilaporkan'
              ? todayIso
              : item.tanggal_lapor_terakhir,
        };
      })
    );
    if (target) {
      recordAuditLog(
        `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
        'UPDATE_STATUS_PELAPORAN_BERKALA',
        `${target.nama_kewajiban} -> ${nextStatus}`
      );
    }
  };

  // 4. State Daftar Pengguna & Role di Pengaturan dan Audit
  const [auditSearchQuery, setAuditSearchQuery] = useState<string>('');
  const [roleChangeModalState, setRoleChangeModalState] = useState<{
    targetUser: DemoEmployeeUser;
    nextRole: LProRole;
  } | null>(null);
  const [roleChangeReason, setRoleChangeReason] = useState<string>('');
  const [roleChangeError, setRoleChangeError] = useState<string | null>(null);
  const [roleActionBanner, setRoleActionBanner] = useState<string | null>(null);

  // Sinkronkan pengguna aktif dengan role di daftar pengguna bila pengguna aktif diubah
  const handleInitiateChangeUserRole = (userId: string, nextRole: LProRole) => {
    if (!canManageRoles || !currentUser) return;
    const targetUser = penggunaLProList.find((u) => u.id === userId);
    if (!targetUser) return;

    // PENGAMAN: Pengguna tidak boleh mengubah role dirinya sendiri
    if (targetUser.nik === currentUser.nik) {
      setRoleActionBanner(
        `PENGAMAN AKTIF: Anda sedang masuk sebagai ${currentUser.nama} (${currentUser.nik}). Pengguna tidak diperbolehkan mengubah role dirinya sendiri.`
      );
      setTimeout(() => setRoleActionBanner(null), 5000);
      return;
    }

    if (targetUser.role === nextRole) return;
    setRoleChangeModalState({ targetUser, nextRole });
    setRoleChangeReason('');
    setRoleChangeError(null);
  };

  const handleConfirmChangeUserRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageRoles || !roleChangeModalState || !currentUser) return;
    const { targetUser, nextRole } = roleChangeModalState;

    // Double guard: pengguna tidak boleh mengubah role dirinya sendiri
    if (targetUser.nik === currentUser.nik) {
      setRoleChangeError('Pengguna tidak boleh mengubah role dirinya sendiri.');
      return;
    }

    const trimmedReason = roleChangeReason.trim();
    if (!trimmedReason) {
      setRoleChangeError('Alasan perubahan role wajib diisi untuk dicatat ke audit_log.');
      return;
    }

    const previousRole = targetUser.role;
    setPenggunaLProList((prev) =>
      prev.map((u) =>
        u.nik === targetUser.nik
          ? { ...u, role: nextRole, defaultRole: nextRole }
          : u
      )
    );

    recordAuditLog(
      `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
      'UBAH_ROLE_PENGGUNA',
      `Target: ${targetUser.nama} (${targetUser.nik}) | Dari: ${previousRole} -> Ke: ${nextRole} | Alasan: ${trimmedReason}`
    );

    setRoleChangeModalState(null);
    setRoleChangeReason('');
    setRoleChangeError(null);
    setRoleActionBanner(
      `Role ${targetUser.nama} berhasil diubah dari ${previousRole} ke ${nextRole} dan tercatat di audit_log.`
    );
    setTimeout(() => setRoleActionBanner(null), 4500);
  };

  // PENGAMAN: Soft-Delete ("Hapus/Arsipkan Dokumen") dengan alasan wajib & dapat dipulihkan dari tab "Arsip"
  const handleOpenArchiveModal = (doc: DokumenLegal) => {
    if (!canArchiveOrRestore) return;
    setArchivingDoc(doc);
    setArchiveReasonInput('');
    setArchiveErrorMsg(null);
  };

  const handleConfirmArchiveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canArchiveOrRestore || !archivingDoc || !currentUser) return;
    const trimmedReason = archiveReasonInput.trim();
    if (!trimmedReason) {
      setArchiveErrorMsg('Alasan pengarsipan (soft delete) wajib diisi.');
      return;
    }

    const targetKey = getDocKey(archivingDoc);
    const waktuArsip = formatWaktuAudit(new Date());
    const actorLabel = `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`;

    setDokumenLegalList((prev) =>
      prev.map((item) =>
        getDocKey(item) === targetKey
          ? {
              ...item,
              diarsipkan: true,
              alasan_arsip: trimmedReason,
              waktu_arsip: waktuArsip,
              diarsipkan_oleh: actorLabel,
            }
          : item
      )
    );

    recordAuditLog(
      actorLabel,
      'ARSIP_DOKUMEN_LEGAL',
      `${formatDocCode(archivingDoc)} — ${archivingDoc.nama_dokumen} | Alasan: ${trimmedReason}`
    );

    if (selectedDocKey === targetKey) {
      setSelectedDocKey(null);
    }
    setArchivingDoc(null);
    setArchiveReasonInput('');
    setArchiveErrorMsg(null);
  };

  const handleRestoreArchivedDoc = (doc: DokumenLegal) => {
    if (!canArchiveOrRestore || !currentUser) return;
    const targetKey = getDocKey(doc);
    const actorLabel = `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`;

    setDokumenLegalList((prev) =>
      prev.map((item) =>
        getDocKey(item) === targetKey
          ? {
              ...item,
              diarsipkan: false,
              alasan_arsip: null,
              waktu_arsip: null,
              diarsipkan_oleh: null,
            }
          : item
      )
    );

    recordAuditLog(
      actorLabel,
      'PULIHKAN_ARSIP_DOKUMEN',
      `${formatDocCode(doc)} — ${doc.nama_dokumen} (Dipulihkan dari tab Arsip ke Kategori ${doc.kategori})`
    );
  };

  const handleSaveAmbangAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminIrLegal || !currentUser) return;
    const nilaiAmbangExpired = draftAmbangAlarm.ambangAkanExpired ?? 90;
    setAmbangAlarm({
      ...draftAmbangAlarm,
      ambangAkanExpired: nilaiAmbangExpired,
    });
    dokumenStore.setAmbangAkanExpired(nilaiAmbangExpired);
    recordAuditLog(
      `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
      'UBAH_AMBANG_ALARM',
      `AmbangAkanExpired H-${nilaiAmbangExpired}, Info H-${draftAmbangAlarm.Info}, Waspada H-${draftAmbangAlarm.Waspada}, Siaga H-${draftAmbangAlarm.Siaga}, Kritis H-${draftAmbangAlarm.Kritis}, Darurat H-${draftAmbangAlarm.Darurat}`
    );
    setAmbangSavedMessage(
      'Pengaturan ambangAkanExpired dan tahap alarm berhasil disimpan dan langsung diterapkan.'
    );
    setTimeout(() => setAmbangSavedMessage(null), 4000);
  };

  const handleResetAmbangAlarm = () => {
    if (!isAdminIrLegal || !currentUser) return;
    setDraftAmbangAlarm(DEFAULT_AMBANG_TAHAP_ALARM);
    setAmbangAlarm(DEFAULT_AMBANG_TAHAP_ALARM);
    dokumenStore.setAmbangAkanExpired(DEFAULT_AMBANG_TAHAP_ALARM.ambangAkanExpired ?? 90);
    recordAuditLog(
      `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
      'RESET_AMBANG_ALARM',
      'Reset ke nilai default (ambangAkanExpired: 90, Info: 180 / 90 / 60 / 30 / 7 / 0 hari)'
    );
    setAmbangSavedMessage('Ambang tahap alarm dikembalikan ke nilai default.');
    setTimeout(() => setAmbangSavedMessage(null), 4000);
  };
  // Hak akses tombol Acknowledge (Staff, Admin, Manajerial, Top melalui hasLProAction)
  const canAcknowledge = hasLProAction(
    activeRole,
    'notifikasi_tenggat',
    'acknowledge'
  );

  // Daftar seluruh notifikasi alarm sesuai role sesi aktif
  const roleNotifications = useMemo<LProAlarmNotification[]>(() => {
    if (!currentUser || activeRole === 'KARYAWAN') return [];
    const list: LProAlarmNotification[] = [];

    for (const doc of dokumenLegalList) {
      const docKey = getDocKey(doc);
      const alarm = alarmByDocKey[docKey];
      if (!alarm) continue;

      // 1. Notifikasi Tahap Alarm Tenggat (Info, Waspada, Siaga, Kritis, Darurat, Kedaluwarsa)
      if (alarm.tahap && alarm.penerimaTahap.includes(activeRole)) {
        list.push({
          id: `tahap-${docKey}-${alarm.tahap}`,
          docKey,
          doc,
          alarm,
          jenisNotifikasi: 'TAHAP_TENGGAT',
          judul: `[${alarm.tahap} · ${alarm.labelH}] ${doc.nama_dokumen}`,
          pesan:
            alarm.sisaHari !== null && alarm.sisaHari <= 0
              ? `Dokumen telah kedaluwarsa (${alarm.labelH}, tenggat ${alarm.tanggalDaluwarsaISO}).`
              : `Dokumen memasuki tahap ${alarm.tahap} (${alarm.labelH} menuju ${alarm.tanggalDaluwarsaISO}).`,
          penerimaRoles: alarm.penerimaTahap,
        });
      }

      // 2. Notifikasi tambahan: "proses perpanjangan belum dimulai"
      if (
        alarm.prosesPerpanjanganBelumDimulai &&
        alarm.penerimaPerpanjangan.includes(activeRole)
      ) {
        list.push({
          id: `perpanjangan-${docKey}`,
          docKey,
          doc,
          alarm,
          jenisNotifikasi: 'PERPANJANGAN_BELUM_DIMULAI',
          judul: `[Proses Perpanjangan Belum Dimulai] ${doc.nama_dokumen}`,
          pesan: `Sisa ${alarm.sisaHari} hari (<= lead time ${doc.lead_time_perpanjangan_hari} hari) namun status belum Dalam Proses Perpanjangan.`,
          penerimaRoles: alarm.penerimaPerpanjangan,
        });
      }
    }

    // 3. Notifikasi In-App Perizinan Terbit / Diperpanjang (untuk Manajerial IRGA & Top Management)
    for (const pNotif of permitUpdateNotifications) {
      if (pNotif.penerimaRoles.includes(activeRole)) {
        list.unshift(pNotif);
      }
    }

    return list.sort((a, b) => {
      if (a.jenisNotifikasi === 'PERIZINAN_UPDATE' && b.jenisNotifikasi !== 'PERIZINAN_UPDATE') {
        return -1;
      }
      if (b.jenisNotifikasi === 'PERIZINAN_UPDATE' && a.jenisNotifikasi !== 'PERIZINAN_UPDATE') {
        return 1;
      }
      const sisaA = a.alarm.sisaHari ?? 9999;
      const sisaB = b.alarm.sisaHari ?? 9999;
      return sisaA - sisaB;
    });
  }, [dokumenLegalList, alarmByDocKey, activeRole, currentUser, permitUpdateNotifications]);

  const unacknowledgedNotifications = useMemo(
    () =>
      roleNotifications.filter(
        (n) => !acknowledgedNotifIds[`${currentUser?.nik || activeRole}:${n.id}`]
      ),
    [roleNotifications, acknowledgedNotifIds, currentUser, activeRole]
  );

  const handleAcknowledgeNotif = (notifId: string) => {
    if (!canAcknowledge || !currentUser) return;
    setAcknowledgedNotifIds((prev) => ({
      ...prev,
      [`${currentUser.nik}:${notifId}`]: true,
    }));
    recordAuditLog(
      `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
      'ACKNOWLEDGE_NOTIFIKASI',
      `Notifikasi ID: ${notifId}`
    );
  };

  const handleAcknowledgeAllForRole = () => {
    if (!canAcknowledge || !currentUser) return;
    const next = { ...acknowledgedNotifIds };
    for (const n of roleNotifications) {
      next[`${currentUser.nik}:${n.id}`] = true;
    }
    setAcknowledgedNotifIds(next);
    recordAuditLog(
      `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
      'ACKNOWLEDGE_SEMUA_NOTIFIKASI',
      `${roleNotifications.length} notifikasi di-acknowledge`
    );
  };

  // Opsi Plant untuk filter Dashboard
  const availablePlants = useMemo(() => {
    const set = new Set<string>();
    for (const d of dokumenLegalList) {
      if (d.plant_lokasi) set.add(d.plant_lokasi);
    }
    return Array.from(set).sort();
  }, [dokumenLegalList]);

  // Dokumen terfilter untuk halaman Dashboard L-PRO
  const dashboardFilteredDocs = useMemo(() => {
    return dokumenLegalList.filter((doc) => {
      if (dashboardPlantFilter !== 'SEMUA' && doc.plant_lokasi !== dashboardPlantFilter) {
        return false;
      }
      if (dashboardDampakFilter !== 'SEMUA' && doc.tingkat_dampak !== dashboardDampakFilter) {
        return false;
      }
      return true;
    });
  }, [dokumenLegalList, dashboardPlantFilter, dashboardDampakFilter]);

  // Jumlah dokumen per status di Dashboard
  const dashboardStatusCounts = useMemo(() => {
    const counts: Record<StatusDokumenLegal, number> = {
      aktif: 0,
      akan_berakhir: 0,
      dalam_proses_perpanjangan: 0,
      kedaluwarsa: 0,
      tidak_berlaku: 0,
    };
    for (const doc of dashboardFilteredDocs) {
      counts[doc.status] += 1;
    }
    return counts;
  }, [dashboardFilteredDocs]);

  // Jumlah dokumen per tahap alarm di Dashboard
  const dashboardAlarmCounts = useMemo(() => {
    const counts: Record<TahapAlarm, number> = {
      Info: 0,
      Waspada: 0,
      Siaga: 0,
      Kritis: 0,
      Darurat: 0,
      Kedaluwarsa: 0,
    };
    let belumMulaiCount = 0;
    for (const doc of dashboardFilteredDocs) {
      const alarm = alarmByDocKey[getDocKey(doc)];
      if (alarm?.tahap) {
        counts[alarm.tahap] += 1;
      }
      if (alarm?.prosesPerpanjanganBelumDimulai) {
        belumMulaiCount += 1;
      }
    }
    return { counts, belumMulaiCount };
  }, [dashboardFilteredDocs, alarmByDocKey]);

  // Daftar 10 tenggat terdekat untuk Dashboard
  const top10NearestDeadlines = useMemo(() => {
    return dashboardFilteredDocs
      .filter((doc) => {
        const alarm = alarmByDocKey[getDocKey(doc)];
        return alarm && alarm.sisaHari !== null && doc.status !== 'tidak_berlaku';
      })
      .sort((a, b) => {
        const sisaA = alarmByDocKey[getDocKey(a)]?.sisaHari ?? 99999;
        const sisaB = alarmByDocKey[getDocKey(b)]?.sisaHari ?? 99999;
        return sisaA - sisaB;
      })
      .slice(0, 10);
  }, [dashboardFilteredDocs, alarmByDocKey]);

  // Data Kalender Bulanan: pemetaan tanggal YYYY-MM-DD -> daftar dokumen yang daluwarsa
  const docsByIsoExpiryDate = useMemo(() => {
    const map: Record<string, { doc: DokumenLegal; alarm: HasilTahapAlarm }[]> = {};
    for (const doc of dokumenLegalList) {
      const alarm = alarmByDocKey[getDocKey(doc)];
      if (alarm?.tanggalDaluwarsaISO) {
        if (!map[alarm.tanggalDaluwarsaISO]) {
          map[alarm.tanggalDaluwarsaISO] = [];
        }
        map[alarm.tanggalDaluwarsaISO].push({ doc, alarm });
      }
    }
    return map;
  }, [dokumenLegalList, alarmByDocKey]);

  // Daftar bulan unik yang memiliki tenggat dalam jendela alarm (memudahkan demo)
  const alarmMonthsSummary = useMemo(() => {
    const monthMap = new Map<
      string,
      { year: number; month: number; count: number; highestStage: TahapAlarm }
    >();
    for (const doc of dokumenLegalList) {
      const alarm = alarmByDocKey[getDocKey(doc)];
      if (alarm?.tanggalDaluwarsaISO && alarm.tahap) {
        const [y, m] = alarm.tanggalDaluwarsaISO.split('-').map(Number);
        const key = `${y}-${String(m).padStart(2, '0')}`;
        const existing = monthMap.get(key);
        if (!existing) {
          monthMap.set(key, {
            year: y,
            month: m - 1,
            count: 1,
            highestStage: alarm.tahap,
          });
        } else {
          existing.count += 1;
          if (
            TAHAP_ALARM_PRIORITY[alarm.tahap] >
            TAHAP_ALARM_PRIORITY[existing.highestStage]
          ) {
            existing.highestStage = alarm.tahap;
          }
        }
      }
    }
    return Array.from(monthMap.values()).sort(
      (a, b) => a.year * 12 + a.month - (b.year * 12 + b.month)
    );
  }, [dokumenLegalList, alarmByDocKey]);

  // Filter menu berdasarkan konstanta PERMISSIONS & route guard
  const visibleMenus = useMemo(
    () =>
      LPRO_MENU_ITEMS.filter((item) =>
        hasLProPermission(activeRole, item.permissionKey)
      ),
    [activeRole]
  );

  // Cek apakah activeMenu diizinkan untuk role aktif (Route Guard)
  const activeMenuObj = useMemo(
    () => LPRO_MENU_ITEMS.find((m) => m.id === activeMenu) || null,
    [activeMenu]
  );
  const isCurrentMenuAllowed = useMemo(
    () =>
      activeMenuObj
        ? hasLProPermission(activeRole, activeMenuObj.permissionKey)
        : false,
    [activeMenuObj, activeRole]
  );

  // Dukungan akses langsung lewat URL (?menu=... atau hash) + redirect path lama kontrak & Route Guard
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const resolveMenuFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const rawParam =
        params.get('menu') ||
        params.get('sub') ||
        window.location.hash.replace(/^#\/?/, '');
      if (!rawParam) return;
      const norm = decodeURIComponent(rawParam).trim().toLowerCase();
      if (norm === 'kontrak' || norm === 'ir-legal/kontrak' || norm === 'l-pro/kontrak') {
        setActiveMenu('Kontrak Saya');
        return;
      }
      if (
        norm === 'manajemen kontrak' ||
        norm === 'manajemen_kontrak' ||
        norm === 'manajemen-kontrak' ||
        norm === 'inventory (manajemen kontrak)' ||
        norm === 'inventory_kontrak' ||
        norm === 'inventory-kontrak' ||
        norm === 'ir-legal/kontrak/inventory' ||
        norm === 'l-pro/manajemen-kontrak'
      ) {
        setActiveMenu('Manajemen Kontrak');
        return;
      }
      if (
        norm === 'kontrak saya' ||
        norm === 'kontrak_saya' ||
        norm === 'kontrak-saya' ||
        norm === 'ir-legal/kontrak/kontrak-saya' ||
        norm === 'l-pro/kontrak-saya'
      ) {
        setActiveMenu('Kontrak Saya');
        return;
      }
      if (
        norm === 'riwayat kontrak' ||
        norm === 'riwayat_kontrak' ||
        norm === 'riwayat-kontrak' ||
        norm === 'ir-legal/kontrak/riwayat-kontrak' ||
        norm === 'l-pro/riwayat-kontrak'
      ) {
        setActiveMenu('Riwayat Kontrak');
        return;
      }
      if (
        norm === 'pelaporan perusahaan' ||
        norm === 'pelaporan_perusahaan' ||
        norm === 'pelaporan-perusahaan' ||
        norm === 'l-pro/pelaporan-perusahaan'
      ) {
        setActiveMenu('Pelaporan Perusahaan');
        setOpenSubMenuAccordion('Pelaporan Perusahaan');
        return;
      }
      if (
        norm === 'lkpm' ||
        norm === 'l-pro/pelaporan-perusahaan/lkpm' ||
        norm === 'pelaporan-perusahaan/lkpm'
      ) {
        setActiveMenu('Pelaporan Perusahaan');
        setOpenSubMenuAccordion('Pelaporan Perusahaan');
        setPelaporanSubMenu('LKPM');
        return;
      }
      if (
        norm === 'wlkp' ||
        norm === 'l-pro/pelaporan-perusahaan/wlkp' ||
        norm === 'pelaporan-perusahaan/wlkp'
      ) {
        setActiveMenu('Pelaporan Perusahaan');
        setOpenSubMenuAccordion('Pelaporan Perusahaan');
        setPelaporanSubMenu('WLKP');
        return;
      }
      if (
        norm === 'siinas' ||
        norm === 'l-pro/pelaporan-perusahaan/siinas' ||
        norm === 'pelaporan-perusahaan/siinas'
      ) {
        setActiveMenu('Pelaporan Perusahaan');
        setOpenSubMenuAccordion('Pelaporan Perusahaan');
        setPelaporanSubMenu('SIINAS');
        return;
      }
      const matched = LPRO_MENU_ITEMS.find(
        (m) =>
          m.id.toLowerCase() === norm ||
          m.label.toLowerCase() === norm ||
          m.permissionKey.toLowerCase() === norm
      );
      if (matched) {
        setActiveMenu(matched.id);
      }
    };
    resolveMenuFromUrl();
    window.addEventListener('hashchange', resolveMenuFromUrl);
    window.addEventListener('popstate', resolveMenuFromUrl);
    return () => {
      window.removeEventListener('hashchange', resolveMenuFromUrl);
      window.removeEventListener('popstate', resolveMenuFromUrl);
    };
  }, []);

  // ROUTE GUARD: Catat setiap penolakan akses ke audit_log (user, role, menu dituju, waktu)
  const lastDeniedSignatureRef = React.useRef<string>('');
  useEffect(() => {
    if (!currentUser) return;
    if (isSanitizedRole && selectedDocKey) {
      setSelectedDocKey(null);
    }
    if (!isCurrentMenuAllowed) {
      const sig = `${currentUser.nik}:${activeRole}:${activeMenu}`;
      if (lastDeniedSignatureRef.current !== sig) {
        lastDeniedSignatureRef.current = sig;
        recordAuditLog(
          `${currentUser.nama} (${currentUser.nik}) [${activeRole}]`,
          'AKSES_DITOLAK',
          `Role: ${activeRole} (${currentUser.level_jabatan}) | Menu dituju: ${activeMenu}`
        );
      }
    } else {
      lastDeniedSignatureRef.current = '';
    }
  }, [
    isCurrentMenuAllowed,
    activeMenu,
    activeRole,
    currentUser,
    isSanitizedRole,
    selectedDocKey,
  ]);

  // Shortcut Ctrl+K (Pencarian Global: Menu Payroll & Personel muncul untuk semua role; data slip gaji tidak pernah muncul)
  useEffect(() => {
    if (!currentUser) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeRole, currentUser]);

  // 7. RESET SAAT GANTI AKUN / KELUAR:
  // Semua state turunan wajib di-reset: halaman terakhir, filter, drawer/modal terbuka,
  // dokumen sedang dilihat, notifikasi terbaca, hasil pencarian, cache kontrak.
  const resetAllDerivedState = () => {
    setMobileMenuOpen(false);
    setIsNotificationOpen(false);
    setShowAcknowledgedNotifs(false);
    setAcknowledgedNotifIds({});
    setDashboardPlantFilter('SEMUA');
    setDashboardDampakFilter('SEMUA');
    setSelectedCalendarDateISO(null);
    setActiveCategory('A');
    setSearchQuery('');
    setStatusFilter('SEMUA');
    setSelectedDocKey(null);
    setIsFormModalOpen(false);
    setInventoryViewTab('MODUL_DOKUMEN');
    setOpenSubMenuAccordion(null);
    setPerjanjianEntitas('SEMUA');
    setArchivingDoc(null);
    setArchiveReasonInput('');
    setArchiveErrorMsg(null);
    setSanitizedSummaryDoc(null);
    setIsQuickSearchOpen(false);
    setQuickSearchInput('');
    setViewingKontrakId(null);
    setViewerOpenedAt('');
    setIsTabBlurred(false);
    setSimulateBlurTest(false);
    setKontrakSearchQuery('');
    setKontrakJenisFilter('SEMUA');
    setKontrakUserFilter('SEMUA');
    setIsKontrakModalOpen(false);
    setExecPlantFilter('SEMUA');
    setExecKategoriFilter('SEMUA');
    setMatriksKategoriFilter('SEMUA');
    setMatriksDampakFilter('SEMUA');
    setMatriksSearchQuery('');
    setEditingImplikasiKey(null);
    setKewajibanStatusFilter('SEMUA');
    setKewajibanSearchQuery('');
    setAuditSearchQuery('');
    setRoleChangeModalState(null);
    setRoleChangeReason('');
    setRoleChangeError(null);
    setRoleActionBanner(null);
  };

  const isKontrakStandalone =
    !canAccessLProMenus ||
    activeMenu === 'Kontrak Saya' ||
    activeMenu === 'Riwayat Kontrak' ||
    activeMenu === 'Manajemen Kontrak';

  // Login sebagai akun dari halaman Login Demo & arahkan ke halaman awal sesuai role:
  const handleLoginAsAccount = (nik: string) => {
    const targetAccount = penggunaLProList.find((u) => u.nik === nik);
    if (!targetAccount) return;
    resetAllDerivedState();
    session.login(targetAccount.nik);
    const nextMenu = isKontrakStandalone
      ? 'Kontrak Saya'
      : getInitialMenuForRole(targetAccount.role);
    setActiveMenu(nextMenu);
    recordAuditLog(
      `${targetAccount.nama} (${targetAccount.nik}) [${targetAccount.role}]`,
      'LOGIN_SESI_DEMO',
      `Login sebagai ${targetAccount.jabatan} (${targetAccount.role} · ${targetAccount.level_jabatan})`
    );
  };

  // Ganti Akun / Keluar: bersihkan sessionStorage, reset seluruh state turunan, kembali ke halaman penuh Login Demo
  const handleLogoutAndSwitchAccount = () => {
    if (currentUser) {
      recordAuditLog(
        `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
        'LOGOUT_GANTI_AKUN',
        'Keluar dari sesi aktif & mereset seluruh state turunan'
      );
    }
    resetAllDerivedState();
    session.logout();
  };

  const analisaMenus = isKontrakStandalone
    ? []
    : visibleMenus.filter(
        (m) => m.sidebarGroup === 'Analisa' && m.id !== 'Notifikasi Tenggat'
      );
  const operasionalMenus = isKontrakStandalone
    ? []
    : visibleMenus.filter((m) => m.sidebarGroup === 'Operasional');
  const administrasiMenus = isKontrakStandalone
    ? []
    : visibleMenus.filter((m) => m.sidebarGroup === 'Administrasi');
  const contractMenus = isKontrakStandalone
    ? visibleMenus.filter((m) => m.sidebarGroup === 'Kontrak')
    : [];

  // Dokumen terpilih untuk halaman detail
  const selectedDoc = useMemo(
    () =>
      selectedDocKey
        ? dokumenLegalList.find((d) => getDocKey(d) === selectedDocKey) || null
        : null,
    [dokumenLegalList, selectedDocKey]
  );

  // Relasi Dokumen Induk (hulu) untuk dokumen yang sedang dibuka (mendukung kode A-05/A-06 maupun nama_dokumen)
  const linkedParentItems = useMemo(() => {
    if (!selectedDoc) return [];
    const parentTokens = parseParentDocNames(selectedDoc.dokumen_induk);
    return parentTokens.map((token) => {
      const tokenLower = token.toLowerCase();
      const matchedDoc =
        dokumenLegalList.find(
          (d) =>
            (d.kode && d.kode.toLowerCase() === tokenLower) ||
            formatDocCode(d).toLowerCase() === tokenLower ||
            d.nama_dokumen.toLowerCase() === tokenLower
        ) || null;
      return {
        name: matchedDoc
          ? `${formatDocCode(matchedDoc)} — ${matchedDoc.nama_dokumen}`
          : token,
        doc: matchedDoc,
      };
    });
  }, [selectedDoc, dokumenLegalList]);

  // Relasi Dokumen Turunan (hilir) yang mengacu ke dokumen yang sedang dibuka
  const linkedChildDocs = useMemo(() => {
    if (!selectedDoc) return [];
    const currentNameLower = selectedDoc.nama_dokumen.toLowerCase();
    const currentCodeLower = formatDocCode(selectedDoc).toLowerCase();
    const rawCodeLower = selectedDoc.kode?.toLowerCase() || '';
    return dokumenLegalList.filter((d) => {
      if (getDocKey(d) === getDocKey(selectedDoc)) return false;
      const parents = parseParentDocNames(d.dokumen_induk);
      return parents.some((p) => {
        const pLower = p.toLowerCase();
        return (
          pLower === currentNameLower ||
          pLower === currentCodeLower ||
          (rawCodeLower && pLower === rawCodeLower)
        );
      });
    });
  }, [selectedDoc, dokumenLegalList]);

  const handleNavigateToLinkedDoc = (targetDoc: DokumenLegal) => {
    setActiveCategory(targetDoc.kategori);
    setSelectedDocKey(getDocKey(targetDoc));
  };

  // Filter daftar dokumen sesuai tab kategori, pencarian, dan status
  const filteredDokumen = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dokumenLegalList
      .filter((doc) => {
        if (doc.kategori !== activeCategory) return false;
        if (statusFilter !== 'SEMUA' && doc.status !== statusFilter) return false;
        if (q) {
          const code = formatDocCode(doc).toLowerCase();
          return (
            code.includes(q) ||
            doc.nama_dokumen.toLowerCase().includes(q) ||
            doc.nomor_dokumen.toLowerCase().includes(q) ||
            doc.penerbit.toLowerCase().includes(q) ||
            doc.plant_lokasi.toLowerCase().includes(q) ||
            doc.pic.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.no_urut - b.no_urut);
  }, [dokumenLegalList, activeCategory, statusFilter, searchQuery]);

  // Buka modal Tambah Perizinan (Baru Terbit / Perpanjangan)
  const handleOpenPermitModal = (mode: PermitModalMode) => {
    if (!canCreateOrEdit) return;
    setPermitModalMode(mode);
    setIsAddDropdownOpen(false);
    setIsPermitModalOpen(true);
  };

  // Simpan Perizinan Baru Terbit dari LProPermitModal
  const handleSaveNewPermit = (
    newDoc: DokumenLegal,
    fileInfo: { name: string; size: number; url: string; type: string }
  ) => {
    if (!canCreateOrEdit) return;
    const actorLabel = currentUser
      ? `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`
      : 'Staf IR-Legal';
    const waktuUnggah = formatWaktuAudit(new Date());
    const docWithVersion: DokumenLegal = {
      ...newDoc,
      riwayat_versi: [
        {
          versi: 'v1.0',
          nomor_izin: newDoc.nomor_dokumen,
          tanggal_terbit: formatTanggalIndo(newDoc.tanggal_terbit),
          tanggal_kedaluwarsa: newDoc.tanggal_daluwarsa
            ? formatTanggalIndo(newDoc.tanggal_daluwarsa)
            : null,
          diunggah_oleh: actorLabel,
          waktu_unggah: waktuUnggah,
          nama_file: fileInfo.name,
          status_versi: 'Aktif',
        },
      ],
    };

    setDokumenLegalList((prev) => [...prev, docWithVersion]);
    setActiveCategory(docWithVersion.kategori);
    setInventoryViewTab('KATEGORI');

    // Catat ke Audit Log (siapa, kapan, aksi, izin, nama file)
    recordAuditLog(
      actorLabel,
      'PERIZINAN_BARU_TERBIT',
      `Izin: [${formatDocCode(docWithVersion)}] ${docWithVersion.nama_dokumen} (No: ${docWithVersion.nomor_dokumen}) | File: ${fileInfo.name}`
    );

    // Kirim notifikasi in-app ke Manajerial IRGA & Top Management
    const masaBerlakuText = docWithVersion.tanggal_daluwarsa
      ? formatTanggalIndo(docWithVersion.tanggal_daluwarsa)
      : 'Tanpa batas waktu';
    const notifMessage = `Perizinan ${docWithVersion.nama_dokumen} telah terbit, berlaku s.d. ${masaBerlakuText}`;
    const docKey = getDocKey(docWithVersion);
    const computedAlarm = hitungTahapAlarm(docWithVersion, hariIni, ambangAlarm);

    setPermitUpdateNotifications((prev) => [
      {
        id: `permit-new-${Date.now()}`,
        docKey,
        doc: docWithVersion,
        alarm: computedAlarm,
        jenisNotifikasi: 'PERIZINAN_UPDATE',
        judul: notifMessage,
        pesan: notifMessage,
        penerimaRoles: ['MANAJERIAL_IRGA', 'TOP_MANAGEMENT', 'ADMIN_IRLEGAL', 'STAFF_IRLEGAL'],
      },
      ...prev,
    ]);

    setPermitSuccessBanner(
      `Tersimpan & Notifikasi terkirim ke Manajerial IRGA & Top Management: "${notifMessage}"`
    );
    setTimeout(() => setPermitSuccessBanner(null), 6000);
  };

  // Simpan Perpanjangan Perizinan dari LProPermitModal
  const handleSaveRenewalPermit = (
    targetDocKey: string,
    updatedFields: {
      nomor_dokumen: string;
      tanggal_terbit: string;
      tanggal_daluwarsa: string;
      lampiran: string;
    },
    fileInfo: { name: string; size: number; url: string; type: string }
  ) => {
    if (!canCreateOrEdit) return;
    const actorLabel = currentUser
      ? `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`
      : 'Staf IR-Legal';
    const waktuUnggah = formatWaktuAudit(new Date());

    let renewedDoc: DokumenLegal | null = null;

    setDokumenLegalList((prev) =>
      prev.map((item) => {
        if (getDocKey(item) !== targetDocKey) return item;

        // Pastikan dokumen lama tidak dihapus: pindahkan ke Riwayat Versi dengan status 'Digantikan'
        const existingHistory =
          item.riwayat_versi && item.riwayat_versi.length > 0
            ? item.riwayat_versi.map((v) => ({
                ...v,
                status_versi: 'Digantikan' as const,
              }))
            : [
                {
                  versi: 'v1.0',
                  nomor_izin: item.nomor_dokumen,
                  tanggal_terbit: formatTanggalIndo(item.tanggal_terbit),
                  tanggal_kedaluwarsa: item.tanggal_daluwarsa
                    ? formatTanggalIndo(item.tanggal_daluwarsa)
                    : null,
                  diunggah_oleh: item.pic || 'IR-Legal',
                  waktu_unggah: formatTanggalIndo(item.tanggal_terbit),
                  nama_file: item.lampiran || `${formatDocCode(item)}_Dokumen_Lama.pdf`,
                  status_versi: 'Digantikan' as const,
                },
              ];

        const nextVerNum = existingHistory.length + 1;
        const newVersionEntry = {
          versi: `v${nextVerNum}.0`,
          nomor_izin: updatedFields.nomor_dokumen || item.nomor_dokumen,
          tanggal_terbit: updatedFields.tanggal_terbit,
          tanggal_kedaluwarsa: updatedFields.tanggal_daluwarsa,
          diunggah_oleh: actorLabel,
          waktu_unggah: waktuUnggah,
          nama_file: fileInfo.name,
          status_versi: 'Aktif' as const,
        };

        const updatedDoc: DokumenLegal = {
          ...item,
          nomor_dokumen: updatedFields.nomor_dokumen || item.nomor_dokumen,
          tanggal_terbit: updatedFields.tanggal_terbit,
          tanggal_daluwarsa: updatedFields.tanggal_daluwarsa,
          jenis_masa_berlaku: 'berjangka',
          status: 'aktif',
          lampiran: updatedFields.lampiran,
          riwayat_versi: [newVersionEntry, ...existingHistory],
        };
        renewedDoc = updatedDoc;
        return updatedDoc;
      })
    );

    if (renewedDoc) {
      const finalDoc = renewedDoc as DokumenLegal;
      setActiveCategory(finalDoc.kategori);
      setInventoryViewTab('KATEGORI');

      // Catat aksi ke Audit Log (siapa, kapan, aksi, izin, nama file)
      recordAuditLog(
        actorLabel,
        'PERPANJANGAN_PERIZINAN',
        `Izin: [${formatDocCode(finalDoc)}] ${finalDoc.nama_dokumen} (No: ${finalDoc.nomor_dokumen}) | File: ${fileInfo.name} | Berlaku s.d. ${updatedFields.tanggal_daluwarsa}`
      );

      // Kirim notifikasi in-app ke Manajerial IRGA & Top Management
      const notifMessage = `Perizinan ${finalDoc.nama_dokumen} telah diperpanjang, berlaku s.d. ${updatedFields.tanggal_daluwarsa}`;
      const docKey = getDocKey(finalDoc);
      const computedAlarm = hitungTahapAlarm(finalDoc, hariIni, ambangAlarm);

      setPermitUpdateNotifications((prev) => [
        {
          id: `permit-renew-${Date.now()}`,
          docKey,
          doc: finalDoc,
          alarm: computedAlarm,
          jenisNotifikasi: 'PERIZINAN_UPDATE',
          judul: notifMessage,
          pesan: notifMessage,
          penerimaRoles: ['MANAJERIAL_IRGA', 'TOP_MANAGEMENT', 'ADMIN_IRLEGAL', 'STAFF_IRLEGAL'],
        },
        ...prev,
      ]);

      setPermitSuccessBanner(
        `Perpanjangan disimpan & Notifikasi terkirim ke Manajerial IRGA & Top Management: "${notifMessage}"`
      );
      setTimeout(() => setPermitSuccessBanner(null), 6000);
    }
  };

  // Buka modal Tambah Dokumen
  const handleOpenAddModal = () => {
    if (!canCreateOrEdit) return;
    handleOpenPermitModal('baru');
  };

  // Buka modal Ubah Dokumen
  const handleOpenEditModal = (doc: DokumenLegal) => {
    if (!canCreateOrEdit) return;
    setFormMode('ubah');
    setEditingOriginalKey(getDocKey(doc));
    setFormData({ ...doc });
    setIsFormModalOpen(true);
  };

  // Simpan form Tambah / Ubah Dokumen
  const handleSaveDokumen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateOrEdit) return;
    if (!formData.nama_dokumen.trim() || !formData.nomor_dokumen.trim()) return;

    const cleaned: DokumenLegal = {
      ...formData,
      nama_dokumen: formData.nama_dokumen.trim(),
      nomor_dokumen: formData.nomor_dokumen.trim(),
      penerbit: formData.penerbit.trim(),
      plant_lokasi: formData.plant_lokasi.trim(),
      pic: formData.pic.trim(),
      hal_diverifikasi: formData.hal_diverifikasi.trim(),
      tanggal_terbit: formData.tanggal_terbit.trim(),
      tanggal_daluwarsa:
        formData.jenis_masa_berlaku === 'sekali' || !formData.tanggal_daluwarsa?.trim()
          ? null
          : formData.tanggal_daluwarsa.trim(),
      dokumen_induk: formData.dokumen_induk?.trim() ? formData.dokumen_induk.trim() : null,
      dasar_hukum: formData.dasar_hukum.trim(),
      implikasi_hukum: formData.implikasi_hukum.trim(),
    };

    if (formMode === 'tambah') {
      setDokumenLegalList((prev) => [...prev, cleaned]);
      setActiveCategory(cleaned.kategori);
    } else if (editingOriginalKey) {
      setDokumenLegalList((prev) =>
        prev.map((item) => (getDocKey(item) === editingOriginalKey ? cleaned : item))
      );
      if (selectedDocKey === editingOriginalKey) {
        setSelectedDocKey(getDocKey(cleaned));
      }
    }

    setIsFormModalOpen(false);
  };

  // Simpan perubahan nama Kategori C (khusus ADMIN_IRLEGAL)
  const handleSaveCategoryCName = () => {
    if (!isAdminIrLegal) return;
    const trimmed = tempCategoryCName.trim();
    if (trimmed) {
      setCategoryNames((prev) => ({ ...prev, C: trimmed }));
    }
    setIsEditingCategoryC(false);
  };

  // =========================================================================
  // 2. HALAMAN LOGIN DEMO (Ditampilkan penuh bila belum ada sesi aktif)
  // =========================================================================
  if (!currentUser) {
    return (
      <div className="lpro-theme min-h-screen bg-lpro-bg text-lpro-body flex flex-col font-sans">
        <header className="bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_6px_20px_-4px_rgba(29,78,216,0.35)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 backdrop-blur-sm">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-semibold text-white lpro-heading tracking-tight">
                  {isKontrakStandalone
                    ? 'IR-LEGAL · Kontrak saya'
                    : 'L-PRO · Licensing & Permit Early Warning System'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold uppercase tracking-wider">
                  LOGIN DEMO - akan diganti SSO MY IPG
                </span>
              </div>
              <p className="text-xs text-blue-100">
                PT Indoprima Gemilang · Divisi IR &amp; Legal — Satu Sumber Kebenaran Identitas Sesi (SessionContext)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-mono font-bold tabular-nums">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <Clock className="w-3.5 h-3.5 text-blue-100 shrink-0" />
              <span>{realtimeClock.fullLabel}</span>
            </div>
            {onBackToIrga && (
              <button
                type="button"
                onClick={onBackToIrga}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Portal MY IPG</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-6">
          <div className="lpro-card p-6 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-full bg-lpro-primary-tint text-lpro-primary text-xs font-bold uppercase tracking-wider">
                LOGIN DEMO - akan diganti SSO MY IPG
              </span>
              {IS_DEMO_SEED_ACTIVE && (
                <span className="px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning text-[11px] font-bold">
                  DATA DEMO AKTIF
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-lpro-title">
              {isKontrakStandalone
                ? 'Pilih Akun Pengguna untuk Masuk ke Kontrak saya'
                : 'Pilih Akun Berwenang untuk Masuk ke L-PRO'}
            </h1>
            <p className="text-sm text-lpro-body leading-relaxed">
              {isKontrakStandalone
                ? 'Menu Kontrak saya tersedia untuk seluruh level karyawan di dalam fitur IR-Legal.'
                : 'Menu L-PRO khusus untuk Admin IR-Legal, Staff IR-Legal, AM, M, GM, dan TOP Management sesuai kegunaan dan hak akses masing-masing.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {penggunaLProList
              .filter(
                (akun) =>
                  isKontrakStandalone ||
                  akun.role === 'ADMIN_IRLEGAL' ||
                  akun.role === 'STAFF_IRLEGAL' ||
                  akun.role === 'MANAJERIAL_IRGA' ||
                  akun.role === 'TOP_MANAGEMENT'
              )
              .map((akun) => {
              const userContracts = getKontrakUntukPengguna(akun.nik, kontrakList);
              const primaryContract = userContracts[0] || null;
              const sisaInfo = primaryContract
                ? hitungSisaMasaKontrak(primaryContract, hariIni)
                : null;
              const initialTargetMenu = isKontrakStandalone
                ? 'Kontrak Saya'
                : getInitialMenuForRole(akun.role);
              const initialMenuLabel =
                initialTargetMenu === 'Kontrak Saya'
                  ? 'Kontrak saya'
                  : initialTargetMenu === 'Laporan Eksekutif'
                  ? 'Dashboard Analisa'
                  : initialTargetMenu;

              return (
                <button
                  key={akun.nik}
                  type="button"
                  onClick={() => handleLoginAsAccount(akun.nik)}
                  className="group text-left lpro-kpi-card border-t-[3px] border-t-lpro-primary hover:border-lpro-primary p-5 transition-all flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-3 w-full">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary font-mono text-[10px] font-bold tracking-wide">
                        {akun.role}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning font-mono text-[10px] font-bold">
                        LEVEL: {akun.level_jabatan}
                      </span>
                    </div>

                    <div>
                      <div className="text-sm font-semibold text-lpro-title lpro-heading group-hover:text-lpro-primary transition-colors">
                        {akun.nama}
                      </div>
                      <div className="text-xs font-medium text-lpro-body mt-0.5">
                        {akun.jabatan}
                      </div>
                      <div className="text-[11px] font-mono text-lpro-muted mt-1">
                        NIK: <strong className="text-lpro-title">{akun.nik}</strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-lpro-border text-xs text-lpro-body space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-lpro-muted">Departemen:</span>
                        <span className="font-semibold text-lpro-title">{akun.departemen}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-lpro-muted">Plant / Lokasi:</span>
                        <span className="font-semibold text-lpro-title">{akun.plant}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-lpro-muted">Kontrak Pribadi:</span>
                        <span className="font-mono font-bold text-lpro-primary">
                          {primaryContract
                            ? `${primaryContract.jenis_kontrak} (${
                                sisaInfo?.sisaHari !== null && sisaInfo?.sisaHari !== undefined
                                  ? `Sisa ${sisaInfo.sisaHari} hari`
                                  : 'Tetap'
                              })`
                            : 'Belum ada'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-lpro-border w-full flex items-center justify-between text-xs font-bold text-lpro-primary">
                    <span>Masuk → {initialMenuLabel}</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="lpro-theme h-screen max-h-screen overflow-hidden bg-lpro-bg text-lpro-body lpro-app-shell font-sans">
      {/* Mobile/Tablet (< 1024px) Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-lpro-title/40 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Corporate White Sidebar (Drawer on < 1024px, stationary 100vh column on >= 1024px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-[var(--z-modal)] w-[256px] h-screen max-h-screen overflow-hidden bg-lpro-surface border-r border-lpro-border flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:max-h-screen lg:z-[var(--z-sidebar)] lg:w-[var(--sidebar-w)] lg:min-w-[var(--sidebar-w)] lg:max-w-[var(--sidebar-w)] lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header (MY IPG Corporate Blue Style) */}
        <div className="h-16 px-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white shadow-[0_6px_20px_-4px_rgba(29,78,216,0.35)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 backdrop-blur-sm">
              <Scale className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white lpro-heading tracking-tight truncate">
                {isKontrakStandalone ? 'Kontrak saya' : 'L-PRO Corporate'}
              </div>
              <div className="text-[11px] text-blue-100 font-medium truncate">
                {isKontrakStandalone ? 'IR-LEGAL' : 'HRGA & Legal Management'}
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 lg:hidden cursor-pointer"
            aria-label="Tutup Menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links (Dibangun otomatis dari PERMISSIONS & role aktif; menu tidak diizinkan tidak dirender) */}
        <nav className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-3 space-y-5">
          {/* Kelompok OVERVIEW (Analisa & Dashboard L-PRO) */}
          {analisaMenus.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
                OVERVIEW
              </div>
              {analisaMenus.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveMenu(item.id);
                      setSelectedDocKey(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                        : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
              {hasLProPermission(activeRole, 'notifikasi_tenggat') && (
                <button
                  type="button"
                  onClick={() => {
                    setIsNotificationOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                    isNotificationOpen
                      ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                      : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Bell
                      className={`w-4 h-4 shrink-0 ${
                        isNotificationOpen ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                    <span className="truncate">Notifikasi Tenggat</span>
                  </span>
                  {unacknowledgedNotifications.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-lpro-danger text-white text-[10px] font-bold tabular-nums text-center shrink-0">
                      {unacknowledgedNotifications.length}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Kelompok: "OPERASIONAL L-PRO" (Khusus STAFF_IRLEGAL dan ADMIN_IRLEGAL) */}
          {operasionalMenus.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
                OPERASIONAL L-PRO
              </div>
              {operasionalMenus.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                const isItemActive =
                  isActive &&
                  !(item.id === 'Inventory Dokumen' && inventoryViewTab === 'ARSIP');

                if (item.id === 'Perjanjian') {
                  const isAccordionOpen = openSubMenuAccordion === 'Perjanjian';
                  const totalLencanaPerjanjian = Object.values(
                    lencanaPerjanjianPerEntitas
                  ).reduce((acc, n) => acc + n, 0);

                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenSubMenuAccordion((prev) =>
                            prev === 'Perjanjian' ? null : 'Perjanjian'
                          );
                          setActiveMenu('Perjanjian');
                          setPerjanjianEntitas('SEMUA');
                          setSelectedDocKey(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                          isItemActive
                            ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                            : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isItemActive ? 'text-white' : 'text-lpro-muted'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {totalLencanaPerjanjian > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                                isItemActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                              title="Total Akan Expired + Expired pada Perjanjian"
                            >
                              {totalLencanaPerjanjian}
                            </span>
                          )}
                          <span
                            className={`text-[10px] inline-block transition-transform duration-200 ${
                              isAccordionOpen ? 'rotate-180' : 'rotate-0'
                            } ${isItemActive ? 'text-white' : 'text-lpro-muted'}`}
                          >
                            ▼
                          </span>
                        </div>
                      </button>

                      {/* Sub-sub menu accordion Perjanjian (menjorok ke kanan, satu terbuka, panah ▼ berputar halus) */}
                      {isAccordionOpen && (
                        <div className="ml-4 pl-3 border-l-2 border-lpro-border space-y-1 py-1">
                          {ENTITAS_PERJANJIAN_SUBMENU.map((namaEntitas) => {
                            const isSubActive =
                              activeMenu === 'Perjanjian' &&
                              perjanjianEntitas === namaEntitas;
                            const badgeCount =
                              lencanaPerjanjianPerEntitas[namaEntitas] ?? 0;

                            return (
                              <button
                                key={namaEntitas}
                                type="button"
                                onClick={() => {
                                  setActiveMenu('Perjanjian');
                                  setPerjanjianEntitas(namaEntitas);
                                  setSelectedDocKey(null);
                                  setMobileMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                                  isSubActive
                                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-blue-200'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                              >
                                <span className="truncate">{namaEntitas}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shrink-0 ${
                                    badgeCount > 0
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                  title={`Akan Expired + Expired (${namaEntitas}): ${badgeCount}`}
                                >
                                  {badgeCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Menu Industrial Relation dengan Sub-Menu Accordion (Internal | Eksternal)
                if (item.id === 'Industrial Relation') {
                  const isAccordionOpen =
                    openSubMenuAccordion === 'Industrial Relation';
                  const totalLencanaIR =
                    (lencanaIndustrialRelation.INTERNAL ?? 0) +
                    (lencanaIndustrialRelation.EKSTERNAL ?? 0);

                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenSubMenuAccordion((prev) =>
                            prev === 'Industrial Relation'
                              ? null
                              : 'Industrial Relation'
                          );
                          setActiveMenu('Industrial Relation');
                          setSelectedDocKey(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left cursor-pointer ${
                          isItemActive
                            ? 'bg-lpro-primary text-white shadow-sm'
                            : 'text-lpro-text hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isItemActive
                                ? 'text-white'
                                : 'text-lpro-muted'
                            }`}
                          />
                          <span className="truncate leading-tight">
                            {item.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {totalLencanaIR > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                                isItemActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                              title="Total Akan Expired + Expired pada Industrial Relation"
                            >
                              {totalLencanaIR}
                            </span>
                          )}
                          <span
                            className={`text-[10px] inline-block transition-transform duration-200 ${
                              isAccordionOpen ? 'rotate-180' : 'rotate-0'
                            } ${isItemActive ? 'text-white' : 'text-lpro-muted'}`}
                          >
                            ▼
                          </span>
                        </div>
                      </button>

                      {/* Sub-menu accordion Industrial Relation (Internal | Eksternal) */}
                      {isAccordionOpen && (
                        <div className="ml-4 pl-3 border-l-2 border-lpro-border space-y-1 py-1">
                          {SUBMENU_INDUSTRIAL_RELATION.map((sub) => {
                            const isSubActive =
                              activeMenu === 'Industrial Relation' &&
                              irSubMenu === sub.id;
                            const badgeCount =
                              lencanaIndustrialRelation[sub.id] ?? 0;

                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  setActiveMenu('Industrial Relation');
                                  setIrSubMenu(sub.id);
                                  setSelectedDocKey(null);
                                  setMobileMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                                  isSubActive
                                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-blue-200'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                              >
                                <span className="truncate">{sub.label}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shrink-0 ${
                                    badgeCount > 0
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                  title={`Akan Expired + Expired (${sub.label}): ${badgeCount}`}
                                >
                                  {badgeCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.id === 'Asset Management') {
                  const isAccordionOpen =
                    openSubMenuAccordion === 'Asset Management';
                  const totalLencanaAset = lencanaLokasiAset.semua ?? 0;

                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenSubMenuAccordion((prev) =>
                            prev === 'Asset Management'
                              ? null
                              : 'Asset Management'
                          );
                          setActiveMenu('Asset Management');
                          setSelectedDocKey(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                          isItemActive
                            ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                            : 'text-[#334155] hover:bg-lpro-primary-tint hover:text-lpro-primary'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isItemActive ? 'text-white' : 'text-[#64748B]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {totalLencanaAset > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                                isItemActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                              title={`Total dokumen aset Akan Expired + Expired + Belum Diajukan: ${totalLencanaAset}`}
                            >
                              {totalLencanaAset}
                            </span>
                          )}
                          <span
                            className={`text-[10px] transition-transform duration-200 inline-block ${
                              isAccordionOpen ? 'rotate-180' : 'rotate-0'
                            } ${
                              isItemActive ? 'text-white/90' : 'text-slate-400'
                            }`}
                          >
                            ▼
                          </span>
                        </div>
                      </button>

                      {/* Sub-menu accordion Asset Management ("Semua Lokasi" paling atas + 10 lokasi) */}
                      {isAccordionOpen && (
                        <div className="ml-4 pl-3 border-l-2 border-lpro-border space-y-1 py-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenu('Asset Management');
                              setAsetLokasiId('SEMUA');
                              setSelectedDocKey(null);
                              setMobileMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                              activeMenu === 'Asset Management' &&
                              asetLokasiId === 'SEMUA'
                                ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-blue-200'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="truncate">Semua Lokasi</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shrink-0 ${
                                totalLencanaAset > 0
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                              title={`Akan Expired + Expired + Belum Diajukan (Semua Lokasi): ${totalLencanaAset}`}
                            >
                              {totalLencanaAset}
                            </span>
                          </button>

                          {daftarLokasiAset.map((lok) => {
                            const isSubActive =
                              activeMenu === 'Asset Management' &&
                              asetLokasiId === lok.id;
                            const badgeCount =
                              lencanaLokasiAset.perLokasi[lok.id] ?? 0;

                            return (
                              <button
                                key={lok.id}
                                type="button"
                                onClick={() => {
                                  setActiveMenu('Asset Management');
                                  setAsetLokasiId(lok.id);
                                  setSelectedDocKey(null);
                                  setMobileMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                                  isSubActive
                                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-blue-200'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                              >
                                <span className="truncate">{lok.nama}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shrink-0 ${
                                    badgeCount > 0
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                  title={`Akan Expired + Expired + Belum Diajukan (${lok.nama}): ${badgeCount}`}
                                >
                                  {badgeCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Submenu "Pelaporan Perusahaan" dengan Sub-Submenu (LKPM | WLKP | SIINAS)
                if (item.id === 'Pelaporan Perusahaan') {
                  const isAccordionOpen =
                    openSubMenuAccordion === 'Pelaporan Perusahaan';
                  const totalLencanaPelaporan =
                    lencanaPelaporanPerusahaan.totalPerluPerhatian ?? 0;

                  return (
                    <div key={item.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenSubMenuAccordion((prev) =>
                            prev === 'Pelaporan Perusahaan'
                              ? null
                              : 'Pelaporan Perusahaan'
                          );
                          setActiveMenu('Pelaporan Perusahaan');
                          setSelectedDocKey(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                          isItemActive
                            ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                            : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isItemActive ? 'text-white' : 'text-lpro-muted'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {totalLencanaPelaporan > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                                isItemActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                              title={`Total kewajiban Pelaporan Perusahaan mendekati tenggat / terlambat: ${totalLencanaPelaporan}`}
                            >
                              {totalLencanaPelaporan}
                            </span>
                          )}
                          <span
                            className={`text-[10px] transition-transform duration-200 inline-block ${
                              isAccordionOpen ? 'rotate-180' : 'rotate-0'
                            } ${
                              isItemActive ? 'text-white/90' : 'text-slate-400'
                            }`}
                          >
                            ▼
                          </span>
                        </div>
                      </button>

                      {/* Sub-submenu: LKPM | WLKP | SIINAS */}
                      {isAccordionOpen && (
                        <div className="ml-4 pl-3 border-l-2 border-lpro-border space-y-1 py-1">
                          {SUBMENU_PELAPORAN_PERUSAHAAN.map((sub) => {
                            const isSubActive =
                              activeMenu === 'Pelaporan Perusahaan' &&
                              pelaporanSubMenu === sub.id;
                            const badgeCount =
                              lencanaPelaporanPerusahaan[sub.id] ?? 0;

                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  setActiveMenu('Pelaporan Perusahaan');
                                  setPelaporanSubMenu(sub.id);
                                  setSelectedDocKey(null);
                                  setMobileMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                                  isSubActive
                                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-blue-200'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                              >
                                <span className="truncate">{sub.label}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shrink-0 ${
                                    badgeCount > 0
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                  title={`Kewajiban ${sub.label} mendekati tenggat / terlambat: ${badgeCount}`}
                                >
                                  {badgeCount}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === 'Inventory Dokumen') {
                        setInventoryViewTab('MODUL_DOKUMEN');
                      }
                      setOpenSubMenuAccordion(null);
                      setActiveMenu(item.id);
                      setSelectedDocKey(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                      isItemActive
                        ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                        : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isItemActive ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Kelompok: "ADMINISTRASI" (Pengaturan, Audit Log, Kelola Role, Arsip untuk Staff dan Admin) */}
          {administrasiMenus.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
                ADMINISTRASI
              </div>
              {administrasiMenus.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveMenu(item.id);
                      setSelectedDocKey(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                        : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                    <span className="truncate">
                      Pengaturan, Audit Log &amp; Kelola Role
                    </span>
                  </button>
                );
              })}
              {hasLProPermission(activeRole, 'hapus_arsip_dokumen') && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveMenu('Inventory Dokumen');
                    setInventoryViewTab('ARSIP');
                    setSelectedDocKey(null);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                    activeMenu === 'Inventory Dokumen' &&
                    inventoryViewTab === 'ARSIP'
                      ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                      : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Archive
                      className={`w-4 h-4 shrink-0 ${
                        activeMenu === 'Inventory Dokumen' &&
                        inventoryViewTab === 'ARSIP'
                          ? 'text-white'
                          : 'text-lpro-muted'
                      }`}
                    />
                    <span className="truncate">Arsip Dokumen</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    activeMenu === 'Inventory Dokumen' && inventoryViewTab === 'ARSIP'
                      ? 'bg-white/20 text-white'
                      : 'bg-lpro-bg text-lpro-muted'
                  }`}>
                    {archivedDokumenLegalList.length}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Menu Tersendiri "Kontrak saya" (Hanya dirender saat membuka menu Kontrak saya tersendiri dari fitur IR-Legal, TIDAK tampil di dalam L-PRO) */}
          {isKontrakStandalone && contractMenus.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
                Kontrak saya
              </div>
              {contractMenus.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveMenu(item.id);
                      setSelectedDocKey(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                        : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Sidebar Footer menampilkan versi */}
        <div className="p-3 border-t border-lpro-border bg-lpro-surface space-y-2 shrink-0">
          {onBackToIrga && (
            <button
              onClick={onBackToIrga}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg lpro-btn-secondary text-xs cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Kembali ke Portal MY IPG</span>
            </button>
          )}
          <div className="px-2 py-1 flex items-center justify-between text-[11px] text-lpro-muted">
            <span>PT Indoprima Gemilang</span>
            <span className="font-mono font-semibold">v2.4.0</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 app-content-column">
        {/* Corporate Header: Rounded Search (authorized roles), Clock, Red-badged Bell, Avatar + Name + Jabatan + Role Badge */}
        <header className="min-h-16 h-auto py-2.5 bg-lpro-surface border-b border-lpro-border px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 relative z-[var(--z-header)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg border border-lpro-border text-lpro-body hover:bg-lpro-bg lg:hidden cursor-pointer shrink-0"
              aria-label="Buka Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-semibold text-lpro-title lpro-heading truncate">
                  {activeMenu === 'Laporan Eksekutif'
                    ? 'Dashboard Analisa (Laporan Eksekutif)'
                    : activeMenu === 'Kontrak Saya'
                    ? 'Kontrak saya'
                    : activeMenu === 'Pelaporan Perusahaan'
                    ? `Pelaporan Perusahaan → ${pelaporanSubMenu}`
                    : activeMenu}
                </span>
                {IS_DEMO_SEED_ACTIVE && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning text-[10px] font-bold uppercase tracking-wider shrink-0">
                    DATA DEMO
                  </span>
                )}
              </div>
              <div className="text-xs text-lpro-muted truncate hidden xl:block">
                {isKontrakStandalone
                  ? 'IR-LEGAL · Kontrak saya'
                  : 'L-PRO · Licensing & Permit Early Warning'}
              </div>
            </div>
          </div>

          {/* Right Header Controls: Rounded Search, Clock, Notification Bell, User Avatar */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 min-w-0 relative">
            {/* Kotak Pencarian Bundar (Hanya untuk role yang berhak) */}
            {canUseQuickSearch && (
              <button
                type="button"
                onClick={() => setIsQuickSearchOpen(true)}
                className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-lpro-bg border border-lpro-border hover:border-lpro-primary text-lpro-muted hover:text-lpro-title text-xs transition-colors cursor-pointer min-w-[210px] justify-between"
                title="Pencarian Cepat (Ctrl+K)"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="w-3.5 h-3.5 text-lpro-muted shrink-0" />
                  <span className="truncate">Cari izin, kontrak, menu...</span>
                </span>
                <kbd className="px-1.5 py-0.5 rounded-full bg-lpro-surface border border-lpro-border text-[10px] font-mono text-lpro-muted">
                  Ctrl+K
                </kbd>
              </button>
            )}

            {/* Jam Sistem Realtime (Tersinkronisasi Asia/Jakarta WIB) */}
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lpro-bg border border-lpro-border text-xs text-lpro-body font-medium"
              title={`Zona Waktu: ${realtimeClock.timezoneLabel}`}
            >
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] font-extrabold tracking-wider shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                LIVE
              </span>
              <Clock className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
              <span className="font-mono font-bold text-lpro-title tabular-nums">
                {realtimeClock.fullLabel}
              </span>
            </div>

            {/* Lonceng Notifikasi dengan Badge Merah */}
            <div className="relative">
              {hasLProPermission(activeRole, 'notifikasi_tenggat') && (
                <button
                  type="button"
                  onClick={() => setIsNotificationOpen((prev) => !prev)}
                  className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-lpro-border bg-lpro-surface hover:bg-lpro-primary-tint text-lpro-body hover:text-lpro-primary transition-colors cursor-pointer"
                  aria-label="Notifikasi Early Warning"
                  title="Notifikasi Early Warning"
                >
                  <Bell className="w-4 h-4" />
                  {unacknowledgedNotifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-lpro-danger text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unacknowledgedNotifications.length}
                    </span>
                  )}
                </button>
              )}

              {/* Modal Tengah Daftar Notifikasi Tenggat Sesuai Role Aktif */}
              {isNotificationOpen && (
                <div
                  className="fixed inset-0 z-50 bg-lpro-title/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
                  onClick={() => setIsNotificationOpen(false)}
                >
                  <div
                    className="w-full max-w-2xl max-h-[85vh] lpro-card flex flex-col overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="p-4 border-b border-lpro-border bg-lpro-surface flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-lpro-primary-tint flex items-center justify-center text-lpro-primary shrink-0">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-lpro-title lpro-heading">
                            Notifikasi Tenggat &amp; Early Warning ({currentUser.role})
                          </div>
                          <div className="text-xs text-lpro-muted">
                            {unacknowledgedNotifications.length} belum di-acknowledge dari total{' '}
                            {roleNotifications.length} alarm · Akun: {currentUser.nama} ({currentUser.nik})
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {canAcknowledge && unacknowledgedNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={handleAcknowledgeAllForRole}
                            className="px-3 py-1.5 rounded-lg lpro-btn-primary text-xs cursor-pointer"
                          >
                            Acknowledge Semua
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsNotificationOpen(false)}
                          className="p-1.5 rounded-lg text-lpro-muted hover:text-lpro-title hover:bg-lpro-bg cursor-pointer"
                          aria-label="Tutup Notifikasi"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {currentUser.role !== 'KARYAWAN' && roleNotifications.length > 0 && (
                      <div className="px-4 py-2.5 border-b border-lpro-border bg-lpro-bg flex items-center justify-between text-xs">
                        <span className="text-lpro-muted">
                          Filter tampilan notifikasi:
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAcknowledgedNotifs((prev) => !prev)}
                          className="font-semibold text-lpro-primary hover:underline cursor-pointer"
                        >
                          {showAcknowledgedNotifs
                            ? 'Sembunyikan yang sudah Acknowledge'
                            : 'Tampilkan Semua (Termasuk Acknowledged)'}
                        </button>
                      </div>
                    )}

                    <div className="overflow-y-auto divide-y divide-lpro-border p-3 space-y-2 max-h-[68vh]">
                      {currentUser.role === 'KARYAWAN' ? (
                        <div className="p-8 text-center text-xs text-lpro-muted">
                          Role KARYAWAN tidak menerima notifikasi domain perizinan IR-Legal.
                        </div>
                      ) : (showAcknowledgedNotifs
                          ? roleNotifications
                          : unacknowledgedNotifications
                        ).length === 0 ? (
                        <div className="p-8 text-center space-y-2">
                          <CheckCircle2 className="w-8 h-8 text-lpro-success mx-auto" />
                          <div className="text-sm font-semibold text-lpro-title">
                            Semua alarm untuk akun {currentUser.nama} ({currentUser.role}) telah di-acknowledge
                          </div>
                          <p className="text-xs text-lpro-muted">
                            Klik &ldquo;Tampilkan Semua&rdquo; di atas untuk melihat riwayat alarm aktif.
                          </p>
                        </div>
                      ) : (
                        (showAcknowledgedNotifs
                          ? roleNotifications
                          : unacknowledgedNotifications
                        ).map((notif) => {
                          const isAck =
                            !!acknowledgedNotifIds[`${currentUser.nik}:${notif.id}`];
                          return (
                            <div
                              key={notif.id}
                              className={`p-3.5 rounded-xl border text-xs space-y-2 transition-colors ${
                                isAck
                                  ? 'bg-lpro-bg border-lpro-border opacity-75'
                                  : 'bg-lpro-surface border-lpro-border hover:border-lpro-primary'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {notif.jenisNotifikasi === 'TAHAP_TENGGAT' &&
                                    notif.alarm.tahap && (
                                      <span
                                        className={`px-2.5 py-0.5 text-[10px] ${
                                          TAHAP_ALARM_BADGE_STYLES[notif.alarm.tahap]
                                        }`}
                                      >
                                        {notif.alarm.tahap} · {notif.alarm.labelH}
                                      </span>
                                    )}
                                  {notif.jenisNotifikasi ===
                                    'PERPANJANGAN_BELUM_DIMULAI' && (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-lpro-warning-tint text-lpro-warning">
                                      Proses Perpanjangan Belum Dimulai ({notif.alarm.labelH})
                                    </span>
                                  )}
                                  {notif.jenisNotifikasi === 'PERIZINAN_UPDATE' && (
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                      Pembaruan Perizinan (Manajerial &amp; Top Mgmt)
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] ${
                                      DAMPAK_TEXT_STYLES[notif.doc.tingkat_dampak]
                                    }`}
                                  >
                                    Dampak {DAMPAK_LABELS[notif.doc.tingkat_dampak]}
                                  </span>
                                </div>

                                {canAcknowledge && (
                                  <div>
                                    {isAck ? (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-lpro-success-tint text-lpro-success text-[10px] font-bold">
                                        <Check className="w-3 h-3" />
                                        Acknowledged
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleAcknowledgeNotif(notif.id)}
                                        className="px-2.5 py-1 rounded-lg lpro-btn-primary text-[10px] cursor-pointer"
                                      >
                                        Acknowledge
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSelectOrInspectDoc(notif.doc, notif.docKey);
                                    setIsNotificationOpen(false);
                                  }}
                                  className="font-semibold text-lpro-title hover:text-lpro-primary hover:underline text-left cursor-pointer"
                                >
                                  [{formatDocCode(notif.doc)}] {notif.doc.nama_dokumen}
                                </button>
                                <p className="text-xs text-lpro-body mt-1">
                                  {notif.pesan}
                                </p>
                                <div className="text-[11px] text-lpro-muted mt-1.5 flex items-center justify-between gap-2 flex-wrap">
                                  <span>Lokasi: {notif.doc.plant_lokasi}</span>
                                  <span>
                                    Penerima: {notif.penerimaRoles.join(', ')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Avatar dengan Nama, Jabatan, dan Lencana Role dari Sesi Login */}
            <div className="flex items-center gap-2.5 bg-lpro-surface border border-lpro-border rounded-full pl-1.5 pr-2.5 py-1">
              <div className="w-8 h-8 rounded-full bg-lpro-primary-tint text-lpro-primary font-semibold text-xs flex items-center justify-center shrink-0 lpro-heading">
                {currentUser.nama
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="text-xs font-semibold text-lpro-title truncate max-w-[160px]"
                    title={currentUser.nama}
                  >
                    {currentUser.nama}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary font-mono text-[9px] font-bold shrink-0">
                    {currentUser.role}
                  </span>
                </div>
                <div
                  className="text-[11px] text-lpro-muted truncate max-w-[210px]"
                  title={`${currentUser.jabatan} · ${currentUser.nik}`}
                >
                  {currentUser.jabatan} · <span className="font-mono">{currentUser.nik}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onBackToIrga ? onBackToIrga : handleLogoutAndSwitchAccount}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full lpro-btn-secondary text-[11px] cursor-pointer shrink-0"
                title={
                  onBackToIrga
                    ? 'Kembali ke Portal MY IPG (Sesi Satu Otak SSO)'
                    : 'Keluar dari sesi aktif dan kembali ke halaman Login Demo'
                }
              >
                {onBackToIrga ? (
                  <>
                    <ArrowLeft className="w-3 h-3" />
                    <span className="hidden md:inline">Portal MY IPG</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden md:inline">Ganti Akun</span>
                  </>
                )}
              </button>
            </div>

            {/* Tombol Keluar Mode Fokus di Pojok Kanan Atas L-PRO */}
            {session.isFocusMode ? (
              <button
                type="button"
                onClick={() => session.setIsFocusMode(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lpro-primary-tint hover:bg-lpro-primary text-lpro-primary hover:text-white border border-lpro-primary/25 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                title="Keluar dari Mode Fokus dan tampilkan kembali bar navigasi bawah"
              >
                <span>Keluar Mode Fokus</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => session.setIsFocusMode(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full lpro-btn-secondary text-xs font-semibold transition-colors cursor-pointer shrink-0"
                title="Aktifkan Mode Fokus (sembunyikan bar navigasi bawah)"
              >
                <span>Mode Fokus</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto app-main-area">
          {activeMenu === 'Inventory Dokumen' &&
          hasLProPermission(activeRole, 'inventory_dokumen') ? (
            selectedDoc ? (
              /* ==============================================================
                 HALAMAN DETAIL DOKUMEN LEGAL
                 ============================================================== */
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-xl border border-slate-200">
                  <div className="space-y-1">
                    <button
                      onClick={() => setSelectedDocKey(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-lpro-primary hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Inventory Dokumen</span>
                    </button>
                    <div className="flex items-center gap-2.5 flex-wrap pt-1">
                      <span className="text-xs font-semibold text-slate-500">
                        Kategori {selectedDoc.kategori} ({categoryNames[selectedDoc.kategori]}) · No. Urut #{selectedDoc.no_urut}
                      </span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                      {selectedDoc.nama_dokumen}
                    </h1>
                  </div>

                  <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
                    <span
                      className={`px-3 py-1 rounded-md text-xs font-semibold ${
                        STATUS_BADGE_STYLES[selectedDoc.status]
                      }`}
                    >
                      {STATUS_LABELS[selectedDoc.status]}
                    </span>
                    {canCreateOrEdit && (
                      <button
                        onClick={() => handleOpenEditModal(selectedDoc)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Ubah</span>
                      </button>
                    )}
                    {canArchiveOrRestore && (
                      <button
                        type="button"
                        onClick={() => handleOpenArchiveModal(selectedDoc)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Arsipkan (Soft Delete)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Tab Detail Izin vs Riwayat Versi */}
                <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailDocTab('DETAIL')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      detailDocTab === 'DETAIL'
                        ? 'bg-lpro-primary text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    Rincian &amp; Relasi Izin
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailDocTab('RIWAYAT_VERSI')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                      detailDocTab === 'RIWAYAT_VERSI'
                        ? 'bg-lpro-primary text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>
                      Riwayat Versi (
                      {selectedDoc.riwayat_versi && selectedDoc.riwayat_versi.length > 0
                        ? selectedDoc.riwayat_versi.length
                        : 1}
                      )
                    </span>
                  </button>
                </div>

                {detailDocTab === 'RIWAYAT_VERSI' ? (
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          Riwayat Versi Perizinan — [{formatDocCode(selectedDoc)}] {selectedDoc.nama_dokumen}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Dokumen lama otomatis tersimpan sebagai arsip versi (status Digantikan) setiap kali perizinan diperpanjang.
                        </p>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                            <th className="py-3 px-4 w-24">Versi</th>
                            <th className="py-3 px-4">Nomor Izin</th>
                            <th className="py-3 px-4">Tanggal Terbit</th>
                            <th className="py-3 px-4">Tanggal Kedaluwarsa</th>
                            <th className="py-3 px-4">File Dokumen</th>
                            <th className="py-3 px-4">Diunggah Oleh</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(selectedDoc.riwayat_versi && selectedDoc.riwayat_versi.length > 0
                            ? selectedDoc.riwayat_versi
                            : [
                                {
                                  versi: 'v1.0',
                                  nomor_izin: selectedDoc.nomor_dokumen,
                                  tanggal_terbit: formatTanggalIndo(selectedDoc.tanggal_terbit),
                                  tanggal_kedaluwarsa: selectedDoc.tanggal_daluwarsa
                                    ? formatTanggalIndo(selectedDoc.tanggal_daluwarsa)
                                    : null,
                                  diunggah_oleh: selectedDoc.pic || 'Staf IR-Legal',
                                  waktu_unggah: formatTanggalIndo(selectedDoc.tanggal_terbit),
                                  nama_file:
                                    selectedDoc.lampiran ||
                                    `${formatDocCode(selectedDoc)}_${selectedDoc.nama_dokumen.replace(/\s+/g, '_')}.pdf`,
                                  status_versi: 'Aktif' as const,
                                },
                              ]
                          ).map((ver, idx) => (
                            <tr
                              key={`${ver.versi}-${idx}`}
                              className={
                                ver.status_versi === 'Aktif'
                                  ? 'bg-emerald-50/30 hover:bg-emerald-50/60'
                                  : 'hover:bg-slate-50'
                              }
                            >
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                                {ver.versi}
                              </td>
                              <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                                {ver.nomor_izin}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-700">
                                {formatTanggalIndo(ver.tanggal_terbit)}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-700">
                                {ver.tanggal_kedaluwarsa
                                  ? formatTanggalIndo(ver.tanggal_kedaluwarsa)
                                  : 'Tanpa batas waktu'}
                              </td>
                              <td className="py-3.5 px-4 text-lpro-primary font-medium">
                                <span className="inline-flex items-center gap-1.5">
                                  <FileText className="w-3.5 h-3.5 shrink-0" />
                                  <span>{ver.nama_file || '-'}</span>
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-700">
                                <div className="font-semibold text-slate-900">
                                  {ver.diunggah_oleh}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500">
                                  {ver.waktu_unggah}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                    ver.status_versi === 'Aktif'
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-slate-100 text-slate-600 border border-slate-300'
                                  }`}
                                >
                                  {ver.status_versi}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Kategori &amp; Nomor Urut</div>
                      <div className="text-slate-900 font-semibold tabular-nums">
                        Kategori {selectedDoc.kategori} — #{selectedDoc.no_urut}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Nomor Dokumen</div>
                      <div className="text-slate-900 font-mono font-semibold">
                        {selectedDoc.nomor_dokumen}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Instansi Penerbit</div>
                      <div className="text-slate-900 font-semibold">{selectedDoc.penerbit}</div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Plant / Lokasi</div>
                      <div className="text-slate-900 font-semibold">
                        {selectedDoc.plant_lokasi}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">PIC Penanggung Jawab</div>
                      <div className="text-slate-900 font-semibold">{selectedDoc.pic}</div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Jenis Masa Berlaku</div>
                      <div className="text-slate-900 font-semibold capitalize">
                        {selectedDoc.jenis_masa_berlaku}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Tanggal Terbit</div>
                      <div className="text-slate-900 font-mono font-semibold tabular-nums">
                        {formatTanggalIndo(selectedDoc.tanggal_terbit)}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Tanggal Daluwarsa</div>
                      <div className="text-slate-900 font-mono font-semibold tabular-nums">
                        {selectedDoc.tanggal_daluwarsa
                          ? formatTanggalIndo(selectedDoc.tanggal_daluwarsa)
                          : 'Tanpa batas waktu (Berlaku Sekali)'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">
                        Lead Time Perpanjangan (Hari)
                      </div>
                      <div className="text-slate-900 font-semibold tabular-nums">
                        {selectedDoc.lead_time_perpanjangan_hari} Hari
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Tingkat Dampak</div>
                      <div className={DAMPAK_TEXT_STYLES[selectedDoc.tingkat_dampak]}>
                        {DAMPAK_LABELS[selectedDoc.tingkat_dampak]}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Dokumen Induk</div>
                      <div className="text-slate-900 font-semibold flex flex-wrap gap-1.5">
                        {linkedParentItems.length === 0 ? (
                          <span>-</span>
                        ) : (
                          linkedParentItems.map((item, idx) =>
                            item.doc ? (
                              <button
                                key={`${item.name}-${idx}`}
                                type="button"
                                onClick={() => handleNavigateToLinkedDoc(item.doc!)}
                                className="inline-flex items-center gap-1 text-lpro-primary hover:underline font-semibold cursor-pointer text-left"
                              >
                                <span>
                                  [{item.doc.kategori}#{item.doc.no_urut}] {item.doc.nama_dokumen}
                                </span>
                              </button>
                            ) : (
                              <span key={`${item.name}-${idx}`}>{item.name}</span>
                            )
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-500 font-medium">Status Dokumen</div>
                      <div>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold ${
                            STATUS_BADGE_STYLES[selectedDoc.status]
                          }`}
                        >
                          {STATUS_LABELS[selectedDoc.status]}
                        </span>
                      </div>
                    </div>

                    {selectedDoc.lampiran && (
                      <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                        <div className="text-slate-500 font-medium">Dokumen Aktif Terunggah</div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-lpro-primary-tint/50 border border-lpro-border text-lpro-primary font-semibold">
                          <FileText className="w-4 h-4 shrink-0" />
                          <span>{selectedDoc.lampiran}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-200 pt-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                    <div className="space-y-1.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div className="font-semibold text-slate-700">Hal yang Diverifikasi</div>
                      <p className="text-slate-600 leading-relaxed">
                        {selectedDoc.hal_diverifikasi || '-'}
                      </p>
                    </div>

                    <div className="space-y-1.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div className="font-semibold text-slate-700">Dasar Hukum</div>
                      {selectedDoc.dasar_hukum ? (
                        <p className="text-slate-800 leading-relaxed">
                          {selectedDoc.dasar_hukum}
                        </p>
                      ) : (
                        <p className="text-slate-400 italic">Diisi IR-Legal</p>
                      )}
                    </div>

                    <div className="space-y-1.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div className="font-semibold text-slate-700">Implikasi Hukum</div>
                      {selectedDoc.implikasi_hukum ? (
                        <p className="text-slate-800 leading-relaxed">
                          {selectedDoc.implikasi_hukum}
                        </p>
                      ) : (
                        <p className="text-slate-400 italic">Diisi IR-Legal</p>
                      )}
                    </div>
                  </div>

                  {/* Relasi Dokumen Induk & Turunan (Daftar Tertaut) */}
                  <div className="border-t border-slate-200 pt-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                    {/* Daftar Tertaut Dokumen Induk */}
                    <div className="space-y-2.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-slate-800">
                          Relasi Dokumen Induk (Acuan Hulu)
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {linkedParentItems.length} Dokumen
                        </span>
                      </div>
                      {linkedParentItems.length === 0 ? (
                        <p className="text-slate-400 italic">
                          Tidak memiliki dokumen induk (dokumen dasar/utama).
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {linkedParentItems.map((item, idx) =>
                            item.doc ? (
                              <li key={`${getDocKey(item.doc)}-${idx}`}>
                                <button
                                  type="button"
                                  onClick={() => handleNavigateToLinkedDoc(item.doc!)}
                                  className="w-full text-left p-2.5 rounded-lg bg-white border border-slate-200 hover:border-lpro-primary hover:bg-lpro-primary-tint/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-lpro-primary hover:underline truncate">
                                      {item.doc.nama_dokumen}
                                    </div>
                                    <div className="text-[11px] text-slate-500 font-mono truncate">
                                      Kategori {item.doc.kategori} (#{item.doc.no_urut}) ·{' '}
                                      {item.doc.nomor_dokumen}
                                    </div>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                                      STATUS_BADGE_STYLES[item.doc.status]
                                    }`}
                                  >
                                    {STATUS_LABELS[item.doc.status]}
                                  </span>
                                </button>
                              </li>
                            ) : (
                              <li
                                key={`${item.name}-${idx}`}
                                className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium"
                              >
                                {item.name}
                              </li>
                            )
                          )}
                        </ul>
                      )}
                    </div>

                    {/* Daftar Tertaut Dokumen Turunan */}
                    <div className="space-y-2.5 bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-slate-800">
                          Relasi Dokumen Turunan (Mengacu ke Dokumen Ini)
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {linkedChildDocs.length} Dokumen
                        </span>
                      </div>
                      {linkedChildDocs.length === 0 ? (
                        <p className="text-slate-400 italic">
                          Belum ada dokumen turunan yang mengacu ke dokumen ini.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {linkedChildDocs.map((childDoc) => (
                            <li key={getDocKey(childDoc)}>
                              <button
                                type="button"
                                onClick={() => handleNavigateToLinkedDoc(childDoc)}
                                className="w-full text-left p-2.5 rounded-lg bg-white border border-slate-200 hover:border-lpro-primary hover:bg-lpro-primary-tint/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-lpro-primary hover:underline truncate">
                                    {childDoc.nama_dokumen}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono truncate">
                                    Kategori {childDoc.kategori} (#{childDoc.no_urut}) ·{' '}
                                    {childDoc.nomor_dokumen}
                                  </div>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                                    STATUS_BADGE_STYLES[childDoc.status]
                                  }`}
                                >
                                  {STATUS_LABELS[childDoc.status]}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
                )}
              </div>
            ) : (
              /* ==============================================================
                 HALAMAN UTAMA INVENTORY DOKUMEN
                 ============================================================== */
              <div className="space-y-5">
                {permitSuccessBanner && (
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{permitSuccessBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPermitSuccessBanner(null)}
                      className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {/* Header & Tombol Tambah (Hanya untuk STAFF_IRLEGAL dan ADMIN_IRLEGAL) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                      Inventory Dokumen
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Daftar dokumen perizinan dan legalitas perusahaan per kategori (A–F). Klik baris untuk melihat detail dokumen.
                    </p>
                  </div>

                  {canCreateOrEdit &&
                    (activeRole === 'ADMIN_IRLEGAL' || activeRole === 'STAFF_IRLEGAL') && (
                      <div className="relative self-start sm:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setIsAddDropdownOpen((prev) => !prev)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>+ Tambah</span>
                        </button>

                        {isAddDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-30"
                              onClick={() => setIsAddDropdownOpen(false)}
                            />
                            <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-40 text-xs">
                              <button
                                type="button"
                                onClick={() => handleOpenPermitModal('baru')}
                                className="w-full text-left px-4 py-2.5 hover:bg-lpro-primary-tint/60 text-slate-800 hover:text-lpro-primary font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Plus className="w-4 h-4 text-lpro-primary shrink-0" />
                                <div>
                                  <div>Perizinan Baru Terbit</div>
                                  <div className="text-[11px] font-normal text-slate-500">
                                    Tambah izin baru ke inventory
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenPermitModal('perpanjangan')}
                                className="w-full text-left px-4 py-2.5 hover:bg-lpro-primary-tint/60 text-slate-800 hover:text-lpro-primary font-semibold flex items-center gap-2.5 transition-colors cursor-pointer border-t border-slate-100"
                              >
                                <RotateCcw className="w-4 h-4 text-lpro-primary shrink-0" />
                                <div>
                                  <div>Perpanjangan Perizinan</div>
                                  <div className="text-[11px] font-normal text-slate-500">
                                    Perbarui masa berlaku izin aktif
                                  </div>
                                </div>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                </div>

                {/* Tab per Kategori (A, B, C, D, E, F) + Tab Arsip (Soft Delete) */}
                <div className="bg-white rounded-xl border border-slate-200 p-2">
                  <div className="flex items-center justify-between gap-2 overflow-x-auto">
                    <div className="flex items-center gap-1.5">
                      {KATEGORI_LIST.map((kat) => {
                        const count = dokumenLegalList.filter(
                          (d) => d.kategori === kat
                        ).length;
                        const isActive =
                          inventoryViewTab === 'KATEGORI' &&
                          activeCategory === kat;
                        return (
                          <button
                            key={kat}
                            onClick={() => {
                              setInventoryViewTab('KATEGORI');
                              setActiveCategory(kat);
                              setIsEditingCategoryC(false);
                            }}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer box-border ${
                              isActive
                                ? 'bg-lpro-primary text-white border-lpro-primary'
                                : 'text-slate-600 border-transparent hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="font-bold">Kategori {kat}</span>
                            <span
                              className={`text-[11px] ${
                                isActive ? 'text-blue-100' : 'text-slate-400'
                              }`}
                            >
                              · {categoryNames[kat]} ({count})
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setInventoryViewTab('MODUL_DOKUMEN');
                          setIsEditingCategoryC(false);
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer box-border ${
                          inventoryViewTab === 'MODUL_DOKUMEN'
                            ? 'bg-lpro-primary text-white border-lpro-primary'
                            : 'bg-lpro-primary-tint text-lpro-primary border-lpro-border hover:bg-blue-100'
                        }`}
                      >
                        <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                        <span>Modul Dokumen Terpadu</span>
                      </button>

                      {canArchiveOrRestore && (
                        <button
                          type="button"
                          onClick={() => {
                            setInventoryViewTab('ARSIP');
                            setIsEditingCategoryC(false);
                          }}
                          className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap inline-flex items-center gap-2 cursor-pointer box-border ${
                            inventoryViewTab === 'ARSIP'
                              ? 'bg-rose-700 text-white border-rose-700'
                              : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          <Archive className="w-3.5 h-3.5 shrink-0" />
                          <span>Arsip ({archivedDokumenLegalList.length})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Baris Info Kategori Aktif + Pengaturan Nama Tab C oleh ADMIN_IRLEGAL */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-bold text-lpro-primary">
                      Kategori {activeCategory}:
                    </span>
                    {activeCategory === 'C' && isEditingCategoryC && isAdminIrLegal ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={tempCategoryCName}
                          onChange={(e) => setTempCategoryCName(e.target.value)}
                          placeholder="Nama Kategori C..."
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-lpro-primary"
                        />
                        <button
                          onClick={handleSaveCategoryCName}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-lpro-primary text-white text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Simpan</span>
                        </button>
                        <button
                          onClick={() => {
                            setTempCategoryCName(categoryNames.C);
                            setIsEditingCategoryC(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {categoryNames[activeCategory]}
                        </span>
                        {activeCategory === 'C' && isAdminIrLegal && (
                          <button
                            onClick={() => {
                              setTempCategoryCName(categoryNames.C);
                              setIsEditingCategoryC(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-lpro-primary-tint text-[11px] font-semibold text-lpro-primary cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Ubah Nama Tab C</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Pencarian & Filter Status */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="relative min-w-[240px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama atau nomor dokumen..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-lpro-primary"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as 'SEMUA' | StatusDokumenLegal)
                        }
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:bg-white focus:border-lpro-primary cursor-pointer"
                      >
                        <option value="SEMUA">Semua Status</option>
                        <option value="aktif">Aktif</option>
                        <option value="akan_berakhir">Akan Berakhir</option>
                        <option value="dalam_proses_perpanjangan">
                          Dalam Proses Perpanjangan
                        </option>
                        <option value="kedaluwarsa">Kedaluwarsa</option>
                        <option value="tidak_berlaku">Tidak Berlaku</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Tabel Inventory Dokumen, ModulDokumen Terpadu, atau Tab Arsip (Soft Delete) */}
                {inventoryViewTab === 'MODUL_DOKUMEN' ? (
                  <ModulDokumen
                    config={CONFIG_MODUL_PERIZINAN}
                    kategoriAwal="SEMUA"
                    namaKategoriMap={categoryNames}
                    tanggalAcuan={hariIni}
                    ambangAlarm={ambangAlarm}
                    onBukaLokasiAset={handleBukaLokasiAset}
                    onPilihDokumen={(doc) => handleSelectOrInspectDoc(doc)}
                    onSinkronDokumenLegacy={(docBaruAtauUbah, mode) => {
                      if (mode === 'tambah') {
                        setDokumenLegalList((prev) => [docBaruAtauUbah, ...prev]);
                      } else {
                        setDokumenLegalList((prev) =>
                          prev.map((item) =>
                            formatDocCode(item) === formatDocCode(docBaruAtauUbah)
                              ? { ...item, ...docBaruAtauUbah }
                              : item
                          )
                        );
                      }
                    }}
                    onCatatAudit={(aksi, objek) => {
                      if (currentUser) {
                        recordAuditLog(
                          `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                          aksi,
                          objek
                        );
                      }
                    }}
                  />
                ) : inventoryViewTab === 'ARSIP' && canArchiveOrRestore ? (
                  <div className="bg-white rounded-xl border border-rose-200 overflow-hidden">
                    <div className="p-4 bg-rose-50/70 border-b border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold text-rose-950 flex items-center gap-2">
                          <Archive className="w-4 h-4 text-rose-700" />
                          <span>
                            Tab Arsip Dokumen Legal (Soft Delete — {archivedDokumenLegalList.length} Dokumen)
                          </span>
                        </h2>
                        <p className="text-xs text-rose-800 mt-0.5">
                          Pengaman Aktif: &ldquo;Hapus dokumen&rdquo; diimplementasikan sebagai Arsip (soft delete) dengan alasan wajib yang tercatat di <code className="font-mono">audit_log</code> dan dapat dipulihkan kapan saja.
                        </p>
                      </div>
                    </div>

                    {archivedDokumenLegalList.length === 0 ? (
                      <div className="p-10 text-center space-y-2">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                          <Archive className="w-5 h-5" />
                        </div>
                        <div className="text-sm font-semibold text-slate-800">
                          Belum ada dokumen yang diarsipkan
                        </div>
                        <p className="text-xs text-slate-500">
                          Gunakan tombol &ldquo;Arsipkan&rdquo; pada baris dokumen di tab Kategori A–F untuk menguji mekanisme soft-delete beserta pencatatan ke audit_log.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                              <th className="py-3 px-4 w-20">Kode</th>
                              <th className="py-3 px-4">Nama &amp; Nomor Dokumen</th>
                              <th className="py-3 px-4">Alasan Arsip</th>
                              <th className="py-3 px-4">Diarsipkan Oleh &amp; Waktu</th>
                              <th className="py-3 px-4 text-right">Aksi Pemulihan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {archivedDokumenLegalList.map((doc) => (
                              <tr key={getDocKey(doc)} className="hover:bg-rose-50/30">
                                <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                                  {formatDocCode(doc)}
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-semibold text-slate-900">
                                    {doc.nama_dokumen}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    {doc.nomor_dokumen} · {doc.plant_lokasi}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-rose-900 font-medium">
                                  {doc.alasan_arsip || '-'}
                                </td>
                                <td className="py-3.5 px-4 text-slate-600">
                                  <div className="font-semibold text-slate-800">
                                    {doc.diarsipkan_oleh || '-'}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500">
                                    {doc.waktu_arsip || '-'}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleRestoreArchivedDoc(doc)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Pulihkan Dokumen</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    {filteredDokumen.length === 0 ? (
                      <div className="p-10 text-center space-y-2">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="text-sm font-semibold text-slate-800">
                          Belum ada dokumen pada Kategori {activeCategory} ({categoryNames[activeCategory]})
                        </div>
                        <p className="text-xs text-slate-500">
                          {activeCategory === 'C'
                            ? 'Tab Kategori C dibiarkan kosong sesuai konfigurasi awal. Admin/Staff dapat mengubah nama kategori ini.'
                            : 'Tidak ada dokumen yang sesuai dengan filter pencarian.'}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                              <th className="py-3 px-4 w-16">Nomor</th>
                              <th className="py-3 px-4">Nama Dokumen</th>
                              <th className="py-3 px-4">Nomor Dokumen</th>
                              <th className="py-3 px-4">Tanggal Daluwarsa</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4">Tingkat Dampak</th>
                              {canCreateOrEdit && (
                                <th className="py-3 px-4 text-right">Aksi</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {filteredDokumen.map((doc) => {
                              const key = getDocKey(doc);
                              const docAlarm = alarmByDocKey[key];
                              return (
                                <tr
                                  key={key}
                                  onClick={() => setSelectedDocKey(key)}
                                  className="hover:bg-lpro-primary-tint/60 transition-colors cursor-pointer"
                                >
                                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                                    {formatDocCode(doc)}
                                  </td>
                                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                                    {doc.nama_dokumen}
                                  </td>
                                  <td className="py-3.5 px-4 font-mono text-slate-600">
                                    {doc.nomor_dokumen}
                                  </td>
                                  <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                                    {doc.tanggal_daluwarsa
                                      ? formatTanggalIndo(doc.tanggal_daluwarsa)
                                      : 'Tanpa batas waktu'}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span
                                        className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap ${
                                          STATUS_BADGE_STYLES[doc.status]
                                        }`}
                                      >
                                        {STATUS_LABELS[doc.status]}
                                      </span>
                                      {docAlarm?.tahap && (
                                        <span
                                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                                            TAHAP_ALARM_BADGE_STYLES[docAlarm.tahap]
                                          }`}
                                        >
                                          {docAlarm.tahap} ({docAlarm.labelH})
                                        </span>
                                      )}
                                      {docAlarm?.prosesPerpanjanganBelumDimulai && (
                                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap">
                                          Perpanjangan Belum Dimulai
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <span className={DAMPAK_TEXT_STYLES[doc.tingkat_dampak]}>
                                      {DAMPAK_LABELS[doc.tingkat_dampak]}
                                    </span>
                                  </td>
                                  {canCreateOrEdit && (
                                    <td
                                      className="py-3.5 px-4 text-right whitespace-nowrap"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          onClick={() => handleOpenEditModal(doc)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-lpro-primary-tint hover:border-lpro-border text-lpro-primary text-[11px] font-semibold transition-colors cursor-pointer"
                                        >
                                          <Pencil className="w-3 h-3" />
                                          <span>Ubah</span>
                                        </button>
                                        {canArchiveOrRestore && (
                                          <button
                                            type="button"
                                            onClick={() => handleOpenArchiveModal(doc)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition-colors cursor-pointer"
                                            title="Arsipkan dokumen (Soft Delete)"
                                          >
                                            <Archive className="w-3 h-3" />
                                            <span>Arsipkan</span>
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          ) : activeMenu === 'Dashboard L-PRO' &&
            hasLProPermission(activeRole, 'dashboard_operasional') ? (
            /* ==============================================================
               HALAMAN DASHBOARD L-PRO
               ============================================================== */
            <div className="space-y-6">
              {/* Header & Filter Plant dan Tingkat Dampak */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Dashboard L-PRO
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Ringkasan kepatuhan dokumen perizinan, status otomatis, tahap early warning, dan 10 tenggat terdekat.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                      Plant / Lokasi:
                    </label>
                    <select
                      value={dashboardPlantFilter}
                      onChange={(e) => setDashboardPlantFilter(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:bg-white focus:border-lpro-primary cursor-pointer"
                    >
                      <option value="SEMUA">Semua Plant / Lokasi</option>
                      {availablePlants.map((plant) => (
                        <option key={plant} value={plant}>
                          {plant}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                      Tingkat Dampak:
                    </label>
                    <select
                      value={dashboardDampakFilter}
                      onChange={(e) =>
                        setDashboardDampakFilter(
                          e.target.value as 'SEMUA' | TingkatDampak
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:bg-white focus:border-lpro-primary cursor-pointer"
                    >
                      <option value="SEMUA">Semua Tingkat Dampak</option>
                      <option value="kritis">Kritis</option>
                      <option value="tinggi">Tinggi</option>
                      <option value="sedang">Sedang</option>
                      <option value="rendah">Rendah</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Perluasan Dashboard Analisa Terpadu (membaca dokumenStore yang sama, baca-saja) */}
              <DashboardAnalisaTerpadu
                tanggalAcuan={hariIni}
                ambangAlarm={ambangAlarm}
                onBukaLokasiAset={handleBukaLokasiAset}
                onCatatAudit={(aksi, ringkasan) => {
                  recordAuditLog(
                    `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                    aksi,
                    ringkasan
                  );
                }}
              />

              {/* Kartu KPI per Status (Kartu Putih, Chip Ikon Bertint Kiri Atas, Angka Besar #0F172A Poppins 600, Label Redup, Garis Aksen 3px Atas) */}
              <div className="imove-kpi-grid">
                <div className="lpro-kpi-card border-t-[3px] border-t-lpro-primary p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center">
                      <FolderKanban className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                    {dashboardFilteredDocs.length}
                  </div>
                  <div className="text-xs font-medium text-lpro-muted mt-0.5">
                    Total Dokumen
                  </div>
                </div>

                <div className="lpro-kpi-card border-t-[3px] border-t-lpro-success p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-lpro-success-tint text-lpro-success flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                    {dashboardStatusCounts.aktif}
                  </div>
                  <div className="text-xs font-medium text-lpro-muted mt-0.5">
                    Aktif (Masa Aman)
                  </div>
                </div>

                <div className="lpro-kpi-card border-t-[3px] border-t-lpro-warning p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-lpro-warning-tint text-lpro-warning flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                    {dashboardStatusCounts.akan_berakhir}
                  </div>
                  <div className="text-xs font-medium text-lpro-muted mt-0.5">
                    Akan Berakhir
                  </div>
                </div>

                <div className="lpro-kpi-card border-t-[3px] border-t-lpro-primary p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center">
                      <FileSignature className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                    {dashboardStatusCounts.dalam_proses_perpanjangan}
                  </div>
                  <div className="text-xs font-medium text-lpro-muted mt-0.5">
                    Proses Perpanjangan
                  </div>
                </div>

                <div className="lpro-kpi-card border-t-[3px] border-t-lpro-danger p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-lpro-danger-tint text-lpro-danger flex items-center justify-center">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                    {dashboardStatusCounts.kedaluwarsa}
                  </div>
                  <div className="text-xs font-medium text-lpro-muted mt-0.5">
                    Kedaluwarsa
                  </div>
                </div>

                <div className="lpro-kpi-card border-t-[3px] border-t-lpro-muted p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-lg bg-lpro-bg text-lpro-muted flex items-center justify-center">
                      <Archive className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                    {dashboardStatusCounts.tidak_berlaku}
                  </div>
                  <div className="text-xs font-medium text-lpro-muted mt-0.5">
                    Tidak Berlaku
                  </div>
                </div>
              </div>

              {/* Ringkasan Engine Tahap Alarm & Peringatan Perpanjangan */}
              <div className="lpro-card p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-lpro-title">
                      Distribusi Tahap Early Warning Alarm
                    </h2>
                    <p className="text-xs text-lpro-muted">
                      Tahap alarm dihitung otomatis dari selisih tanggal daluwarsa terhadap hari ini.
                    </p>
                  </div>
                  {dashboardAlarmCounts.belumMulaiCount > 0 && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-lpro-warning-tint text-lpro-warning text-xs font-bold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        {dashboardAlarmCounts.belumMulaiCount} Dokumen: Proses perpanjangan belum dimulai (sisa hari &le; lead time)
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {TAHAP_ALARM_LIST.map((tahap) => (
                    <div
                      key={tahap}
                      className={`p-3.5 rounded-xl border border-lpro-border flex flex-col justify-between gap-1 ${TAHAP_ALARM_CALENDAR_CELL_STYLES[tahap]}`}
                    >
                      <div className="font-bold">{TAHAP_ALARM_THRESHOLD_LABELS[tahap]}</div>
                      <div className="text-xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                        {dashboardAlarmCounts.counts[tahap]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daftar 10 Tenggat Terdekat */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      10 Tenggat Dokumen Terdekat
                    </h2>
                    <p className="text-xs text-slate-500">
                      {isSanitizedRole
                        ? 'Mode Tersanitasi (MANAJERIAL_IRGA / TOP_MANAGEMENT): Hanya menampilkan kode, nama_dokumen, kategori, tanggal_daluwarsa, status, tingkat_dampak, dan plant. Klik baris untuk membuka Kartu Ringkasan Read-Only.'
                        : 'Diurutkan berdasarkan sisa hari paling mendesak. Klik baris untuk membuka detail dokumen.'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    Menampilkan {top10NearestDeadlines.length} dokumen
                  </span>
                </div>

                {top10NearestDeadlines.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Tidak ada dokumen berjangka/periodik yang sesuai dengan filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                          <th className="py-3 px-4 w-12">No</th>
                          <th className="py-3 px-4">Nama Dokumen</th>
                          <th className="py-3 px-4">Plant / Lokasi</th>
                          <th className="py-3 px-4">Tanggal Daluwarsa</th>
                          <th className="py-3 px-4">Tahap Alarm</th>
                          <th className="py-3 px-4">Status Otomatis</th>
                          <th className="py-3 px-4">Tingkat Dampak</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {top10NearestDeadlines.map((doc, idx) => {
                          const key = getDocKey(doc);
                          const alarm = alarmByDocKey[key];
                          return (
                            <tr
                              key={key}
                              onClick={() => handleSelectOrInspectDoc(doc, key)}
                              className="hover:bg-lpro-primary-tint/60 transition-colors cursor-pointer"
                            >
                              <td className="py-3.5 px-4 font-mono font-semibold text-slate-500 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-900">
                                  {doc.nama_dokumen}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  {isSanitizedRole
                                    ? `${formatDocCode(doc)} · Kategori ${doc.kategori}`
                                    : `${formatDocCode(doc)} · Kategori ${doc.kategori} (#${doc.no_urut}) · ${doc.nomor_dokumen}`}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-slate-700">
                                {doc.plant_lokasi}
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-700 tabular-nums">
                                <div>{doc.tanggal_daluwarsa}</div>
                                {!isSanitizedRole && (
                                  <div className="text-[11px] text-slate-500">
                                    Lead time: {doc.lead_time_perpanjangan_hari} hari
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex flex-col items-start gap-1">
                                  {alarm?.tahap ? (
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-bold ${
                                        TAHAP_ALARM_BADGE_STYLES[alarm.tahap]
                                      }`}
                                    >
                                      {alarm.tahap} ({alarm.labelH})
                                    </span>
                                  ) : (
                                    <span className="text-slate-500 font-mono">
                                      {alarm?.labelH ?? '-'}
                                    </span>
                                  )}
                                  {alarm?.prosesPerpanjanganBelumDimulai && (
                                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                                      Proses perpanjangan belum dimulai
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                                    STATUS_BADGE_STYLES[doc.status]
                                  }`}
                                >
                                  {STATUS_LABELS[doc.status]}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className={DAMPAK_TEXT_STYLES[doc.tingkat_dampak]}>
                                  {DAMPAK_LABELS[doc.tingkat_dampak]}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : activeMenu === 'Kalender dan Early Warning' &&
            hasLProPermission(activeRole, 'kalender_early_warning') ? (
            /* ==============================================================
               HALAMAN KALENDER DAN EARLY WARNING (TAMPILAN BULANAN)
               ============================================================== */
            (() => {
              const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1);
              const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
              // Konversi Minggu(0)..Sabtu(6) menjadi Senin(0)..Minggu(6)
              const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

              const calendarCells: Array<{
                day: number | null;
                isoDate: string | null;
                items: { doc: DokumenLegal; alarm: HasilTahapAlarm }[];
                highestStage: TahapAlarm | null;
              }> = [];

              for (let i = 0; i < startOffset; i++) {
                calendarCells.push({
                  day: null,
                  isoDate: null,
                  items: [],
                  highestStage: null,
                });
              }

              for (let day = 1; day <= daysInMonth; day++) {
                const iso = `${calendarYear}-${String(calendarMonth + 1).padStart(
                  2,
                  '0'
                )}-${String(day).padStart(2, '0')}`;
                const items = docsByIsoExpiryDate[iso] || [];
                let highestStage: TahapAlarm | null = null;
                for (const item of items) {
                  if (item.alarm.tahap) {
                    if (
                      !highestStage ||
                      TAHAP_ALARM_PRIORITY[item.alarm.tahap] >
                        TAHAP_ALARM_PRIORITY[highestStage]
                    ) {
                      highestStage = item.alarm.tahap;
                    }
                  }
                }
                calendarCells.push({
                  day,
                  isoDate: iso,
                  items,
                  highestStage,
                });
              }

              const currentMonthPrefix = `${calendarYear}-${String(
                calendarMonth + 1
              ).padStart(2, '0')}-`;
              const monthExpiryDocs = dokumenLegalList
                .filter((doc) => {
                  const alarm = alarmByDocKey[getDocKey(doc)];
                  return alarm?.tanggalDaluwarsaISO?.startsWith(currentMonthPrefix);
                })
                .sort((a, b) => {
                  const isoA = alarmByDocKey[getDocKey(a)]?.tanggalDaluwarsaISO || '';
                  const isoB = alarmByDocKey[getDocKey(b)]?.tanggalDaluwarsaISO || '';
                  return isoA.localeCompare(isoB);
                });

              const handlePrevMonth = () => {
                setSelectedCalendarDateISO(null);
                if (calendarMonth === 0) {
                  setCalendarMonth(11);
                  setCalendarYear((y) => y - 1);
                } else {
                  setCalendarMonth((m) => m - 1);
                }
              };

              const handleNextMonth = () => {
                setSelectedCalendarDateISO(null);
                if (calendarMonth === 11) {
                  setCalendarMonth(0);
                  setCalendarYear((y) => y + 1);
                } else {
                  setCalendarMonth((m) => m + 1);
                }
              };

              return (
                <div className="space-y-6">
                  {/* Header & Navigasi Bulan */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                        Kalender dan Early Warning
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Kalender bulanan jatuh tempo dokumen perizinan. Tanggal daluwarsa diberi warna sesuai tahap alarm.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start lg:self-auto">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                        aria-label="Bulan Sebelumnya"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className="min-w-[160px] text-center font-bold text-sm text-slate-900">
                        {NAMA_BULAN_ID[calendarMonth]} {calendarYear}
                      </div>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                        aria-label="Bulan Berikutnya"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCalendarYear(hariIni.getFullYear());
                          setCalendarMonth(hariIni.getMonth());
                          setSelectedCalendarDateISO(null);
                        }}
                        className="ml-1 px-3 py-2 rounded-lg border border-slate-200 hover:bg-lpro-primary-tint text-xs font-semibold text-lpro-primary cursor-pointer"
                      >
                        Bulan Ini
                      </button>
                    </div>
                  </div>

                  {/* Legenda Warna Tahap Alarm & Pintasan Bulan Demo */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-600 mr-1">
                        Warna Tahap Alarm:
                      </span>
                      {TAHAP_ALARM_LIST.map((stage) => (
                        <span
                          key={stage}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${TAHAP_ALARM_BADGE_STYLES[stage]}`}
                        >
                          {TAHAP_ALARM_THRESHOLD_LABELS[stage]}
                        </span>
                      ))}
                    </div>

                    {alarmMonthsSummary.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
                        <span className="text-[11px] font-semibold text-slate-500 mr-1">
                          Pintasan Bulan Tenggat (Demo):
                        </span>
                        {alarmMonthsSummary.map((mItem) => {
                          const isCurrent =
                            mItem.year === calendarYear &&
                            mItem.month === calendarMonth;
                          return (
                            <button
                              key={`${mItem.year}-${mItem.month}`}
                              type="button"
                              onClick={() => {
                                setCalendarYear(mItem.year);
                                setCalendarMonth(mItem.month);
                                setSelectedCalendarDateISO(null);
                              }}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                                isCurrent
                                  ? 'bg-lpro-primary text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              <span>
                                {NAMA_BULAN_ID[mItem.month]} {mItem.year}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                  TAHAP_ALARM_PILL_SOLID_STYLES[mItem.highestStage]
                                }`}
                              >
                                {mItem.count} · {mItem.highestStage}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Grid Kalender Bulanan */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[11px] font-bold text-slate-600">
                      {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(
                        (hari) => (
                          <div key={hari} className="py-2.5 px-2">
                            {hari}
                          </div>
                        )
                      )}
                    </div>

                    <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
                      {calendarCells.map((cell, idx) => {
                        if (!cell.day || !cell.isoDate) {
                          return (
                            <div
                              key={`empty-${idx}`}
                              className="min-h-[96px] sm:min-h-[112px] bg-slate-50/50 p-2"
                            />
                          );
                        }

                        const isSelected = selectedCalendarDateISO === cell.isoDate;
                        const cellStageStyle = cell.highestStage
                          ? TAHAP_ALARM_CALENDAR_CELL_STYLES[cell.highestStage]
                          : 'bg-white text-slate-800';

                        return (
                          <div
                            key={cell.isoDate}
                            onClick={() =>
                              setSelectedCalendarDateISO(
                                isSelected ? null : cell.isoDate
                              )
                            }
                            className={`min-h-[96px] sm:min-h-[112px] p-2 transition-colors cursor-pointer flex flex-col justify-between ${cellStageStyle} ${
                              isSelected ? 'ring-2 ring-inset ring-lpro-primary' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-xs font-bold tabular-nums ${
                                  cell.highestStage ? 'font-extrabold' : 'text-slate-700'
                                }`}
                              >
                                {cell.day}
                              </span>
                              {cell.highestStage && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                    TAHAP_ALARM_PILL_SOLID_STYLES[cell.highestStage]
                                  }`}
                                >
                                  {cell.highestStage}
                                </span>
                              )}
                            </div>

                            {cell.items.length > 0 && (
                              <div className="space-y-1 mt-1.5">
                                {cell.items.map(({ doc, alarm }) => (
                                  <div
                                    key={getDocKey(doc)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveCategory(doc.kategori);
                                      setSelectedDocKey(getDocKey(doc));
                                      setActiveMenu('Inventory Dokumen');
                                    }}
                                    className={`px-1.5 py-1 rounded text-[10px] font-semibold truncate border ${
                                      alarm.tahap
                                        ? TAHAP_ALARM_BADGE_STYLES[alarm.tahap]
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                    title={`${doc.nama_dokumen} (${alarm.labelH})`}
                                  >
                                    {alarm.labelH} · {doc.nama_dokumen}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Daftar Dokumen Jatuh Tempo pada Bulan / Tanggal Terpilih */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        {selectedCalendarDateISO
                          ? `Dokumen Daluwarsa pada Tanggal ${selectedCalendarDateISO}`
                          : `Daftar Dokumen Daluwarsa Bulan ${NAMA_BULAN_ID[calendarMonth]} ${calendarYear}`}
                      </h2>
                      {selectedCalendarDateISO && (
                        <button
                          type="button"
                          onClick={() => setSelectedCalendarDateISO(null)}
                          className="text-xs font-semibold text-lpro-primary hover:underline cursor-pointer"
                        >
                          Tampilkan Seluruh Bulan
                        </button>
                      )}
                    </div>

                    {(selectedCalendarDateISO
                      ? (docsByIsoExpiryDate[selectedCalendarDateISO] || []).map(
                          (x) => x.doc
                        )
                      : monthExpiryDocs
                    ).length === 0 ? (
                      <p className="text-xs text-slate-500 italic">
                        Tidak ada dokumen yang jatuh tempo pada periode ini. Gunakan tombol Pintasan Bulan Tenggat di atas untuk melihat bulan dengan alarm aktif.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200 text-xs">
                        {(selectedCalendarDateISO
                          ? (docsByIsoExpiryDate[selectedCalendarDateISO] || []).map(
                              (x) => x.doc
                            )
                          : monthExpiryDocs
                        ).map((doc) => {
                          const key = getDocKey(doc);
                          const alarm = alarmByDocKey[key];
                          return (
                            <div
                              key={key}
                              onClick={() => {
                                setActiveCategory(doc.kategori);
                                setSelectedDocKey(key);
                                setActiveMenu('Inventory Dokumen');
                              }}
                              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
                            >
                              <div className="space-y-0.5">
                                <div className="font-bold text-slate-900">
                                  [{doc.kategori}#{doc.no_urut}] {doc.nama_dokumen}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {doc.plant_lokasi} · Penerima Alarm:{' '}
                                  {alarm?.semuaPenerima.join(', ') || '-'}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-slate-700 font-semibold">
                                  {doc.tanggal_daluwarsa}
                                </span>
                                {alarm?.tahap && (
                                  <span
                                    className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                                      TAHAP_ALARM_BADGE_STYLES[alarm.tahap]
                                    }`}
                                  >
                                    {alarm.tahap} ({alarm.labelH})
                                  </span>
                                )}
                                {alarm?.prosesPerpanjanganBelumDimulai && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                                    Proses perpanjangan belum dimulai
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
              );
            })()
          ) : activeMenu === 'Kontrak Saya' &&
            hasLProPermission(activeRole, 'kontrak_saya') ? (
            /* ==============================================================
               MENU: KONTRAK SAYA (SEMUA ROLE - SATU-SATUNYA SUMBER: getKontrakUntukPengguna(session.nik))
               DILARANG fallback ke kontrak pertama, kontrak contoh, atau nama hardcode.
               ============================================================== */
            (() => {
              const myContracts = getKontrakUntukPengguna(
                currentUser.nik,
                kontrakList
              );
              const activeMyContracts = myContracts.filter(
                (k) =>
                  k.status === 'Aktif' ||
                  k.status === 'Akan Berakhir' ||
                  k.status === 'Dalam Proses Perpanjangan'
              );
              const displayedContracts =
                activeMyContracts.length > 0 ? activeMyContracts : myContracts;
              const expiringPkwtContracts = displayedContracts.filter((k) => {
                const s = hitungSisaMasaKontrak(k, hariIni).sisaHari;
                return (
                  k.jenis_kontrak === 'PKWT' && s !== null && s >= 0 && s <= 30
                );
              });

              return (
                <div className="max-w-6xl mx-auto space-y-5">
                  {/* Header Identitas Sesi Aktif */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                          Portal Karyawan · Kontrak Saya
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary text-white font-mono text-[11px] font-bold">
                          Role: {currentUser.role}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                          Level Jabatan: {currentUser.level_jabatan}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center gap-1">
                          <Lock className="w-3 h-3 text-lpro-primary" />
                          Dokumen View-Only &amp; Ber-Watermark
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Kontrak Kerja Saya — {currentUser.nama}
                      </h1>
                      <p className="text-xs text-slate-500">
                        Satu-satunya sumber data: <code className="font-mono">getKontrakUntukPengguna(&quot;{currentUser.nik}&quot;)</code> dari sesi aktif.
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 flex items-center gap-3">
                      <div className="text-xs">
                        <div className="font-bold text-slate-900">{currentUser.nama}</div>
                        <div className="font-mono text-[11px] text-lpro-primary font-bold">
                          NIK: {currentUser.nik} · {currentUser.jabatan}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogoutAndSwitchAccount}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Ganti Akun / Keluar
                      </button>
                    </div>
                  </div>

                  {/* Pengingat Khusus bila PKWT Berakhir <= 30 Hari */}
                  {expiringPkwtContracts.length > 0 && (
                    <div className="bg-rose-50 border-2 border-rose-400 rounded-xl p-4 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div className="text-xs space-y-1">
                        <div className="font-extrabold text-rose-900 uppercase tracking-wide">
                          Pengingat Khusus: Masa Kontrak PKWT Berakhir ≤ 30 Hari
                        </div>
                        <p className="text-rose-800">
                          Kontrak <strong>{expiringPkwtContracts.map((c) => c.nomor_kontrak).join(', ')}</strong> milik{' '}
                          <strong>{currentUser.nama}</strong> ({currentUser.level_jabatan} · {currentUser.departemen}) akan berakhir pada{' '}
                          <strong>{expiringPkwtContracts.map((c) => c.tanggal_berakhir).join(', ')}</strong>. Silakan berkoordinasi dengan HR / IR-Legal terkait evaluasi perpanjangan kontrak.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Profil Singkat Karyawan Aktif (dari SessionContext.currentUser) */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-[11px] text-slate-500 block">
                        Nama Lengkap
                      </span>
                      <span className="font-bold text-slate-900 text-sm">
                        {currentUser.nama}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-[11px] text-slate-500 block">
                        Nomor Induk Karyawan (NIK)
                      </span>
                      <span className="font-mono font-bold text-lpro-primary text-sm">
                        {currentUser.nik}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-[11px] text-slate-500 block">
                        Jabatan &amp; Level
                      </span>
                      <span className="font-bold text-slate-900">
                        {currentUser.jabatan} ({currentUser.level_jabatan})
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-[11px] text-slate-500 block">
                        Departemen
                      </span>
                      <span className="font-semibold text-slate-800">
                        {currentUser.departemen}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-[11px] text-slate-500 block">
                        Plant / Lokasi Kerja
                      </span>
                      <span className="font-semibold text-slate-800">
                        {currentUser.plant}
                      </span>
                    </div>
                  </div>

                  {/* Daftar Kontrak Aktif Milik Pengguna Sesi */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          Daftar Kontrak Tercatat ({displayedContracts.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Menampilkan nama, NIK, jabatan, level, departemen, jenis (PKWT/PKWTT), kontrak ke-, periode, sisa hari, dan status.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveMenu('Riwayat Kontrak')}
                        className="text-xs font-semibold text-lpro-primary hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        Lihat Riwayat Kontrak ({myContracts.length})
                      </button>
                    </div>

                    {displayedContracts.length === 0 ? (
                      <div className="p-10 text-center space-y-2">
                        <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                        <div className="text-sm font-bold text-slate-800">
                          Belum ada kontrak tercatat atas nama Anda
                        </div>
                        <p className="text-xs text-slate-500">
                          Tidak ditemukan kontrak dengan NIK <code className="font-mono font-bold">{currentUser.nik}</code> ({currentUser.nama}).
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              <th className="py-3 px-4">Nama &amp; NIK</th>
                              <th className="py-3 px-4">Jabatan, Level &amp; Departemen</th>
                              <th className="py-3 px-4">Jenis &amp; Kontrak Ke-</th>
                              <th className="py-3 px-4">Nomor &amp; Judul Kontrak</th>
                              <th className="py-3 px-4">Periode</th>
                              <th className="py-3 px-4">Sisa Hari</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Dokumen</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-xs">
                            {displayedContracts.map((kontrak) => {
                              const sisaMasa = hitungSisaMasaKontrak(
                                kontrak,
                                hariIni
                              );
                              return (
                                <tr
                                  key={kontrak.id}
                                  className="hover:bg-lpro-primary-tint/50 transition-colors"
                                >
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="font-bold text-slate-900">
                                      {currentUser.nama}
                                    </div>
                                    <div className="font-mono text-[11px] text-lpro-primary font-bold">
                                      {kontrak.nik}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="font-semibold text-slate-900">
                                      {currentUser.jabatan}
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-mono text-[10px] font-bold">
                                        {currentUser.level_jabatan}
                                      </span>
                                      <span className="text-[11px] text-slate-600">
                                        {kontrak.departemen} · {kontrak.plant_lokasi}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                        kontrak.jenis_kontrak === 'PKWTT'
                                          ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                                      }`}
                                    >
                                      {kontrak.jenis_kontrak}
                                    </span>
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                      {kontrak.periode_ke !== null
                                        ? `Kontrak ke-${kontrak.periode_ke}`
                                        : 'Kontrak ke: -'}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="font-mono font-semibold text-slate-900 whitespace-nowrap">
                                      {kontrak.nomor_kontrak}
                                    </div>
                                    <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                                      {kontrak.judul_kontrak}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                                    <div className="font-semibold">
                                      Mulai: {kontrak.tanggal_mulai}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      Akhir:{' '}
                                      {kontrak.tanggal_berakhir ?? '-'}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="flex flex-col items-start gap-1">
                                      <span
                                        className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold ${
                                          sisaMasa.sisaHari !== null &&
                                          sisaMasa.sisaHari <= 30
                                            ? 'bg-red-100 text-red-800 border border-red-300'
                                            : sisaMasa.sisaHari !== null &&
                                              sisaMasa.sisaHari <= 60
                                            ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                            : 'bg-slate-100 text-slate-800'
                                        }`}
                                      >
                                        {sisaMasa.label}
                                      </span>
                                      {sisaMasa.sisaHari !== null &&
                                        sisaMasa.sisaHari >= 0 &&
                                        sisaMasa.sisaHari <= 30 && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wide">
                                            <AlertTriangle className="w-3 h-3" />
                                            Tenggat ≤ 30 Hari
                                          </span>
                                        )}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                        KONTRAK_STATUS_BADGE_STYLES[
                                          kontrak.status
                                        ]
                                      }`}
                                    >
                                      {KONTRAK_STATUS_LABELS[kontrak.status]}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenKontrakViewer(kontrak)
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Buka Dokumen (View-Only)
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Riwayat Kontrak' &&
            hasLProPermission(activeRole, 'riwayat_kontrak') ? (
            /* ==============================================================
               MENU: RIWAYAT KONTRAK (SEMUA ROLE - SATU-SATUNYA SUMBER: getKontrakUntukPengguna(session.nik))
               ============================================================== */
            (() => {
              const myAllContracts = getKontrakUntukPengguna(
                currentUser.nik,
                kontrakList
              );

              return (
                <div className="max-w-6xl mx-auto space-y-5">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                          Portal Karyawan · Riwayat Kontrak
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary text-white font-mono text-[11px] font-bold">
                          Role: {currentUser.role}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                          Level Jabatan: {currentUser.level_jabatan}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          Total {myAllContracts.length} Kontrak Tercatat
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Riwayat Kontrak Kerja — {currentUser.nama}
                      </h1>
                      <p className="text-xs text-slate-500">
                        Daftar lengkap kontrak milik {currentUser.nama} (NIK: <code className="font-mono font-bold">{currentUser.nik}</code> · {currentUser.jabatan} · {currentUser.level_jabatan} · {currentUser.departemen}).
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    {myAllContracts.length === 0 ? (
                      <div className="p-10 text-center space-y-2">
                        <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                        <div className="text-sm font-bold text-slate-800">
                          Belum ada kontrak tercatat atas nama Anda
                        </div>
                        <p className="text-xs text-slate-500">
                          Tidak ditemukan riwayat kontrak dengan NIK <code className="font-mono font-bold">{currentUser.nik}</code> ({currentUser.nama}).
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              <th className="py-3 px-4">Nama &amp; NIK</th>
                              <th className="py-3 px-4">Tahap / Jenis</th>
                              <th className="py-3 px-4">Jabatan, Level &amp; Departemen</th>
                              <th className="py-3 px-4">Nomor Kontrak</th>
                              <th className="py-3 px-4">Periode</th>
                              <th className="py-3 px-4">Sisa Hari</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4">Ringkasan Klausul</th>
                              <th className="py-3 px-4 text-right">Dokumen</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-xs">
                            {myAllContracts.map((kontrak) => {
                              const sisaMasa = hitungSisaMasaKontrak(
                                kontrak,
                                hariIni
                              );
                              return (
                                <tr
                                  key={kontrak.id}
                                  className="hover:bg-lpro-primary-tint/40 transition-colors"
                                >
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="font-bold text-slate-900">
                                      {currentUser.nama}
                                    </div>
                                    <div className="font-mono text-[11px] text-lpro-primary font-bold">
                                      {kontrak.nik}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                        kontrak.jenis_kontrak === 'PKWTT'
                                          ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                                      }`}
                                    >
                                      {kontrak.jenis_kontrak}
                                    </span>
                                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                                      {kontrak.periode_ke !== null
                                        ? `Kontrak ke-${kontrak.periode_ke}`
                                        : 'Kontrak ke: -'}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <div className="font-semibold text-slate-900">
                                      {currentUser.jabatan}
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-mono text-[10px] font-bold">
                                        {currentUser.level_jabatan}
                                      </span>
                                      <span className="text-[11px] text-slate-600">
                                        {kontrak.departemen} · {kontrak.plant_lokasi}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="font-mono font-semibold text-slate-900 whitespace-nowrap">
                                      {kontrak.nomor_kontrak}
                                    </div>
                                    <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                                      {kontrak.judul_kontrak}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                                    <div className="font-semibold">
                                      {kontrak.tanggal_mulai}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      s/d {kontrak.tanggal_berakhir ?? '-'}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700">
                                    <div className="flex flex-col items-start gap-1">
                                      <span>{sisaMasa.label}</span>
                                      {sisaMasa.sisaHari !== null &&
                                        sisaMasa.sisaHari >= 0 &&
                                        sisaMasa.sisaHari <= 30 && (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wide">
                                            <AlertTriangle className="w-3 h-3" />
                                            Tenggat ≤ 30 Hari
                                          </span>
                                        )}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                        KONTRAK_STATUS_BADGE_STYLES[
                                          kontrak.status
                                        ]
                                      }`}
                                    >
                                      {KONTRAK_STATUS_LABELS[kontrak.status]}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                                    {kontrak.ringkasan_klausul}
                                  </td>
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenKontrakViewer(kontrak)
                                      }
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-lpro-primary text-lpro-primary hover:bg-lpro-primary-tint text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Lihat Dokumen
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Manajemen Kontrak' &&
            hasLProPermission(activeRole, 'manajemen_kontrak') ? (
            /* ==============================================================
               MENU: MANAJEMEN KONTRAK (KHUSUS STAFF_IRLEGAL & ADMIN_IRLEGAL)
               ============================================================== */
            (() => {
              const q = kontrakSearchQuery.trim().toLowerCase();
              const filteredKontrakAdmin = kontrakList.filter((k) => {
                if (
                  kontrakJenisFilter !== 'SEMUA' &&
                  k.jenis_kontrak !== kontrakJenisFilter
                ) {
                  return false;
                }
                if (kontrakUserFilter !== 'SEMUA') {
                  const filterUser = DEMO_EMPLOYEE_USERS.find(
                    (u) => u.id === kontrakUserFilter || u.nik === kontrakUserFilter
                  );
                  if (
                    k.user_id !== kontrakUserFilter &&
                    (!filterUser || k.nik !== filterUser.nik)
                  ) {
                    return false;
                  }
                }
                if (q) {
                  return (
                    k.nama_karyawan.toLowerCase().includes(q) ||
                    k.nik.toLowerCase().includes(q) ||
                    k.nomor_kontrak.toLowerCase().includes(q) ||
                    k.judul_kontrak.toLowerCase().includes(q) ||
                    k.jabatan.toLowerCase().includes(q) ||
                    k.departemen.toLowerCase().includes(q) ||
                    k.plant_lokasi.toLowerCase().includes(q)
                  );
                }
                return true;
              });

              return (
                <div className="max-w-7xl mx-auto space-y-5">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                          IR-Legal · Manajemen Kontrak Karyawan
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                          Sinkronisasi Langsung ke &quot;Kontrak Saya&quot;
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Manajemen Kontrak Karyawan (PKWT &amp; PKWTT)
                      </h1>
                      <p className="text-xs text-slate-500">
                        Kelola kontrak karyawan PT Indoprima Gemilang. Penambahan atau perubahan kontrak otomatis diperbarui di halaman &quot;Kontrak Saya&quot; karyawan terkait.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenAddKontrakModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      Tambah Kontrak Karyawan
                    </button>
                  </div>

                  {/* Ringkasan Dashboard Kontrak & Penanda Khusus Kontrak Berakhir <= 30 Hari */}
                  {(() => {
                    const kontrakBerakhir30Hari = kontrakList.filter((k) => {
                      const s = hitungSisaMasaKontrak(k, hariIni).sisaHari;
                      return s !== null && s >= 0 && s <= 30;
                    });
                    const totalPkwt = kontrakList.filter(
                      (k) => k.jenis_kontrak === 'PKWT'
                    ).length;
                    const totalPkwtt = kontrakList.filter(
                      (k) => k.jenis_kontrak === 'PKWTT'
                    ).length;

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="lpro-kpi-card border-t-[3px] border-t-lpro-primary p-4">
                          <div className="w-8 h-8 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center mb-2">
                            <Users className="w-4 h-4" />
                          </div>
                          <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                            {kontrakList.length}
                          </div>
                          <div className="text-xs font-medium text-lpro-muted mt-0.5">
                            Total Kontrak Karyawan
                          </div>
                        </div>

                        <div className="lpro-kpi-card border-t-[3px] border-t-lpro-info p-4">
                          <div className="w-8 h-8 rounded-lg bg-lpro-info-tint text-lpro-info flex items-center justify-center mb-2">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                            {totalPkwt}
                          </div>
                          <div className="text-xs font-medium text-lpro-muted mt-0.5">
                            Kontrak PKWT (Berjangka)
                          </div>
                        </div>

                        <div className="lpro-kpi-card border-t-[3px] border-t-lpro-success p-4">
                          <div className="w-8 h-8 rounded-lg bg-lpro-success-tint text-lpro-success flex items-center justify-center mb-2">
                            <FileCheck2 className="w-4 h-4" />
                          </div>
                          <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                            {totalPkwtt}
                          </div>
                          <div className="text-xs font-medium text-lpro-muted mt-0.5">
                            Kontrak PKWTT (Karyawan Tetap)
                          </div>
                        </div>

                        <div className="lpro-kpi-card border-t-[3px] border-t-lpro-danger p-4">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="w-8 h-8 rounded-lg bg-lpro-danger-tint text-lpro-danger flex items-center justify-center">
                              <AlertTriangle className="w-4 h-4" />
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-lpro-danger-tint text-lpro-danger text-[10px] font-bold uppercase">
                              Prioritas HR
                            </span>
                          </div>
                          <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                            {kontrakBerakhir30Hari.length}
                          </div>
                          <div className="text-xs font-medium text-lpro-muted mt-0.5 truncate">
                            Berakhir ≤ 30 Hari ({kontrakBerakhir30Hari
                              .map((k) => k.nama_karyawan)
                              .join(', ') || 'Tidak ada'})
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Bar Pencarian & Filter */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={kontrakSearchQuery}
                        onChange={(e) => setKontrakSearchQuery(e.target.value)}
                        placeholder="Cari nama karyawan, NIK, nomor kontrak, judul kontrak, departemen, atau plant..."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lpro-primary focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={kontrakUserFilter}
                        onChange={(e) => setKontrakUserFilter(e.target.value)}
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <option value="SEMUA">
                          Semua Karyawan Demo ({DEMO_EMPLOYEE_USERS.length})
                        </option>
                        {DEMO_EMPLOYEE_USERS.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.nama} ({u.nik})
                          </option>
                        ))}
                      </select>

                      <select
                        value={kontrakJenisFilter}
                        onChange={(e) =>
                          setKontrakJenisFilter(
                            e.target.value as 'SEMUA' | JenisKontrakKaryawan
                          )
                        }
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <option value="SEMUA">Semua Jenis (PKWT &amp; PKWTT)</option>
                        <option value="PKWT">PKWT</option>
                        <option value="PKWTT">PKWTT</option>
                      </select>
                    </div>
                  </div>

                  {/* Tabel Seluruh Kontrak Karyawan */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-4">Karyawan &amp; NIK</th>
                            <th className="py-3 px-4">Jenis &amp; Kontrak Ke</th>
                            <th className="py-3 px-4">No. &amp; Judul Kontrak</th>
                            <th className="py-3 px-4">Mulai &amp; Akhir</th>
                            <th className="py-3 px-4">Sisa Masa Kontrak</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                          {filteredKontrakAdmin.map((kontrak) => {
                            const sisaMasa = hitungSisaMasaKontrak(
                              kontrak,
                              hariIni
                            );
                            return (
                              <tr
                                key={kontrak.id}
                                className={`transition-colors ${
                                  sisaMasa.sisaHari !== null &&
                                  sisaMasa.sisaHari >= 0 &&
                                  sisaMasa.sisaHari <= 30
                                    ? 'bg-rose-50/60 hover:bg-rose-50'
                                    : 'hover:bg-lpro-primary-tint/40'
                                }`}
                              >
                                <td className="py-3.5 px-4">
                                  <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                    <span>{kontrak.nama_karyawan}</span>
                                    {sisaMasa.sisaHari !== null &&
                                      sisaMasa.sisaHari >= 0 &&
                                      sisaMasa.sisaHari <= 30 && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wide">
                                          <AlertTriangle className="w-2.5 h-2.5" />
                                          ≤ 30 Hari
                                        </span>
                                      )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    {kontrak.nik} · {kontrak.departemen} ({kontrak.plant_lokasi})
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold ${
                                      kontrak.jenis_kontrak === 'PKWTT'
                                        ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                                        : 'bg-sky-50 text-sky-700 border border-sky-200'
                                    }`}
                                  >
                                    {kontrak.jenis_kontrak}
                                  </span>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {kontrak.periode_ke !== null
                                      ? `Kontrak ke-${kontrak.periode_ke}`
                                      : 'Kontrak ke: -'}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-mono font-semibold text-slate-900 whitespace-nowrap">
                                    {kontrak.nomor_kontrak}
                                  </div>
                                  <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                                    {kontrak.judul_kontrak}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                                  <div className="font-semibold">
                                    {kontrak.tanggal_mulai}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    s/d {kontrak.tanggal_berakhir ?? '-'}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700">
                                  <div className="flex flex-col items-start gap-1">
                                    <span
                                      className={
                                        sisaMasa.sisaHari !== null &&
                                        sisaMasa.sisaHari >= 0 &&
                                        sisaMasa.sisaHari <= 30
                                          ? 'text-rose-700 font-extrabold'
                                          : ''
                                      }
                                    >
                                      {sisaMasa.label}
                                    </span>
                                    {sisaMasa.sisaHari !== null &&
                                      sisaMasa.sisaHari >= 0 &&
                                      sisaMasa.sisaHari <= 30 && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold">
                                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                                          Berakhir ≤ 30 Hari
                                        </span>
                                      )}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                      KONTRAK_STATUS_BADGE_STYLES[
                                        kontrak.status
                                      ]
                                    }`}
                                  >
                                    {KONTRAK_STATUS_LABELS[kontrak.status]}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenKontrakViewer(kontrak)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                                      title="Pratinjau View-Only"
                                    >
                                      <Eye className="w-3.5 h-3.5 text-lpro-primary" />
                                      View
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenEditKontrakModal(kontrak)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-lpro-primary-tint hover:bg-blue-100 text-lpro-primary text-xs font-semibold cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                      Ubah
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Ringkasan Log Pembukaan Dokumen (audit_log di state) */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-lpro-primary" />
                          Catatan Pembukaan Dokumen (State <code className="font-mono text-lpro-primary">audit_log</code>: {audit_log.length} entri)
                        </h2>
                        <p className="text-xs text-slate-500">
                          Setiap pembukaan dokumen kontrak maupun dokumen legal dicatat otomatis ke dalam array <code className="font-mono">audit_log</code> (user, aksi, objek, waktu).
                        </p>
                      </div>
                    </div>

                    {audit_log.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">
                        Belum ada aktivitas pembukaan dokumen pada sesi ini. Klik &quot;View&quot; atau &quot;Buka Dokumen (View-Only)&quot; untuk menguji pencatatan otomatis ke audit_log.
                      </p>
                    ) : (
                      <div className="overflow-x-auto max-h-56 overflow-y-auto border border-slate-100 rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                              <th className="py-2 px-3">Waktu</th>
                              <th className="py-2 px-3">User</th>
                              <th className="py-2 px-3">Aksi</th>
                              <th className="py-2 px-3">Objek</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {audit_log.map((item, idx) => (
                              <tr key={`${item.waktu}-${idx}`} className="hover:bg-slate-50">
                                <td className="py-2 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                                  {item.waktu}
                                </td>
                                <td className="py-2 px-3 font-semibold text-slate-800">
                                  {item.user}
                                </td>
                                <td className="py-2 px-3">
                                  <span className="px-2 py-0.5 rounded bg-blue-50 text-lpro-primary font-mono text-[10px] font-bold">
                                    {item.aksi}
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-slate-700">
                                  {item.objek}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Laporan Eksekutif' &&
            hasLProPermission(activeRole, 'dashboard_analisa') ? (
            /* ==============================================================
               MENU: LAPORAN EKSEKUTIF
               Akses: MANAJERIAL_IRGA & TOP_MANAGEMENT (termasuk tombol Ekspor PDF),
               STAFF_IRLEGAL & ADMIN_IRLEGAL juga boleh melihat.
               Semua grafik Recharts membaca data inventory yang sudah ada dan
               terhitung otomatis dari tanggal_daluwarsa.
               ============================================================== */
            (() => {
              const canExportPdf = hasLProAction(
                activeRole,
                'dashboard_analisa',
                'export'
              );

              // Filter data inventory berdasarkan Plant/Lokasi dan Kategori
              const execFilteredDocs = dokumenLegalList.filter((doc) => {
                if (doc.status === 'tidak_berlaku') return false;
                if (
                  execPlantFilter !== 'SEMUA' &&
                  doc.plant_lokasi !== execPlantFilter
                ) {
                  return false;
                }
                if (
                  execKategoriFilter !== 'SEMUA' &&
                  doc.kategori !== execKategoriFilter
                ) {
                  return false;
                }
                return true;
              });

              // --------------------------------------------------------------
              // 1. BARIS KARTU KPI
              // --------------------------------------------------------------
              const totalDokumen = execFilteredDocs.length;
              const jumlahAktif = execFilteredDocs.filter(
                (d) => d.status === 'aktif'
              ).length;
              const persenAktif =
                totalDokumen > 0
                  ? Math.round((jumlahAktif / totalDokumen) * 1000) / 10
                  : 0;

              const jumlahKritisBerakhir60 = execFilteredDocs.filter((d) => {
                const sisa = alarmByDocKey[getDocKey(d)]?.sisaHari;
                return (
                  d.tingkat_dampak === 'kritis' &&
                  sisa !== null &&
                  sisa !== undefined &&
                  sisa > 0 &&
                  sisa <= 60
                );
              }).length;

              const jumlahKedaluwarsa = execFilteredDocs.filter((d) => {
                const sisa = alarmByDocKey[getDocKey(d)]?.sisaHari;
                return (
                  d.status === 'kedaluwarsa' ||
                  (sisa !== null && sisa !== undefined && sisa <= 0)
                );
              }).length;

              const docsDenganMasaBerlaku = execFilteredDocs.filter(
                (d) => alarmByDocKey[getDocKey(d)]?.sisaHari !== null
              );
              const rataRataSisaHari =
                docsDenganMasaBerlaku.length > 0
                  ? Math.round(
                      docsDenganMasaBerlaku.reduce(
                        (sum, d) =>
                          sum + (alarmByDocKey[getDocKey(d)]?.sisaHari ?? 0),
                        0
                      ) / docsDenganMasaBerlaku.length
                    )
                  : 0;

              // Palet seri berurutan sesuai spesifikasi tema korporat MY IPG Blue:
              // #1D4ED8, #0284C7, #F59E0B, #10B981, #2563EB, #B91C1C
              const LPRO_SERIES_PALETTE = [
                '#1D4ED8',
                '#0284C7',
                '#F59E0B',
                '#10B981',
                '#2563EB',
                '#B91C1C',
              ] as const;

              const EXEC_STATUS_COLORS: Record<
                'aktif' | 'akan_berakhir' | 'dalam_proses_perpanjangan' | 'kedaluwarsa',
                string
              > = {
                aktif: '#10B981',
                akan_berakhir: '#F59E0B',
                dalam_proses_perpanjangan: '#1D4ED8',
                kedaluwarsa: '#B91C1C',
              };

              const RECHARTS_TOOLTIP_STYLE: React.CSSProperties = {
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #E5E9F2',
                boxShadow:
                  '0 1px 2px rgba(16, 24, 40, 0.04), 0 4px 12px rgba(16, 24, 40, 0.05)',
                fontSize: '12px',
                color: '#334155',
              };

              // --------------------------------------------------------------
              // 2. DATA DONUT CHART: Komposisi Status
              // --------------------------------------------------------------
              const countAkanBerakhir = execFilteredDocs.filter(
                (d) => d.status === 'akan_berakhir'
              ).length;
              const countProsesPerpanjangan = execFilteredDocs.filter(
                (d) => d.status === 'dalam_proses_perpanjangan'
              ).length;
              const countKedaluwarsaStatus = execFilteredDocs.filter(
                (d) => d.status === 'kedaluwarsa'
              ).length;

              const donutStatusData = [
                {
                  key: 'dalam_proses_perpanjangan',
                  name: 'Dalam Proses Perpanjangan',
                  value: countProsesPerpanjangan,
                  color: LPRO_SERIES_PALETTE[0], // #4338CA
                },
                {
                  key: 'aktif',
                  name: 'Aktif',
                  value: jumlahAktif,
                  color: LPRO_SERIES_PALETTE[3], // #10B981
                },
                {
                  key: 'akan_berakhir',
                  name: 'Akan Berakhir',
                  value: countAkanBerakhir,
                  color: LPRO_SERIES_PALETTE[2], // #F59E0B
                },
                {
                  key: 'kedaluwarsa',
                  name: 'Kedaluwarsa',
                  value: countKedaluwarsaStatus,
                  color: LPRO_SERIES_PALETTE[5], // #B91C1C
                },
              ];

              // --------------------------------------------------------------
              // 3. DATA STACKED BAR CHART: Jumlah Dokumen per Kategori (A-F) Dipecah per Status
              // --------------------------------------------------------------
              const stackedCategoryData = KATEGORI_LIST.map((kat) => {
                const docsInKat = execFilteredDocs.filter(
                  (d) => d.kategori === kat
                );
                return {
                  kategori: `Kat. ${kat}`,
                  namaKategori: `${kat} - ${categoryNames[kat]}`,
                  Aktif: docsInKat.filter((d) => d.status === 'aktif').length,
                  'Akan Berakhir': docsInKat.filter(
                    (d) => d.status === 'akan_berakhir'
                  ).length,
                  'Dalam Proses Perpanjangan': docsInKat.filter(
                    (d) => d.status === 'dalam_proses_perpanjangan'
                  ).length,
                  Kedaluwarsa: docsInKat.filter(
                    (d) => d.status === 'kedaluwarsa'
                  ).length,
                  total: docsInKat.length,
                };
              });

              // --------------------------------------------------------------
              // 4. DATA BAR CHART 12 BULAN KE DEPAN:
              // Jumlah izin yang berakhir per bulan, ditumpuk per tingkat_dampak
              // --------------------------------------------------------------
              const NAMA_BULAN_SINGKAT = [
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
              ];

              const next12MonthsData = Array.from({ length: 12 }).map(
                (_, offsetIdx) => {
                  const d = new Date(
                    hariIni.getFullYear(),
                    hariIni.getMonth() + offsetIdx,
                    1
                  );
                  const yr = d.getFullYear();
                  const mo = d.getMonth(); // 0-11
                  const monthLabel = `${NAMA_BULAN_SINGKAT[mo]} ${String(
                    yr
                  ).slice(-2)}`;
                  const fullMonthLabel = `${NAMA_BULAN_ID[mo]} ${yr}`;

                  const docsExpiringInMonth = execFilteredDocs.filter((doc) => {
                    const iso = alarmByDocKey[getDocKey(doc)]?.tanggalDaluwarsaISO;
                    if (!iso) return false;
                    const [docY, docM] = iso.split('-').map(Number);
                    return docY === yr && docM - 1 === mo;
                  });

                  return {
                    bulan: monthLabel,
                    bulanLengkap: fullMonthLabel,
                    Kritis: docsExpiringInMonth.filter(
                      (x) => x.tingkat_dampak === 'kritis'
                    ).length,
                    Tinggi: docsExpiringInMonth.filter(
                      (x) => x.tingkat_dampak === 'tinggi'
                    ).length,
                    Sedang: docsExpiringInMonth.filter(
                      (x) => x.tingkat_dampak === 'sedang'
                    ).length,
                    Rendah: docsExpiringInMonth.filter(
                      (x) => x.tingkat_dampak === 'rendah'
                    ).length,
                    total: docsExpiringInMonth.length,
                  };
                }
              );

              // --------------------------------------------------------------
              // 5. DATA HORIZONTAL BAR: 10 Izin dengan Sisa Hari Terdekat
              // Label kode + nama, warna sesuai tahap alarm token, klik batang -> detail dokumen
              // --------------------------------------------------------------
              const STAGE_HEX_COLORS: Record<TahapAlarm, string> = {
                Info: '#0E7490',
                Waspada: '#B45309',
                Siaga: '#C2410C',
                Kritis: '#B91C1C',
                Darurat: '#7F1D1D',
                Kedaluwarsa: '#1E293B',
              };

              const top10NearestExec = execFilteredDocs
                .filter((doc) => {
                  const alarm = alarmByDocKey[getDocKey(doc)];
                  return alarm && alarm.sisaHari !== null;
                })
                .sort((a, b) => {
                  const sA = alarmByDocKey[getDocKey(a)]?.sisaHari ?? 99999;
                  const sB = alarmByDocKey[getDocKey(b)]?.sisaHari ?? 99999;
                  return sA - sB;
                })
                .slice(0, 10)
                .map((doc) => {
                  const docKey = getDocKey(doc);
                  const alarm = alarmByDocKey[docKey];
                  const sisaAktual = alarm?.sisaHari ?? 0;
                  const tahap = alarm?.tahap ?? null;
                  const fullLabel = `${formatDocCode(doc)} ${doc.nama_dokumen}`;
                  const shortLabel =
                    fullLabel.length > 30
                      ? `${fullLabel.slice(0, 29)}…`
                      : fullLabel;

                  return {
                    docKey,
                    doc,
                    kodeNama: shortLabel,
                    kodeNamaLengkap: fullLabel,
                    nomorDokumen: doc.nomor_dokumen,
                    plantLokasi: doc.plant_lokasi,
                    tanggalDaluwarsa: doc.tanggal_daluwarsa,
                    sisaHariAktual: sisaAktual,
                    // Nilai positif minimal 3 pada grafik agar batang kedaluwarsa (<= 0 hari) tetap mudah diklik
                    nilaiBatang: Math.max(3, sisaAktual),
                    labelH: alarm?.labelH || `${sisaAktual} hari`,
                    tahap: tahap || ('Aman' as const),
                    fillColor: tahap
                      ? STAGE_HEX_COLORS[tahap]
                      : '#047857',
                  };
                });

              // --------------------------------------------------------------
              // 6. TABEL HEATMAP KECIL: tingkat_dampak (baris) x tahap alarm (kolom)
              // --------------------------------------------------------------
              const DAMPAK_ROWS: TingkatDampak[] = [
                'kritis',
                'tinggi',
                'sedang',
                'rendah',
              ];
              const ALARM_COLS: TahapAlarm[] = [
                'Info',
                'Waspada',
                'Siaga',
                'Kritis',
                'Darurat',
                'Kedaluwarsa',
              ];

              const heatmapMatrix: Record<
                TingkatDampak,
                Record<TahapAlarm, number>
              > = {
                kritis: {
                  Info: 0,
                  Waspada: 0,
                  Siaga: 0,
                  Kritis: 0,
                  Darurat: 0,
                  Kedaluwarsa: 0,
                },
                tinggi: {
                  Info: 0,
                  Waspada: 0,
                  Siaga: 0,
                  Kritis: 0,
                  Darurat: 0,
                  Kedaluwarsa: 0,
                },
                sedang: {
                  Info: 0,
                  Waspada: 0,
                  Siaga: 0,
                  Kritis: 0,
                  Darurat: 0,
                  Kedaluwarsa: 0,
                },
                rendah: {
                  Info: 0,
                  Waspada: 0,
                  Siaga: 0,
                  Kritis: 0,
                  Darurat: 0,
                  Kedaluwarsa: 0,
                },
              };

              for (const doc of execFilteredDocs) {
                const t = alarmByDocKey[getDocKey(doc)]?.tahap;
                if (t) {
                  heatmapMatrix[doc.tingkat_dampak][t] += 1;
                }
              }

              const getHeatmapCellStyle = (
                dampak: TingkatDampak,
                tahap: TahapAlarm,
                count: number
              ): string => {
                if (count === 0) {
                  return 'bg-lpro-bg text-lpro-muted border-lpro-border';
                }
                if (tahap === 'Kedaluwarsa' || tahap === 'Darurat') {
                  return dampak === 'kritis' || dampak === 'tinggi'
                    ? 'bg-lpro-danger text-white font-bold border-lpro-danger'
                    : 'bg-lpro-danger-tint text-lpro-danger font-bold border-lpro-border';
                }
                if (tahap === 'Kritis' || tahap === 'Siaga') {
                  return dampak === 'kritis' || dampak === 'tinggi'
                    ? 'bg-lpro-warning text-white font-bold border-lpro-warning'
                    : 'bg-lpro-warning-tint text-lpro-warning font-bold border-lpro-border';
                }
                return 'bg-lpro-primary-tint text-lpro-primary font-bold border-lpro-border';
              };

              return (
                <div className="max-w-7xl mx-auto space-y-3.5 lpro-exec-print-root">
                  {/* CSS khusus cetak rapi satu halaman saat tombol Ekspor PDF diklik */}
                  <style>{`
                    @media print {
                      @page {
                        size: A4 landscape;
                        margin: 6mm;
                      }
                      body {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        background: #ffffff !important;
                      }
                      aside,
                      header,
                      .lpro-exec-no-print {
                        display: none !important;
                      }
                      main {
                        padding: 0 !important;
                        margin: 0 !important;
                        max-width: 100% !important;
                      }
                      .lpro-exec-print-root {
                        gap: 6px !important;
                        font-size: 10px !important;
                      }
                    }
                  `}</style>

                  {/* HEADER & FILTER DI ATAS (Plant/Lokasi, Kategori, dan Tombol Ekspor PDF) */}
                  <div className="lpro-card px-4 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary text-[11px] font-bold">
                          Laporan Eksekutif L-PRO
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-lpro-bg text-lpro-body text-[11px] font-bold">
                          Role: {currentUser.role}
                        </span>
                        <span className="text-[11px] text-lpro-muted">
                          PT Indoprima Gemilang
                        </span>
                      </div>
                      <h1 className="text-base sm:text-lg font-semibold text-lpro-title">
                        Dashboard Laporan Eksekutif Perizinan &amp; Kepatuhan Hukum
                      </h1>
                    </div>

                    {/* Filter Plant/Lokasi, Kategori, dan Tombol Ekspor PDF */}
                    <div className="flex flex-wrap items-center gap-2 lpro-exec-no-print">
                      <div className="flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-lpro-muted shrink-0" />
                        <select
                          aria-label="Filter Plant atau Lokasi"
                          value={execPlantFilter}
                          onChange={(e) => setExecPlantFilter(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-lpro-border bg-lpro-surface text-xs font-medium text-lpro-body cursor-pointer"
                        >
                          <option value="SEMUA">Semua Plant / Lokasi</option>
                          {availablePlants.map((plant) => (
                            <option key={plant} value={plant}>
                              {plant}
                            </option>
                          ))}
                        </select>
                      </div>

                      <select
                        aria-label="Filter Kategori Dokumen"
                        value={execKategoriFilter}
                        onChange={(e) =>
                          setExecKategoriFilter(
                            e.target.value as 'SEMUA' | KategoriDokumenLegal
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-lpro-border bg-lpro-surface text-xs font-medium text-lpro-body cursor-pointer"
                      >
                        <option value="SEMUA">Semua Kategori (A–F)</option>
                        {KATEGORI_LIST.map((kat) => (
                          <option key={kat} value={kat}>
                            Kategori {kat} — {categoryNames[kat]}
                          </option>
                        ))}
                      </select>

                      {(execPlantFilter !== 'SEMUA' ||
                        execKategoriFilter !== 'SEMUA') && (
                        <button
                          type="button"
                          onClick={() => {
                            setExecPlantFilter('SEMUA');
                            setExecKategoriFilter('SEMUA');
                          }}
                          className="px-2.5 py-1.5 rounded-lg lpro-btn-secondary text-xs cursor-pointer"
                        >
                          Reset
                        </button>
                      )}

                      {/* 8. Tombol "Ekspor PDF" hanya tampil untuk MANAJERIAL_IRGA dan TOP_MANAGEMENT */}
                      {canExportPdf && (
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg lpro-btn-primary text-xs cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Ekspor PDF</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Perluasan Dashboard Analisa Terpadu (membaca dokumenStore yang sama, baca-saja) */}
                  <DashboardAnalisaTerpadu
                    tanggalAcuan={hariIni}
                    ambangAlarm={ambangAlarm}
                    onBukaLokasiAset={handleBukaLokasiAset}
                    onCatatAudit={(aksi, ringkasan) => {
                      recordAuditLog(
                        `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                        aksi,
                        ringkasan
                      );
                    }}
                  />

                  {/* 1. BARIS KARTU KPI (5 Kartu — Chip Ikon Bertint Kiri Atas, Angka Besar #0F172A Poppins 600, Label Redup, Garis Aksen 3px Atas) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    <div className="lpro-kpi-card border-t-[3px] border-t-lpro-primary p-4">
                      <div className="w-8 h-8 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center mb-2">
                        <FolderKanban className="w-4 h-4" />
                      </div>
                      <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                        {totalDokumen}
                      </div>
                      <div className="text-xs font-medium text-lpro-muted mt-0.5">
                        Total Dokumen ({ totalDokumen } izin)
                      </div>
                    </div>

                    <div className="lpro-kpi-card border-t-[3px] border-t-lpro-success p-4">
                      <div className="w-8 h-8 rounded-lg bg-lpro-success-tint text-lpro-success flex items-center justify-center mb-2">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                        {persenAktif.toFixed(1)}%
                      </div>
                      <div className="text-xs font-medium text-lpro-muted mt-0.5">
                        Tingkat Kepatuhan ({jumlahAktif}/{totalDokumen} Aktif)
                      </div>
                    </div>

                    <div className="lpro-kpi-card border-t-[3px] border-t-lpro-warning p-4">
                      <div className="w-8 h-8 rounded-lg bg-lpro-warning-tint text-lpro-warning flex items-center justify-center mb-2">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                        {jumlahKritisBerakhir60}
                      </div>
                      <div className="text-xs font-medium text-lpro-muted mt-0.5">
                        Dampak Kritis &le; 60 Hari
                      </div>
                    </div>

                    <div className="lpro-kpi-card border-t-[3px] border-t-lpro-danger p-4">
                      <div className="w-8 h-8 rounded-lg bg-lpro-danger-tint text-lpro-danger flex items-center justify-center mb-2">
                        <ShieldAlert className="w-4 h-4" />
                      </div>
                      <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                        {jumlahKedaluwarsa}
                      </div>
                      <div className="text-xs font-medium text-lpro-muted mt-0.5">
                        Jumlah Kedaluwarsa
                      </div>
                    </div>

                    <div className="lpro-kpi-card border-t-[3px] border-t-lpro-info p-4 col-span-2 sm:col-span-1">
                      <div className="w-8 h-8 rounded-lg bg-lpro-info-tint text-lpro-info flex items-center justify-center mb-2">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="text-2xl font-semibold text-lpro-title lpro-kpi-value tabular-nums">
                        {rataRataSisaHari} <span className="text-sm font-medium text-lpro-muted">hari</span>
                      </div>
                      <div className="text-xs font-medium text-lpro-muted mt-0.5">
                        Rata-Rata Sisa Hari ({docsDenganMasaBerlaku.length} izin)
                      </div>
                    </div>
                  </div>

                  {/* BARIS GRAFIK TENGAH:
                      2. Donut Chart Komposisi Status
                      3. Stacked Bar Chart Jumlah Dokumen per Kategori (A-F) per Status
                      4. Bar Chart 12 Bulan ke Depan per Tingkat Dampak */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                    {/* 2. DONUT CHART: Komposisi Status */}
                    <div className="lg:col-span-4 lpro-card p-4 flex flex-col">
                      <div className="mb-1">
                        <h2 className="text-xs font-semibold text-lpro-title">
                          Komposisi Status Dokumen
                        </h2>
                        <p className="text-[11px] text-lpro-muted">
                          Proporsi Aktif, Akan Berakhir, Dalam Proses Perpanjangan, &amp; Kedaluwarsa
                        </p>
                      </div>
                      <div className="h-52 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={donutStatusData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="45%"
                              innerRadius={42}
                              outerRadius={68}
                              paddingAngle={2}
                            >
                              {donutStatusData.map((entry) => (
                                <Cell
                                  key={entry.key}
                                  fill={entry.color}
                                  stroke="#FFFFFF"
                                  strokeWidth={2}
                                />
                              ))}
                            </Pie>
                            <RechartsTooltip
                              formatter={(value: any, name: any) => [
                                `${value} Dokumen (${
                                  totalDokumen > 0
                                    ? Math.round((Number(value) / totalDokumen) * 100)
                                    : 0
                                }%)`,
                                String(name),
                              ]}
                              contentStyle={RECHARTS_TOOLTIP_STYLE}
                            />
                            <RechartsLegend
                              verticalAlign="bottom"
                              iconType="circle"
                              wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* 3. STACKED BAR CHART: Jumlah Dokumen per Kategori (A-F) Dipecah per Status */}
                    <div className="lg:col-span-4 lpro-card p-4 flex flex-col">
                      <div className="mb-1">
                        <h2 className="text-xs font-semibold text-lpro-title">
                          Dokumen per Kategori (A–F) per Status
                        </h2>
                        <p className="text-[11px] text-lpro-muted">
                          Sebaran status dokumen pada tiap kategori perizinan
                        </p>
                      </div>
                      <div className="h-52 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={stackedCategoryData}
                            margin={{ top: 8, right: 8, left: -16, bottom: 4 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" />
                            <XAxis
                              dataKey="kategori"
                              tick={{ fontSize: 10, fill: '#64748B' }}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fontSize: 10, fill: '#64748B' }}
                            />
                            <RechartsTooltip
                              labelFormatter={(_label, payload) =>
                                payload?.[0]?.payload?.namaKategori || String(_label)
                              }
                              formatter={(value: any, name: any) => [
                                `${value} Dokumen`,
                                String(name),
                              ]}
                              contentStyle={RECHARTS_TOOLTIP_STYLE}
                            />
                            <RechartsLegend
                              verticalAlign="bottom"
                              iconType="circle"
                              wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }}
                            />
                            <Bar
                              dataKey="Dalam Proses Perpanjangan"
                              stackId="status"
                              fill={EXEC_STATUS_COLORS.dalam_proses_perpanjangan}
                            />
                            <Bar
                              dataKey="Aktif"
                              stackId="status"
                              fill={EXEC_STATUS_COLORS.aktif}
                            />
                            <Bar
                              dataKey="Akan Berakhir"
                              stackId="status"
                              fill={EXEC_STATUS_COLORS.akan_berakhir}
                            />
                            <Bar
                              dataKey="Kedaluwarsa"
                              stackId="status"
                              fill={EXEC_STATUS_COLORS.kedaluwarsa}
                              radius={[6, 6, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* 4. BAR CHART 12 BULAN KE DEPAN: Izin Berakhir per Bulan Ditumpuk per Tingkat Dampak */}
                    <div className="lg:col-span-4 lpro-card p-4 flex flex-col">
                      <div className="mb-1">
                        <h2 className="text-xs font-semibold text-lpro-title">
                          Proyeksi Izin Berakhir 12 Bulan ke Depan
                        </h2>
                        <p className="text-[11px] text-lpro-muted">
                          Jumlah izin jatuh tempo per bulan ditumpuk per tingkat dampak
                        </p>
                      </div>
                      <div className="h-52 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={next12MonthsData}
                            margin={{ top: 8, right: 8, left: -16, bottom: 4 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" />
                            <XAxis
                              dataKey="bulan"
                              tick={{ fontSize: 9, fill: '#64748B' }}
                              interval={0}
                              angle={-25}
                              textAnchor="end"
                              height={32}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fontSize: 10, fill: '#64748B' }}
                            />
                            <RechartsTooltip
                              labelFormatter={(_label, payload) =>
                                `Bulan: ${
                                  payload?.[0]?.payload?.bulanLengkap || String(_label)
                                }`
                              }
                              formatter={(value: any, name: any) => [
                                `${value} Izin`,
                                `Dampak ${String(name)}`,
                              ]}
                              contentStyle={RECHARTS_TOOLTIP_STYLE}
                            />
                            <RechartsLegend
                              verticalAlign="bottom"
                              iconType="circle"
                              wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }}
                            />
                            <Bar
                              dataKey="Sedang"
                              stackId="dampak"
                              fill={LPRO_SERIES_PALETTE[0]}
                            />
                            <Bar
                              dataKey="Rendah"
                              stackId="dampak"
                              fill={LPRO_SERIES_PALETTE[1]}
                            />
                            <Bar
                              dataKey="Tinggi"
                              stackId="dampak"
                              fill={LPRO_SERIES_PALETTE[2]}
                            />
                            <Bar
                              dataKey="Kritis"
                              stackId="dampak"
                              fill={LPRO_SERIES_PALETTE[5]}
                              radius={[6, 6, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* BARIS BAWAH:
                      5. Horizontal Bar: 10 Izin dengan Sisa Hari Terdekat (Klik Batang -> Detail Dokumen)
                      6. Tabel Heatmap Kecil: Tingkat Dampak (Baris) x Tahap Alarm (Kolom) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                    {/* 5. HORIZONTAL BAR: 10 Izin dengan Sisa Hari Terdekat */}
                    <div className="lg:col-span-7 lpro-card p-4 flex flex-col">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <div>
                          <h2 className="text-xs font-semibold text-lpro-title">
                            10 Izin dengan Sisa Hari Berlaku Terdekat
                          </h2>
                          <p className="text-[11px] text-lpro-muted">
                            Warna batang sesuai tahap alarm. Klik batang mana pun untuk membuka halaman detail dokumen.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {(
                            [
                              { label: 'Kedaluwarsa', color: '#1E293B' },
                              { label: 'Darurat', color: '#7F1D1D' },
                              { label: 'Kritis', color: '#B91C1C' },
                              { label: 'Siaga', color: '#C2410C' },
                              { label: 'Waspada', color: '#B45309' },
                              { label: 'Info', color: '#0E7490' },
                            ] as const
                          ).map((item) => (
                            <span
                              key={item.label}
                              className="inline-flex items-center gap-1 text-lpro-body font-semibold"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-xs inline-block"
                                style={{ backgroundColor: item.color }}
                              />
                              {item.label}
                            </span>
                          ))}
                        </div>
                      </div>

                      {top10NearestExec.length === 0 ? (
                        <div className="h-56 flex items-center justify-center text-xs text-lpro-muted">
                          Tidak ada dokumen berjangka pada filter ini.
                        </div>
                      ) : (
                        <div className="h-60 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              layout="vertical"
                              data={top10NearestExec}
                              margin={{ top: 4, right: 24, left: 8, bottom: 14 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F2" />
                              <XAxis
                                type="number"
                                tick={{ fontSize: 10, fill: '#64748B' }}
                              />
                              <YAxis
                                type="category"
                                dataKey="kodeNama"
                                width={175}
                                tick={{ fontSize: 10, fill: '#0F172A', fontWeight: 600 }}
                              />
                              <RechartsTooltip
                                content={({ active, payload }) => {
                                  if (!active || !payload || !payload.length) {
                                    return null;
                                  }
                                  const item = payload[0].payload;
                                  return (
                                    <div className="lpro-card p-3 text-[11px] space-y-1">
                                      <div className="font-semibold text-lpro-title">
                                        {item.kodeNamaLengkap}
                                      </div>
                                      <div className="text-lpro-body font-mono">
                                        No: {item.nomorDokumen}
                                      </div>
                                      <div className="text-lpro-body">
                                        Lokasi: <strong>{item.plantLokasi}</strong>
                                      </div>
                                      <div className="text-lpro-body">
                                        Sisa Hari:{' '}
                                        <strong className="text-lpro-title">
                                          {item.sisaHariAktual} hari ({item.labelH})
                                        </strong>
                                      </div>
                                      <div className="text-lpro-body">
                                        Tahap Alarm:{' '}
                                        <strong style={{ color: item.fillColor }}>
                                          {item.tahap}
                                        </strong>
                                      </div>
                                      <div className="text-[10px] text-lpro-primary font-semibold pt-0.5">
                                        {isSanitizedRole
                                          ? 'Klik batang untuk membuka Kartu Ringkasan Read-Only →'
                                          : 'Klik batang untuk membuka detail dokumen →'}
                                      </div>
                                    </div>
                                  );
                                }}
                              />
                              <RechartsLegend
                                verticalAlign="bottom"
                                iconType="circle"
                                wrapperStyle={{ fontSize: '10px', paddingTop: '2px' }}
                              />
                              <Bar
                                dataKey="nilaiBatang"
                                name="Sisa Hari Berlaku"
                                fill={LPRO_SERIES_PALETTE[0]}
                                radius={[0, 6, 6, 0]}
                                className="cursor-pointer"
                                onClick={(barData: any) => {
                                  const targetDoc: DokumenLegal | undefined =
                                    barData?.doc || barData?.payload?.doc;
                                  const targetKey: string | undefined =
                                    barData?.docKey || barData?.payload?.docKey;
                                  if (targetDoc) {
                                    handleSelectOrInspectDoc(targetDoc, targetKey);
                                  }
                                }}
                              >
                                {top10NearestExec.map((entry) => (
                                  <Cell
                                    key={entry.docKey}
                                    fill={entry.fillColor}
                                    className="cursor-pointer hover:opacity-85"
                                  />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    {/* 6. TABEL HEATMAP KECIL: tingkat_dampak (baris) x tahap alarm (kolom) */}
                    <div className="lg:col-span-5 lpro-card p-4 flex flex-col justify-between">
                      <div className="space-y-1 mb-2">
                        <h2 className="text-xs font-semibold text-lpro-title">
                          Heatmap Tingkat Dampak × Tahap Alarm
                        </h2>
                        <p className="text-[11px] text-lpro-muted">
                          Matriks konsentrasi risiko dokumen berdasarkan tingkat dampak (baris) dan tahap alarm (kolom).
                        </p>
                      </div>

                      <div className="overflow-x-auto flex-1 flex flex-col justify-center">
                        <table className="w-full text-center border-collapse text-[11px]">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                              <th className="py-2 px-2 text-left">
                                Tingkat Dampak \ Alarm
                              </th>
                              {ALARM_COLS.map((col) => (
                                <th key={col} className="py-2 px-1.5 whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                              <th className="py-2 px-2 bg-slate-100 text-slate-800">
                                Total
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {DAMPAK_ROWS.map((dampak) => {
                              const rowSum = ALARM_COLS.reduce(
                                (acc, col) => acc + heatmapMatrix[dampak][col],
                                0
                              );
                              return (
                                <tr key={dampak}>
                                  <td className="py-2 px-2 text-left font-bold whitespace-nowrap bg-slate-50/70">
                                    <span className={DAMPAK_TEXT_STYLES[dampak]}>
                                      {DAMPAK_LABELS[dampak]}
                                    </span>
                                  </td>
                                  {ALARM_COLS.map((col) => {
                                    const val = heatmapMatrix[dampak][col];
                                    return (
                                      <td key={col} className="p-1">
                                        <div
                                          className={`py-1.5 px-1 rounded border text-xs tabular-nums ${getHeatmapCellStyle(
                                            dampak,
                                            col,
                                            val
                                          )}`}
                                        >
                                          {val}
                                        </div>
                                      </td>
                                    );
                                  })}
                                  <td className="py-2 px-2 font-extrabold text-slate-800 bg-slate-50 tabular-nums">
                                    {rowSum}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr className="bg-slate-100 border-t border-slate-200 font-extrabold text-slate-800">
                              <td className="py-2 px-2 text-left">Total Alarm</td>
                              {ALARM_COLS.map((col) => {
                                const colSum = DAMPAK_ROWS.reduce(
                                  (acc, d) => acc + heatmapMatrix[d][col],
                                  0
                                );
                                return (
                                  <td key={col} className="py-2 px-1.5 tabular-nums">
                                    {colSum}
                                  </td>
                                );
                              })}
                              <td className="py-2 px-2 text-lpro-primary tabular-nums">
                                {DAMPAK_ROWS.reduce(
                                  (acc, d) =>
                                    acc +
                                    ALARM_COLS.reduce(
                                      (s, c) => s + heatmapMatrix[d][c],
                                      0
                                    ),
                                  0
                                )}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>

                      <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                        <span>
                          Sumber: Perhitungan otomatis <code className="font-mono">tanggal_daluwarsa</code> inventory L-PRO
                        </span>
                        <span className="font-semibold text-slate-700">
                          Filter: {execPlantFilter === 'SEMUA' ? 'Semua Plant' : execPlantFilter} ·{' '}
                          {execKategoriFilter === 'SEMUA'
                            ? 'Semua Kategori'
                            : `Kategori ${execKategoriFilter}`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Matriks Implikasi Hukum' &&
            hasLProPermission(activeRole, 'matriks_implikasi') ? (
            /* ==============================================================
               MENU: MATRIKS IMPLIKASI HUKUM
               Tabel dokumen x tingkat dampak x implikasi_hukum
               (kolom implikasi bisa diedit Staff dan Admin, tetap placeholder bila kosong)
               ============================================================== */
            (() => {
              const q = matriksSearchQuery.trim().toLowerCase();
              const filteredMatriksDocs = dokumenLegalList.filter((doc) => {
                if (
                  matriksKategoriFilter !== 'SEMUA' &&
                  doc.kategori !== matriksKategoriFilter
                ) {
                  return false;
                }
                if (
                  matriksDampakFilter !== 'SEMUA' &&
                  doc.tingkat_dampak !== matriksDampakFilter
                ) {
                  return false;
                }
                if (q) {
                  return (
                    doc.nama_dokumen.toLowerCase().includes(q) ||
                    doc.nomor_dokumen.toLowerCase().includes(q) ||
                    doc.implikasi_hukum.toLowerCase().includes(q) ||
                    doc.dasar_hukum.toLowerCase().includes(q)
                  );
                }
                return true;
              });

              return (
                <div className="max-w-7xl mx-auto space-y-5">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                          Legal Risk &amp; Compliance Matrix
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          {canCreateOrEdit
                            ? 'Mode Edit Aktif (Staff & Admin IR-Legal)'
                            : 'Mode Baca Saja'}
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Matriks Implikasi Hukum Perizinan
                      </h1>
                      <p className="text-xs text-slate-500">
                        Pemetaan Dokumen Legal terhadap Tingkat Dampak dan Implikasi Hukum. Kolom Implikasi Hukum dapat diedit oleh Staff dan Admin IR-Legal (menampilkan placeholder &quot;Diisi IR-Legal&quot; apabila masih kosong).
                      </p>
                    </div>
                  </div>

                  {/* Filter Kategori, Tingkat Dampak, & Pencarian */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={matriksSearchQuery}
                        onChange={(e) => setMatriksSearchQuery(e.target.value)}
                        placeholder="Cari nama dokumen, nomor dokumen, dasar hukum, atau implikasi hukum..."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={matriksKategoriFilter}
                        onChange={(e) =>
                          setMatriksKategoriFilter(
                            e.target.value as 'SEMUA' | KategoriDokumenLegal
                          )
                        }
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <option value="SEMUA">Semua Kategori (A–F)</option>
                        {KATEGORI_LIST.map((k) => (
                          <option key={k} value={k}>
                            Kategori {k} — {categoryNames[k]}
                          </option>
                        ))}
                      </select>

                      <select
                        value={matriksDampakFilter}
                        onChange={(e) =>
                          setMatriksDampakFilter(
                            e.target.value as 'SEMUA' | TingkatDampak
                          )
                        }
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <option value="SEMUA">Semua Tingkat Dampak</option>
                        <option value="kritis">Dampak Kritis</option>
                        <option value="tinggi">Dampak Tinggi</option>
                        <option value="sedang">Dampak Sedang</option>
                        <option value="rendah">Dampak Rendah</option>
                      </select>
                    </div>
                  </div>

                  {/* Tabel Dokumen x Tingkat Dampak x Implikasi Hukum */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-4 w-16">Kat.</th>
                            <th className="py-3 px-4 w-64">Dokumen Legal</th>
                            <th className="py-3 px-4 w-32">Tingkat Dampak</th>
                            <th className="py-3 px-4 w-56">Dasar Hukum</th>
                            <th className="py-3 px-4">Implikasi Hukum</th>
                            {canCreateOrEdit && (
                              <th className="py-3 px-4 text-right w-32">Aksi</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 align-top">
                          {filteredMatriksDocs.map((doc) => {
                            const key = getDocKey(doc);
                            const isEditing = editingImplikasiKey === key;

                            return (
                              <tr key={key} className="hover:bg-slate-50/80">
                                <td className="py-3.5 px-4 font-mono font-bold text-lpro-primary whitespace-nowrap">
                                  {doc.kategori}#{doc.no_urut}
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-bold text-slate-900">
                                    {doc.nama_dokumen}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                    {doc.nomor_dokumen}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {doc.plant_lokasi}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <span className={DAMPAK_TEXT_STYLES[doc.tingkat_dampak]}>
                                    {DAMPAK_LABELS[doc.tingkat_dampak]}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  {isEditing ? (
                                    <textarea
                                      rows={2}
                                      value={tempDasarHukumText}
                                      onChange={(e) =>
                                        setTempDasarHukumText(e.target.value)
                                      }
                                      placeholder="Diisi IR-Legal"
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
                                    />
                                  ) : doc.dasar_hukum.trim() ? (
                                    <span className="text-slate-800">
                                      {doc.dasar_hukum}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 italic">
                                      Diisi IR-Legal
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4">
                                  {isEditing ? (
                                    <textarea
                                      rows={2}
                                      value={tempImplikasiText}
                                      onChange={(e) =>
                                        setTempImplikasiText(e.target.value)
                                      }
                                      placeholder="Diisi IR-Legal"
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-lpro-primary text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
                                    />
                                  ) : doc.implikasi_hukum.trim() ? (
                                    <span className="text-slate-800 font-medium">
                                      {doc.implikasi_hukum}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 italic">
                                      Diisi IR-Legal
                                    </span>
                                  )}
                                </td>
                                {canCreateOrEdit && (
                                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                    {isEditing ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleSaveImplikasi(doc)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          Simpan
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingImplikasiKey(null)
                                          }
                                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleStartEditImplikasi(doc)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-lpro-primary-tint hover:bg-blue-100 text-lpro-primary text-xs font-semibold cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        Edit Implikasi
                                      </button>
                                    )}
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Pelaporan Perusahaan' &&
            hasLProPermission(activeRole, 'pelaporan_perusahaan') ? (
            /* ==============================================================
               SUBMENU: PELAPORAN PERUSAHAAN (LKPM | WLKP | SIINAS)
               ============================================================== */
            <PelaporanPerusahaanView
              activeSubMenu={pelaporanSubMenu}
              onChangeSubMenu={(sub) => setPelaporanSubMenu(sub)}
              tanggalAcuan={realtimeClock.wib.dateStr || '2026-10-31'}
              namaPenggunaAktif={currentUser.nama}
              canEdit={hasLProAction(
                activeRole,
                'pelaporan_perusahaan',
                'update'
              )}
              onCatatAudit={(aksi, objek) =>
                recordAuditLog(
                  `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                  aksi,
                  objek
                )
              }
            />
          ) : activeMenu === 'Kewajiban Pelaporan Berkala' &&
            hasLProPermission(activeRole, 'pelaporan_berkala') ? (
            /* ==============================================================
               MENU: KEWAJIBAN PELAPORAN BERKALA
               Daftar kewajiban periodik (laporan lingkungan berkala, WLKP,
               pelaporan investasi, bukti pelaporan realisasi perizinan) dengan jadwal dan status.
               ============================================================== */
            (() => {
              const q = kewajibanSearchQuery.trim().toLowerCase();
              const filteredKewajiban = kewajibanBerkalaList.filter((item) => {
                if (
                  kewajibanStatusFilter !== 'SEMUA' &&
                  item.status_pelaporan !== kewajibanStatusFilter
                ) {
                  return false;
                }
                if (q) {
                  return (
                    item.nama_kewajiban.toLowerCase().includes(q) ||
                    item.instansi_tujuan.toLowerCase().includes(q) ||
                    item.frekuensi_jadwal.toLowerCase().includes(q) ||
                    item.nomor_dokumen_acuan.toLowerCase().includes(q)
                  );
                }
                return true;
              });

              const statusStyles: Record<StatusPelaporanBerkala, string> = {
                'Sudah Dilaporkan':
                  'bg-emerald-50 text-emerald-700 border border-emerald-200',
                'Menunggu Pelaporan':
                  'bg-blue-50 text-blue-700 border border-blue-200',
                'Mendekati Batas Waktu':
                  'bg-amber-50 text-amber-800 border border-amber-300',
                Terlambat: 'bg-red-50 text-red-700 border border-red-200',
              };

              const hitungSisaHariBatas = (batasStr: string): string => {
                const iso = extractIsoDate(batasStr);
                if (!iso) return '-';
                const [y, m, d] = iso.split('-').map(Number);
                const target = new Date(y, m - 1, d).getTime();
                const today = new Date(
                  hariIni.getFullYear(),
                  hariIni.getMonth(),
                  hariIni.getDate()
                ).getTime();
                const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
                if (diff < 0) return `Terlambat ${Math.abs(diff)} hari (H+${Math.abs(diff)})`;
                if (diff === 0) return 'Batas Hari Ini (H-0)';
                return `${diff} hari lagi (H-${diff})`;
              };

              return (
                <div className="max-w-7xl mx-auto space-y-5">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                          Periodic Regulatory Reporting
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          Total {kewajibanBerkalaList.length} Kewajiban Periodik Utama
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Kewajiban Pelaporan Berkala
                      </h1>
                      <p className="text-xs text-slate-500">
                        Pemantauan jadwal dan status kepatuhan pelaporan berkala: Pelaporan Lingkungan Berkala, WLKP, Pelaporan Investasi (LKPM), Bukti Pelaporan Realisasi Perizinan, P2K3, dan PBB-P2.
                      </p>
                    </div>
                  </div>

                  {/* Ringkasan Kartu Status Pelaporan Berkala */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
                    {(
                      [
                        'Sudah Dilaporkan',
                        'Menunggu Pelaporan',
                        'Mendekati Batas Waktu',
                        'Terlambat',
                      ] as StatusPelaporanBerkala[]
                    ).map((st) => {
                      const count = kewajibanBerkalaList.filter(
                        (k) => k.status_pelaporan === st
                      ).length;
                      const active = kewajibanStatusFilter === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setKewajibanStatusFilter(active ? 'SEMUA' : st)
                          }
                          className={`h-full min-h-[88px] min-w-0 text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between box-border ${
                            active
                              ? 'bg-lpro-primary-tint border-lpro-primary ring-2 ring-lpro-primary/20'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-bold text-slate-500 uppercase line-clamp-2 [overflow-wrap:anywhere]">
                            {st}
                          </div>
                          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                            {count}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Pencarian & Filter */}
                  <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={kewajibanSearchQuery}
                        onChange={(e) =>
                          setKewajibanSearchQuery(e.target.value)
                        }
                        placeholder="Cari kewajiban pelaporan, instansi tujuan, atau jadwal..."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
                      />
                    </div>
                    <select
                      value={kewajibanStatusFilter}
                      onChange={(e) =>
                        setKewajibanStatusFilter(
                          e.target.value as 'SEMUA' | StatusPelaporanBerkala
                        )
                      }
                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <option value="SEMUA">Semua Status Pelaporan</option>
                      <option value="Sudah Dilaporkan">Sudah Dilaporkan</option>
                      <option value="Menunggu Pelaporan">Menunggu Pelaporan</option>
                      <option value="Mendekati Batas Waktu">
                        Mendekati Batas Waktu
                      </option>
                      <option value="Terlambat">Terlambat</option>
                    </select>
                  </div>

                  {/* Tabel Kewajiban Pelaporan Berkala */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-4">Kewajiban Pelaporan Berkala</th>
                            <th className="py-3 px-4">Jadwal &amp; Periode</th>
                            <th className="py-3 px-4">Batas Waktu Berikutnya</th>
                            <th className="py-3 px-4">Instansi &amp; PIC</th>
                            <th className="py-3 px-4">Status</th>
                            {canCreateOrEdit && (
                              <th className="py-3 px-4 text-right">
                                Ubah Status (IR-Legal)
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 align-top">
                          {filteredKewajiban.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50">
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-lpro-primary-tint text-lpro-primary font-mono text-[10px] font-bold">
                                    Kat. {item.kategori}
                                  </span>
                                  <span className="font-bold text-slate-900">
                                    {item.nama_kewajiban}
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                  Acuan: {item.nomor_dokumen_acuan}
                                </div>
                                <p className="text-[11px] text-slate-500 mt-1 max-w-md">
                                  {item.keterangan}
                                </p>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-900">
                                  {item.frekuensi_jadwal}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  Periode: {item.periode_berjalan}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  Lapor Terakhir: {item.tanggal_lapor_terakhir}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="font-mono font-bold text-slate-900">
                                  {item.batas_waktu}
                                </div>
                                <div className="text-[11px] font-semibold text-lpro-primary mt-0.5">
                                  {hitungSisaHariBatas(item.batas_waktu)}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-medium text-slate-800">
                                  {item.instansi_tujuan}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {item.plant_lokasi} · PIC: {item.pic}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                                    statusStyles[item.status_pelaporan]
                                  }`}
                                >
                                  {item.status_pelaporan}
                                </span>
                              </td>
                              {canCreateOrEdit && (
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <select
                                    value={item.status_pelaporan}
                                    onChange={(e) =>
                                      handleUpdateStatusPelaporan(
                                        item.id,
                                        e.target.value as StatusPelaporanBerkala
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 cursor-pointer"
                                  >
                                    <option value="Sudah Dilaporkan">
                                      Sudah Dilaporkan
                                    </option>
                                    <option value="Menunggu Pelaporan">
                                      Menunggu Pelaporan
                                    </option>
                                    <option value="Mendekati Batas Waktu">
                                      Mendekati Batas Waktu
                                    </option>
                                    <option value="Terlambat">Terlambat</option>
                                  </select>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Pengaturan dan Audit' &&
            hasLProPermission(activeRole, 'pengaturan_audit') ? (
            /* ==============================================================
               MENU: PENGATURAN DAN AUDIT (STAFF_IRLEGAL DAN ADMIN_IRLEGAL — IZIN IDENTIK)
               Tabel audit_log (append-only), pengaturan ambang hari tiap tahap alarm,
               daftar pengguna dengan kelola role (self-role-change diblokir + wajib alasan),
               dan bagian PETA AKUN.
               ============================================================== */
            (() => {
              const qAudit = auditSearchQuery.trim().toLowerCase();
              const combinedAuditLogs: AuditLogEntry[] = [
                ...session.sharedAuditLogs.map((sLog) => ({
                  user: `${sLog.nama_pengguna} (${sLog.nik_pengguna}) [${sLog.role_pengguna}]`,
                  aksi: sLog.aksi,
                  objek: `[${sLog.entitas}: ${sLog.id_entitas}] ${sLog.ringkasan_perubahan}`,
                  waktu: sLog.waktu,
                })),
                ...audit_log,
              ];
              const filteredAuditLogs = combinedAuditLogs.filter((entry) => {
                if (!qAudit) return true;
                return (
                  entry.user.toLowerCase().includes(qAudit) ||
                  entry.aksi.toLowerCase().includes(qAudit) ||
                  entry.objek.toLowerCase().includes(qAudit) ||
                  entry.waktu.toLowerCase().includes(qAudit)
                );
              });

              return (
                <div className="max-w-7xl mx-auto space-y-6">
                  {/* Header Pengaturan dan Audit */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                          System Administration &amp; Security Audit
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-semibold">
                          Akses Identik: STAFF_IRLEGAL &amp; ADMIN_IRLEGAL
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                          audit_log Append-Only
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Pengaturan, Kelola Role, Peta Akun, dan Audit L-PRO
                      </h1>
                      <p className="text-xs text-slate-500">
                        Konfigurasi ambang hari tiap tahap alarm early warning, manajemen daftar pengguna beserta role (pengguna tidak dapat mengubah role dirinya sendiri), tabel Peta Akun, dan tabel jejak audit (<code className="font-mono">audit_log</code> bersifat append-only tanpa fungsi edit/hapus).
                      </p>
                    </div>
                  </div>

                  {/* BAGIAN 1: PENGATURAN AMBANG HARI TIAP TAHAP ALARM */}
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          1. Pengaturan Ambang Hari Tiap Tahap Alarm Early Warning
                        </h2>
                        <p className="text-xs text-slate-500">
                          Atur batas hari sebelum tanggal daluwarsa (H-x) untuk setiap tahap alarm. Perubahan langsung memperbarui perhitungan status dan alarm di seluruh modul L-PRO.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleResetAmbangAlarm}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                      >
                        Reset Default (180/90/60/30/7/0)
                      </button>
                    </div>

                    {ambangSavedMessage && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{ambangSavedMessage}</span>
                      </div>
                    )}

                    <form onSubmit={handleSaveAmbangAlarm} className="space-y-4">
                      <div className="p-4 rounded-xl bg-lpro-primary-tint border border-lpro-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <label className="block font-bold text-lpro-primary">
                            Ambang Akan Expired (<code className="font-mono">ambangAkanExpired</code>)
                          </label>
                          <span className="text-[11px] text-slate-600">
                            Parameter utama <code className="font-mono">hitungStatus(dok, hariIni, ambang)</code> untuk semua modul dokumen (sisaHari &le; ambang &rarr; akan_expired; default: 90 hari).
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min={1}
                            value={draftAmbangAlarm.ambangAkanExpired ?? 90}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                ambangAkanExpired: Number(e.target.value) || 90,
                              }))
                            }
                            className="w-28 px-3 py-1.5 rounded-lg border border-blue-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-xs font-semibold text-slate-700">hari</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 text-xs">
                        <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200 space-y-1.5">
                          <label className="block font-bold text-sky-900">
                            Tahap Info (H-)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftAmbangAlarm.Info}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                Info: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-sky-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-sky-700 block">
                            Default: 180 hari
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1.5">
                          <label className="block font-bold text-blue-900">
                            Tahap Waspada (H-)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftAmbangAlarm.Waspada}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                Waspada: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-blue-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-blue-700 block">
                            Default: 90 hari
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-300 space-y-1.5">
                          <label className="block font-bold text-amber-900">
                            Tahap Siaga (H-)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftAmbangAlarm.Siaga}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                Siaga: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-amber-800 block">
                            Default: 60 hari
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-300 space-y-1.5">
                          <label className="block font-bold text-orange-900">
                            Tahap Kritis (H-)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftAmbangAlarm.Kritis}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                Kritis: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-orange-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-orange-800 block">
                            Default: 30 hari
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-red-50/60 border border-red-300 space-y-1.5">
                          <label className="block font-bold text-red-900">
                            Tahap Darurat (H-)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={draftAmbangAlarm.Darurat}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                Darurat: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-red-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-red-800 block">
                            Default: 7 hari
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-300 space-y-1.5">
                          <label className="block font-bold text-rose-900">
                            Kedaluwarsa (H+)
                          </label>
                          <input
                            type="number"
                            value={draftAmbangAlarm.Kedaluwarsa}
                            onChange={(e) =>
                              setDraftAmbangAlarm((prev) => ({
                                ...prev,
                                Kedaluwarsa: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-lg border border-rose-300 bg-white font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-rose-800 block">
                            Default: ≤ 0 hari
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer"
                        >
                          Simpan Ambang Tahap Alarm
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* BAGIAN 2: DAFTAR PENGGUNA DENGAN ROLE */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          2. Daftar Pengguna L-PRO dan Kelola Role ({penggunaLProList.length} Pengguna)
                        </h2>
                        <p className="text-xs text-slate-500">
                          Pengaman Aktif: Pengguna tidak boleh mengubah role dirinya sendiri ({currentUser.nama} · {currentUser.nik}). Setiap perubahan role pengguna lain wajib menyertakan alasan dan dicatat ke <code className="font-mono">audit_log</code> (siapa, dari role apa ke role apa, alasan).
                        </p>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 text-xs">
                        <span className="font-semibold text-slate-600">
                          Akun Sesi Aktif:
                        </span>
                        <span className="font-bold text-slate-900">
                          {currentUser.nama} ({currentUser.nik})
                        </span>
                        <span className="px-2 py-0.5 rounded bg-lpro-primary text-white font-mono text-[10px] font-bold">
                          {currentUser.role}
                        </span>
                      </div>
                    </div>

                    {roleActionBanner && (
                      <div className="mx-5 mt-4 p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>{roleActionBanner}</span>
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-4">Nama Pengguna</th>
                            <th className="py-3 px-4">NIK</th>
                            <th className="py-3 px-4">Level Jabatan &amp; Departemen</th>
                            <th className="py-3 px-4">Plant / Lokasi</th>
                            <th className="py-3 px-4">Role Aktif</th>
                            <th className="py-3 px-4 text-right">Ubah Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {penggunaLProList.map((u) => {
                            const isSelf = u.nik === currentUser.nik;
                            return (
                              <tr
                                key={u.id}
                                className={
                                  isSelf ? 'bg-amber-50/40' : 'hover:bg-slate-50'
                                }
                              >
                                <td className="py-3 px-4 font-bold text-slate-900">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span>{u.nama}</span>
                                    {isSelf && (
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                                        Akun Anda Saat Ini
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-700">
                                  {u.nik}
                                </td>
                                <td className="py-3 px-4 text-slate-700">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-mono text-[10px] font-bold">
                                      {u.level_jabatan}
                                    </span>
                                    <span className="font-semibold">{u.jabatan}</span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {u.departemen}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-slate-600">
                                  {u.plant}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary font-mono text-[11px] font-bold">
                                    {u.role}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  {isSelf ? (
                                    <span
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-500 cursor-not-allowed"
                                      title="Pengguna tidak boleh mengubah role dirinya sendiri"
                                    >
                                      <Lock className="w-3 h-3 text-slate-400" />
                                      <span>Terkunci (Diri Sendiri)</span>
                                    </span>
                                  ) : (
                                    <select
                                      value={u.role}
                                      onChange={(e) =>
                                        handleInitiateChangeUserRole(
                                          u.id,
                                          e.target.value as LProRole
                                        )
                                      }
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 cursor-pointer"
                                    >
                                      {LPRO_ROLE_LIST.map((r) => (
                                        <option key={r} value={r}>
                                          {r}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* BAGIAN 3: TABEL AUDIT_LOG (APPEND-ONLY) */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-sm font-bold text-slate-900">
                            3. Tabel Jejak Audit (<code className="font-mono text-lpro-primary">audit_log</code> — {audit_log.length} Catatan)
                          </h2>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                            <Lock className="w-3 h-3" />
                            Append-Only (Tanpa Edit / Hapus)
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Mencatat setiap pembukaan dokumen kontrak, pembukaan dokumen legal, pengarsipan/pemulihan dokumen, penolakan akses (<code className="font-mono">AKSES_DITOLAK</code>), serta perubahan role/konfigurasi secara permanen (tidak ada tombol atau fungsi edit maupun hapus untuk role mana pun).
                        </p>
                      </div>

                      <div className="relative w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={auditSearchQuery}
                          onChange={(e) => setAuditSearchQuery(e.target.value)}
                          placeholder="Cari user, aksi, atau objek di audit_log..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
                        />
                      </div>
                    </div>

                    {filteredAuditLogs.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        Belum ada catatan di <code className="font-mono">audit_log</code> yang sesuai filter. Buka dokumen di Inventory Dokumen, Kontrak Saya, arsipkan dokumen, uji akses paksa ke halaman terlarang, atau ubah role pengguna lain untuk melihat pencatatan otomatis.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              <th className="py-3 px-4">Waktu</th>
                              <th className="py-3 px-4">User</th>
                              <th className="py-3 px-4">Aksi</th>
                              <th className="py-3 px-4">Objek &amp; Rincian</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {filteredAuditLogs.map((log, index) => (
                              <tr
                                key={`${log.waktu}-${index}`}
                                className="hover:bg-slate-50"
                              >
                                <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                                  {log.waktu}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-900">
                                  {log.user}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                                      log.aksi === 'AKSES_DITOLAK'
                                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                        : 'bg-blue-50 text-lpro-primary'
                                    }`}
                                  >
                                    {log.aksi}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-slate-700">
                                  {log.objek}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* BAGIAN 4: PETA AKUN (STAFF_IRLEGAL DAN ADMIN_IRLEGAL) */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900">
                          4. Peta Akun L-PRO (Akun &rarr; Role &rarr; Level &rarr; Daftar Menu &rarr; Ringkasan Kontrak)
                        </h2>
                        <p className="text-xs text-slate-500">
                          Tabel verifikasi langsung untuk memastikan setiap akun terhubung ke role, level jabatan, daftar menu yang tampil, dan kontrak miliknya sendiri (jenis &amp; sisa hari).
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-4">Akun (Nama, NIK &amp; Jabatan)</th>
                            <th className="py-3 px-4">Role</th>
                            <th className="py-3 px-4">Level</th>
                            <th className="py-3 px-4">Daftar Menu yang Tampil</th>
                            <th className="py-3 px-4">Ringkasan Kontrak (Jenis &amp; Sisa Hari)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 align-top">
                          {penggunaLProList.map((acc) => {
                            const accMenus = LPRO_MENU_ITEMS.filter((m) =>
                              hasLProPermission(acc.role, m.permissionKey)
                            ).map((m) => m.label);
                            const accContracts = getKontrakUntukPengguna(
                              acc.nik,
                              kontrakList
                            );
                            const isCurrent = acc.nik === currentUser.nik;

                            return (
                              <tr
                                key={acc.nik}
                                className={
                                  isCurrent ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                                }
                              >
                                <td className="py-3 px-4">
                                  <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                    <span>{acc.nama}</span>
                                    {isCurrent && (
                                      <span className="px-1.5 py-0.5 rounded bg-lpro-primary text-white text-[10px] font-bold">
                                        Sesi Aktif
                                      </span>
                                    )}
                                  </div>
                                  <div className="font-mono text-[11px] text-lpro-primary font-bold">
                                    {acc.nik}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    {acc.jabatan} · {acc.departemen} ({acc.plant})
                                  </div>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded bg-lpro-primary text-white font-mono text-[10px] font-bold">
                                    {acc.role}
                                  </span>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-mono text-[10px] font-extrabold">
                                    {acc.level_jabatan}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex flex-wrap gap-1">
                                    {accMenus.map((mLabel) => (
                                      <span
                                        key={mLabel}
                                        className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700"
                                      >
                                        {mLabel}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  {accContracts.length === 0 ? (
                                    <span className="text-slate-400 italic">
                                      Belum ada kontrak tercatat
                                    </span>
                                  ) : (
                                    <div className="space-y-1">
                                      {accContracts.map((k) => {
                                        const sisa = hitungSisaMasaKontrak(
                                          k,
                                          hariIni
                                        );
                                        return (
                                          <div
                                            key={k.id}
                                            className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5"
                                          >
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span
                                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                                  k.jenis_kontrak === 'PKWTT'
                                                    ? 'bg-[#DBEAFE] text-[#1E40AF]'
                                                    : 'bg-sky-100 text-sky-800'
                                                }`}
                                              >
                                                {k.jenis_kontrak}
                                                {k.periode_ke !== null
                                                  ? ` (Ke-${k.periode_ke})`
                                                  : ''}
                                              </span>
                                              <span className="font-mono text-[10px] font-bold text-slate-800">
                                                {k.nomor_kontrak}
                                              </span>
                                            </div>
                                            <div className="text-[11px] font-semibold text-slate-700">
                                              Sisa Hari:{' '}
                                              <span
                                                className={
                                                  sisa.sisaHari !== null &&
                                                  sisa.sisaHari <= 30
                                                    ? 'text-rose-700 font-extrabold'
                                                    : 'text-lpro-primary font-bold'
                                                }
                                              >
                                                {sisa.label}
                                              </span>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : activeMenu === 'Notifikasi Tenggat' &&
            hasLProPermission(activeRole, 'notifikasi_tenggat') ? (
            /* ==============================================================
               MENU: NOTIFIKASI TENGGAT L-PRO (Tampilan Halaman Penuh)
               ============================================================== */
            <div className="max-w-5xl mx-auto space-y-5">
              <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-xs font-bold">
                      Early Warning Notification Center
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      Penerima Role: {currentUser.role}
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                    Notifikasi Tenggat &amp; Early Warning L-PRO
                  </h1>
                  <p className="text-xs text-slate-500">
                    Daftar peringatan berjenjang dokumen legal &amp; perizinan sesuai otorisasi akun{' '}
                    <strong>{currentUser.nama}</strong> ({currentUser.nik}).
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowAcknowledgedNotifs((prev) => !prev)}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {showAcknowledgedNotifs
                      ? 'Sembunyikan yang Sudah Acknowledge'
                      : 'Tampilkan Semua (Termasuk Acknowledged)'}
                  </button>
                  {canAcknowledge && unacknowledgedNotifications.length > 0 && (
                    <button
                      type="button"
                      onClick={handleAcknowledgeAllForRole}
                      className="px-3.5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold cursor-pointer"
                    >
                      Acknowledge Semua ({unacknowledgedNotifications.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {(showAcknowledgedNotifs
                  ? roleNotifications
                  : unacknowledgedNotifications
                ).length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <div className="text-sm font-bold text-slate-800">
                      Semua notifikasi tenggat untuk {currentUser.nama} ({currentUser.role}) telah di-acknowledge.
                    </div>
                  </div>
                ) : (
                  (showAcknowledgedNotifs
                    ? roleNotifications
                    : unacknowledgedNotifications
                  ).map((notif) => {
                    const isAck =
                      !!acknowledgedNotifIds[`${currentUser.nik}:${notif.id}`];
                    return (
                      <div
                        key={notif.id}
                        className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
                          isAck ? 'bg-slate-50 opacity-75' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            {notif.alarm.tahap && (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  TAHAP_ALARM_BADGE_STYLES[notif.alarm.tahap]
                                }`}
                              >
                                {notif.alarm.tahap} · {notif.alarm.labelH}
                              </span>
                            )}
                            {notif.jenisNotifikasi === 'PERPANJANGAN_BELUM_DIMULAI' && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                Proses Perpanjangan Belum Dimulai
                              </span>
                            )}
                            {notif.jenisNotifikasi === 'PERIZINAN_UPDATE' && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Pembaruan Perizinan (Manajerial &amp; Top Mgmt)
                              </span>
                            )}
                            <span
                              className={`text-[11px] ${
                                DAMPAK_TEXT_STYLES[notif.doc.tingkat_dampak]
                              }`}
                            >
                              Dampak {DAMPAK_LABELS[notif.doc.tingkat_dampak]}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Lokasi: {notif.doc.plant_lokasi}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleSelectOrInspectDoc(notif.doc, notif.docKey)
                            }
                            className="text-sm font-bold text-slate-900 hover:text-lpro-primary hover:underline text-left cursor-pointer"
                          >
                            [{formatDocCode(notif.doc)}] {notif.doc.nama_dokumen}
                          </button>
                          <p className="text-xs text-slate-600">{notif.pesan}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleSelectOrInspectDoc(notif.doc, notif.docKey)
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
                          >
                            Lihat Ringkasan
                          </button>
                          {canAcknowledge && (
                            isAck ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                <Check className="w-3.5 h-3.5" />
                                Acknowledged
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAcknowledgeNotif(notif.id)}
                                className="px-3 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
                              >
                                Acknowledge
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : activeMenu === 'Perjanjian' && isCurrentMenuAllowed ? (
            /* ==============================================================
               MENU PERJANJIAN: MODUL DOKUMEN ('perjanjian') DENGAN SUB-SUB MENU ENTITAS
               ============================================================== */
            <div className="space-y-4 max-w-7xl mx-auto">
              {/* Bar Navigasi Cepat Sub-Sub Menu Entitas Perjanjian */}
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPerjanjianEntitas('SEMUA')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      perjanjianEntitas === 'SEMUA'
                        ? 'bg-lpro-primary text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    Semua Entitas
                  </button>
                  {ENTITAS_PERJANJIAN_SUBMENU.map((namaEnt) => {
                    const aktif = perjanjianEntitas === namaEnt;
                    const badge = lencanaPerjanjianPerEntitas[namaEnt] ?? 0;
                    return (
                      <button
                        key={namaEnt}
                        type="button"
                        onClick={() => setPerjanjianEntitas(namaEnt)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          aktif
                            ? 'bg-lpro-primary text-white'
                            : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{namaEnt}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                            aktif
                              ? 'bg-white/20 text-white'
                              : badge > 0
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ModulDokumen
                config={CONFIG_MODUL_PERJANJIAN}
                entitas={perjanjianEntitas}
                tanggalAcuan={hariIni}
                ambangAlarm={ambangAlarm}
                onBukaLokasiAset={handleBukaLokasiAset}
                onCatatAudit={(aksi, ringkasan) => {
                  recordAuditLog(
                    `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                    aksi,
                    ringkasan
                  );
                }}
              />
            </div>
          ) : activeMenu === 'Industrial Relation' && isCurrentMenuAllowed ? (
            /* ==============================================================
               MENU: INDUSTRIAL RELATION (SUB MENU INTERNAL & EKSTERNAL)
               Memakai ModulDokumen (modul 'ir_internal' dan 'ir_eksternal') dan UploadDokumen
               ============================================================== */
            <div className="space-y-4">
              {/* Bar navigasi cepat Sub-Menu Industrial Relation (Internal | Eksternal) */}
              <div className="bg-white rounded-xl border border-lpro-border p-3 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-lpro-primary shrink-0" />
                  <span className="text-xs font-bold text-slate-800">
                    Sub Menu Industrial Relation:
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {SUBMENU_INDUSTRIAL_RELATION.map((sub) => {
                    const aktif = irSubMenu === sub.id;
                    const badge = lencanaIndustrialRelation[sub.id] ?? 0;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setIrSubMenu(sub.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          aktif
                            ? 'bg-lpro-primary text-white'
                            : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{sub.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                            aktif
                              ? 'bg-white/20 text-white'
                              : badge > 0
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ModulDokumen
                key={irSubMenu}
                config={
                  irSubMenu === 'EKSTERNAL'
                    ? CONFIG_MODUL_IR_EKSTERNAL
                    : CONFIG_MODUL_IR_INTERNAL
                }
                tanggalAcuan={hariIni}
                ambangAlarm={ambangAlarm}
                onBukaLokasiAset={handleBukaLokasiAset}
                onCatatAudit={(aksi, ringkasan) => {
                  recordAuditLog(
                    `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                    aksi,
                    ringkasan
                  );
                }}
              />
            </div>
          ) : activeMenu === 'Asset Management' && isCurrentMenuAllowed ? (
            /* ==============================================================
               MENU: ASSET MANAGEMENT (MODUL 'aset' DENGAN SUBMENU SEMUA LOKASI + 10 LOKASI)
               Satu komponen ModulDokumen untuk semua lokasi + penghubung Perizinan & Perjanjian
               ============================================================== */
            <div className="space-y-4 max-w-7xl mx-auto">
              {/* Bar navigasi cepat Lokasi Aset */}
              <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setAsetLokasiId('SEMUA')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      asetLokasiId === 'SEMUA'
                        ? 'bg-lpro-primary text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>Semua Lokasi</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                        asetLokasiId === 'SEMUA'
                          ? 'bg-white/20 text-white'
                          : (lencanaLokasiAset.semua ?? 0) > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {lencanaLokasiAset.semua ?? 0}
                    </span>
                  </button>
                  {daftarLokasiAset.map((lok) => {
                    const aktif = asetLokasiId === lok.id;
                    const badge = lencanaLokasiAset.perLokasi[lok.id] ?? 0;
                    return (
                      <button
                        key={lok.id}
                        type="button"
                        onClick={() => setAsetLokasiId(lok.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          aktif
                            ? 'bg-lpro-primary text-white'
                            : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{lok.nama}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums ${
                            aktif
                              ? 'bg-white/20 text-white'
                              : badge > 0
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ModulDokumen
                config={CONFIG_MODUL_ASET}
                lokasiAsetId={asetLokasiId}
                onPilihLokasiAset={setAsetLokasiId}
                onBukaLokasiAset={handleBukaLokasiAset}
                tanggalAcuan={hariIni}
                ambangAlarm={ambangAlarm}
                onCatatAudit={(aksi, ringkasan) => {
                  recordAuditLog(
                    `${currentUser.nama} (${currentUser.nik}) [${currentUser.role}]`,
                    aksi,
                    ringkasan
                  );
                }}
              />
            </div>
          ) : !isCurrentMenuAllowed ? (
            /* ==============================================================
               ROUTE GUARD: HALAMAN "AKSES DITOLAK" YANG SOPAN DENGAN TOMBOL KEMBALI
               Setiap penolakan otomatis dicatat ke audit_log (user, role, menu dituju, waktu).
               ============================================================== */
            <div className="max-w-xl mx-auto my-8 bg-white rounded-2xl border-2 border-rose-200 shadow-lg p-6 sm:p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold uppercase tracking-wider">
                  Route Guard L-PRO · Akses Dibatasi
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Akses Ditolak
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Maaf, akun Anda saat ini (<strong>{currentUser.nama}</strong> ·{' '}
                  <code className="font-mono font-bold text-rose-700">{currentUser.role}</code> · Level{' '}
                  <code className="font-mono font-bold">{currentUser.level_jabatan}</code>) tidak memiliki izin untuk membuka halaman{' '}
                  <strong>&ldquo;{activeMenu}&rdquo;</strong>.
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 text-left text-xs space-y-1 text-slate-600">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-lpro-primary" />
                  <span>Pencatatan Keamanan Otomatis (<code className="font-mono">audit_log</code>)</span>
                </div>
                <p className="text-[11px]">
                  Percobaan akses ke halaman <strong>{activeMenu}</strong> oleh{' '}
                  <strong>{currentUser.nama} ({currentUser.nik})</strong> dengan role{' '}
                  <strong>{currentUser.role}</strong> telah dicatat secara otomatis ke dalam <code className="font-mono">audit_log</code>.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveMenu(getInitialMenuForRole(currentUser.role))
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>
                    Kembali ke {getInitialMenuForRole(currentUser.role)}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* ==============================================================
               MENU LAINNYA: PLACEHOLDER "SEGERA HADIR"
               ============================================================== */
            <div className="bg-white rounded-xl border border-slate-200 p-8 sm:p-12 text-center space-y-3 max-w-4xl mx-auto">
              <div className="w-12 h-12 rounded-xl bg-lpro-primary-tint text-lpro-primary flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {activeMenu}
              </h1>
              <p className="text-sm font-medium text-slate-500">
                Segera hadir
              </p>
            </div>
          )}
        </main>
      </div>

      {/* =====================================================================
          MODAL VIEWER DOKUMEN KONTRAK VIEW-ONLY (WATERMARK, ANTI-COPY, ANTI-PRINT, BLUR FOCUS)
         ===================================================================== */}
      {viewingKontrak && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:hidden lpro-view-only-modal select-none"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          onCopy={(e) => e.preventDefault()}
          onCut={(e) => e.preventDefault()}
        >
          {/* Aturan CSS @media print untuk menyembunyikan seluruh dokumen saat dicetak */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              .lpro-view-only-modal,
              .lpro-view-only-protected {
                display: none !important;
                visibility: hidden !important;
              }
            }
          `}</style>

          <div className="bg-white rounded-2xl border border-slate-300 shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh] lpro-view-only-protected">
            {/* Top Bar Viewer: Tanpa tombol download, tanpa link file langsung, tanpa tombol print */}
            <div className="bg-[#0F172A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-lpro-primary flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold tracking-wide uppercase text-blue-300">
                      L-PRO Secure Document Viewer (VIEW-ONLY)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-semibold">
                      Akses dipantau
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-mono mt-0.5">
                    {viewingKontrak.jenis_kontrak} · {viewingKontrak.nomor_kontrak}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Tombol simulasi uji fokus tab hilang agar penguji dapat memverifikasi efek blur dengan mudah */}
                <button
                  type="button"
                  onClick={() => setSimulateBlurTest((prev) => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    simulateBlurTest
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {simulateBlurTest
                    ? 'Kembalikan Fokus Tab'
                    : 'Uji Blur Kehilangan Fokus'}
                </button>
                <button
                  type="button"
                  onClick={() => setViewingKontrakId(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Tutup Viewer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Banner Proteksi Keamanan */}
            <div className="bg-slate-100 border-b border-slate-200 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-lpro-primary" />
                <span>
                  Proteksi Aktif: Klik kanan, seleksi teks, drag, unduh, dan cetak dinonaktifkan.
                </span>
              </div>
              <span className="font-semibold text-slate-700">
                Akses dipantau · Pembuka: {currentUser.nama} ({currentUser.nik}) · {viewerOpenedAt}
              </span>
            </div>

            {/* Area Kertas Dokumen dengan Watermark Diagonal Berulang & Proteksi Blur Saat Tab Kehilangan Fokus */}
            <div className="relative flex-1 overflow-y-auto bg-slate-200/80 p-4 sm:p-8 select-none">
              {/* Overlay Peringatan Saat Tab Kehilangan Fokus */}
              {(isTabBlurred || simulateBlurTest) && (
                <div className="sticky top-6 z-30 mx-auto max-w-md bg-slate-900/90 text-white rounded-xl p-4 text-center shadow-xl border border-slate-700 mb-4">
                  <Lock className="w-6 h-6 text-amber-400 mx-auto mb-1.5" />
                  <div className="text-xs font-bold">
                    Dokumen Diblur Karena Tab Kehilangan Fokus
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Demi keamanan dokumen rahasia PT Indoprima Gemilang, tampilan kontrak otomatis diblur saat jendela/tab tidak aktif.
                  </p>
                </div>
              )}

              <div
                className={`relative mx-auto max-w-3xl bg-white rounded-xl border border-slate-300 shadow-md p-6 sm:p-10 overflow-hidden transition-all duration-200 ${
                  isTabBlurred || simulateBlurTest ? 'blur-md brightness-90' : ''
                }`}
              >
                {/* Watermark Diagonal Berulang berisi Nama, NIK, dan Waktu Pembuka dari Sesi */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-0 z-20 overflow-hidden flex flex-wrap content-start justify-around gap-x-10 gap-y-14 p-4 opacity-20"
                >
                  {Array.from({ length: 24 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="-rotate-30 text-[11px] font-mono font-extrabold text-slate-700 whitespace-nowrap tracking-wider uppercase"
                    >
                      {currentUser.nama} · {currentUser.nik} · {viewerOpenedAt}
                    </div>
                  ))}
                </div>

                {/* Isi Dokumen Kontrak Kerja Resmi (DUMMY) */}
                <div className="relative z-10 space-y-6 text-slate-800">
                  <div className="text-center border-b-2 border-slate-800 pb-4 space-y-1">
                    <div className="text-xs font-bold tracking-widest uppercase text-lpro-primary">
                      PT INDOPRIMA GEMILANG — DIVISI IR &amp; LEGAL
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 uppercase">
                      {viewingKontrak.jenis_kontrak === 'PKWTT'
                        ? 'SURAT KEPUTUSAN PENGANGKATAN KARYAWAN TETAP (PKWTT)'
                        : 'PERJANJIAN KERJA WAKTU TERTENTU (PKWT)'}
                    </h2>
                    <div className="text-xs font-mono font-bold text-slate-700">
                      Nomor: {viewingKontrak.nomor_kontrak}
                    </div>
                  </div>

                  {/* Identitas Pihak Kedua (Karyawan) */}
                  <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Nama Karyawan:</span>
                      <span className="font-bold text-slate-900">
                        {viewingKontrak.nama_karyawan}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">NIK:</span>
                      <span className="font-mono font-bold text-slate-900">
                        {viewingKontrak.nik}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Jabatan / Departemen:</span>
                      <span className="font-semibold text-slate-800">
                        {viewingKontrak.jabatan} — {viewingKontrak.departemen}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Lokasi Kerja:</span>
                      <span className="font-semibold text-slate-800">
                        {viewingKontrak.plant_lokasi}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Periode Kontrak:</span>
                      <span className="font-semibold text-slate-800">
                        {viewingKontrak.periode_ke !== null
                          ? `Kontrak ke-${viewingKontrak.periode_ke}`
                          : 'PKWTT (Kontrak ke: -)'}{' '}
                        ({viewingKontrak.tanggal_mulai} s/d{' '}
                        {viewingKontrak.tanggal_berakhir ??
                          'Berlaku Tetap (PKWTT)'})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Sisa Masa Kontrak &amp; Status:
                      </span>
                      <span className="font-bold text-lpro-primary">
                        {hitungSisaMasaKontrak(viewingKontrak, hariIni).label} (
                        {KONTRAK_STATUS_LABELS[viewingKontrak.status]})
                      </span>
                    </div>
                  </div>

                  {/* Klausul / Pasal Kontrak */}
                  <div className="space-y-3 text-xs leading-relaxed">
                    <div className="font-bold text-slate-900 uppercase tracking-wide">
                      Ketentuan dan Klausul Pokok Perjanjian Kerja ({viewingKontrak.judul_kontrak}):
                    </div>
                    <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                      <span className="font-bold text-slate-900 block mb-1">
                        Pasal 1 — Ruang Lingkup &amp; Ringkasan Klausul:
                      </span>
                      {viewingKontrak.ringkasan_klausul}
                    </div>
                    <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                      <span className="font-bold text-slate-900 block mb-1">
                        Pasal 2 — Masa Berlaku &amp; Evaluasi:
                      </span>
                      Kontrak kerja jenis {viewingKontrak.jenis_kontrak} ({viewingKontrak.periode_ke !== null ? `Kontrak ke-${viewingKontrak.periode_ke}` : 'Karyawan Tetap'}) ini berlaku mulai {viewingKontrak.tanggal_mulai} hingga {viewingKontrak.tanggal_berakhir ?? 'Berlaku Tetap (PKWTT)'} sesuai ketentuan Peraturan Perusahaan / PKB PT Indoprima Gemilang.
                    </div>
                    <div className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                      <span className="font-bold text-slate-900 block mb-1">
                        Pasal 3 — Kerahasiaan Dokumen:
                      </span>
                      Dokumen kontrak ini bersifat rahasia dan hanya dapat diakses secara View-Only melalui modul L-PRO IR-Legal PT Indoprima Gemilang.
                    </div>
                  </div>

                  {/* Footer Tanda Tangan Digital Internal */}
                  <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div>
                      Dokumen Elektronik Resmi PT Indoprima Gemilang · L-PRO IR-Legal
                    </div>
                    <div className="font-semibold text-slate-600">
                      Akses dipantau · Tidak untuk digandakan
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL TAMBAH / UBAH KONTRAK KARYAWAN (MANAJEMEN KONTRAK)
         ===================================================================== */}
      {isKontrakModalOpen && canCreateOrEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {kontrakModalMode === 'tambah'
                  ? 'Tambah Kontrak Karyawan'
                  : 'Ubah Kontrak Karyawan'}
              </h2>
              <button
                type="button"
                onClick={() => setIsKontrakModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveKontrak} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Karyawan Demo
                  </label>
                  <select
                    value={kontrakFormData.user_id}
                    onChange={(e) => {
                      const emp = DEMO_EMPLOYEE_USERS.find(
                        (u) => u.id === e.target.value
                      );
                      if (emp) {
                        setKontrakFormData((prev) => ({
                          ...prev,
                          user_id: emp.id,
                          nama_karyawan: emp.nama,
                          nik: emp.nik,
                          judul_kontrak: `${prev.jenis_kontrak} - ${emp.jabatan}`,
                          jabatan: emp.jabatan,
                          departemen: emp.departemen,
                          plant_lokasi: emp.plant,
                        }));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    {DEMO_EMPLOYEE_USERS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nama} ({u.nik})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jenis Kontrak
                  </label>
                  <select
                    value={kontrakFormData.jenis_kontrak}
                    onChange={(e) => {
                      const nextJenis = e.target.value as JenisKontrakKaryawan;
                      setKontrakFormData((prev) => ({
                        ...prev,
                        jenis_kontrak: nextJenis,
                        periode_ke:
                          nextJenis === 'PKWTT' ? null : prev.periode_ke || 1,
                        tanggal_berakhir:
                          nextJenis === 'PKWTT'
                            ? null
                            : prev.tanggal_berakhir || '2027-03-31',
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="PKWT">PKWT (Waktu Tertentu)</option>
                    <option value="PKWTT">PKWTT (Karyawan Tetap)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor Kontrak *
                  </label>
                  <input
                    type="text"
                    required
                    value={kontrakFormData.nomor_kontrak}
                    onChange={(e) =>
                      setKontrakFormData((prev) => ({
                        ...prev,
                        nomor_kontrak: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Judul Kontrak *
                  </label>
                  <input
                    type="text"
                    required
                    value={kontrakFormData.judul_kontrak}
                    onChange={(e) =>
                      setKontrakFormData((prev) => ({
                        ...prev,
                        judul_kontrak: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="text"
                    value={kontrakFormData.tanggal_mulai}
                    onChange={(e) =>
                      setKontrakFormData((prev) => ({
                        ...prev,
                        tanggal_mulai: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Akhir (Kosong jika PKWTT)
                  </label>
                  <input
                    type="text"
                    disabled={kontrakFormData.jenis_kontrak === 'PKWTT'}
                    value={
                      kontrakFormData.jenis_kontrak === 'PKWTT'
                        ? ''
                        : kontrakFormData.tanggal_berakhir ?? ''
                    }
                    onChange={(e) =>
                      setKontrakFormData((prev) => ({
                        ...prev,
                        tanggal_berakhir: e.target.value || null,
                      }))
                    }
                    placeholder={
                      kontrakFormData.jenis_kontrak === 'PKWTT'
                        ? '-'
                        : 'YYYY-MM-DD'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status Kontrak
                  </label>
                  <select
                    value={kontrakFormData.status}
                    onChange={(e) =>
                      setKontrakFormData((prev) => ({
                        ...prev,
                        status: e.target.value as StatusKontrakKaryawan,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Akan Berakhir">Akan Berakhir</option>
                    <option value="Dalam Proses Perpanjangan">
                      Dalam Proses Perpanjangan
                    </option>
                    <option value="Berakhir">Berakhir</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kontrak Ke- (Kosong jika PKWTT)
                  </label>
                  <input
                    type="number"
                    min={1}
                    disabled={kontrakFormData.jenis_kontrak === 'PKWTT'}
                    value={
                      kontrakFormData.jenis_kontrak === 'PKWTT' ||
                      kontrakFormData.periode_ke === null
                        ? ''
                        : kontrakFormData.periode_ke
                    }
                    placeholder={
                      kontrakFormData.jenis_kontrak === 'PKWTT' ? '-' : '1'
                    }
                    onChange={(e) =>
                      setKontrakFormData((prev) => ({
                        ...prev,
                        periode_ke: Number(e.target.value) || 1,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 tabular-nums disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ringkasan Klausul / Catatan Kontrak
                </label>
                <textarea
                  rows={2}
                  value={kontrakFormData.ringkasan_klausul}
                  onChange={(e) =>
                    setKontrakFormData((prev) => ({
                      ...prev,
                      ringkasan_klausul: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsKontrakModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
                >
                  Simpan Kontrak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL TAMBAH PERIZINAN BARU TERBIT & PERPANJANGAN PERIZINAN
          (KHUSUS ADMIN_IRLEGAL & STAFF_IRLEGAL)
         ===================================================================== */}
      {canCreateOrEdit &&
        (activeRole === 'ADMIN_IRLEGAL' || activeRole === 'STAFF_IRLEGAL') && (
          <LProPermitModal
            isOpen={isPermitModalOpen}
            initialMode={permitModalMode}
            defaultKategori={activeCategory}
            categoryNames={categoryNames}
            dokumenList={rawDokumenLegalList}
            currentUserLabel={
              currentUser ? `${currentUser.nama} (${currentUser.nik})` : 'Staf IR-Legal'
            }
            currentUserPlant={currentUser?.plant || 'Head Office Surabaya'}
            onClose={() => setIsPermitModalOpen(false)}
            onSaveNewPermit={handleSaveNewPermit}
            onSaveRenewalPermit={handleSaveRenewalPermit}
            getDocKey={getDocKey}
            formatDocCode={formatDocCode}
          />
        )}

      {/* =====================================================================
          MODAL TAMBAH / UBAH DOKUMEN LEGAL (KHUSUS STAFF_IRLEGAL & ADMIN_IRLEGAL)
         ===================================================================== */}
      {isFormModalOpen && canCreateOrEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {formMode === 'tambah' ? 'Tambah Dokumen Legal' : 'Ubah Dokumen Legal'}
              </h2>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDokumen} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={formData.kategori}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        kategori: e.target.value as KategoriDokumenLegal,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    {KATEGORI_LIST.map((k) => (
                      <option key={k} value={k}>
                        {k} - {categoryNames[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    No. Urut
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formData.no_urut}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        no_urut: Number(e.target.value) || 1,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-semibold text-slate-900 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: e.target.value as StatusDokumenLegal,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="akan_berakhir">Akan Berakhir</option>
                    <option value="dalam_proses_perpanjangan">
                      Dalam Proses Perpanjangan
                    </option>
                    <option value="kedaluwarsa">Kedaluwarsa</option>
                    <option value="tidak_berlaku">Tidak Berlaku</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Dokumen *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nama_dokumen}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, nama_dokumen: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor Dokumen *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nomor_dokumen}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, nomor_dokumen: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Penerbit
                  </label>
                  <input
                    type="text"
                    value={formData.penerbit}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, penerbit: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Plant / Lokasi
                  </label>
                  <input
                    type="text"
                    value={formData.plant_lokasi}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, plant_lokasi: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    PIC
                  </label>
                  <input
                    type="text"
                    value={formData.pic}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, pic: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Dokumen Induk (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.dokumen_induk ?? ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        dokumen_induk: e.target.value || null,
                      }))
                    }
                    placeholder="Kosongkan jika tidak ada"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jenis Masa Berlaku
                  </label>
                  <select
                    value={formData.jenis_masa_berlaku}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        jenis_masa_berlaku: e.target.value as JenisMasaBerlaku,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="sekali">Sekali</option>
                    <option value="berjangka">Berjangka</option>
                    <option value="periodik">Periodik</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Terbit
                  </label>
                  <input
                    type="text"
                    value={formData.tanggal_terbit}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, tanggal_terbit: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Daluwarsa
                  </label>
                  <input
                    type="text"
                    disabled={formData.jenis_masa_berlaku === 'sekali'}
                    value={
                      formData.jenis_masa_berlaku === 'sekali'
                        ? ''
                        : formData.tanggal_daluwarsa ?? ''
                    }
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        tanggal_daluwarsa: e.target.value || null,
                      }))
                    }
                    placeholder={
                      formData.jenis_masa_berlaku === 'sekali'
                        ? 'Berlaku sekali'
                        : 'YYYY-MM-DD (DUMMY)'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tingkat Dampak
                  </label>
                  <select
                    value={formData.tingkat_dampak}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        tingkat_dampak: e.target.value as TingkatDampak,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    <option value="kritis">Kritis</option>
                    <option value="tinggi">Tinggi</option>
                    <option value="sedang">Sedang</option>
                    <option value="rendah">Rendah</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Hal yang Diverifikasi
                  </label>
                  <input
                    type="text"
                    value={formData.hal_diverifikasi}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, hal_diverifikasi: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Lead Time Perpanjangan (Hari)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.lead_time_perpanjangan_hari}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        lead_time_perpanjangan_hari: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Dasar Hukum
                  </label>
                  <textarea
                    rows={2}
                    value={formData.dasar_hukum}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, dasar_hukum: e.target.value }))
                    }
                    placeholder="Diisi IR-Legal"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Implikasi Hukum
                  </label>
                  <textarea
                    rows={2}
                    value={formData.implikasi_hukum}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, implikasi_hukum: e.target.value }))
                    }
                    placeholder="Diisi IR-Legal"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
                >
                  Simpan Dokumen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL KARTU RINGKASAN READ-ONLY (KHUSUS MANAJERIAL_IRGA & TOP_MANAGEMENT)
          Hanya menampilkan 7 field tersanitasi: kode, nama_dokumen, kategori,
          tanggal_daluwarsa, status, tingkat_dampak, plant. Tanpa lampiran & uraian_ai.
         ===================================================================== */}
      {sanitizedSummaryDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-lpro-primary-tint text-lpro-primary text-[10px] font-bold uppercase tracking-wider">
                    Kartu Ringkasan Read-Only
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                    Data Tersanitasi ({currentUser.role})
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                  [{sanitizedSummaryDoc.sanitized.kode}]{' '}
                  {sanitizedSummaryDoc.sanitized.nama_dokumen}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSanitizedSummaryDoc(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">Kode Dokumen</span>
                <span className="font-mono font-bold text-slate-900">
                  {sanitizedSummaryDoc.sanitized.kode}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Kategori</span>
                <span className="font-semibold text-slate-900">
                  Kategori {sanitizedSummaryDoc.sanitized.kategori} (
                  {categoryNames[sanitizedSummaryDoc.sanitized.kategori]})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Plant / Lokasi</span>
                <span className="font-semibold text-slate-900">
                  {sanitizedSummaryDoc.sanitized.plant}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Tanggal Daluwarsa</span>
                <span className="font-mono font-semibold text-slate-900">
                  {sanitizedSummaryDoc.sanitized.tanggal_daluwarsa ?? '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Status</span>
                <span
                  className={`inline-block mt-0.5 px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                    STATUS_BADGE_STYLES[sanitizedSummaryDoc.sanitized.status]
                  }`}
                >
                  {STATUS_LABELS[sanitizedSummaryDoc.sanitized.status]}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Tingkat Dampak</span>
                <span
                  className={
                    DAMPAK_TEXT_STYLES[
                      sanitizedSummaryDoc.sanitized.tingkat_dampak
                    ]
                  }
                >
                  {
                    DAMPAK_LABELS[
                      sanitizedSummaryDoc.sanitized.tingkat_dampak
                    ]
                  }
                </span>
              </div>
            </div>

            {sanitizedSummaryDoc.alarm?.tahap && (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                <span className="font-semibold text-slate-700">Tahap Alarm:</span>
                <span
                  className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                    TAHAP_ALARM_BADGE_STYLES[sanitizedSummaryDoc.alarm.tahap]
                  }`}
                >
                  {sanitizedSummaryDoc.alarm.tahap} (
                  {sanitizedSummaryDoc.alarm.labelH})
                </span>
              </div>
            )}

            <div className="text-[11px] text-slate-500 bg-blue-50/70 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
              <Lock className="w-4 h-4 text-lpro-primary shrink-0 mt-0.5" />
              <span>
                Sesuai kebijakan sanitasi data untuk role{' '}
                <strong>{currentUser.role}</strong>, hanya 7 atribut ringkasan yang
                ditampilkan (<code className="font-mono">kode</code>,{' '}
                <code className="font-mono">nama_dokumen</code>,{' '}
                <code className="font-mono">kategori</code>,{' '}
                <code className="font-mono">tanggal_daluwarsa</code>,{' '}
                <code className="font-mono">status</code>,{' '}
                <code className="font-mono">tingkat_dampak</code>,{' '}
                <code className="font-mono">plant</code>) tanpa{' '}
                <code className="font-mono">lampiran</code> dan tanpa{' '}
                <code className="font-mono">uraian_ai</code>.
              </span>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSanitizedSummaryDoc(null)}
                className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer"
              >
                Tutup Ringkasan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL ARSIPKAN DOKUMEN (SOFT DELETE DENGAN ALASAN WAJIB)
         ===================================================================== */}
      {archivingDoc && canArchiveOrRestore && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Archive className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Arsipkan Dokumen Legal (Soft Delete)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setArchivingDoc(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmArchiveDoc} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">
                  [{formatDocCode(archivingDoc)}] {archivingDoc.nama_dokumen}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  {archivingDoc.nomor_dokumen} · {archivingDoc.plant_lokasi}
                </div>
              </div>

              <p className="text-slate-600 leading-relaxed">
                Dokumen yang diarsipkan tidak dihapus permanen dan dapat dipulihkan kembali melalui tab <strong>Arsip</strong> di Inventory Dokumen. Tindakan ini dicatat ke <code className="font-mono">audit_log</code>.
              </p>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Alasan Pengarsipan (Wajib Diisi) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={archiveReasonInput}
                  onChange={(e) => {
                    setArchiveReasonInput(e.target.value);
                    if (archiveErrorMsg) setArchiveErrorMsg(null);
                  }}
                  placeholder="Contoh: Dokumen digantikan izin OSS-RBA terbaru atau fasilitas sudah tidak beroperasi..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
                {archiveErrorMsg && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                    {archiveErrorMsg}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setArchivingDoc(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
                >
                  Konfirmasi Arsipkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL KONFIRMASI PERUBAHAN ROLE PENGGUNA (WAJIB ALASAN & CATAT AUDIT_LOG)
         ===================================================================== */}
      {roleChangeModalState && canManageRoles && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Konfirmasi Perubahan Role Pengguna
              </h3>
              <button
                type="button"
                onClick={() => setRoleChangeModalState(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmChangeUserRole} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">
                  {roleChangeModalState.targetUser.nama} (
                  {roleChangeModalState.targetUser.nik})
                </div>
                <div className="text-slate-600">
                  Perubahan Role:{' '}
                  <span className="font-mono font-bold text-slate-800">
                    {roleChangeModalState.targetUser.defaultRole}
                  </span>{' '}
                  →{' '}
                  <span className="font-mono font-bold text-lpro-primary">
                    {roleChangeModalState.nextRole}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Diubah oleh: {currentUser.nama} ({currentUser.nik}) [{currentUser.role}]
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Alasan Perubahan Role (Wajib Diisi) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={roleChangeReason}
                  onChange={(e) => {
                    setRoleChangeReason(e.target.value);
                    if (roleChangeError) setRoleChangeError(null);
                  }}
                  placeholder="Contoh: Mutasi penugasan ke tim IR-Legal / promosi jabatan..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
                />
                {roleChangeError && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                    {roleChangeError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setRoleChangeModalState(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
                >
                  Simpan &amp; Catat ke Audit Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL PENCARIAN GLOBAL (SHORTCUT Ctrl+K)
          Menu "Payroll & Personel" muncul untuk SEMUA role; data slip gaji TIDAK PERNAH muncul di hasil pencarian.
         ===================================================================== */}
      {isQuickSearchOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-xl w-full p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Search className="w-4 h-4 text-lpro-primary" />
                <span>Pencarian Global MY IPG &amp; L-PRO (Ctrl+K)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickSearchOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={quickSearchInput}
              onChange={(e) => setQuickSearchInput(e.target.value)}
              placeholder="Cari Kontrak Saya, dokumen legal, atau menu L-PRO..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-lpro-primary"
            />
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 space-y-2">
              {/* 1. Hasil Menu Navigasi L-PRO */}
              <div>
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Menu &amp; Modul L-PRO (Sesuai Izin Role {activeRole})
                </div>
                {visibleMenus
                  .filter((m) =>
                    isKontrakStandalone
                      ? m.sidebarGroup === 'Kontrak'
                      : m.sidebarGroup !== 'Kontrak'
                  )
                  .filter((m) => {
                    const q = quickSearchInput.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      m.label.toLowerCase().includes(q) ||
                      m.id.toLowerCase().includes(q) ||
                      m.sidebarGroup.toLowerCase().includes(q)
                    );
                  })
                  .map((menuItem) => {
                    const Icon = menuItem.icon;
                    return (
                      <button
                        key={menuItem.id}
                        type="button"
                        onClick={() => {
                          setActiveMenu(menuItem.id);
                          setIsQuickSearchOpen(false);
                        }}
                        className="w-full text-left py-2 px-2.5 hover:bg-lpro-primary-tint rounded-lg flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-lpro-primary" />
                          <div>
                            <span className="font-bold text-slate-900">
                              {menuItem.label}
                            </span>
                            <div className="text-[10px] text-slate-500">
                              Grup: {menuItem.sidebarGroup}
                            </div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-lpro-primary text-[10px] font-semibold">
                          Buka Menu
                        </span>
                      </button>
                    );
                  })}
              </div>

              {/* 2. Hasil Dokumen Legal (Hanya untuk role dengan izin pencarian_cepat; data slip gaji TIDAK PERNAH diindeks) */}
              {canUseQuickSearch && (
                <div className="pt-2">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Dokumen Legal &amp; Perizinan
                  </div>
                  {dokumenLegalList
                    .filter((d) => {
                      const q = quickSearchInput.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        formatDocCode(d).toLowerCase().includes(q) ||
                        d.nama_dokumen.toLowerCase().includes(q) ||
                        d.nomor_dokumen.toLowerCase().includes(q) ||
                        d.plant_lokasi.toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 8)
                    .map((doc) => (
                      <button
                        key={getDocKey(doc)}
                        type="button"
                        onClick={() => {
                          handleSelectOrInspectDoc(doc);
                          setIsQuickSearchOpen(false);
                        }}
                        className="w-full text-left py-2.5 px-2 hover:bg-lpro-primary-tint rounded-lg flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <div>
                          <span className="font-mono font-bold text-lpro-primary mr-1.5">
                            [{formatDocCode(doc)}]
                          </span>
                          <span className="font-semibold text-slate-900">
                            {doc.nama_dokumen}
                          </span>
                          <div className="text-[11px] text-slate-500">
                            {doc.nomor_dokumen} · {doc.plant_lokasi}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                            STATUS_BADGE_STYLES[doc.status]
                          }`}
                        >
                          {STATUS_LABELS[doc.status]}
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Privasi Aktif: Data nominal &amp; rincian slip gaji tidak pernah ditampilkan di pencarian global.</span>
              <span className="font-mono">ESC / Tutup</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

