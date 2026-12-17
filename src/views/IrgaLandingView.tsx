import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Car,
  Scale,
  Users,
  HeartHandshake,
  ChevronRight,
  ArrowLeft,
  ArrowUpRight,
  Lock,
  Clock,
  Calendar,
  UserCheck,
  ChevronDown,
  CheckCircle2,
  LogOut,
  Wrench,
  Sparkles,
  Bell,
  HelpCircle,
  Fingerprint,
  DoorOpen,
  Briefcase,
  GraduationCap,
  ClipboardCheck,
  LayoutGrid,
  QrCode,
  Settings,
  User,
  Home,
  Wallet,
  Search,
  X,
} from 'lucide-react';
import {
  UserRole,
  UserProfile,
  ROLE_LABELS,
} from '../types';
import {
  canAccessIrgaPortal,
  canAccessIrgaSubDivision,
  authorizeIMoveEntry,
  authorizeLProAction,
  getLProScopeForRole,
  getIMoveScopeForRole,
  getInsuranceServiceScopeForRole,
  verifyBackendAuthorization,
  canAccessICrewByJobLevel,
  canAccessPettyCashInMyIpg,
  authorizePettyCashEntry,
  isPekerjaHLProfile,
  isAdminGaProfile,
  isNonGaAdminProfile,
  IrgaSubDivisionId,
} from '../utils/rbac';
import { LProView } from './LProView';
import { PayrollPersonelSayaView } from './PayrollPersonelSayaView';
import { PayrollPersonelHubView } from '../modules/payroll-personel';
import { BeritaSection } from '../modules/berita';
import { useSession } from '../context/SessionContext';
import { useRealtimeClock } from '../hooks/useNow';
import {
  hasLProPermission,
  LProMenuId,
  PAYROLL_PERSONEL_MENU_REGISTRY,
  PayrollPersonelPageId,
} from '../types/lpro';
import { evaluateMyIpgSmartBrain } from '../utils/myIpgBrain';

export type PortalSection =
  | 'my-ipg'
  | 'irga-landing'
  | 'l-pro'
  | 'insurance-service'
  | 'payroll-personel-saya';

interface IrgaLandingViewProps {
  activeSection: PortalSection;
  onChangeSection: (section: PortalSection) => void;
  onEnterIMove: () => void;
  onEnterICrew?: () => void;
  onEnterPettyCash?: () => void;
  initialSubDivision?: IrgaSubDivisionId | null;
  currentRole: UserRole;
  loggedInRole: UserRole;
  userProfile: UserProfile;
  onChangeRole: (role: UserRole, usernameHint?: string) => void;
  onLogout: () => void;
  wibFullLabel?: string;
  activeVehicleCount?: number;
  pendingOrderCount?: number;
  pendingUnexpectedCount?: number;
  onAccessDenied?: (reason: string) => void;
}

export const isAuthorizedForIrga = (role: UserRole): boolean => {
  return canAccessIrgaPortal(role);
};

const ROLE_SWITCH_ITEMS: {
  id: string;
  role: UserRole;
  usernameHint?: string;
  label: string;
  accessNote: string;
}[] = [
  {
    id: 'admin_ga',
    role: 'ADMIN_GA',
    usernameHint: 'Admin GA',
    label: 'Admin GA (GA Operational)',
    accessNote:
      'GA OPERATIONAL (Buku Kas Kecil Petty Cash Full Operator, I-MOVE & I-CREW), INSURANCE & SERVICE, & IR-LEGAL (Kontrak saya)',
  },
  {
    id: 'staf_ga',
    role: 'STAF_GA',
    usernameHint: 'Staf GA',
    label: 'Staff GA (GA Operational)',
    accessNote:
      'GA OPERATIONAL (Buku Kas Kecil Petty Cash Input/Draft, I-MOVE & I-CREW), INSURANCE & SERVICE, & IR-LEGAL (Kontrak saya)',
  },
  {
    id: 'am_hq',
    role: 'MANAJERIAL_IRGA_UP',
    usernameHint: 'asman',
    label: 'AM — Asisten Manajer (Headquarter)',
    accessNote:
      'GA OPERATIONAL (Approval Tahap ② & Pemantauan Dashboard Petty Cash), L-PRO, Asuransi, & I-MOVE',
  },
  {
    id: 'm_hq',
    role: 'MANAJERIAL_IRGA_UP',
    usernameHint: 'manager',
    label: 'M — Manajer (Headquarter)',
    accessNote:
      'GA OPERATIONAL (Approval Tahap ② & Pemantauan Dashboard Petty Cash), L-PRO, Asuransi, & I-MOVE',
  },
  {
    id: 'gm_hq',
    role: 'TOP_MANAGEMENT',
    usernameHint: 'gm',
    label: 'GM — General Manajer (Headquarter)',
    accessNote:
      'GA OPERATIONAL (Approval Tahap ② & Pemantauan Dashboard Petty Cash), Ringkasan Strategis L-PRO, Asuransi, & I-MOVE',
  },
  {
    id: 'kasi_keu_hq',
    role: 'MANAJERIAL_IRGA_UP',
    usernameHint: 'kasi.keu',
    label: 'Kasi Keuangan / AR-Keu (Headquarter)',
    accessNote:
      'GA OPERATIONAL (Approval Tahap ③ & Pemantauan Dashboard Petty Cash), L-PRO, Asuransi, & I-MOVE',
  },
  {
    id: 'dir_finance_hq',
    role: 'TOP_MANAGEMENT',
    usernameHint: 'dir.finance',
    label: 'Dir. Finansial — Direktur Finansial (HQ)',
    accessNote:
      'GA OPERATIONAL (Approval Tahap ③ & Pemantauan Dashboard Petty Cash), Ringkasan Strategis L-PRO, Asuransi, & I-MOVE',
  },
  {
    id: 'ir_legal_staff',
    role: 'IR_LEGAL_STAFF',
    usernameHint: 'irlegal',
    label: 'Admin & Staff IR-Legal (Operator L-PRO)',
    accessNote:
      'IR-LEGAL (Full Operator L-PRO), INSURANCE & SERVICE, & GA OPERATIONAL (Vehicle Booking; SOK hanya untuk Staff IR-Legal Non-Admin — TANPA Menu/Akses Petty Cash)',
  },
  {
    id: 'pemesan_umum',
    role: 'PEMESAN',
    usernameHint: 'purchasing',
    label: 'Purchasing Staff / Pemesan (Staff Umum)',
    accessNote:
      'GA OPERATIONAL (Vehicle Booking & SOK saja — TANPA Menu/Akses Petty Cash), INSURANCE & SERVICE, & IR-LEGAL (Kontrak saya)',
  },
  {
    id: 'driver_nonstaf',
    role: 'DRIVER',
    usernameHint: 'driver',
    label: 'Driver Operasional / Non-Staf',
    accessNote:
      'Layanan Karyawan MY IPG, Tugas Mengemudi I-MOVE, & IR-LEGAL (Kontrak saya — TANPA Menu/Akses Petty Cash)',
  },
];

export const IrgaLandingView: React.FC<IrgaLandingViewProps> = ({
  activeSection,
  onChangeSection,
  onEnterIMove,
  onEnterICrew,
  onEnterPettyCash,
  initialSubDivision,
  currentRole,
  loggedInRole,
  userProfile,
  onChangeRole,
  onLogout,
  wibFullLabel,
  activeVehicleCount = 18,
  pendingOrderCount = 4,
  pendingUnexpectedCount = 2,
  onAccessDenied,
}) => {
  const realtimeClock = useRealtimeClock();
  const displayClockLabel = wibFullLabel || realtimeClock.fullLabel;
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [clockedIn, setClockedIn] = useState(true);
  const [showPayslipModal, setShowPayslipModal] = useState(false);
  const [selectedSubDivision, setSelectedSubDivision] = useState<IrgaSubDivisionId | null>(
    initialSubDivision ?? null
  );

  useEffect(() => {
    if (initialSubDivision !== undefined) {
      setSelectedSubDivision(initialSubDivision);
    }
  }, [initialSubDivision]);
  const [payrollInitialPage, setPayrollInitialPage] = useState<PayrollPersonelPageId>('ringkasan');
  const [lproInitialMenu, setLproInitialMenu] = useState<LProMenuId | undefined>(undefined);
  const [isPortalGlobalSearchOpen, setIsPortalGlobalSearchOpen] = useState(false);
  const [portalSearchQuery, setPortalSearchQuery] = useState('');
  const session = useSession();
  const activeLProRole = session.currentUser?.role ?? 'KARYAWAN';
  const canAccessPayrollPersonelSaya = hasLProPermission(
    activeLProRole,
    'payroll_personel_saya'
  );
  const permittedPayrollMenus = PAYROLL_PERSONEL_MENU_REGISTRY.filter((item) =>
    hasLProPermission(activeLProRole, item.permissionKey)
  );
  const unreadPersonalNotifCount = session.sharedNotifications.filter(
    (n) => !n.sudah_dibaca
  ).length;

  useEffect(() => {
    const checkContractOrLProUrl = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const menuParam = params.get('menu') || params.get('sub');
        const hash = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase();
        if (
          menuParam ||
          hash.startsWith('ir-legal/kontrak') ||
          hash.startsWith('l-pro/') ||
          hash === 'kontrak' ||
          hash === 'manajemen-kontrak' ||
          hash === 'inventory-kontrak'
        ) {
          onChangeSection('l-pro');
        }
      } catch {
        // Ignore URL parsing errors
      }
    };
    checkContractOrLProUrl();
    window.addEventListener('hashchange', checkContractOrLProUrl);
    window.addEventListener('popstate', checkContractOrLProUrl);
    return () => {
      window.removeEventListener('hashchange', checkContractOrLProUrl);
      window.removeEventListener('popstate', checkContractOrLProUrl);
    };
  }, [onChangeSection]);

  useEffect(() => {
    if (activeSection === 'l-pro') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPortalGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection]);

  const [facilityClaimNote, setFacilityClaimNote] = useState('');
  const [facilityClaims, setFacilityClaims] = useState<
    { id: string; date: string; type: string; status: string; note: string }[]
  >([
    {
      id: 'CLM-2026-089',
      date: '2026-10-14',
      type: 'Reimbursement Fasilitas Kacamata Kerja (Level Staff)',
      status: 'Terverifikasi IRGA Insurance & Service',
      note: 'Sesuai plafon manfaat kesehatan staf tahun berjalan.',
    },
  ]);

  const authorizedIrga = canAccessIrgaPortal(currentRole);
  const lproScope = getLProScopeForRole(currentRole);
  const imoveScope = getIMoveScopeForRole(currentRole);
  const insuranceScope = getInsuranceServiceScopeForRole(currentRole);

  // Sesi terkunci 1:1 sesuai akun yang login dari portal MY IPG (untuk ganti akun, gunakan tombol Keluar / Login)
  const canSwitchDemoRole = false;
  const isPekerjaHL = isPekerjaHLProfile(userProfile);

  const canUseIMoveEmployeeShortcut =
    !isPekerjaHL &&
    authorizeIMoveEntry(currentRole, 'EMPLOYEE_SERVICE_SHORTCUT').allowed;

  const isAdminGa = isAdminGaProfile(userProfile, currentRole);
  const isNonGaAdmin = isNonGaAdminProfile(userProfile, currentRole);
  const canSeeICrew = !isNonGaAdmin && canAccessICrewByJobLevel(userProfile);
  const canAccessPettyCash = canAccessPettyCashInMyIpg(currentRole, userProfile);
  const smartBrain = evaluateMyIpgSmartBrain(currentRole, undefined, userProfile);

  const handleGuardedOpenPettyCash = () => {
    const check = authorizePettyCashEntry(currentRole, userProfile);
    if (!check.allowed) {
      onAccessDenied?.(
        check.reason ||
          'Akses Ditolak (RBAC): Fitur Buku Kas Kecil (Petty Cash) hanya ada pada GA Operational (Admin/Staff GA) serta AM, M, GM, Kasi Keuangan, dan Dir. Finansial.'
      );
      return;
    }
    onEnterPettyCash?.();
  };


  const userInitials = userProfile.name
    .replace(/^(Ir\.|Drs\.|H\.)\s*/i, '')
    .trim()
    .charAt(0)
    .toUpperCase();

  const handleGuardedOpenIrgaPortal = () => {
    if (!canAccessIrgaPortal(currentRole)) {
      onAccessDenied?.(
        'Akses Ditolak (RBAC): Role Anda tidak memiliki otorisasi ke modul Divisi IRGA.'
      );
      return;
    }
    setSelectedSubDivision(null);
    onChangeSection('irga-landing');
  };

  const handleGuardedOpenLPro = async () => {
    const requiredAction = 'VIEW_LPRO';
    const check = authorizeLProAction(currentRole, requiredAction);
    if (!check.allowed) {
      onAccessDenied?.(
        check.reason ||
          'Akses Ditolak (RBAC): Menu L-PRO khusus untuk Admin/Staff IR-Legal, AM, M, GM, dan Top Management.'
      );
      return;
    }
    const backendCheck = await verifyBackendAuthorization({
      role: currentRole,
      department: userProfile.department,
      nik: userProfile.nik,
      resource: 'LPRO_ACTION',
      target: requiredAction,
    });
    if (!backendCheck.allowed) {
      onAccessDenied?.(backendCheck.reason || 'Akses L-PRO ditolak oleh server.');
      return;
    }
    setLproInitialMenu(undefined);
    onChangeSection('l-pro');
  };

  const handleGuardedOpenInsuranceWorkspace = async () => {
    if (!canAccessIrgaSubDivision(currentRole, 'INSURANCE & SERVICE')) {
      onAccessDenied?.(
        'Akses Ditolak (RBAC): Role Anda tidak memiliki otorisasi ke sub-divisi INSURANCE & SERVICE.'
      );
      return;
    }
    const backendCheck = await verifyBackendAuthorization({
      role: currentRole,
      department: userProfile.department,
      nik: userProfile.nik,
      resource: 'IRGA_SUBDIVISION',
      target: 'INSURANCE & SERVICE',
    });
    if (!backendCheck.allowed) {
      onAccessDenied?.(
        backendCheck.reason || 'Akses INSURANCE & SERVICE ditolak oleh server.'
      );
      return;
    }
    onChangeSection('insurance-service');
  };

  const handleGuardedOpenIMoveFromIrga = async () => {
    const check = authorizeIMoveEntry(currentRole, 'IRGA_GA_OPERATIONAL');
    if (!check.allowed) {
      onAccessDenied?.(
        check.reason ||
          'Akses Ditolak (RBAC): Role Anda tidak memiliki hak akses ke sub-divisi GA OPERATIONAL (I-MOVE).'
      );
      return;
    }
    const backendCheck = await verifyBackendAuthorization({
      role: currentRole,
      department: userProfile.department,
      nik: userProfile.nik,
      resource: 'IRGA_SUBDIVISION',
      target: 'GA OPERATIONAL',
    });
    if (!backendCheck.allowed) {
      onAccessDenied?.(backendCheck.reason || 'Akses I-MOVE ditolak oleh server.');
      return;
    }
    onEnterIMove();
  };

  const handleGuardedEmployeeIMoveShortcut = () => {
    if (isPekerjaHL) {
      if (onEnterICrew) {
        onEnterICrew();
      } else {
        onAccessDenied?.(
          'Akses Ditolak (RBAC): Akun Pekerja Harian Lepas (HL) beroperasi pada modul I-CREW & SIGAP (Penugasan Harian & Presensi QR), bukan I-MOVE Armada.'
        );
      }
      return;
    }
    const check = authorizeIMoveEntry(currentRole, 'EMPLOYEE_SERVICE_SHORTCUT');
    if (!check.allowed) {
      onAccessDenied?.(
        check.reason ||
          'Akses Ditolak (RBAC): Anda tidak memiliki otorisasi layanan kendaraan I-MOVE.'
      );
      return;
    }
    onEnterIMove();
  };

  const isBookingOnlyIMove = imoveScope === 'VEHICLE_BOOKING_ONLY';
  const isPkwtOnlyLPro = lproScope === 'EMPLOYMENT_AGREEMENT_OVERVIEW';
  const canAccessLProProgram =
    authorizeLProAction(currentRole, 'VIEW_LPRO').allowed &&
    (activeLProRole === 'ADMIN_IRLEGAL' ||
      activeLProRole === 'STAFF_IRLEGAL' ||
      activeLProRole === 'MANAJERIAL_IRGA' ||
      activeLProRole === 'TOP_MANAGEMENT');

  // Four Official IRGA Sub-Divisions Preserved with Role & Department Personalized Scopes
  const irgaSubDivisions: {
    id: IrgaSubDivisionId;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    iconGradient: string;
    iconShadow: string;
    cardShadow: string;
    arrowCircleBg: string;
    programBoxBg: string;
    accentBadge: string;
    implemented: boolean;
    hasSubDivisionPermission: boolean;
    restrictedReason?: string;
    programCode?: string;
    programName?: string;
    programDescription?: string;
    scopePillLabel?: string;
    statusText?: string;
    pathLabel: string;
    actionLabel?: string;
    onOpenProgram?: () => void;
    metrics?: { label: string; value: string }[];
  }[] = [
    {
      id: 'GA OPERATIONAL',
      title: 'GA OPERATIONAL',
      subtitle: isBookingOnlyIMove
        ? `Layanan Kendaraan Operasional (${userProfile.department})`
        : 'General Affairs Fleet, Dispatch & Facility Operations',
      icon: Car,
      iconGradient: 'from-[#2563EB] to-[#1D4ED8]',
      iconShadow: 'shadow-[0_10px_20px_-4px_rgba(37,99,235,0.42)]',
      cardShadow:
        'shadow-[0_14px_34px_-8px_rgba(37,99,235,0.14)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.24)]',
      arrowCircleBg:
        'bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white',
      programBoxBg: 'bg-[#F4F9FF] border-[#DCEBFF]',
      accentBadge: 'bg-[#EFF6FF] text-[#1D4ED8]',
      implemented: true,
      hasSubDivisionPermission: canAccessIrgaSubDivision(
        currentRole,
        'GA OPERATIONAL'
      ),
      restrictedReason:
        'Akses Dibatasi: Hanya untuk Karyawan Level Staff ke Atas & Personel GA/IRGA',
      programCode: 'I-MOVE',
      programName: isBookingOnlyIMove
        ? 'I-MOVE — Pemesanan Kendaraan Operasional (Vehicle Booking)'
        : imoveScope === 'EXECUTIVE_SUMMARY_ONLY'
        ? 'I-MOVE — Ringkasan Eksekutif Armada'
        : 'I-MOVE — Vehicle Management & Monitoring Service',
      programDescription: isBookingOnlyIMove
        ? 'Layanan pengajuan pemesanan kendaraan operasional dinas dan pemantauan status perjalanan.'
        : 'Manajemen pemesanan kendaraan operasional, Smart Assignment, Peta Jadwal Per Jam, Live Tracking, Tugas Tak Terduga, Checksheet, dan Pemeliharaan Armada.',
      pathLabel: isBookingOnlyIMove
        ? 'MY IPG → IRGA / IPG ONE → GA OPERATIONAL → I-MOVE → Vehicle Booking'
        : 'MY IPG → IRGA / IPG ONE → GA OPERATIONAL → I-MOVE',
      actionLabel: isBookingOnlyIMove
        ? 'Buka Vehicle Booking (I-MOVE)'
        : 'Masuk ke I-MOVE',
      onOpenProgram: handleGuardedOpenIMoveFromIrga,
      metrics: isBookingOnlyIMove
        ? [
            { label: 'Layanan', value: 'Vehicle Booking' },
            { label: 'Order Saya', value: `${pendingOrderCount} Pengajuan` },
            { label: 'Departemen', value: userProfile.department.split(' ')[0] },
          ]
        : [
            { label: 'Armada Aktif', value: `${activeVehicleCount} Unit` },
            { label: 'Order Masuk', value: `${pendingOrderCount} Order` },
            { label: 'Tugas Mendadak', value: `${pendingUnexpectedCount} Aktif` },
          ],
    },
    {
      id: 'INSURANCE & SERVICE',
      title: 'INSURANCE & SERVICE',
      subtitle: 'Employee Insurance, BPJS & General Facility Services',
      icon: HeartHandshake,
      iconGradient: 'from-[#0284C7] to-[#0369A1]',
      iconShadow: 'shadow-[0_10px_20px_-4px_rgba(2,132,199,0.42)]',
      cardShadow:
        'shadow-[0_14px_34px_-8px_rgba(2,132,199,0.14)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.24)]',
      arrowCircleBg:
        'bg-[#E0F2FE] text-[#0284C7] group-hover:bg-[#2563EB] group-hover:text-white',
      programBoxBg: 'bg-[#F0F9FF] border-[#BAE6FD]',
      accentBadge: 'bg-[#E0F2FE] text-[#0369A1]',
      implemented: true,
      hasSubDivisionPermission: canAccessIrgaSubDivision(
        currentRole,
        'INSURANCE & SERVICE'
      ),
      restrictedReason:
        'Akses Dibatasi: Sesuai hak akses kepesertaan asuransi & layanan karyawan',
      programCode: 'INS-SRV',
      programName:
        insuranceScope === 'MANAGERIAL_AND_EMPLOYEE'
          ? 'Employee Insurance, BPJS & Facility Service Governance'
          : 'Employee Insurance, BPJS & General Facility Workspace',
      programDescription:
        insuranceScope === 'MANAGERIAL_AND_EMPLOYEE'
          ? 'Monitoring kepesertaan BPJS Kesehatan, BPJS Ketenagakerjaan, asuransi kesehatan korporat, serta pengelolaan klaim fasilitas layanan karyawan.'
          : 'Layanan informasi kepesertaan BPJS Kesehatan, BPJS Ketenagakerjaan (JHT/JKK/JKM/JP), Inhealth Korporat, serta pengajuan fasilitas kerja karyawan.',
      pathLabel: 'MY IPG → IRGA / IPG ONE → INSURANCE & SERVICE',
      actionLabel: 'Buka Workspace Insurance & Service',
      onOpenProgram: handleGuardedOpenInsuranceWorkspace,
      metrics: [
        { label: 'BPJS Kes & TK', value: 'Aktif · Kelas 1' },
        { label: 'Inhealth Staf', value: 'Aktif · Gold' },
        { label: 'Klaim Layanan', value: `${facilityClaims.length} Tercatat` },
      ],
    },
    {
      id: 'IR-LEGAL',
      title: 'IR-LEGAL',
      subtitle: canAccessLProProgram
        ? 'Industrial Relations, Legal & Corporate Licensing'
        : 'Kontrak saya',
      icon: Scale,
      iconGradient: 'from-[#1D4ED8] to-[#1E3A8A]',
      iconShadow: 'shadow-[0_10px_20px_-4px_rgba(29,78,216,0.42)]',
      cardShadow:
        'shadow-[0_14px_34px_-8px_rgba(29,78,216,0.14)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.24)]',
      arrowCircleBg:
        'bg-[#EFF6FF] text-[#1D4ED8] group-hover:bg-[#2563EB] group-hover:text-white',
      programBoxBg: 'bg-[#EFF6FF] border-[#BFDBFE]',
      accentBadge: 'bg-[#EFF6FF] text-[#1D4ED8]',
      implemented: true,
      hasSubDivisionPermission: canAccessIrgaSubDivision(currentRole, 'IR-LEGAL'),
      restrictedReason:
        'Akses Dibatasi: Hanya untuk Karyawan Berwenang, IR-Legal Staff, IRGA Managerial & Top Management',
      programCode: 'L-PRO',
      programName: 'L-PRO — Licensing & Permit Early Warning System',
      programDescription:
        'Sistem monitoring masa berlaku perizinan operasional, K3, lingkungan, serta peringatan dini pembaruan dokumen legal perusahaan.',
      pathLabel: 'MY IPG → IRGA / IPG ONE → IR-LEGAL → L-PRO',
      actionLabel: 'Buka Program L-PRO',
      onOpenProgram: handleGuardedOpenLPro,
      metrics: undefined,
    },
    {
      id: 'Payroll & Personel' as IrgaSubDivisionId,
      title: 'PAYROLL & PERSONEL',
      subtitle: 'Payslip, Personnel Records & Employee Self-Service',
      icon: Wallet,
      iconGradient: 'from-[#3B82F6] to-[#1D4ED8]',
      iconShadow: 'shadow-[0_10px_20px_-4px_rgba(59,130,246,0.42)]',
      cardShadow:
        'shadow-[0_14px_34px_-8px_rgba(59,130,246,0.14)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.24)]',
      arrowCircleBg:
        'bg-[#EFF6FF] text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white',
      programBoxBg: 'bg-[#EFF6FF] border-[#BFDBFE]',
      accentBadge: 'bg-[#EFF6FF] text-[#1D4ED8]',
      implemented: true,
      hasSubDivisionPermission: true,
      pathLabel: 'MY IPG → IRGA → Payroll & Personel',
    },
  ];

  // Filter IRGA sub-divisions silently according to the logged-in user's permissions
  const visibleIrgaSubDivisions = irgaSubDivisions.filter(
    (sub) => sub.hasSubDivisionPermission
  );


  // Aktifkan Mode Fokus secara otomatis saat route L-PRO dibuka, dan nonaktifkan saat keluar dari L-PRO
  useEffect(() => {
    if (activeSection === 'l-pro') {
      session.setIsFocusMode(true);
    } else {
      session.setIsFocusMode(false);
    }
  }, [activeSection, session.setIsFocusMode]);

  const isLProFocusActive = activeSection === 'l-pro' && session.isFocusMode;
  const isAuthorizedLProWorkspace =
    activeSection === 'l-pro' &&
    (canAccessIrgaSubDivision(currentRole, 'IR-LEGAL') ||
      hasLProPermission(activeLProRole, 'kontrak_saya'));

  if (isAuthorizedLProWorkspace) {
    return (
      <div className="h-screen max-h-screen overflow-hidden bg-[#F4F7FB] text-[#0F172A] font-sans selection:bg-[#DBEAFE] selection:text-[#1D4ED8] box-border">
        <LProView
          currentRole={currentRole}
          userProfile={userProfile}
          initialMenu={lproInitialMenu}
          onBackToIrga={() => {
            session.setIsFocusMode(false);
            if (authorizedIrga) {
              onChangeSection('irga-landing');
            } else {
              onChangeSection('my-ipg');
            }
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#F4F7FB] text-[#0F172A] flex flex-col ${
        isLProFocusActive ? 'pb-0' : 'pb-32'
      } font-sans selection:bg-[#DBEAFE] selection:text-[#1D4ED8] box-border transition-[padding] duration-300`}
    >
      {/* =====================================================================
          TOP HEADER: OFFICIAL MY IPG CORPORATE BLUE BAR
         ===================================================================== */}
      <header className="bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white rounded-b-[28px] shadow-[0_10px_30px_-6px_rgba(29,78,216,0.38)] relative">
        <div className="absolute inset-0 overflow-hidden rounded-b-[28px] pointer-events-none">
          <div className="absolute -top-12 right-12 w-44 h-44 rounded-full bg-white/10" />
          <div className="absolute top-4 right-1/3 w-28 h-28 rounded-full bg-white/5" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: User Avatar Circle + Profile Info (or Back Button on Sub-pages) */}
            <div className="flex items-center gap-3.5 min-w-0">
              {activeSection !== 'my-ipg' && (
                <button
                  onClick={() => {
                    if (activeSection === 'l-pro') {
                      session.setIsFocusMode(false);
                      setSelectedSubDivision('IR-LEGAL');
                      onChangeSection('irga-landing');
                    } else if (activeSection === 'insurance-service') {
                      setSelectedSubDivision('INSURANCE & SERVICE');
                      onChangeSection('irga-landing');
                    } else if (activeSection === 'irga-landing' && selectedSubDivision) {
                      setSelectedSubDivision(null);
                    } else {
                      onChangeSection('my-ipg');
                    }
                  }}
                  className="w-10 h-10 rounded-2xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors shrink-0 cursor-pointer"
                  title="Kembali"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}

              <div
                onClick={() => onChangeSection('my-ipg')}
                className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white p-0.5 ring-4 ring-white/25 flex items-center justify-center shrink-0 cursor-pointer shadow-md"
                title="Beranda MyIPG"
              >
                <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-[#1D4ED8] font-extrabold text-xl">
                  {userInitials}
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1
                    className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate"
                    title={userProfile.name}
                  >
                    {userProfile.name}
                  </h1>
                  <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold text-white">
                    NIK {userProfile.nik}
                  </span>
                </div>

                <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-white text-xs font-semibold">
                  <span
                    className="truncate max-w-[200px] sm:max-w-none"
                    title={`${ROLE_LABELS[currentRole]} · ${userProfile.department}`}
                  >
                    {ROLE_LABELS[currentRole]} · {userProfile.department}
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-white shrink-0" />
                </div>
              </div>
            </div>

            {/* Center/Right: Desktop Navigation Switch (Unauthorized items hidden) + Role Switcher + Bell & Logout */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
              <div className="hidden lg:flex items-center gap-1 bg-black/15 p-1 rounded-2xl border border-white/15">
                <button
                  onClick={() => onChangeSection('my-ipg')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    activeSection === 'my-ipg'
                      ? 'bg-white text-[#1D4ED8] shadow-xs'
                      : 'text-white/90 hover:bg-white/15'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Beranda MyIPG</span>
                </button>

                {/* HIDE IRGA / IPG ONE button for users without IRGA access */}
                {authorizedIrga && (
                  <button
                    onClick={handleGuardedOpenIrgaPortal}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      activeSection === 'irga-landing' ||
                      activeSection === 'l-pro' ||
                      activeSection === 'insurance-service'
                        ? 'bg-white text-[#1D4ED8] shadow-xs'
                        : 'text-white/90 hover:bg-white/15'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>IRGA / IPG ONE</span>
                  </button>
                )}
              </div>

              {/* Jam Realtime Utama Portal MY IPG (1 per halaman; disembunyikan saat di L-PRO karena L-PRO memiliki jam di headernya sendiri) */}
              {activeSection !== 'l-pro' && (
                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-black/20 border border-white/20 text-white text-[11px] font-mono font-bold tabular-nums shadow-2xs"
                  title={`Zona Waktu Standar: ${realtimeClock.timezoneLabel}`}
                >
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[9px] font-extrabold tracking-wider shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    LIVE
                  </span>
                  <Clock className="w-3.5 h-3.5 text-blue-200 shrink-0 hidden sm:inline" />
                  <span className="truncate">{displayClockLabel}</span>
                </div>
              )}

              {/* Role Switcher Dropdown ("Lihat sebagai") */}
              {canSwitchDemoRole && (
                <div className="relative">
                  <button
                    onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                    className="h-11 px-3 sm:px-3.5 rounded-2xl bg-white/20 hover:bg-white/30 border border-white/25 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                    title="Lihat Sebagai Role Lain"
                  >
                    <UserCheck className="w-4 h-4 text-white" />
                    <span className="hidden sm:inline">{ROLE_LABELS[currentRole]}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-white/80" />
                  </button>

                  {showRoleDropdown && (
                    <div className="absolute right-0 mt-2 w-80 rounded-3xl bg-white text-[#0F172A] shadow-[0_20px_50px_rgba(15,23,42,0.18)] border border-slate-100 p-3 z-[var(--z-dropdown)]">
                      <div className="px-3 py-2 border-b border-slate-100 mb-1.5">
                        <span className="text-xs font-extrabold text-[#0F172A] block">
                          Lihat Sebagai Role (MY IPG)
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          Pilih role pengguna untuk simulasi sesi.
                        </span>
                      </div>
                      <div className="space-y-1 max-h-80 overflow-y-auto">
                        {ROLE_SWITCH_ITEMS.map((item) => {
                          const isSelected =
                            currentRole === item.role &&
                            (!item.usernameHint ||
                              userProfile.email
                                .toLowerCase()
                                .startsWith(item.usernameHint.toLowerCase()) ||
                              (item.usernameHint === 'Admin GA' && currentRole === 'ADMIN_GA') ||
                              (item.usernameHint === 'Staf GA' && currentRole === 'STAF_GA'));
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                onChangeRole(item.role, item.usernameHint);
                                setShowRoleDropdown(false);
                              }}
                              className={`w-full text-left p-2.5 rounded-2xl border transition-colors flex items-start justify-between gap-2 cursor-pointer box-border ${
                                isSelected
                                  ? 'bg-[#EFF6FF] border-[#2563EB]/30'
                                  : 'border-transparent hover:bg-[#F4F7FB]'
                              }`}
                            >
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-extrabold text-[#0F172A]">
                                    {item.label}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#64748B] mt-0.5">
                                  {item.accessNote}
                                </p>
                              </div>
                              {isSelected && (
                                <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Rounded Square Notification Button */}
              <button
                onClick={() => {
                  if (unreadPersonalNotifCount > 0) {
                    setPayrollInitialPage('slip-gaji-saya');
                    onChangeSection('payroll-personel-saya');
                  } else if (authorizedIrga) {
                    handleGuardedOpenIrgaPortal();
                  } else {
                    setShowPayslipModal(true);
                  }
                }}
                title="Notifikasi Layanan MY IPG"
                className="w-11 h-11 rounded-2xl bg-white/20 hover:bg-white/30 border border-white/20 flex items-center justify-center text-white transition-colors relative cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {(pendingOrderCount > 0 ||
                  pendingUnexpectedCount > 0 ||
                  unreadPersonalNotifCount > 0) && (
                  <span className="w-2.5 h-2.5 rounded-full bg-white absolute top-2 right-2" />
                )}
              </button>

              {/* Tombol Keluar Mode Fokus di Pojok Kanan Atas saat di L-PRO */}
              {activeSection === 'l-pro' && session.isFocusMode && (
                <button
                  type="button"
                  onClick={() => session.setIsFocusMode(false)}
                  className="h-11 px-3.5 rounded-2xl bg-white text-[#1D4ED8] hover:bg-[#EFF6FF] text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  title="Keluar Mode Fokus dan kembalikan bar navigasi bawah"
                >
                  <span>Keluar Mode Fokus</span>
                </button>
              )}

              {/* Logout Button */}
              <button
                onClick={onLogout}
                title="Keluar dari MyIPG"
                className="w-11 h-11 rounded-2xl bg-white/20 hover:bg-white/30 border border-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Contextual Title Banner when inside IRGA or L-PRO */}
          {activeSection !== 'my-ipg' && authorizedIrga && (
            <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-white/90">
                <button
                  onClick={() => onChangeSection('my-ipg')}
                  className="hover:text-white hover:underline cursor-pointer"
                >
                  MY IPG
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-white/60" />
                <button
                  onClick={handleGuardedOpenIrgaPortal}
                  className={`hover:text-white cursor-pointer ${
                    activeSection === 'irga-landing' && !selectedSubDivision
                      ? 'underline decoration-2 underline-offset-4 font-extrabold text-white'
                      : ''
                  }`}
                >
                  IRGA
                </button>
                {activeSection === 'irga-landing' && selectedSubDivision && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-white/60" />
                    <span className="underline decoration-2 underline-offset-4 font-extrabold text-white">
                      {selectedSubDivision}
                    </span>
                  </>
                )}
                {activeSection === 'l-pro' && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-white/60" />
                    <button
                      onClick={() => {
                        setSelectedSubDivision('IR-LEGAL');
                        onChangeSection('irga-landing');
                      }}
                      className="hover:text-white hover:underline cursor-pointer"
                    >
                      IR-LEGAL
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-white/60" />
                    <span className="underline decoration-2 underline-offset-4 font-extrabold text-white">
                      {lproInitialMenu === 'Kontrak Saya' ||
                      lproInitialMenu === 'Riwayat Kontrak' ||
                      lproInitialMenu === 'Manajemen Kontrak' ||
                      !canAccessLProProgram
                        ? 'Kontrak saya'
                        : 'L-PRO'}
                    </span>
                  </>
                )}
                {activeSection === 'insurance-service' && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-white/60" />
                    <span className="underline decoration-2 underline-offset-4 font-extrabold text-white">
                      INSURANCE &amp; SERVICE
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2" />
            </div>
          )}
        </div>
      </header>

      {/* =====================================================================
          MAIN CONTENT AREA
         ===================================================================== */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 space-y-7">
        {/* -------------------------------------------------------------------
            VIEW 1: MY IPG BERANDA ('my-ipg')
           ------------------------------------------------------------------- */}
        {activeSection === 'my-ipg' && (
          <div className="space-y-7 animate-in fade-in duration-200">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                    Welcome to <span className="text-[#1D4ED8]">MyIPG</span>
                  </h2>
                  <div className="bg-white px-2.5 py-1 rounded-xl shadow-2xs border border-slate-100 inline-flex items-center">
                    <img
                      src="/assets/aistudio/logo_indoprima.png"
                      alt="PT Indoprima Gemilang"
                      className="h-5 w-auto object-contain"
                    />
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs sm:text-sm font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Think Big, Be Bold, and Focus</span>
                </div>
              </div>

              {authorizedIrga && (
                <button
                  onClick={handleGuardedOpenIrgaPortal}
                  className="w-10 h-10 rounded-full border-2 border-[#2563EB]/30 bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center hover:bg-[#DBEAFE] transition-colors shrink-0 cursor-pointer"
                  title="Buka Platform Divisi IRGA"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* White Rounded Quick Action Card: Presensi | Izin Keluar | SPPD | Cuti (Unified Blue Palette & iOS Translucent Glass) */}
            <div className="ios-glass-card rounded-3xl p-4 sm:p-6 box-border">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 sm:divide-x sm:divide-dashed sm:divide-slate-200/80 items-stretch">
                <button
                  onClick={() => setClockedIn(!clockedIn)}
                  className="h-full min-h-[96px] min-w-0 flex flex-col items-center justify-center gap-2.5 px-2 py-2 rounded-2xl sm:rounded-none border border-transparent hover:bg-[#F8FAFC] sm:hover:bg-transparent transition-colors group cursor-pointer box-border"
                >
                  <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0 group-hover:-translate-y-0.5 transition-transform">
                    <Fingerprint className="w-6 h-6 shrink-0" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] text-center line-clamp-2 [overflow-wrap:anywhere]">
                    Presensi
                  </span>
                </button>

                <button
                  onClick={() =>
                    canUseIMoveEmployeeShortcut
                      ? handleGuardedEmployeeIMoveShortcut()
                      : setShowPayslipModal(true)
                  }
                  className="h-full min-h-[96px] min-w-0 flex flex-col items-center justify-center gap-2.5 px-2 py-2 rounded-2xl sm:rounded-none border border-transparent hover:bg-[#F8FAFC] sm:hover:bg-transparent transition-colors group cursor-pointer box-border"
                >
                  <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0 group-hover:-translate-y-0.5 transition-transform">
                    <DoorOpen className="w-6 h-6 shrink-0" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] text-center line-clamp-2 [overflow-wrap:anywhere]">
                    Izin Keluar
                  </span>
                </button>

                <button
                  onClick={() =>
                    canUseIMoveEmployeeShortcut
                      ? handleGuardedEmployeeIMoveShortcut()
                      : setShowPayslipModal(true)
                  }
                  className="h-full min-h-[96px] min-w-0 flex flex-col items-center justify-center gap-2.5 px-2 py-2 rounded-2xl sm:rounded-none border border-transparent hover:bg-[#F8FAFC] sm:hover:bg-transparent transition-colors group cursor-pointer box-border"
                >
                  <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0 group-hover:-translate-y-0.5 transition-transform">
                    <Briefcase className="w-6 h-6 shrink-0" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] text-center line-clamp-2 [overflow-wrap:anywhere]">
                    SPPD
                  </span>
                </button>

                <button
                  onClick={() => setShowPayslipModal(true)}
                  className="h-full min-h-[96px] min-w-0 flex flex-col items-center justify-center gap-2.5 px-2 py-2 rounded-2xl sm:rounded-none border border-transparent hover:bg-[#F8FAFC] sm:hover:bg-transparent transition-colors group cursor-pointer box-border"
                >
                  <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#EFF6FF] text-[#1E40AF] flex items-center justify-center shrink-0 group-hover:-translate-y-0.5 transition-transform">
                    <Calendar className="w-6 h-6 shrink-0" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] text-center line-clamp-2 [overflow-wrap:anywhere]">
                    Cuti &amp; Slip
                  </span>
                </button>
              </div>
            </div>

            {/* 4 Corporate Blue Gradient Stat Cards: Pelatihan, Presensi, Saldo Cuti, Persetujuan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
              <div
                onClick={() => setShowPayslipModal(true)}
                className="h-full min-h-[156px] min-w-0 rounded-3xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white p-5 border border-white/15 hover:border-white/40 shadow-[0_14px_28px_-6px_rgba(37,99,235,0.35)] relative overflow-hidden flex flex-col justify-between cursor-pointer group transition-colors box-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-white shrink-0" />
                  </div>
                  <span className="text-sm font-extrabold line-clamp-1 [overflow-wrap:anywhere]">
                    Pelatihan &amp; Slip
                  </span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-2xl font-extrabold tabular-nums line-clamp-1">2</div>
                    <div className="text-xs text-white/90 font-medium mt-0.5 line-clamp-2 [overflow-wrap:anywhere]">
                      Diselesaikan · E-Payslip Aktif
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-white text-[#1D4ED8] flex items-center justify-center shadow-sm shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </div>
                </div>
              </div>

              <div
                onClick={() => setClockedIn(!clockedIn)}
                className="h-full min-h-[156px] min-w-0 rounded-3xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-white p-5 border border-white/15 hover:border-white/40 shadow-[0_14px_28px_-6px_rgba(29,78,216,0.35)] relative overflow-hidden flex flex-col justify-between cursor-pointer group transition-colors box-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-white shrink-0" />
                  </div>
                  <span className="text-sm font-extrabold line-clamp-1 [overflow-wrap:anywhere]">
                    Presensi
                  </span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-lg sm:text-xl font-extrabold tabular-nums line-clamp-1">
                      {clockedIn ? `${realtimeClock.wib.timeStr} WIB` : 'Belum Clock-In'}
                    </div>
                    <div className="text-xs text-white/90 font-medium mt-0.5 line-clamp-2 [overflow-wrap:anywhere]">
                      {clockedIn
                        ? `${realtimeClock.dateIndo} · Plant 2 Surabaya`
                        : 'Ketuk untuk presensi'}
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-white text-[#1E3A8A] flex items-center justify-center shadow-sm shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </div>
                </div>
              </div>

              <div
                onClick={() => setShowPayslipModal(true)}
                className="h-full min-h-[156px] min-w-0 rounded-3xl bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white p-5 border border-white/15 hover:border-white/40 shadow-[0_14px_28px_-6px_rgba(2,132,199,0.35)] relative overflow-hidden flex flex-col justify-between cursor-pointer group transition-colors box-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5 text-white shrink-0" />
                  </div>
                  <span className="text-sm font-extrabold line-clamp-1 [overflow-wrap:anywhere]">
                    Saldo Cuti
                  </span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-2xl font-extrabold tabular-nums line-clamp-1">10</div>
                    <div className="text-xs text-white/90 font-medium mt-0.5 line-clamp-2 [overflow-wrap:anywhere]">
                      Hari Tersedia
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-white text-[#0369A1] flex items-center justify-center shadow-sm shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </div>
                </div>
              </div>

              <div
                onClick={() =>
                  authorizedIrga
                    ? handleGuardedOpenIrgaPortal()
                    : handleGuardedEmployeeIMoveShortcut()
                }
                className="h-full min-h-[156px] min-w-0 rounded-3xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white p-5 border border-white/15 hover:border-white/40 shadow-[0_14px_28px_-6px_rgba(59,130,246,0.35)] relative overflow-hidden flex flex-col justify-between cursor-pointer group transition-colors box-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-5 h-5 text-white shrink-0" />
                  </div>
                  <span className="text-sm font-extrabold line-clamp-1 [overflow-wrap:anywhere]">
                    Persetujuan
                  </span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-2xl font-extrabold tabular-nums line-clamp-1">
                      {pendingOrderCount}
                    </div>
                    <div className="text-xs text-white/90 font-medium mt-0.5 line-clamp-2 [overflow-wrap:anywhere]">
                      Permintaan Menunggu
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-white text-[#1D4ED8] flex items-center justify-center shadow-sm shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </div>
                </div>
              </div>
            </div>

            {/* Section: Layanan Divisi Terintegrasi & Informasi Perusahaan — HANYA menampilkan IRGA di halaman depan */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg sm:text-xl font-extrabold text-[#1D4ED8]">
                  {authorizedIrga
                    ? 'Layanan Divisi Terintegrasi & Informasi Perusahaan'
                    : 'Layanan Operasional Karyawan MY IPG'}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 items-stretch">
                {authorizedIrga ? (
                  <div
                    onClick={handleGuardedOpenIrgaPortal}
                    className="h-full min-w-0 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 hover:border-[#2563EB]/40 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_16px_36px_-6px_rgba(37,99,235,0.22)] transition-all flex items-center justify-between gap-4 cursor-pointer group box-border"
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-7 h-7 shrink-0" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h4 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                            IRGA — Industrial Relations &amp; General Affairs
                          </h4>
                          <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] shrink-0">
                            IPG ONE
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                          One Division, Integrated Services · Klik untuk membuka sub-divisi IRGA
                        </p>
                      </div>
                    </div>

                    <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#1D4ED8] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ChevronRight className="w-5 h-5 shrink-0" />
                    </div>
                  </div>
                ) : (
                  <>
                    {isPekerjaHL && onEnterICrew && (
                      <div
                        onClick={() => onEnterICrew()}
                        className="h-full min-w-0 ios-glass-card rounded-3xl p-5 sm:p-6 hover:border-[#2563EB]/40 transition-all flex items-center justify-between gap-4 cursor-pointer group box-border"
                      >
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                            <Users className="w-7 h-7 shrink-0" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                                Penugasan Kerja Harian, Presensi QR &amp; SOK Saya (I-CREW &amp; SIGAP)
                              </h4>
                              <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                PEKERJA HL ({userProfile.nik})
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                              Akses pelaksanaan Jobdesk &amp; SOP, Penugasan Harian, Check-In/Out QR, dan Lapor Progres SOK untuk {userProfile.name}
                            </p>
                          </div>
                        </div>

                        <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#1D4ED8] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                          <ChevronRight className="w-5 h-5 shrink-0" />
                        </div>
                      </div>
                    )}

                    {canUseIMoveEmployeeShortcut && (
                      <div
                        onClick={handleGuardedEmployeeIMoveShortcut}
                        className="h-full min-w-0 ios-glass-card rounded-3xl p-5 hover:border-[#2563EB]/40 transition-all flex items-center justify-between gap-4 cursor-pointer group box-border"
                      >
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className="w-13 h-13 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                            <Car className="w-6 h-6 shrink-0" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-base font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                              Tugas Mengemudi &amp; Checksheet (I-MOVE)
                            </h4>
                            <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                              Akses operasional lapangan sesuai wewenang {userProfile.name} ({ROLE_LABELS[currentRole]})
                            </p>
                          </div>
                        </div>

                        <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#1D4ED8] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                          <ChevronRight className="w-4 h-4 shrink-0" />
                        </div>
                      </div>
                    )}

                    {/* Kartu Pintasan "Kontrak saya" (IR-LEGAL) untuk Driver & Pekerja HL */}
                    <div
                      onClick={() => {
                        setLproInitialMenu('Kontrak Saya');
                        onChangeSection('l-pro');
                      }}
                      className="h-full min-w-0 ios-glass-card rounded-3xl p-5 sm:p-6 hover:border-[#2563EB]/40 transition-all flex items-center justify-between gap-4 cursor-pointer group box-border"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                          <Scale className="w-7 h-7 shrink-0" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h4 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                              Kontrak saya (IR-LEGAL)
                            </h4>
                            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] shrink-0">
                              DOKUMEN PKWT / PKWTT PRIBADI
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                            Lihat masa berlaku dan rincian kontrak kerja resmi atas nama {userProfile.name} ({userProfile.nik})
                          </p>
                        </div>
                      </div>

                      <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#1D4ED8] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <ChevronRight className="w-5 h-5 shrink-0" />
                      </div>
                    </div>
                  </>
                )}

                {/* Kartu Pintasan "Payroll & Personel" (id: payroll_personel_saya) untuk SEMUA role (Mandiri Pegawai) */}
                {canAccessPayrollPersonelSaya && (
                  <div
                    id="payroll_personel_saya"
                    onClick={() => {
                      setPayrollInitialPage('ringkasan');
                      onChangeSection('payroll-personel-saya');
                    }}
                    className="h-full min-w-0 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 hover:border-[#2563EB]/40 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_16px_36px_-6px_rgba(37,99,235,0.22)] transition-all flex items-center justify-between gap-4 cursor-pointer group box-border"
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                        <Wallet className="w-7 h-7 shrink-0" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h4 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                            Payroll &amp; Personel
                          </h4>
                          <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] shrink-0">
                            LAYANAN MANDIRI PEGAWAI
                          </span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                            DATA DEMO
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                          Ringkasan, Slip Gaji Saya, Data Personel Saya, serta Kehadiran &amp; Cuti ({userProfile.nik})
                        </p>
                      </div>
                    </div>

                    <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#1D4ED8] group-hover:bg-[#2563EB] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ChevronRight className="w-5 h-5 shrink-0" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Section Baru: Berita & Informasi Perusahaan */}
            <BeritaSection
              userProfile={userProfile}
              currentRole={currentRole}
              referenceDateStr={realtimeClock.wib.dateStr}
            />
          </div>
        )}

        {/* -------------------------------------------------------------------
            VIEW 2: IRGA LANDING PAGE ('irga-landing')
            Level 2A: Sub-Divisions of IRGA (selectedSubDivision === null)
            Level 2B: Programs inside Selected Sub-Division (e.g., I-MOVE inside GA OPERATIONAL)
           ------------------------------------------------------------------- */}
        {activeSection === 'irga-landing' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {!authorizedIrga ? (
              <div className="bg-white rounded-3xl p-8 text-center max-w-xl mx-auto my-6 shadow-[0_16px_40px_-10px_rgba(37,99,235,0.15)] space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto shadow-[0_8px_20px_-4px_rgba(37,99,235,0.25)]">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-extrabold text-[#1D4ED8]">
                    Akses Ditolak (RBAC) · Modul Divisi IRGA
                  </span>
                  <h2 className="text-xl font-extrabold text-[#0F172A]">
                    Khusus Karyawan Level Staff ke Atas &amp; Personel IRGA Berwenang
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
                    Sesi dengan role <strong>{ROLE_LABELS[currentRole]}</strong> tetap memiliki akses ke fitur layanan karyawan MY IPG, namun tidak memiliki hak akses ke menu divisi <strong>IRGA</strong>.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => onChangeSection('my-ipg')}
                    className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white text-xs font-extrabold transition-opacity cursor-pointer"
                  >
                    Kembali ke Beranda MyIPG
                  </button>
                </div>
              </div>
            ) : !selectedSubDivision ? (
              /* ===============================================================
                 LEVEL 2A: DAFTAR SUB-DIVISI DI DALAM IRGA
                 =============================================================== */
              <>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#1D4ED8] flex-wrap">
                      <span>MY IPG → IRGA</span>
                      <span>·</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                        IPG ONE — One Division, Integrated Services
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">
                      IRGA — Industrial Relations &amp; General Affairs
                    </h2>
                    <p className="text-xs sm:text-sm text-[#64748B]">
                      Pilih sub-divisi di bawah ini untuk membuka layanan dan program kerja di dalamnya.
                    </p>
                  </div>
                </div>

                {/* Clean Grid of Sub-Divisions inside IRGA */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {visibleIrgaSubDivisions.map((sub) => {
                    const IconComponent = sub.icon;
                    const isPermitted = sub.hasSubDivisionPermission;

                    return (
                      <div
                        key={sub.id}
                        onClick={() => {
                          if (!isPermitted) {
                            onAccessDenied?.(
                              sub.restrictedReason ||
                                `Akses Ditolak (RBAC): Role ${ROLE_LABELS[currentRole]} tidak memiliki akses ke sub-divisi ${sub.title}.`
                            );
                            return;
                          }
                          setSelectedSubDivision(sub.id);
                        }}
                        className={`h-full min-h-[116px] min-w-0 bg-white rounded-3xl p-6 border border-slate-200/80 transition-all flex items-center justify-between gap-4 box-border ${
                          sub.cardShadow
                        } ${
                          isPermitted
                            ? 'cursor-pointer group hover:border-[#2563EB]/40 hover:-translate-y-0.5 hover:z-10'
                            : 'opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div
                            className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${sub.iconGradient} ${sub.iconShadow} text-white flex items-center justify-center shrink-0`}
                          >
                            <IconComponent className="w-7 h-7 shrink-0" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                              {sub.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] mt-0.5">
                              {sub.subtitle}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`w-10 h-10 rounded-full ${
                            isPermitted
                              ? sub.arrowCircleBg
                              : 'bg-slate-100 text-[#64748B]'
                          } flex items-center justify-center transition-colors shrink-0`}
                        >
                          {isPermitted ? (
                            <ChevronRight className="w-5 h-5 shrink-0" />
                          ) : (
                            <Lock className="w-4 h-4 shrink-0" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : selectedSubDivision === ('Payroll & Personel' as IrgaSubDivisionId) ? (
              <PayrollPersonelHubView
                userProfile={userProfile}
                currentRole={currentRole}
                onBack={() => setSelectedSubDivision(null)}
              />
            ) : (
              /* ===============================================================
                 LEVEL 2B: DI DALAM SUB-DIVISI TERPILIH
                 =============================================================== */
              (() => {
                const activeSub =
                  irgaSubDivisions.find((s) => s.id === selectedSubDivision) ||
                  irgaSubDivisions[0];
                const SubIcon = activeSub.icon;
                const isPermittedAndImplemented =
                  activeSub.implemented && activeSub.hasSubDivisionPermission;

                return (
                  <div className="space-y-5 animate-in fade-in duration-200">
                    {/* Header Sub-Divisi */}
                    <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div
                          className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${activeSub.iconGradient} ${activeSub.iconShadow} text-white flex items-center justify-center shrink-0`}
                        >
                          <SubIcon className="w-7 h-7" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold text-[#1D4ED8] block">
                            MY IPG → IRGA → {activeSub.title}
                          </span>
                          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] truncate">
                            {activeSub.title}
                          </h2>
                          <p className="text-xs sm:text-sm text-[#64748B] truncate">
                            {activeSub.subtitle}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedSubDivision(null)}
                        className="px-4 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Sub-Divisi IRGA</span>
                      </button>
                    </div>

                    {/* Daftar Program di dalam Sub-Divisi */}
                    {activeSub.implemented ? (
                      <div className="space-y-4">
                        {/* Menu L-PRO: Hanya tampil untuk Admin IR-Legal, Staff IR-Legal, AM, M, GM, dan TOP Management sesuai hak akses */}
                        {(activeSub.id !== 'IR-LEGAL' || canAccessLProProgram) && (
                          <div
                            onClick={() => {
                              if (isPermittedAndImplemented && activeSub.onOpenProgram) {
                                activeSub.onOpenProgram();
                              }
                            }}
                            className="bg-white rounded-3xl p-6 shadow-[0_14px_34px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.22)] transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                          >
                            <div className="space-y-2 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-3 py-1 rounded-full text-xs font-extrabold ${activeSub.accentBadge}`}
                                >
                                  {activeSub.programCode}
                                </span>
                              </div>
                              <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                                {activeSub.programName}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                                {activeSub.programDescription}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (activeSub.onOpenProgram) activeSub.onOpenProgram();
                              }}
                              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:opacity-95 text-white text-xs font-extrabold shadow-[0_8px_18px_-4px_rgba(37,99,235,0.4)] flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                            >
                              <span>{activeSub.actionLabel}</span>
                              <ArrowUpRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* Modul Sejajar di dalam GA OPERATIONAL: I-CREW & SIGAP (Sesuai Hak Akses Sub-Divisi & Level; Dihapus untuk seluruh Admin kecuali Admin GA) */}
                        {activeSub.id === 'GA OPERATIONAL' && onEnterICrew && canSeeICrew && (
                          <div
                            onClick={() => onEnterICrew()}
                            className="bg-white rounded-3xl p-6 shadow-[0_14px_34px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.22)] transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-5 border border-slate-200/80 hover:border-[#2563EB]/40"
                          >
                            <div className="space-y-2 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#EFF6FF] text-[#1D4ED8]">
                                  {isBookingOnlyIMove ? 'SIGAP (I-CREW)' : 'I-CREW & SIGAP'}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {isAdminGa
                                    ? 'Admin GA · Penerimaan Order & Pengolahan Data SOK (Tanpa Pemesanan SOK)'
                                    : isBookingOnlyIMove
                                    ? `Pemesanan Pekerjaan (SOK) · ${userProfile.department}`
                                    : '29 Manpower HL · 4 SBU · 10 Site · WLA & SOK SIGAP'}
                                </span>
                              </div>
                              <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                                {isAdminGa
                                  ? 'I-CREW & SIGAP — Penerimaan Order Masuk & Pengolahan Data SOK (Admin GA Operational)'
                                  : isBookingOnlyIMove
                                  ? 'SIGAP (I-CREW) — Layanan Pemesanan Pekerjaan / Surat Order Kerja (SOK)'
                                  : 'I-CREW & SIGAP — Integrated Crew, WLA & Sistem SOK Terintegrasi (GA Operational)'}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                                {isAdminGa
                                  ? 'Akses khusus Admin GA Operational: menerima order SOK yang masuk, mengolah data Triase/Asesmen/WBS/RAB, WLA-FTE, pengelolaan 29 Manpower HL, Master Site & Shift (Tanpa Akses Melakukan Pemesanan Order SOK).'
                                  : isBookingOnlyIMove
                                  ? 'Layanan pengajuan Surat Order Kerja (SOK) ke Sub-Divisi GA Operational (meminta penyelesaian pekerjaan + hasil yang diharapkan, bukan meminta orang), persetujuan Atasan Pemohon, serta verifikasi & rating hasil kerja.'
                                  : 'Operasional penuh Sub-Divisi GA Operational: pengelolaan Manpower HL (SPD, GMN, PUT, TKB), Master Site & Shift, Standar Beban Kerja (WLA & SOP), serta Triase, Asesmen RAB, WLA-FTE, dan Eksekusi Surat Order Kerja (SIGAP).'}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEnterICrew();
                              }}
                              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:opacity-95 text-white text-xs font-extrabold shadow-[0_8px_18px_-4px_rgba(37,99,235,0.4)] flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                            >
                              <span>
                                {isAdminGa
                                  ? 'Buka Pengolahan Data SOK & I-CREW'
                                  : isBookingOnlyIMove
                                  ? 'Buka Pemesanan SOK (SIGAP)'
                                  : 'Masuk ke I-CREW & SIGAP'}
                              </span>
                              <ArrowUpRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* Modul Sejajar di dalam GA OPERATIONAL: Buku Kas Kecil (Petty Cash)
                            HANYA tampil pada GA Operational untuk Admin GA, Staff GA, serta AM, M, GM, Kasi Keuangan, dan Dir. Finansial.
                            Jika bukan mereka (mis. IR-Legal, Purchasing/Pemesan, Driver), menu ini TIDAK DIRENDER sama sekali. */}
                        {activeSub.id === 'GA OPERATIONAL' &&
                          onEnterPettyCash &&
                          canAccessPettyCash && (
                            <div
                              onClick={handleGuardedOpenPettyCash}
                              className="bg-white rounded-3xl p-6 shadow-[0_14px_34px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.22)] transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-5 border border-slate-200/80 hover:border-[#2563EB]/40"
                            >
                              <div className="space-y-2 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#EFF6FF] text-[#1D4ED8]">
                                    BUKU KAS KECIL (PETTY CASH)
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {currentRole === 'ADMIN_GA' || currentRole === 'STAF_GA'
                                      ? 'Operasional GA Plant (Admin GA / Staff GA)'
                                      : 'Akses Approval & Pemantauan Dashboard (AM · M · GM · Kasi Keuangan · Dir. Finansial)'}
                                  </span>
                                </div>
                                <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                                  Sistem Buku Kas Kecil (Petty Cash) — Operasional GA Plant &amp; Otorisasi Berjenjang HQ
                                </h3>
                                <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                                  {currentRole === 'ADMIN_GA' || currentRole === 'STAF_GA'
                                    ? 'Pencatatan Kas Masuk (KM), Kas Keluar (KK), dan Kasbon (KB) 5 Plant (Brake Lining, Casting, Wiring Harness, Rubber, EPI) khusus personel GA Operational (Admin GA & Staff GA).'
                                    : 'Layanan Otorisasi Persetujuan Berjenjang (Tahap ② AM/M/GM & Tahap ③ Kasi Keuangan / Dir. Finansial) serta Pemantauan Dashboard Buku Kas Kecil lintas 5 Plant.'}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleGuardedOpenPettyCash();
                                }}
                                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:opacity-95 text-white text-xs font-extrabold shadow-[0_8px_18px_-4px_rgba(37,99,235,0.4)] flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                              >
                                <span>Buka Buku Kas Kecil (Petty Cash)</span>
                                <ArrowUpRight className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                        {/* Menu Tersendiri di dalam IR-LEGAL: "Kontrak saya" (Tampil untuk SEMUA level) */}
                        {activeSub.id === 'IR-LEGAL' && (
                          <div
                            onClick={() => {
                              setLproInitialMenu('Kontrak Saya');
                              onChangeSection('l-pro');
                            }}
                            className="bg-white rounded-3xl p-6 shadow-[0_14px_34px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_18px_40px_-6px_rgba(37,99,235,0.22)] transition-all cursor-pointer group flex flex-col gap-4 border border-slate-200/80 hover:border-[#2563EB]/40"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="space-y-2 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#EFF6FF] text-[#1D4ED8]">
                                    Kontrak saya
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Semua Level
                                  </span>
                                </div>
                                <h3 className="text-lg sm:text-xl font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                                  Kontrak saya
                                </h3>
                                <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
                                  Menu kontrak perjanjian kerja karyawan di dalam fitur IR-Legal untuk seluruh level karyawan.
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLproInitialMenu('Kontrak Saya');
                                  onChangeSection('l-pro');
                                }}
                                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:opacity-95 text-white text-xs font-extrabold shadow-[0_8px_18px_-4px_rgba(37,99,235,0.4)] flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                              >
                                <span>Buka Kontrak saya</span>
                                <ArrowUpRight className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLproInitialMenu('Kontrak Saya');
                                  onChangeSection('l-pro');
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-bold cursor-pointer"
                              >
                                Kontrak saya
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setLproInitialMenu('Riwayat Kontrak');
                                  onChangeSection('l-pro');
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-bold cursor-pointer"
                              >
                                Riwayat Kontrak
                              </button>
                              {hasLProPermission(activeLProRole, 'manajemen_kontrak') && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLproInitialMenu('Manajemen Kontrak');
                                    onChangeSection('l-pro');
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-bold cursor-pointer"
                                >
                                  Inventory (Manajemen Kontrak)
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-white rounded-3xl p-8 text-center shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] space-y-3">
                        <div
                          className={`w-12 h-12 rounded-2xl ${activeSub.arrowCircleBg} flex items-center justify-center mx-auto`}
                        >
                          <Wrench className="w-6 h-6" />
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                          {activeSub.statusText || 'Feature Development in Progress'}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
                          Program layanan digital pada sub-divisi <strong>{activeSub.title}</strong> sedang dalam tahap pengembangan.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* -------------------------------------------------------------------
            VIEW 3: INSURANCE & SERVICE WORKSPACE ('insurance-service')
           ------------------------------------------------------------------- */}
        {activeSection === 'insurance-service' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1D4ED8]">
                  <span>MY IPG → IRGA / IPG ONE → INSURANCE &amp; SERVICE</span>
                  <span>·</span>
                  <span>
                    {insuranceScope === 'MANAGERIAL_AND_EMPLOYEE'
                      ? 'Governance & Employee Workspace'
                      : 'Employee Insurance & Service Workspace'}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
                  INSURANCE &amp; SERVICE — Kepesertaan Asuransi &amp; Layanan Fasilitas
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B]">
                  Layanan kepesertaan asuransi kesehatan, BPJS, dan fasilitas kerja untuk <strong>{userProfile.name}</strong> ({userProfile.department}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangeSection('irga-landing')}
                className="px-4 py-2.5 rounded-2xl bg-[#F4F7FB] hover:bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Menu IRGA</span>
              </button>
            </div>

            {/* Employee Coverage Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              <div className="h-full min-w-0 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-2 box-border">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1D4ED8] block">
                    BPJS Kesehatan Korporat
                  </span>
                  <div className="text-lg font-extrabold text-[#0F172A] line-clamp-1">
                    Aktif · Rawat Inap Kelas 1
                  </div>
                </div>
                <p className="text-xs text-[#64748B] line-clamp-3 [overflow-wrap:anywhere]">
                  Peserta: <strong>{userProfile.name}</strong> ({userProfile.nik}) · Faskes Tingkat 1 Terdaftar Surabaya/Gresik.
                </p>
              </div>

              <div className="h-full min-w-0 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-2 box-border">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0284C7] block">
                    BPJS Ketenagakerjaan (JHT, JKK, JKM, JP)
                  </span>
                  <div className="text-lg font-extrabold text-[#0F172A] line-clamp-1">
                    Aktif · 4 Program Penuh
                  </div>
                </div>
                <p className="text-xs text-[#64748B] line-clamp-3 [overflow-wrap:anywhere]">
                  Unit Kerja: <strong>{userProfile.department}</strong> · PT Indoprima Gemilang.
                </p>
              </div>

              <div className="h-full min-w-0 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-2 box-border">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] block">
                    Asuransi Kesehatan Tambahan &amp; Fasilitas Staf
                  </span>
                  <div className="text-lg font-extrabold text-[#0F172A] line-clamp-1">
                    Inhealth Gold · Level Staff+
                  </div>
                </div>
                <p className="text-xs text-[#64748B] line-clamp-3 [overflow-wrap:anywhere]">
                  Mencakup manfaat rawat jalan eksekutif, kacamata kerja, dan pemeriksaan kesehatan berkala (MCU).
                </p>
              </div>
            </div>

            {insuranceScope === 'MANAGERIAL_AND_EMPLOYEE' && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#BFDBFE] bg-[#EFF6FF] space-y-3 box-border">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                  Ringkasan Manajerial IRGA — Kepatuhan Kepesertaan Asuransi Karyawan
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                  <div className="h-full min-w-0 bg-white p-3.5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
                    <span className="text-xs text-[#64748B] block">Cakupan BPJS Kes &amp; TK Pabrik</span>
                    <span className="text-base font-extrabold text-[#0F172A] tabular-nums mt-1">100% Terdaftar Aktif</span>
                  </div>
                  <div className="h-full min-w-0 bg-white p-3.5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
                    <span className="text-xs text-[#64748B] block">Klaim Fasilitas Bulan Berjalan</span>
                    <span className="text-base font-extrabold text-[#0F172A] tabular-nums mt-1">14 Pengajuan Terverifikasi</span>
                  </div>
                  <div className="h-full min-w-0 bg-white p-3.5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
                    <span className="text-xs text-[#64748B] block">Jadwal MCU Tahunan Plant 1, 2 &amp; 5</span>
                    <span className="text-base font-extrabold text-[#1D4ED8] mt-1">Terjadwal Nov 2026</span>
                  </div>
                </div>
              </div>
            )}

            {/* Employee Facility Service Request / Claim History */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Layanan Fasilitas &amp; Klaim Kesehatan Karyawan ({userProfile.department})
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Catat atau pantau pengajuan layanan fasilitas karyawan.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={facilityClaimNote}
                  onChange={(e) => setFacilityClaimNote(e.target.value)}
                  placeholder="Contoh: Pengajuan penggantian lensa kacamata kerja / surat rujukan RS mitra..."
                  className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F4F7FB] focus:bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!facilityClaimNote.trim()) return;
                    setFacilityClaims((prev) => [
                      {
                        id: `CLM-2026-${100 + prev.length}`,
                        date: `${realtimeClock.wib.dateStr} (${realtimeClock.timeWib})`,
                        type: facilityClaimNote.trim(),
                        status: 'Menunggu Verifikasi IRGA Insurance & Service',
                        note: `Diajukan oleh ${userProfile.name} (${userProfile.department})`,
                      },
                      ...prev,
                    ]);
                    setFacilityClaimNote('');
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white text-xs font-extrabold cursor-pointer shrink-0"
                >
                  Ajukan Layanan
                </button>
              </div>

              <div className="space-y-2">
                {facilityClaims.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-2xl bg-[#F4F7FB] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-[#1D4ED8]">{c.id}</span>
                        <span className="font-bold text-[#0F172A]">{c.type}</span>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Tanggal: {c.date} · {c.note}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-extrabold text-[#1D4ED8] self-start sm:self-auto">
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------------------
            VIEW 4: L-PRO — LICENSING & PERMIT EARLY WARNING / PKWT & PKWTT ('l-pro')
           ------------------------------------------------------------------- */}
        {activeSection === 'l-pro' && (
          !canAccessIrgaSubDivision(currentRole, 'IR-LEGAL') &&
          !hasLProPermission(activeLProRole, 'kontrak_saya') ? (
            <div className="bg-white rounded-3xl p-8 text-center max-w-xl mx-auto my-6 shadow-[0_16px_40px_-10px_rgba(37,99,235,0.15)] space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <span className="text-xs font-extrabold text-[#1D4ED8] uppercase tracking-wider">
                Otorisasi Sub-Divisi Ditolak (RBAC)
              </span>
              <h2 className="text-xl font-extrabold text-[#0F172A]">
                Akses IR-LEGAL (L-PRO) Tidak Diizinkan untuk Role {ROLE_LABELS[currentRole]}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                Sesuai kebijakan RBAC IRGA, pengguna <strong>{ROLE_LABELS[currentRole]}</strong> tidak diberikan akses ke <strong>IR-LEGAL → L-PRO</strong>.
              </p>
              <button
                onClick={() =>
                  authorizedIrga
                    ? onChangeSection('irga-landing')
                    : onChangeSection('my-ipg')
                }
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white text-xs font-extrabold cursor-pointer"
              >
                {authorizedIrga ? 'Kembali ke Sub-Divisi IRGA' : 'Kembali ke Beranda MyIPG'}
              </button>
            </div>
          ) : (
            <LProView
              currentRole={currentRole}
              userProfile={userProfile}
              initialMenu={lproInitialMenu}
              onBackToIrga={() => {
                session.setIsFocusMode(false);
                if (authorizedIrga) {
                  onChangeSection('irga-landing');
                } else {
                  onChangeSection('my-ipg');
                }
              }}
            />
          )
        )}

        {/* -------------------------------------------------------------------
            VIEW 5: PAYROLL & PERSONEL MANDIRI PEGAWAI ('payroll-personel-saya')
            Tersedia untuk SEMUA role berdasarkan PERMISSIONS global & session.nik
           ------------------------------------------------------------------- */}
        {activeSection === 'payroll-personel-saya' && canAccessPayrollPersonelSaya && (
          <PayrollPersonelSayaView
            embedded
            userProfile={userProfile}
            initialPage={payrollInitialPage}
            onBackToPortal={() => onChangeSection('my-ipg')}
            onOpenKontrakSaya={() => {
              setLproInitialMenu('Kontrak Saya');
              onChangeSection('l-pro');
            }}
          />
        )}
      </main>

      {/* =====================================================================
          PAYSLIP & CUTI SUMMARY MODAL (MY IPG EMPLOYEE SERVICE)
         ===================================================================== */}
      {showPayslipModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-extrabold text-[#1D4ED8] block">
                  MyIPG Employee Service
                </span>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Ringkasan E-Payslip &amp; Hak Cuti
                </h3>
              </div>
              <button
                onClick={() => setShowPayslipModal(false)}
                className="w-8 h-8 rounded-full bg-[#F4F7FB] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-[#64748B]">Nama Karyawan</span>
                <span className="font-bold text-[#0F172A]">{userProfile.name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-[#64748B]">NIK / Role</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {userProfile.nik} · {ROLE_LABELS[currentRole]}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-[#64748B]">Kehadiran Bulan Ini</span>
                <span className="font-bold text-[#1D4ED8] tabular-nums">21 / 21 Hari Kerja</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-[#64748B]">Sisa Saldo Cuti</span>
                <span className="font-bold text-[#0284C7] tabular-nums">10 Hari Tersedia</span>
              </div>
              <div className="flex justify-between py-2 bg-[#EFF6FF] px-3.5 rounded-2xl">
                <span className="font-bold text-[#0F172A]">Status E-Payslip Oktober 2026</span>
                <span className="font-extrabold text-[#1D4ED8]">Terverifikasi</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => {
                  setShowPayslipModal(false);
                  setPayrollInitialPage('slip-gaji-saya');
                  onChangeSection('payroll-personel-saya');
                }}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white text-xs font-extrabold shadow-[0_8px_20px_-4px_rgba(37,99,235,0.4)] cursor-pointer"
              >
                Buka Modul Payroll &amp; Personel
              </button>
              <button
                onClick={() => setShowPayslipModal(false)}
                className="px-4 py-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PENCARIAN GLOBAL (Ctrl+K) DI PORTAL MY IPG
          Menu "Payroll & Personel" muncul untuk SEMUA role; data slip gaji TIDAK PERNAH muncul di hasil pencarian.
         ===================================================================== */}
      {isPortalGlobalSearchOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-5 space-y-3 border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F172A]">
                <Search className="w-4 h-4 text-[#1D4ED8]" />
                <span>Pencarian Global MY IPG (Ctrl+K)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsPortalGlobalSearchOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              autoFocus
              value={portalSearchQuery}
              onChange={(e) => setPortalSearchQuery(e.target.value)}
              placeholder="Cari menu Payroll & Personel, Slip Gaji Saya, Data Personel Saya..."
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-[#F4F7FB] focus:bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 space-y-1">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Menu Layanan Mandiri — PAYROLL &amp; PERSONEL
              </div>
              {permittedPayrollMenus
                .filter((item) => {
                  const q = portalSearchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.label.toLowerCase().includes(q) ||
                    item.group.toLowerCase().includes(q) ||
                    'payroll & personel saya'.includes(q)
                  );
                })
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPayrollInitialPage(item.id);
                      onChangeSection('payroll-personel-saya');
                      setIsPortalGlobalSearchOpen(false);
                    }}
                    className="w-full text-left py-2.5 px-3 hover:bg-[#EFF6FF] rounded-2xl flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Wallet className="w-4 h-4 text-[#1D4ED8]" />
                      <div>
                        <span className="font-extrabold text-[#0F172A]">
                          Payroll &amp; Personel — {item.label}
                        </span>
                        <div className="text-[10px] text-[#64748B]">
                          Grup: {item.group} · Sesi NIK {userProfile.nik}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-bold">
                      Buka
                    </span>
                  </button>
                ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#64748B]">
              <span>Data nominal &amp; rincian slip gaji tidak pernah muncul di hasil pencarian global.</span>
              <span className="font-mono">Ctrl+K</span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          BOTTOM NAVIGATION DOCK: OFFICIAL MY IPG BAR (BLUE THEME)
          Otomatis disembunyikan dengan animasi slide-down halus saat Mode Fokus L-PRO aktif
         ===================================================================== */}
      <nav
        className={`fixed bottom-0 left-0 right-0 z-40 ios-glass-dock rounded-t-[28px] transition-transform duration-300 ease-in-out ${
          isLProFocusActive
            ? 'translate-y-full pointer-events-none'
            : 'translate-y-0'
        }`}
      >
        <div className="max-w-xl mx-auto px-4 h-16 grid grid-cols-5 items-center relative">
          {/* 1. Beranda */}
          <button
            onClick={() => onChangeSection('my-ipg')}
            className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeSection === 'my-ipg'
                ? 'text-[#1D4ED8]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-bold">Beranda</span>
          </button>

          {/* 2. Menu */}
          {authorizedIrga ? (
            <button
              onClick={handleGuardedOpenIrgaPortal}
              className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                activeSection === 'irga-landing' ||
                activeSection === 'l-pro' ||
                activeSection === 'insurance-service'
                  ? 'text-[#1D4ED8]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
              <span className="text-[11px] font-bold">IRGA / IPG ONE</span>
            </button>
          ) : (
            <button
              onClick={() => setShowPayslipModal(true)}
              className="flex flex-col items-center justify-center gap-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer transition-colors"
            >
              <Calendar className="w-5 h-5" />
              <span className="text-[11px] font-bold">Cuti &amp; Slip</span>
            </button>
          )}

          {/* 3. Center Floating Blue Scan Action */}
          <div className="flex flex-col items-center justify-center relative">
            <button
              onClick={() => {
                if (isPekerjaHL && onEnterICrew) {
                  onEnterICrew();
                } else if (canAccessLProProgram && !canAccessIrgaSubDivision(currentRole, 'GA OPERATIONAL')) {
                  handleGuardedOpenLPro();
                } else if (canUseIMoveEmployeeShortcut) {
                  handleGuardedEmployeeIMoveShortcut();
                } else {
                  setClockedIn(!clockedIn);
                }
              }}
              title="Presensi / Akses Cepat Layanan"
              className="-mt-7 w-14 h-14 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white ring-4 ring-white shadow-[0_8px_22px_rgba(37,99,235,0.45)] flex items-center justify-center hover:-translate-y-0.5 transition-transform cursor-pointer"
            >
              <QrCode className="w-6 h-6" />
            </button>
            <span className="text-[11px] font-bold text-[#1D4ED8] mt-1">
              Scan
            </span>
          </div>

          {/* 4. Pengaturan */}
          <button
            onClick={() =>
              canSwitchDemoRole
                ? setShowRoleDropdown(!showRoleDropdown)
                : setShowPayslipModal(true)
            }
            className="flex flex-col items-center justify-center gap-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer transition-colors"
          >
            <Settings className="w-5 h-5" />
            <span className="text-[11px] font-bold">Pengaturan</span>
          </button>

          {/* 5. Akun */}
          <button
            onClick={() => setShowPayslipModal(true)}
            className="flex flex-col items-center justify-center gap-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer transition-colors"
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] font-bold">Akun</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
