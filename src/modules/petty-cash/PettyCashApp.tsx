import React, { useState, useMemo, useEffect } from 'react';
import {
  PETTY_CASH_THEME,
  COMPANY_METADATA,
} from './themeConfig';
import {
  PlantUnitId,
  PettyCashUser,
  PettyCashRole,
  UserLocationType,
  TransactionType,
  KmSubType,
  JenjangStepConfig,
  PettyCashTransaction,
  PettyCashApprovalRow,
  PettyCashAuditLog,
  PettyCashNotification,
  PLANT_UNITS,
  ROLE_LABELS_PETTY_CASH,
  isHqExecutiveRole,
  isGaPlantRole,
  formatRpPettyCash,
  isoToDdMmYyyy,
  ddMmYyyyToIso,
  compareDdMmYyyy,
} from './types';
import {
  createInitialSeedBundle,
  buildApprovalRowsForTransaction,
  generateAutoNoBukti,
  computeUnitLedgerForDate,
} from './seedData';
import { TransactionAuditHistoryModal } from './TransactionAuditHistoryModal';
import {
  Building2,
  Wallet,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Bell,
  Printer,
  Plus,
  Search,
  RotateCcw,
  ShieldCheck,
  Users,
  Settings,
  Lock,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeft,
  ChevronRight,
  Home,
  Eye,
  Send,
  Edit3,
  FileSpreadsheet,
  History,
  LogOut,
  UserCheck,
  Sparkles,
  CheckSquare,
  Calendar,
  Paperclip,
  Layers,
} from 'lucide-react';

const STORAGE_KEY = 'ipg_petty_cash_state_v1';

interface PersistedPettyCashState {
  users: PettyCashUser[];
  jenjangConfig: JenjangStepConfig[];
  openingBalances02Nov: Record<PlantUnitId, number>;
  transactions: PettyCashTransaction[];
  approvals: PettyCashApprovalRow[];
  closedDatesByUnit: Record<string, { closedAt: string; closedBy: string }>;
  auditLogs: PettyCashAuditLog[];
  notifications: PettyCashNotification[];
  lastActiveSystemDate: string;
}

type ActiveMenuTab =
  | 'DASHBOARD'
  | 'TRANSAKSI'
  | 'PERSETUJUAN'
  | 'MONITORING'
  | 'LAPORAN'
  | 'AUDIT_UJI'
  | 'PENGATURAN';

interface PettyCashAppProps {
  onOpenLegacyPortal?: () => void;
  onExitToGaOperational?: (activeUser: PettyCashUser) => void;
  onExitToMyIpg?: (activeUser: PettyCashUser) => void;
  initialRoleHint?: string;
  initialUsernameHint?: string;
}

export const PettyCashApp: React.FC<PettyCashAppProps> = ({
  onOpenLegacyPortal,
  onExitToGaOperational,
  onExitToMyIpg,
  initialRoleHint,
  initialUsernameHint,
}) => {
  // ===========================================================================
  // 1. PERSISTENT STATE (localStorage)
  // ===========================================================================
  const [appState, setAppState] = useState<PersistedPettyCashState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to seed
    }
    return createInitialSeedBundle();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore storage quota issues
    }
  }, [appState]);

  // ===========================================================================
  // 2. AUTH & SINKRONISASI OTOMATIS DARI SESI LOGIN MY IPG (SATU OTAK)
  // ===========================================================================
  const resolveSsoPettyCashUserId = (
    users: PettyCashUser[],
    roleHint?: string,
    usernameHint?: string
  ): string => {
    const hint = (usernameHint || '').trim().toLowerCase();
    const activeUsers = users.filter((u) => u.aktif);

    // 1. Cek kecocokan langsung username atau nama personel (misal siti.aminah -> Siti Aminah)
    if (hint) {
      const exactUser = activeUsers.find(
        (u) =>
          u.username.toLowerCase() === hint ||
          u.nama.toLowerCase() === hint ||
          hint.includes(u.username.toLowerCase()) ||
          hint.includes(u.nama.toLowerCase())
      );
      if (exactUser) {
        // Pastikan jika masuk sebagai STAF_GA / ADMIN_GA cocok dengan perannya
        if (roleHint === 'STAF_GA' && exactUser.peran === 'STAFF_GA') return exactUser.id;
        if (roleHint === 'ADMIN_GA' && exactUser.peran === 'ADMIN_GA') return exactUser.id;
        if (roleHint !== 'STAF_GA' && roleHint !== 'ADMIN_GA') return exactUser.id;
      }
    }

    // 2. Resolusi spesifik berdasarkan role & petunjuk identitas SSO MY IPG
    if (roleHint === 'STAF_GA') {
      if (hint.includes('eko')) {
        return activeUsers.find((u) => u.id === 'usr-rb-staff')?.id || 'usr-bl-staff';
      }
      if (hint.includes('rudi')) {
        return activeUsers.find((u) => u.id === 'usr-cs-staff')?.id || 'usr-bl-staff';
      }
      if (hint.includes('dewi')) {
        return activeUsers.find((u) => u.id === 'usr-wh-staff')?.id || 'usr-bl-staff';
      }
      if (hint.includes('nanda')) {
        return activeUsers.find((u) => u.id === 'usr-epi-staff')?.id || 'usr-bl-staff';
      }
      // Default Staff GA: Siti Aminah (Plant Brake Lining)
      return activeUsers.find((u) => u.id === 'usr-bl-staff')?.id || 'usr-bl-staff';
    }

    if (roleHint === 'ADMIN_GA') {
      if (hint.includes('agus')) {
        return activeUsers.find((u) => u.id === 'usr-cs-admin')?.id || 'usr-bl-admin';
      }
      if (hint.includes('wahyu')) {
        return activeUsers.find((u) => u.id === 'usr-wh-admin')?.id || 'usr-bl-admin';
      }
      if (hint.includes('lina')) {
        return activeUsers.find((u) => u.id === 'usr-rb-admin')?.id || 'usr-bl-admin';
      }
      if (hint.includes('bayu')) {
        return activeUsers.find((u) => u.id === 'usr-epi-admin')?.id || 'usr-bl-admin';
      }
      return activeUsers.find((u) => u.id === 'usr-bl-admin')?.id || 'usr-bl-admin';
    }

    if (hint.includes('gm') || hint.includes('suryo') || hint.includes('ratna') || hint.includes('0015')) {
      return activeUsers.find((u) => u.peran === 'GM')?.id || 'usr-hq-gm';
    }
    if (
      hint.includes('dir') ||
      hint.includes('top') ||
      hint.includes('bambang') ||
      hint.includes('anton') ||
      hint.includes('finance') ||
      hint.includes('0005') ||
      hint.includes('0002')
    ) {
      return activeUsers.find((u) => u.peran === 'DIR_FINANCE')?.id || 'usr-hq-dir';
    }
    if (hint.includes('kasi') || hint.includes('yusuf') || hint.includes('keu') || hint.includes('0312')) {
      return activeUsers.find((u) => u.peran === 'KASI_KEU')?.id || 'usr-hq-kasi';
    }
    if (hint.includes('asman') || hint.includes('0214') || (roleHint === 'MANAJERIAL_IRGA_UP' && hint.includes('hendra'))) {
      return activeUsers.find((u) => u.peran === 'AM')?.id || 'usr-hq-am';
    }
    if (hint.includes('manager') || hint.includes('hendro') || hint.includes('0108')) {
      return activeUsers.find((u) => u.peran === 'M')?.id || 'usr-hq-m';
    }
    if (roleHint === 'TOP_MANAGEMENT') {
      return activeUsers.find((u) => u.peran === 'DIR_FINANCE')?.id || 'usr-hq-dir';
    }
    if (roleHint === 'MANAJERIAL_IRGA_UP') {
      return activeUsers.find((u) => u.peran === 'M')?.id || 'usr-hq-m';
    }

    return 'usr-bl-admin';
  };

  const isSsoSessionLocked = Boolean(initialRoleHint);
  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    resolveSsoPettyCashUserId(appState.users, initialRoleHint, initialUsernameHint)
  );
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginUsername, setLoginUsername] = useState<string>('siti.aminah');
  const [loginPassword, setLoginPassword] = useState<string>('demo123');
  const [loginError, setLoginError] = useState<string | null>(null);

  const currentUser = useMemo<PettyCashUser>(() => {
    return (
      appState.users.find((u) => u.id === currentUserId && u.aktif) ||
      appState.users[1] ||
      appState.users[0]
    );
  }, [appState.users, currentUserId]);

  // Tanggal aktif sistem (Default: 02/11/2026 sesuai Bagian 9)
  const [activeDate, setActiveDate] = useState<string>('02/11/2026');

  // Filter Unit Aktif (Untuk GA Plant dikunci ke unitnya; untuk HQ / Admin Sistem bisa pilih Semua atau per Plant)
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<PlantUnitId | 'ALL'>('BRAKE_LINING');

  useEffect(() => {
    if (isGaPlantRole(currentUser.peran) && currentUser.unit && currentUser.unit !== 'ALL_PLANTS') {
      setSelectedUnitFilter(currentUser.unit);
    } else if (isHqExecutiveRole(currentUser.peran)) {
      setSelectedUnitFilter('ALL');
    }
  }, [currentUser]);

  // Sinkronisasi peran awal & penguncian identitas jika masuk dari Portal MY IPG
  useEffect(() => {
    if (!initialRoleHint && !initialUsernameHint) return;
    const resolvedId = resolveSsoPettyCashUserId(
      appState.users,
      initialRoleHint,
      initialUsernameHint
    );
    if (resolvedId && resolvedId !== currentUserId) {
      setCurrentUserId(resolvedId);
    }
  }, [initialRoleHint, initialUsernameHint, appState.users]);

  const handleExitToGaOperational = () => {
    if (onExitToGaOperational) {
      onExitToGaOperational(currentUser);
      return;
    }
    if (onOpenLegacyPortal) {
      onOpenLegacyPortal();
    }
  };

  const handleExitToMyIpg = () => {
    if (onExitToMyIpg) {
      onExitToMyIpg(currentUser);
      return;
    }
    if (onOpenLegacyPortal) {
      onOpenLegacyPortal();
    }
  };

  // ===========================================================================
  // 3. NAVIGATION & UI FEEDBACK STATE
  // ===========================================================================
  const [activeTab, setActiveTab] = useState<ActiveMenuTab>('DASHBOARD');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [detailTxId, setDetailTxId] = useState<string | null>(null);
  const [auditHistoryTxId, setAuditHistoryTxId] = useState<string | null>(null);

  // Reject Modal State
  const [rejectModalTx, setRejectModalTx] = useState<PettyCashTransaction | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>('');

  // Approval Note Input & Auto-Frozen Decision Timestamps per Transaction
  const [approveNoteInput, setApproveNoteInput] = useState<Record<string, string>>({});
  const [approvalFrozenTimes, setApprovalFrozenTimes] = useState<Record<string, string>>({});
  const [rejectFrozenTime, setRejectFrozenTime] = useState<string | null>(null);

  // ===========================================================================
  // 3B. WAKTU REALTIME AUTO-DETECT & FREEZE (Proporsional & Aktual)
  // ===========================================================================
  const formatCurrentHmsWib = (): string => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss} WIB`;
  };

  const [liveClockWib, setLiveClockWib] = useState<string>(() => formatCurrentHmsWib());
  // Waktu form transaksi: null = masih berdetak live, string = sudah terdeteksi otomatis & ter-freeze
  const [formFrozenTimeWib, setFormFrozenTimeWib] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveClockWib(formatCurrentHmsWib());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fungsi Auto-Detect & Freeze saat pembuat mulai mengisi form transaksi
  const ensureFormTimestampFrozen = (): string => {
    if (formFrozenTimeWib) return formFrozenTimeWib;
    const captured = formatCurrentHmsWib();
    setFormFrozenTimeWib(captured);
    return captured;
  };

  // Fungsi Auto-Detect & Freeze saat pejabat HQ mengetik catatan atau mengambil keputusan
  const ensureApprovalTimestampFrozen = (txId: string): string => {
    if (approvalFrozenTimes[txId]) return approvalFrozenTimes[txId];
    const captured = formatCurrentHmsWib();
    setApprovalFrozenTimes((prev) => ({ ...prev, [txId]: captured }));
    return captured;
  };

  // ===========================================================================
  // 4. FORM TRANSAKSI STATE (Hanya untuk GA Plant)
  // ===========================================================================
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [formJenis, setFormJenis] = useState<TransactionType>('KK');
  const [formKmSubType, setFormKmSubType] = useState<KmSubType>('PENGISIAN_KAS');
  const [formRefKasbonId, setFormRefKasbonId] = useState<string>('');
  const [formNoBukti, setFormNoBukti] = useState<string>('');
  const [formTanggal, setFormTanggal] = useState<string>('02/11/2026');
  const [formKeterangan, setFormKeterangan] = useState<string>('');
  const [formNominal, setFormNominal] = useState<string>('');
  const [formPeminjam, setFormPeminjam] = useState<string>('');
  const [formTujuanKasbon, setFormTujuanKasbon] = useState<string>('');
  const [formRincianUang, setFormRincianUang] = useState<string>('');
  const [formRincianBon, setFormRincianBon] = useState<string>('');
  const [formLampiranNama, setFormLampiranNama] = useState<string | null>(null);
  const [formLampiranSize, setFormLampiranSize] = useState<number | null>(null);
  const [formLampiranUrl, setFormLampiranUrl] = useState<string | null>(null);

  // ===========================================================================
  // 5. FILTER TABEL & MONITORING & LAPORAN
  // ===========================================================================
  const [txSearch, setTxSearch] = useState<string>('');
  const [txDateFilter, setTxDateFilter] = useState<string>('');
  const [txStatusFilter, setTxStatusFilter] = useState<string>('ALL');

  const [monPlantFilter, setMonPlantFilter] = useState<PlantUnitId | 'ALL'>('ALL');
  const [monStatusFilter, setMonStatusFilter] = useState<string>('ALL');
  const [monPejabatFilter, setMonPejabatFilter] = useState<string>('ALL');
  const [monDateFilter, setMonDateFilter] = useState<string>('');
  const [monSearch, setMonSearch] = useState<string>('');

  const [reportUnit, setReportUnit] = useState<PlantUnitId>('BRAKE_LINING');
  const [reportDate, setReportDate] = useState<string>('02/11/2026');
  const [reportSearch, setReportSearch] = useState<string>('');
  const [reportSubTab, setReportSubTab] = useState<'TABEL_1' | 'TABEL_2' | 'CETAK_A4'>('TABEL_1');

  // Search Audit & Tabel Audit States
  const [auditSearch, setAuditSearch] = useState<string>('');
  const [auditUnitFilter, setAuditUnitFilter] = useState<PlantUnitId | 'ALL' | 'HQ'>('ALL');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('ALL');
  const [auditTableMode, setAuditTableMode] = useState<'LOG_AUDIT' | 'TABEL_AUDIT_TRANSAKSI'>('LOG_AUDIT');

  useEffect(() => {
    if (isGaPlantRole(currentUser.peran) && currentUser.unit && currentUser.unit !== 'ALL_PLANTS') {
      setReportUnit(currentUser.unit);
      setMonPlantFilter(currentUser.unit);
      setAuditUnitFilter(currentUser.unit);
    } else {
      setAuditUnitFilter('ALL');
    }
  }, [currentUser]);

  // ===========================================================================
  // 6. PENGATURAN (ADMIN SISTEM) STATE
  // ===========================================================================
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserUsername, setNewUserUsername] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<PettyCashRole>('STAFF_GA');
  const [newUserLocation, setNewUserLocation] = useState<UserLocationType>('Plant');
  const [newUserUnit, setNewUserUnit] = useState<PlantUnitId>('BRAKE_LINING');

  const showToastMsg = (type: 'success' | 'error' | 'warning', text: string) => {
    setToast({ type, text });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Auto-update nomor bukti saat GA berganti jenis/tanggal (jika bukan mode edit)
  useEffect(() => {
    if (!editingTxId && isGaPlantRole(currentUser.peran) && currentUser.unit && currentUser.unit !== 'ALL_PLANTS') {
      const nextCode = generateAutoNoBukti(
        appState.transactions,
        currentUser.unit,
        formJenis,
        formTanggal || activeDate
      );
      setFormNoBukti(nextCode);
    }
  }, [formJenis, formTanggal, activeDate, editingTxId, currentUser, appState.transactions]);

  // ===========================================================================
  // HELPER INTEGRITAS TANGGAL: COMPARE DATES & VALIDATE DATE INTEGRITY
  // ===========================================================================
  const compareDates = (dateA: string, dateB: string): number => {
    return compareDdMmYyyy(dateA, dateB);
  };

  const isFutureDatedTransaction = (
    txDateDdMmYyyy: string,
    referenceDateDdMmYyyy: string = activeDate
  ): boolean => {
    if (!txDateDdMmYyyy || !referenceDateDdMmYyyy) return false;
    return compareDates(txDateDdMmYyyy, referenceDateDdMmYyyy) > 0;
  };

  const validateDateIntegrity = (
    candidateDateDdMmYyyy?: string,
    referenceDateDdMmYyyy: string = activeDate,
    options?: {
      unitFilter?: PlantUnitId;
      checkExistingTransactions?: boolean;
      silent?: boolean;
    }
  ): {
    valid: boolean;
    reason?: string;
    offendingTransactions: PettyCashTransaction[];
  } => {
    const targetRefDate = (referenceDateDdMmYyyy || activeDate).trim();

    // 1. Cek tanggal transaksi kandidat yang sedang diinput/diajukan
    if (candidateDateDdMmYyyy && isFutureDatedTransaction(candidateDateDdMmYyyy.trim(), targetRefDate)) {
      const reason = `Ditolak Sistem (Integritas Tanggal): Tanggal transaksi (${candidateDateDdMmYyyy.trim()}) lebih baru dari tanggal aktif sistem (${targetRefDate}). Pengajuan diblokir.`;
      if (!options?.silent) {
        showToastMsg('error', reason);
      }
      return {
        valid: false,
        reason,
        offendingTransactions: [],
      };
    }

    // 2. Cek apakah terdapat transaksi di daftar transaksi yang memiliki tanggal > activeDate
    if (options?.checkExistingTransactions) {
      const offendingTransactions = appState.transactions.filter((t) => {
        if (options.unitFilter && t.unit !== options.unitFilter) return false;
        return isFutureDatedTransaction(t.tanggal_transaksi, targetRefDate);
      });

      if (offendingTransactions.length > 0) {
        const sample = offendingTransactions[0];
        const reason = `Ditolak Sistem (Integritas Tanggal): Ditemukan ${offendingTransactions.length} transaksi bertanggal masa depan (contoh: ${sample.no_bukti} pada ${sample.tanggal_transaksi}) yang melampaui tanggal aktif sistem (${targetRefDate}).`;
        if (!options?.silent) {
          showToastMsg('error', reason);
        }
        return {
          valid: false,
          reason,
          offendingTransactions,
        };
      }
    }

    return {
      valid: true,
      offendingTransactions: [],
    };
  };

  // ===========================================================================
  // 7. ATURAN BISNIS #10: TUTUP BUKU HARIAN OTOMATIS SAAT GANTI TANGGAL
  // ===========================================================================
  const handleSystemDateChange = (nextDateDdMmYyyy: string) => {
    const prevDate = activeDate;
    setActiveDate(nextDateDdMmYyyy);
    setReportDate(nextDateDdMmYyyy);
    setFormTanggal(nextDateDdMmYyyy);

    if (compareDates(nextDateDdMmYyyy, prevDate) > 0) {
      const nextClosed = { ...appState.closedDatesByUnit };
      let closedAny = false;
      for (const u of PLANT_UNITS) {
        const key = `${u.id}_${prevDate}`;
        if (!nextClosed[key]) {
          nextClosed[key] = {
            closedAt: `${nextDateDdMmYyyy} 00:01 WIB`,
            closedBy: 'Otomatis Sistem (Ganti Tanggal)',
          };
          closedAny = true;
        }
      }
      if (closedAny) {
        setAppState((prev) => ({
          ...prev,
          closedDatesByUnit: nextClosed,
          lastActiveSystemDate: nextDateDdMmYyyy,
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              waktu: `${nextDateDdMmYyyy} 00:01`,
              pelaku_nama: 'Sistem Otomatis',
              pelaku_peran: 'Sistem Kas Kecil',
              unit: 'SISTEM',
              no_bukti: '-',
              aksi: `Tutup Buku Harian Otomatis (${prevDate})`,
              status_asal: 'Terbuka',
              status_tujuan: 'Terkunci',
              keterangan: `Tutup buku harian otomatis seluruh 5 plant saat pergantian tanggal ke ${nextDateDdMmYyyy}. Saldo akhir ${prevDate} otomatis menjadi Saldo Awal ${nextDateDdMmYyyy}.`,
            },
            ...prev.auditLogs,
          ],
        }));
        showToastMsg(
          'success',
          `Pergantian tanggal ke ${nextDateDdMmYyyy}: Pembukuan tanggal ${prevDate} ditutup otomatis & Saldo Awal hari ini diperbarui dari Saldo Akhir kemarin.`
        );
      }
    }
  };

  // ===========================================================================
  // 8. HELPER: KONFIGURASI JENJANG AKTIF & NAMA STATUS "Menunggu X"
  // ===========================================================================
  const activeJenjangSteps = useMemo(() => {
    return [...appState.jenjangConfig]
      .filter((s) => s.aktif)
      .sort((a, b) => a.urutan - b.urutan);
  }, [appState.jenjangConfig]);

  const getWaitingStatusNameForStep = (step: JenjangStepConfig): string => {
    return `Menunggu ${step.jabatanLabel}`;
  };

  // ===========================================================================
  // 9. PERHITUNGAN SALDO PER UNIT (Semua 5 Plant)
  // ===========================================================================
  const ledgersByUnit = useMemo(() => {
    const map = {} as Record<PlantUnitId, ReturnType<typeof computeUnitLedgerForDate>>;
    for (const u of PLANT_UNITS) {
      map[u.id] = computeUnitLedgerForDate({
        unit: u.id,
        tanggal: activeDate,
        openingBalances02Nov: appState.openingBalances02Nov,
        transactions: appState.transactions,
        approvals: appState.approvals,
        closedDatesByUnit: appState.closedDatesByUnit,
      });
    }
    return map;
  }, [
    activeDate,
    appState.openingBalances02Nov,
    appState.transactions,
    appState.approvals,
    appState.closedDatesByUnit,
  ]);

  const reportLedger = useMemo(() => {
    return computeUnitLedgerForDate({
      unit: reportUnit,
      tanggal: reportDate,
      openingBalances02Nov: appState.openingBalances02Nov,
      transactions: appState.transactions,
      approvals: appState.approvals,
      closedDatesByUnit: appState.closedDatesByUnit,
    });
  }, [
    reportUnit,
    reportDate,
    appState.openingBalances02Nov,
    appState.transactions,
    appState.approvals,
    appState.closedDatesByUnit,
  ]);

  // ===========================================================================
  // 10. HAK AKSES DATA (RBAC ENFORCEMENT DI LOGIKA DATA)
  // ===========================================================================
  const visibleTransactions = useMemo(() => {
    // GA Plant HANYA melihat plant penugasannya
    if (isGaPlantRole(currentUser.peran)) {
      return appState.transactions.filter((t) => t.unit === currentUser.unit);
    }
    // Pejabat HQ & Admin Sistem melihat lintas 5 plant (dengan filter plant)
    if (selectedUnitFilter !== 'ALL') {
      return appState.transactions.filter((t) => t.unit === selectedUnitFilter);
    }
    return appState.transactions;
  }, [appState.transactions, currentUser, selectedUnitFilter]);

  // Notifikasi untuk pengguna yang sedang login
  const userNotifications = useMemo(() => {
    return appState.notifications.filter((n) => {
      if (isGaPlantRole(currentUser.peran)) {
        return n.target_unit === currentUser.unit;
      }
      if (isHqExecutiveRole(currentUser.peran)) {
        return n.target_peran === currentUser.peran;
      }
      return true;
    });
  }, [appState.notifications, currentUser]);

  const unreadNotifCount = useMemo(
    () => userNotifications.filter((n) => !n.sudah_dibaca).length,
    [userNotifications]
  );

  // ===========================================================================
  // 11. AKSI FORM TRANSAKSI ("Isi Contoh", Simpan Draft, Catat KM, Ajukan TTD ①)
  // ===========================================================================
  const handleFillExample = (targetJenis?: TransactionType) => {
    const jenisToFill = targetJenis || formJenis;
    if (!isGaPlantRole(currentUser.peran) || !currentUser.unit || currentUser.unit === 'ALL_PLANTS') {
      showToastMsg('error', 'Akses Ditolak: Hanya GA Operational di Plant yang boleh mengisi form transaksi.');
      return;
    }

    const nextNo = generateAutoNoBukti(appState.transactions, currentUser.unit, jenisToFill, activeDate);
    setEditingTxId(null);
    setFormJenis(jenisToFill);
    setFormTanggal(activeDate);
    setFormNoBukti(nextNo);

    if (jenisToFill === 'KM') {
      // Bagian 10: KM: Pengisian kas kecil dari bank, Rp 2.000.000
      setFormKmSubType('PENGISIAN_KAS');
      setFormRefKasbonId('');
      setFormKeterangan('Pengisian kas kecil dari bank');
      setFormNominal('2000000');
      setFormLampiranNama('bukti-transfer-bank.jpg');
      setFormLampiranSize(184320);
      setFormLampiranUrl(null);
    } else if (jenisToFill === 'KK') {
      // Bagian 10: KK: Pembelian ATK Kantor, Rp 350.000, lampiran dummy nota.jpg
      setFormKeterangan('Pembelian ATK Kantor');
      setFormNominal('350000');
      setFormLampiranNama('nota.jpg');
      setFormLampiranSize(245000);
      setFormLampiranUrl(null);
    } else {
      // Bagian 10: KB: Kasbon perjalanan dinas, peminjam Siti Aminah, Uang Rp 1.000.000 + Bon Rp 200.000
      setFormPeminjam('Siti Aminah');
      setFormTujuanKasbon('Kasbon perjalanan dinas');
      setFormRincianUang('1000000');
      setFormRincianBon('200000');
      setFormKeterangan('Kasbon perjalanan dinas');
      setFormNominal('1200000');
      setFormLampiranNama('surat-tugas-dinas.pdf');
      setFormLampiranSize(290000);
      setFormLampiranUrl(null);
    }

    const frozenAt = formatCurrentHmsWib();
    setFormFrozenTimeWib(frozenAt);

    showToastMsg(
      'success',
      `Data contoh ${jenisToFill} berhasil diisi. Waktu pembuatan otomatis terdeteksi & ter-freeze pada ${activeDate} ${frozenAt}.`
    );
  };

  const resetTransactionForm = () => {
    setEditingTxId(null);
    setFormFrozenTimeWib(null);
    setFormKeterangan('');
    setFormNominal('');
    setFormPeminjam('');
    setFormTujuanKasbon('');
    setFormRincianUang('');
    setFormRincianBon('');
    setFormLampiranNama(null);
    setFormLampiranSize(null);
    setFormLampiranUrl(null);
    setFormRefKasbonId('');
    if (isGaPlantRole(currentUser.peran) && currentUser.unit && currentUser.unit !== 'ALL_PLANTS') {
      setFormNoBukti(generateAutoNoBukti(appState.transactions, currentUser.unit, formJenis, activeDate));
    }
  };

  const handleFileAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const maxBytes = 2 * 1024 * 1024; // Maks 2 MB (Bagian 4)
    if (file.size > maxBytes) {
      showToastMsg('error', 'Ukuran file lampiran melebihi batas maksimal 2 MB.');
      e.target.value = '';
      return;
    }
    ensureFormTimestampFrozen();
    setFormLampiranNama(file.name);
    setFormLampiranSize(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormLampiranUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Simpan Transaksi (Draft / Catat KM / Ajukan Langsung oleh Admin GA)
  const handleSaveOrSubmitTransaction = (mode: 'SAVE_DRAFT_OR_KM' | 'SUBMIT_FOR_APPROVAL') => {
    // 1. Validasi Peran & Lokasi (Bagian 2: Hanya GA Operational Plant yang boleh input)
    if (!isGaPlantRole(currentUser.peran) || currentUser.lokasi !== 'Plant' || !currentUser.unit || currentUser.unit === 'ALL_PLANTS') {
      showToastMsg('error', 'Pelanggaran Hak Akses: Hanya Admin GA atau Staff GA di Plant yang boleh menginput transaksi.');
      return;
    }

    if (mode === 'SUBMIT_FOR_APPROVAL' && currentUser.peran !== 'ADMIN_GA') {
      showToastMsg('error', 'Pelanggaran Hak Akses: Staff GA tidak memiliki wewenang mengajukan persetujuan (TTD ①). Simpan sebagai Draft terlebih dahulu.');
      return;
    }

    const unit = currentUser.unit;
    const tanggalTx = formTanggal.trim() || activeDate;

    // Validasi Integritas Tanggal (validateDateIntegrity): Blokir jika tanggal transaksi > activeDate
    const dateIntegrity = validateDateIntegrity(tanggalTx, activeDate);
    if (!dateIntegrity.valid) {
      return;
    }

    // Cek apakah tanggal sudah ditutup pembukuannya (Aturan #10)
    const closeKey = `${unit}_${tanggalTx}`;
    if (appState.closedDatesByUnit[closeKey]) {
      showToastMsg('error', `Pembukuan unit ${unit} pada tanggal ${tanggalTx} sudah ditutup/terkunci.`);
      return;
    }

    // Validasi No Bukti Unik (Aturan #9)
    const cleanNoBukti = formNoBukti.trim();
    if (!cleanNoBukti) {
      showToastMsg('error', 'Nomor bukti wajib diisi.');
      return;
    }
    const yearTx = tanggalTx.split('/')[2] || '2026';
    const isDuplicateNo = appState.transactions.some(
      (t) =>
        t.id !== editingTxId &&
        t.unit === unit &&
        t.jenis === formJenis &&
        (t.tanggal_transaksi.split('/')[2] || '2026') === yearTx &&
        t.no_bukti.trim().toLowerCase() === cleanNoBukti.toLowerCase()
    );
    if (isDuplicateNo) {
      showToastMsg('error', `Ditolak Sistem: Nomor bukti "${cleanNoBukti}" sudah digunakan pada unit ini di tahun ${yearTx}.`);
      return;
    }

    // Hitung nominal (untuk KB: nominal = Uang + Bon)
    let computedNominal = Number(formNominal.replace(/[^0-9]/g, '')) || 0;
    let uangVal = 0;
    let bonVal = 0;
    if (formJenis === 'KB') {
      uangVal = Number(formRincianUang.replace(/[^0-9]/g, '')) || 0;
      bonVal = Number(formRincianBon.replace(/[^0-9]/g, '')) || 0;
      computedNominal = uangVal + bonVal;
      if (!formPeminjam.trim() || !formTujuanKasbon.trim()) {
        showToastMsg('error', 'Untuk Kasbon (KB), field Peminjam dan Tujuan Kasbon wajib diisi.');
        return;
      }
    }

    if (computedNominal <= 0) {
      showToastMsg('error', 'Nominal transaksi wajib lebih besar dari Rp 0.');
      return;
    }

    const finalKeterangan =
      formJenis === 'KB'
        ? `${formTujuanKasbon.trim()} (Peminjam: ${formPeminjam.trim()} — Uang ${formatRpPettyCash(uangVal)} + Bon ${formatRpPettyCash(bonVal)})`
        : formKeterangan.trim();

    if (!finalKeterangan) {
      showToastMsg('error', 'Keterangan transaksi wajib diisi.');
      return;
    }

    // Jika KM bertipe Pelunasan Kasbon, validasi KB asal
    let refKb: PettyCashTransaction | undefined;
    if (formJenis === 'KM' && formKmSubType === 'PELUNASAN_KASBON') {
      refKb = appState.transactions.find(
        (t) => t.id === formRefKasbonId && t.unit === unit && t.jenis === 'KB' && !t.kasbon_lunas
      );
      if (!refKb) {
        showToastMsg('error', 'Pilih referensi Kasbon (KB) asal yang belum lunas untuk Pelunasan Kasbon.');
        return;
      }
    }

    const lockedClockWib = formFrozenTimeWib || formatCurrentHmsWib();
    const nowTimeStr = `${activeDate} ${lockedClockWib}`;

    // Tentukan status baru
    let nextStatus = 'Draft';
    let tanggalPengajuanAdmin: string | null = null;
    if (formJenis === 'KM') {
      nextStatus = 'Dicatat';
      tanggalPengajuanAdmin = tanggalTx;
    } else if (mode === 'SUBMIT_FOR_APPROVAL') {
      const firstStep = activeJenjangSteps[0];
      nextStatus = firstStep ? getWaitingStatusNameForStep(firstStep) : 'Disetujui';
      tanggalPengajuanAdmin = activeDate;
    }

    // Jika sedang mengedit transaksi (Draft atau Revisi Ditolak)
    if (editingTxId) {
      const existing = appState.transactions.find((t) => t.id === editingTxId);
      if (!existing) return;

      // Aturan #8: Dana Dikeluarkan terkunci (tanpa edit/hapus)
      if (existing.status === 'Dana Dikeluarkan') {
        showToastMsg('error', 'Ditolak Sistem: Transaksi berstatus Dana Dikeluarkan telah terkunci dan tidak dapat diedit.');
        return;
      }

      // Hanya Admin GA yang boleh merevisi transaksi Ditolak
      if (existing.status === 'Ditolak' && currentUser.peran !== 'ADMIN_GA') {
        showToastMsg('error', 'Pelanggaran Hak Akses: Hanya Admin GA yang berhak merevisi dan mengajukan ulang transaksi Ditolak.');
        return;
      }

      const updatedTx: PettyCashTransaction = {
        ...existing,
        no_bukti: cleanNoBukti,
        tanggal_transaksi: tanggalTx,
        keterangan: finalKeterangan,
        nominal: computedNominal,
        lampiran_nama: formLampiranNama,
        lampiran_size_bytes: formLampiranSize,
        lampiran_data_url: formLampiranUrl,
        status: nextStatus,
        alasan_tolak: mode === 'SUBMIT_FOR_APPROVAL' ? null : existing.alasan_tolak,
        ditolak_oleh: mode === 'SUBMIT_FOR_APPROVAL' ? null : existing.ditolak_oleh,
        peminjam: formJenis === 'KB' ? formPeminjam.trim() : undefined,
        tujuan_kasbon: formJenis === 'KB' ? formTujuanKasbon.trim() : undefined,
        rincian_uang: formJenis === 'KB' ? uangVal : undefined,
        rincian_bon: formJenis === 'KB' ? bonVal : undefined,
        tanggal_pengajuan_admin:
          mode === 'SUBMIT_FOR_APPROVAL' ? activeDate : existing.tanggal_pengajuan_admin,
      };

      // Aturan Bisnis #3: Revisi dan ajukan ulang = semua persetujuan direset, jenjang diulang dari AM
      const resetApprovals = buildApprovalRowsForTransaction(existing.id, appState.jenjangConfig);

      setAppState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === existing.id ? updatedTx : t)),
        approvals: [
          ...prev.approvals.filter((a) => a.transaksi_id !== existing.id),
          ...resetApprovals,
        ],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            waktu: nowTimeStr,
            pelaku_nama: currentUser.nama,
            pelaku_peran: `${ROLE_LABELS_PETTY_CASH[currentUser.peran]} (${unit})`,
            unit,
            no_bukti: cleanNoBukti,
            aksi:
              existing.status === 'Ditolak'
                ? 'Revisi & Ajukan Ulang (Reset Persetujuan)'
                : mode === 'SUBMIT_FOR_APPROVAL'
                ? 'Ajukan Persetujuan (TTD ①)'
                : 'Perbarui Draft',
            status_asal: existing.status,
            status_tujuan: nextStatus,
            keterangan: `[Waktu Freeze: ${nowTimeStr}] Memperbarui ${cleanNoBukti} (${formatRpPettyCash(computedNominal)}). Seluruh jenjang persetujuan direset mulai dari tahap pertama.`,
          },
          ...prev.auditLogs,
        ],
        notifications:
          mode === 'SUBMIT_FOR_APPROVAL' && activeJenjangSteps[0]
            ? [
                {
                  id: `notif-${Date.now()}`,
                  waktu: nowTimeStr,
                  target_peran: activeJenjangSteps[0].jabatanKode,
                  judul: `Giliran Persetujuan ${activeJenjangSteps[0].jabatanLabel}: ${cleanNoBukti} (${unit})`,
                  pesan: `${cleanNoBukti} - ${finalKeterangan} (${formatRpPettyCash(computedNominal)}) telah diajukan oleh Admin GA (${nowTimeStr}) dan menunggu pemeriksaan.`,
                  no_bukti: cleanNoBukti,
                  sudah_dibaca: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      }));

      showToastMsg(
        'success',
        existing.status === 'Ditolak'
          ? `Transaksi ${cleanNoBukti} berhasil direvisi & diajukan ulang (Waktu Ter-Freeze: ${nowTimeStr}). Seluruh persetujuan direset mulai dari ${activeJenjangSteps[0]?.jabatanLabel || 'AM'}.`
          : `Transaksi ${cleanNoBukti} berhasil diperbarui (${nextStatus} · Waktu Ter-Freeze: ${nowTimeStr}).`
      );
      resetTransactionForm();
      return;
    }

    // Transaksi Baru
    const newTxId = `tx-${unit.toLowerCase()}-${Date.now()}`;
    const newTx: PettyCashTransaction = {
      id: newTxId,
      unit,
      jenis: formJenis,
      km_sub_type: formJenis === 'KM' ? formKmSubType : undefined,
      no_bukti: cleanNoBukti,
      tanggal_transaksi: tanggalTx,
      waktu_dibuat: nowTimeStr,
      keterangan: finalKeterangan,
      nominal: computedNominal,
      dibuat_oleh_id: currentUser.id,
      dibuat_oleh_nama: currentUser.nama,
      dibuat_oleh_peran: currentUser.peran,
      lampiran_nama: formLampiranNama,
      lampiran_size_bytes: formLampiranSize,
      lampiran_data_url: formLampiranUrl,
      status: nextStatus,
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: formJenis === 'KM' ? tanggalTx : null,
      peminjam: formJenis === 'KB' ? formPeminjam.trim() : undefined,
      tujuan_kasbon: formJenis === 'KB' ? formTujuanKasbon.trim() : undefined,
      rincian_uang: formJenis === 'KB' ? uangVal : undefined,
      rincian_bon: formJenis === 'KB' ? bonVal : undefined,
      kasbon_lunas: formJenis === 'KB' ? false : undefined,
      ref_kasbon_id: refKb ? refKb.id : null,
      ref_kasbon_no_bukti: refKb ? refKb.no_bukti : null,
      tanggal_pengajuan_admin: tanggalPengajuanAdmin,
    };

    const newApprovalRows =
      formJenis === 'KK' || formJenis === 'KB'
        ? buildApprovalRowsForTransaction(newTxId, appState.jenjangConfig)
        : [];

    setAppState((prev) => ({
      ...prev,
      transactions: [
        ...prev.transactions.map((t) =>
          refKb && t.id === refKb.id ? { ...t, kasbon_lunas: true } : t
        ),
        newTx,
      ],
      approvals: [...prev.approvals, ...newApprovalRows],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: nowTimeStr,
          pelaku_nama: currentUser.nama,
          pelaku_peran: `${ROLE_LABELS_PETTY_CASH[currentUser.peran]} (${unit})`,
          unit,
          no_bukti: cleanNoBukti,
          aksi:
            formJenis === 'KM'
              ? formKmSubType === 'PELUNASAN_KASBON'
                ? `Catat KM Pelunasan Kasbon (${refKb?.no_bukti})`
                : 'Catat Kas Masuk (Debit)'
              : mode === 'SUBMIT_FOR_APPROVAL'
              ? `Buat & Ajukan ${formJenis} (TTD ①)`
              : `Simpan Draft ${formJenis}`,
          status_asal: '-',
          status_tujuan: nextStatus,
          keterangan: `[Waktu Freeze: ${nowTimeStr}] ${finalKeterangan} sebesar ${formatRpPettyCash(computedNominal)}`,
        },
        ...prev.auditLogs,
      ],
      notifications:
        mode === 'SUBMIT_FOR_APPROVAL' && activeJenjangSteps[0]
          ? [
              {
                id: `notif-${Date.now()}`,
                waktu: nowTimeStr,
                target_peran: activeJenjangSteps[0].jabatanKode,
                judul: `Giliran Persetujuan ${activeJenjangSteps[0].jabatanLabel}: ${cleanNoBukti} (${unit})`,
                pesan: `${cleanNoBukti} - ${finalKeterangan} (${formatRpPettyCash(computedNominal)}) menunggu pemeriksaan ${activeJenjangSteps[0].jabatanLabel} (Diajukan: ${nowTimeStr}).`,
                no_bukti: cleanNoBukti,
                sudah_dibaca: false,
              },
              ...prev.notifications,
            ]
          : prev.notifications,
    }));

    showToastMsg(
      'success',
      formJenis === 'KM'
        ? `Kas Masuk ${cleanNoBukti} (${formatRpPettyCash(computedNominal)}) berhasil dicatat (Waktu Ter-Freeze: ${nowTimeStr}) dan menambah saldo unit.`
        : mode === 'SUBMIT_FOR_APPROVAL'
        ? `${cleanNoBukti} berhasil diajukan (TTD ① · Waktu Ter-Freeze: ${nowTimeStr}) dan berstatus "${nextStatus}".`
        : `${cleanNoBukti} berhasil disimpan sebagai Draft (Waktu Ter-Freeze: ${nowTimeStr}).`
    );
    resetTransactionForm();
  };

  // ===========================================================================
  // 12. AJUKAN DRAFT ATAU MULAI REVISI TRANSAKSI (Khusus Admin GA)
  // ===========================================================================
  const handleSubmitDraftByAdminGa = (tx: PettyCashTransaction) => {
    if (currentUser.peran !== 'ADMIN_GA' || currentUser.unit !== tx.unit) {
      showToastMsg(
        'error',
        'Pelanggaran Hak Akses: Hanya Admin GA pada plant terkait yang boleh mengajukan persetujuan (TTD ①).'
      );
      return;
    }
    if (tx.status !== 'Draft') {
      showToastMsg('error', 'Hanya transaksi berstatus Draft yang dapat diajukan langsung.');
      return;
    }
    const draftDateIntegrity = validateDateIntegrity(tx.tanggal_transaksi, activeDate);
    if (!draftDateIntegrity.valid) {
      return;
    }

    const firstStep = activeJenjangSteps[0];
    const nextStatus = firstStep ? getWaitingStatusNameForStep(firstStep) : 'Disetujui';
    const freshApprovals = buildApprovalRowsForTransaction(tx.id, appState.jenjangConfig);
    const submitFrozenTime = `${activeDate} ${formatCurrentHmsWib()}`;

    setAppState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === tx.id
          ? {
              ...t,
              status: nextStatus,
              tanggal_pengajuan_admin: activeDate,
              alasan_tolak: null,
              ditolak_oleh: null,
            }
          : t
      ),
      approvals: [
        ...prev.approvals.filter((a) => a.transaksi_id !== tx.id),
        ...freshApprovals,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: submitFrozenTime,
          pelaku_nama: currentUser.nama,
          pelaku_peran: `Admin GA (${tx.unit})`,
          unit: tx.unit,
          no_bukti: tx.no_bukti,
          aksi: 'Ajukan Persetujuan (TTD ①)',
          status_asal: 'Draft',
          status_tujuan: nextStatus,
          keterangan: `[Waktu Freeze: ${submitFrozenTime}] Mengajukan ${tx.no_bukti} (${formatRpPettyCash(tx.nominal)}) ke jenjang persetujuan HQ.`,
        },
        ...prev.auditLogs,
      ],
      notifications: firstStep
        ? [
            {
              id: `notif-${Date.now()}`,
              waktu: submitFrozenTime,
              target_peran: firstStep.jabatanKode,
              judul: `Giliran Persetujuan ${firstStep.jabatanLabel}: ${tx.no_bukti} (${tx.unit})`,
              pesan: `${tx.no_bukti} (${tx.keterangan} - ${formatRpPettyCash(tx.nominal)}) menunggu pemeriksaan ${firstStep.jabatanLabel}.`,
              no_bukti: tx.no_bukti,
              sudah_dibaca: false,
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));

    showToastMsg('success', `Transaksi ${tx.no_bukti} berhasil diajukan (TTD ① · Waktu Ter-Freeze: ${submitFrozenTime}) → ${nextStatus}.`);
  };

  const handleLoadTxForEditOrRevise = (tx: PettyCashTransaction) => {
    if (tx.status === 'Dana Dikeluarkan') {
      showToastMsg(
        'error',
        'Ditolak Sistem (Aturan #8): Transaksi berstatus Dana Dikeluarkan sudah terkunci dan tidak dapat diedit.'
      );
      return;
    }
    if (tx.status === 'Ditolak' && currentUser.peran !== 'ADMIN_GA') {
      showToastMsg(
        'error',
        'Pelanggaran Hak Akses: Hanya Admin GA yang boleh merevisi transaksi yang Ditolak.'
      );
      return;
    }
    if (!isGaPlantRole(currentUser.peran) || currentUser.unit !== tx.unit) {
      showToastMsg('error', 'Pelanggaran Hak Akses: Hanya GA Plant terkait yang dapat mengubah transaksi.');
      return;
    }

    const existingClockPart = tx.waktu_dibuat.includes(' ')
      ? tx.waktu_dibuat.split(' ').slice(1).join(' ')
      : formatCurrentHmsWib();
    setFormFrozenTimeWib(existingClockPart);
    setEditingTxId(tx.id);
    setFormJenis(tx.jenis);
    setFormNoBukti(tx.no_bukti);
    setFormTanggal(tx.tanggal_transaksi);
    setFormKeterangan(tx.tujuan_kasbon || tx.keterangan);
    setFormNominal(String(tx.nominal));
    setFormPeminjam(tx.peminjam || '');
    setFormTujuanKasbon(tx.tujuan_kasbon || '');
    setFormRincianUang(tx.rincian_uang ? String(tx.rincian_uang) : '');
    setFormRincianBon(tx.rincian_bon ? String(tx.rincian_bon) : '');
    setFormLampiranNama(tx.lampiran_nama);
    setFormLampiranSize(tx.lampiran_size_bytes);
    setFormLampiranUrl(tx.lampiran_data_url);
    setActiveTab('TRANSAKSI');
    showToastMsg(
      'warning',
      tx.status === 'Ditolak'
        ? `Mode Revisi Aktif untuk ${tx.no_bukti} (Waktu Asal Ter-Freeze: ${tx.waktu_dibuat}). Saat diajukan ulang, seluruh persetujuan akan direset dari AM.`
        : `Mode Edit Draft Aktif untuk ${tx.no_bukti} (Waktu Ter-Freeze: ${tx.waktu_dibuat}).`
    );
  };

  // ===========================================================================
  // 13. KEPUTUSAN PERSETUJUAN PEJABAT HQ (SETUJU / TOLAK — Aturan #1, #2, #4)
  // ===========================================================================
  const handleExecutiveDecision = (
    tx: PettyCashTransaction,
    decision: 'Setuju' | 'Tolak',
    customReason?: string
  ) => {
    // 1. Validasi: hanya pejabat HQ yang boleh menyetujui/menolak
    if (!isHqExecutiveRole(currentUser.peran) || currentUser.lokasi !== 'Headquarter') {
      showToastMsg('error', 'Pelanggaran Hak Akses: Pengguna GA/Plant tidak boleh menyetujui transaksi.');
      return;
    }

    // 2. Validasi: pembuat tidak boleh menyetujui transaksinya sendiri
    if (tx.dibuat_oleh_id === currentUser.id) {
      showToastMsg('error', 'Pelanggaran Validasi: Pembuat transaksi tidak boleh menyetujui transaksinya sendiri.');
      return;
    }

    // 2b. Validasi Integritas Tanggal sebelum eksekusi persetujuan
    const execDateIntegrity = validateDateIntegrity(tx.tanggal_transaksi, activeDate);
    if (!execDateIntegrity.valid) {
      return;
    }

    const txApprovals = appState.approvals
      .filter((a) => a.transaksi_id === tx.id)
      .sort((a, b) => a.urutan - b.urutan);

    // Cari baris persetujuan pertama yang masih 'Menunggu' (Giliran saat ini)
    const firstWaitingRow = txApprovals.find((a) => a.keputusan === 'Menunggu');
    if (!firstWaitingRow) {
      showToastMsg('error', 'Transaksi ini tidak sedang menunggu persetujuan pejabat.');
      return;
    }

    // Aturan Bisnis #1: Persetujuan berurutan, tidak boleh melompat (mis. GM setuju sebelum M → ditolak sistem)
    if (firstWaitingRow.jabatanKode !== currentUser.peran) {
      showToastMsg(
        'error',
        `Ditolak Sistem (Aturan #1 - Berurutan): Saat ini giliran "${firstWaitingRow.jabatan}" (${tx.status}). Pejabat ${ROLE_LABELS_PETTY_CASH[currentUser.peran]} tidak boleh melompati urutan.`
      );
      return;
    }

    const decisionClockWib =
      decision === 'Tolak'
        ? rejectFrozenTime || approvalFrozenTimes[tx.id] || formatCurrentHmsWib()
        : approvalFrozenTimes[tx.id] || formatCurrentHmsWib();
    const decisionFullTimestamp = `${activeDate} ${decisionClockWib}`;

    if (decision === 'Tolak') {
      const reason = (customReason ?? '').trim();
      if (!reason) {
        showToastMsg('error', 'Alasan penolakan wajib diisi saat menolak transaksi.');
        return;
      }

      setAppState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === tx.id
            ? {
                ...t,
                status: 'Ditolak',
                alasan_tolak: reason,
                ditolak_oleh: `${currentUser.nama} (${firstWaitingRow.jabatan} · ${decisionFullTimestamp})`,
              }
            : t
        ),
        approvals: prev.approvals.map((a) =>
          a.id === firstWaitingRow.id
            ? {
                ...a,
                keputusan: 'Tolak',
                tanggal_persetujuan: activeDate,
                pejabat_id: currentUser.id,
                pejabat_nama: currentUser.nama,
                catatan: `[Ter-Freeze ${decisionClockWib}] ${reason}`,
              }
            : a
        ),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            waktu: decisionFullTimestamp,
            pelaku_nama: currentUser.nama,
            pelaku_peran: `${firstWaitingRow.jabatan} (Headquarter)`,
            unit: tx.unit,
            no_bukti: tx.no_bukti,
            aksi: `Penolakan ${firstWaitingRow.tahap} (${firstWaitingRow.jabatan})`,
            status_asal: tx.status,
            status_tujuan: 'Ditolak',
            keterangan: `[Waktu Freeze: ${decisionFullTimestamp}] Ditolak dengan alasan: "${reason}"`,
          },
          ...prev.auditLogs,
        ],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            waktu: decisionFullTimestamp,
            target_unit: tx.unit,
            judul: `${tx.no_bukti} Ditolak oleh ${firstWaitingRow.jabatan} (${currentUser.nama})`,
            pesan: `Transaksi ${tx.no_bukti} (${tx.keterangan}) ditolak pada ${decisionFullTimestamp} dengan alasan: "${reason}". Dikembalikan ke GA Plant untuk direvisi oleh Admin GA.`,
            no_bukti: tx.no_bukti,
            sudah_dibaca: false,
          },
          ...prev.notifications,
        ],
      }));

      setRejectModalTx(null);
      setRejectReasonInput('');
      setRejectFrozenTime(null);
      showToastMsg(
        'warning',
        `Transaksi ${tx.no_bukti} ditolak (Waktu Ter-Freeze: ${decisionFullTimestamp}) dan dikembalikan ke GA ${tx.unit} beserta notifikasi.`
      );
      return;
    }

    // Keputusan === 'Setuju'
    const nextWaitingAfterCurrent = txApprovals.find(
      (a) => a.urutan > firstWaitingRow.urutan && a.keputusan === 'Menunggu'
    );
    const nextStatus = nextWaitingAfterCurrent
      ? `Menunggu ${nextWaitingAfterCurrent.jabatan}`
      : 'Disetujui';

    const note = (approveNoteInput[tx.id] || 'Disetujui sesuai prosedur.').trim();

    setAppState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === tx.id ? { ...t, status: nextStatus } : t
      ),
      approvals: prev.approvals.map((a) =>
        a.id === firstWaitingRow.id
          ? {
              ...a,
              keputusan: 'Setuju',
              tanggal_persetujuan: activeDate,
              pejabat_id: currentUser.id,
              pejabat_nama: currentUser.nama,
              catatan: `[Ter-Freeze ${decisionClockWib}] ${note}`,
            }
          : a
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: decisionFullTimestamp,
          pelaku_nama: currentUser.nama,
          pelaku_peran: `${firstWaitingRow.jabatan} (Headquarter)`,
          unit: tx.unit,
          no_bukti: tx.no_bukti,
          aksi: `Persetujuan ${firstWaitingRow.tahap} (${firstWaitingRow.jabatan})`,
          status_asal: tx.status,
          status_tujuan: nextStatus,
          keterangan: `[Waktu Freeze: ${decisionFullTimestamp}] Menyetujui ${tx.no_bukti} (${formatRpPettyCash(tx.nominal)}). Catatan: ${note}`,
        },
        ...prev.auditLogs,
      ],
      notifications: [
        nextWaitingAfterCurrent
          ? {
              id: `notif-${Date.now()}`,
              waktu: decisionFullTimestamp,
              target_peran: nextWaitingAfterCurrent.jabatanKode as PettyCashRole,
              judul: `Giliran Persetujuan ${nextWaitingAfterCurrent.jabatan}: ${tx.no_bukti} (${tx.unit})`,
              pesan: `${tx.no_bukti} (${tx.keterangan} - ${formatRpPettyCash(tx.nominal)}) telah disetujui ${firstWaitingRow.jabatan} (${decisionFullTimestamp}) dan menunggu keputusan Anda.`,
              no_bukti: tx.no_bukti,
              sudah_dibaca: false,
            }
          : {
              id: `notif-${Date.now()}`,
              waktu: decisionFullTimestamp,
              target_unit: tx.unit,
              judul: `${tx.no_bukti} Disetujui Penuh — Siap Pencairan Dana`,
              pesan: `${tx.no_bukti} (${tx.keterangan} - ${formatRpPettyCash(tx.nominal)}) telah disahkan seluruh pejabat HQ (${decisionFullTimestamp}). Admin GA dapat mencatat Dana Dikeluarkan.`,
              no_bukti: tx.no_bukti,
              sudah_dibaca: false,
            },
        ...prev.notifications,
      ],
    }));

    showToastMsg(
      'success',
      nextStatus === 'Disetujui'
        ? `${tx.no_bukti} telah disetujui penuh (Waktu Ter-Freeze: ${decisionFullTimestamp}) dan siap dicairkan oleh Admin GA.`
        : `${tx.no_bukti} disetujui oleh ${firstWaitingRow.jabatan} (Waktu Ter-Freeze: ${decisionFullTimestamp}). Status lanjut ke "${nextStatus}".`
    );
  };

  // ===========================================================================
  // 14. CATAT DANA DIKELUARKAN (Aturan #6, #7, #8 — Khusus Admin GA)
  // ===========================================================================
  const handleDisburseFunds = (tx: PettyCashTransaction) => {
    if (currentUser.peran !== 'ADMIN_GA' || currentUser.unit !== tx.unit) {
      showToastMsg(
        'error',
        'Pelanggaran Hak Akses: Hanya Admin GA pada plant terkait yang boleh mencatat Dana Dikeluarkan.'
      );
      return;
    }

    if (tx.status !== 'Disetujui') {
      showToastMsg('error', 'Hanya transaksi berstatus "Disetujui" yang dapat dicatat Dana Dikeluarkan.');
      return;
    }

    const disburseDateIntegrity = validateDateIntegrity(tx.tanggal_transaksi, activeDate);
    if (!disburseDateIntegrity.valid) {
      return;
    }

    const unitLedger = ledgersByUnit[tx.unit];
    if (unitLedger.isClosed) {
      showToastMsg('error', `Pembukuan unit ${tx.unit} tanggal ${activeDate} sudah ditutup/terkunci.`);
      return;
    }

    // Aturan Bisnis #7: Saldo tidak cukup saat Dana Dikeluarkan → peringatan "Saldo tidak cukup", diblokir (tetap Disetujui)
    if (unitLedger.saldoAkhir < tx.nominal) {
      showToastMsg(
        'error',
        `Peringatan: Saldo tidak cukup! Saldo berjalan ${unitLedger.unitName} saat ini ${formatRpPettyCash(
          unitLedger.saldoAkhir
        )}, sedangkan nominal ${tx.no_bukti} adalah ${formatRpPettyCash(
          tx.nominal
        )}. Pencairan diblokir (status tetap Disetujui menunggu pengisian saldo).`
      );
      return;
    }

    const disburseFrozenTimestamp = `${activeDate} ${formatCurrentHmsWib()}`;

    setAppState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === tx.id
          ? {
              ...t,
              status: 'Dana Dikeluarkan',
              tanggal_dana_keluar: activeDate,
            }
          : t
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: disburseFrozenTimestamp,
          pelaku_nama: currentUser.nama,
          pelaku_peran: `Admin GA (${tx.unit})`,
          unit: tx.unit,
          no_bukti: tx.no_bukti,
          aksi: 'Catat Dana Dikeluarkan (Kredit Buku Kas)',
          status_asal: 'Disetujui',
          status_tujuan: 'Dana Dikeluarkan',
          keterangan: `[Waktu Freeze: ${disburseFrozenTimestamp}] Mencairkan dana ${tx.no_bukti} (${formatRpPettyCash(tx.nominal)}). Saldo berkurang dari ${formatRpPettyCash(unitLedger.saldoAkhir)} menjadi ${formatRpPettyCash(unitLedger.saldoAkhir - tx.nominal)}.`,
        },
        ...prev.auditLogs,
      ],
    }));

    showToastMsg(
      'success',
      `Dana Dikeluarkan untuk ${tx.no_bukti} (${formatRpPettyCash(
        tx.nominal
      )}) berhasil dicatat & di-freeze pada ${disburseFrozenTimestamp}! Saldo ${unitLedger.unitName} kini ${formatRpPettyCash(
        unitLedger.saldoAkhir - tx.nominal
      )}.`
    );
  };

  // ===========================================================================
  // 15. TRANSAKSI PEMBALIK (Aturan Bisnis #8 — Khusus Admin GA)
  // ===========================================================================
  const handleCreateReversalTransaction = (tx: PettyCashTransaction) => {
    if (currentUser.peran !== 'ADMIN_GA' || currentUser.unit !== tx.unit) {
      showToastMsg(
        'error',
        'Pelanggaran Hak Akses: Hanya Admin GA pada plant terkait yang berhak membuat Transaksi Pembalik.'
      );
      return;
    }
    if (tx.status !== 'Dana Dikeluarkan') {
      showToastMsg('error', 'Transaksi Pembalik hanya untuk mengoreksi transaksi berstatus Dana Dikeluarkan.');
      return;
    }
    if (tx.is_reversed) {
      showToastMsg('warning', `Transaksi ${tx.no_bukti} sudah pernah dibuatkan transaksi pembalik.`);
      return;
    }

    const revFrozenTimestamp = `${activeDate} ${formatCurrentHmsWib()}`;
    const revNoBukti = generateAutoNoBukti(appState.transactions, tx.unit, 'KM', activeDate);
    const revTx: PettyCashTransaction = {
      id: `tx-rev-${Date.now()}`,
      unit: tx.unit,
      jenis: 'KM',
      km_sub_type: 'PEMBALIK',
      no_bukti: revNoBukti,
      tanggal_transaksi: activeDate,
      waktu_dibuat: revFrozenTimestamp,
      keterangan: `Transaksi Pembalik (Koreksi) atas ${tx.no_bukti}: ${tx.keterangan}`,
      nominal: tx.nominal,
      dibuat_oleh_id: currentUser.id,
      dibuat_oleh_nama: currentUser.nama,
      dibuat_oleh_peran: currentUser.peran,
      lampiran_nama: tx.lampiran_nama,
      lampiran_size_bytes: tx.lampiran_size_bytes,
      lampiran_data_url: tx.lampiran_data_url,
      status: 'Dicatat',
      alasan_tolak: null,
      ditolak_oleh: null,
      tanggal_dana_keluar: activeDate,
      ref_reversal_of_id: tx.id,
      ref_reversal_of_no_bukti: tx.no_bukti,
      tanggal_pengajuan_admin: activeDate,
    };

    setAppState((prev) => ({
      ...prev,
      transactions: [
        ...prev.transactions.map((t) => (t.id === tx.id ? { ...t, is_reversed: true } : t)),
        revTx,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: revFrozenTimestamp,
          pelaku_nama: currentUser.nama,
          pelaku_peran: `Admin GA (${tx.unit})`,
          unit: tx.unit,
          no_bukti: revNoBukti,
          aksi: `Buat Transaksi Pembalik atas ${tx.no_bukti}`,
          status_asal: 'Dana Dikeluarkan (Terkunci)',
          status_tujuan: `Dicatat (${revNoBukti})`,
          keterangan: `[Waktu Freeze: ${revFrozenTimestamp}] Koreksi pembukuan atas ${tx.no_bukti} sebesar ${formatRpPettyCash(tx.nominal)} melalui bukti pembalik ${revNoBukti}.`,
        },
        ...prev.auditLogs,
      ],
    }));

    showToastMsg(
      'success',
      `Transaksi Pembalik ${revNoBukti} sebesar ${formatRpPettyCash(tx.nominal)} berhasil dibuat (Waktu Ter-Freeze: ${revFrozenTimestamp}).`
    );
  };

  // ===========================================================================
  // 16. TUTUP PEMBUKUAN MANUAL (Aturan Bisnis #10 — Khusus Admin GA)
  // ===========================================================================
  const handleCloseBookManual = (unit: PlantUnitId, tanggal: string) => {
    if (currentUser.peran !== 'ADMIN_GA' || currentUser.unit !== unit) {
      showToastMsg(
        'error',
        'Pelanggaran Hak Akses: Hanya Admin GA pada plant terkait yang boleh menekan Tutup Pembukuan.'
      );
      return;
    }
    const key = `${unit}_${tanggal}`;
    if (appState.closedDatesByUnit[key]) {
      showToastMsg('warning', `Pembukuan ${unit} tanggal ${tanggal} sudah ditutup.`);
      return;
    }

    const ledger = computeUnitLedgerForDate({
      unit,
      tanggal,
      openingBalances02Nov: appState.openingBalances02Nov,
      transactions: appState.transactions,
      approvals: appState.approvals,
      closedDatesByUnit: appState.closedDatesByUnit,
    });

    const closeFrozenTimestamp = `${tanggal} ${formatCurrentHmsWib()}`;

    setAppState((prev) => ({
      ...prev,
      closedDatesByUnit: {
        ...prev.closedDatesByUnit,
        [key]: {
          closedAt: closeFrozenTimestamp,
          closedBy: `${currentUser.nama} (Admin GA)`,
        },
      },
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: closeFrozenTimestamp,
          pelaku_nama: currentUser.nama,
          pelaku_peran: `Admin GA (${unit})`,
          unit,
          no_bukti: '-',
          aksi: `Tutup Pembukuan Harian (${tanggal})`,
          status_asal: 'Terbuka',
          status_tujuan: `Terkunci (${ledger.statusSaldo})`,
          keterangan: `[Waktu Freeze: ${closeFrozenTimestamp}] Saldo Awal: ${formatRpPettyCash(ledger.saldoAwal)} | Total Debit: ${formatRpPettyCash(ledger.totalDebit)} | Total Kredit: ${formatRpPettyCash(ledger.totalKredit)} | Sisa Saldo Akhir: ${formatRpPettyCash(ledger.saldoAkhir)} (${ledger.statusSaldo})`,
        },
        ...prev.auditLogs,
      ],
    }));

    showToastMsg(
      'success',
      `Pembukuan ${ledger.unitName} tanggal ${tanggal} berhasil ditutup & di-freeze pada ${closeFrozenTimestamp}! Sisa Saldo Akhir: ${formatRpPettyCash(
        ledger.saldoAkhir
      )} (${ledger.statusSaldo}).`
    );
  };

  // ===========================================================================
  // 17. PENGATURAN ADMIN SISTEM (Kelola Pengguna, Jenjang, Reset Data Demo)
  // ===========================================================================
  const handleAddOrValidateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.peran !== 'ADMIN_SISTEM') {
      showToastMsg('error', 'Hanya Admin Sistem yang dapat mengelola pengguna.');
      return;
    }
    if (!newUserName.trim() || !newUserUsername.trim()) {
      showToastMsg('error', 'Nama dan username wajib diisi.');
      return;
    }

    // Validasi Bagian 2: pengguna HQ tidak boleh berperan GA, GA tidak boleh berperan pejabat
    if (newUserLocation === 'Headquarter' && (isGaPlantRole(newUserRole) || newUserRole === 'ADMIN_SISTEM')) {
      showToastMsg(
        'error',
        'Validasi Ditolak: Pengguna berlokasi Headquarter (HQ) TIDAK BOLEH berperan sebagai GA Operational.'
      );
      return;
    }
    if (newUserLocation === 'Plant' && isHqExecutiveRole(newUserRole)) {
      showToastMsg(
        'error',
        'Validasi Ditolak: Pengguna berlokasi Plant (GA) TIDAK BOLEH berperan sebagai Pejabat Manajerial HQ.'
      );
      return;
    }

    const newUser: PettyCashUser = {
      id: `usr-${Date.now()}`,
      nama: newUserName.trim(),
      username: newUserUsername.trim().toLowerCase(),
      password: COMPANY_METADATA.defaultDemoPassword,
      peran: newUserRole,
      lokasi: newUserLocation,
      unit:
        newUserLocation === 'Headquarter'
          ? null
          : newUserRole === 'ADMIN_SISTEM'
          ? 'ALL_PLANTS'
          : newUserUnit,
      aktif: true,
    };

    setAppState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          waktu: `${activeDate} 12:00`,
          pelaku_nama: currentUser.nama,
          pelaku_peran: 'Admin Sistem (GA)',
          unit: 'SISTEM',
          no_bukti: '-',
          aksi: 'Tambah Pengguna Baru',
          status_asal: '-',
          status_tujuan: 'Aktif',
          keterangan: `Menambahkan ${newUser.nama} (${ROLE_LABELS_PETTY_CASH[newUser.peran]} - ${newUser.lokasi}${newUser.unit ? ` / ${newUser.unit}` : ''})`,
        },
        ...prev.auditLogs,
      ],
    }));

    setNewUserName('');
    setNewUserUsername('');
    showToastMsg('success', `Pengguna ${newUser.nama} berhasil ditambahkan (password: demo123).`);
  };

  const handleToggleUserActive = (targetUser: PettyCashUser) => {
    if (currentUser.peran !== 'ADMIN_SISTEM') return;

    // Pastikan tiap plant punya minimal 1 Admin GA aktif (Bagian 2.C)
    if (targetUser.aktif && targetUser.peran === 'ADMIN_GA' && targetUser.unit && targetUser.unit !== 'ALL_PLANTS') {
      const activeAdminsInPlant = appState.users.filter(
        (u) => u.aktif && u.peran === 'ADMIN_GA' && u.unit === targetUser.unit
      );
      if (activeAdminsInPlant.length <= 1) {
        showToastMsg(
          'error',
          `Ditolak Sistem (Aturan Bagian 2.C): Setiap Plant wajib memiliki minimal 1 Admin GA aktif. Tidak dapat menonaktifkan ${targetUser.nama} di ${targetUser.unit}.`
        );
        return;
      }
    }

    setAppState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === targetUser.id ? { ...u, aktif: !u.aktif } : u)),
    }));
    showToastMsg('success', `Status pengguna ${targetUser.nama} diperbarui.`);
  };

  const handleUpdateJenjangLabel = (jabatanKode: JenjangStepConfig['jabatanKode'], newLabel: string) => {
    if (currentUser.peran !== 'ADMIN_SISTEM') return;
    setAppState((prev) => ({
      ...prev,
      jenjangConfig: prev.jenjangConfig.map((s) =>
        s.jabatanKode === jabatanKode ? { ...s, jabatanLabel: newLabel } : s
      ),
    }));
  };

  const handleResetDemoData = () => {
    const fresh = createInitialSeedBundle();
    setAppState(fresh);
    setActiveDate('02/11/2026');
    setReportDate('02/11/2026');
    setReportUnit('BRAKE_LINING');
    setEditingTxId(null);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    showToastMsg('success', 'Data Demo berhasil di-reset ke kondisi awal (02/11/2026).');
  };

  // ===========================================================================
  // 18. DATA TRANSAKSI DETAIL MODAL & RIWAYAT AUDIT MODAL
  // ===========================================================================
  const detailTransaction = useMemo(
    () => appState.transactions.find((t) => t.id === detailTxId) || null,
    [appState.transactions, detailTxId]
  );

  const auditHistoryTransaction = useMemo(
    () => appState.transactions.find((t) => t.id === auditHistoryTxId) || null,
    [appState.transactions, auditHistoryTxId]
  );

  const detailApprovals = useMemo(
    () =>
      detailTransaction
        ? appState.approvals
            .filter((a) => a.transaksi_id === detailTransaction.id)
            .sort((a, b) => a.urutan - b.urutan)
        : [],
    [appState.approvals, detailTransaction]
  );

  // ===========================================================================
  // 19. DAFTAR TRANSAKSI GILIRAN PEJABAT HQ (Layar Persetujuan & Dashboard)
  // ===========================================================================
  const canCurrentUserApproveTx = (tx: PettyCashTransaction): boolean => {
    if (!isHqExecutiveRole(currentUser.peran)) return false;
    if (tx.jenis === 'KM') return false;
    if (
      tx.status === 'Draft' ||
      tx.status === 'Ditolak' ||
      tx.status === 'Disetujui' ||
      tx.status === 'Dana Dikeluarkan'
    ) {
      return false;
    }
    const rows = appState.approvals
      .filter((a) => a.transaksi_id === tx.id)
      .sort((a, b) => a.urutan - b.urutan);
    const firstWaiting = rows.find((a) => a.keputusan === 'Menunggu');
    return firstWaiting?.jabatanKode === currentUser.peran;
  };

  const getTurnCountForExecutiveRole = (roleCode: PettyCashRole): number => {
    if (!isHqExecutiveRole(roleCode)) return 0;
    return appState.transactions.filter((tx) => {
      if (tx.jenis === 'KM') return false;
      if (!tx.status.startsWith('Menunggu')) return false;
      const rows = appState.approvals
        .filter((a) => a.transaksi_id === tx.id)
        .sort((a, b) => a.urutan - b.urutan);
      const firstWaiting = rows.find((a) => a.keputusan === 'Menunggu');
      return firstWaiting?.jabatanKode === roleCode;
    }).length;
  };

  const executiveTurnTransactions = useMemo(() => {
    if (!isHqExecutiveRole(currentUser.peran)) return [];
    return appState.transactions.filter((tx) => {
      if (tx.jenis === 'KM') return false;
      if (tx.status === 'Draft' || tx.status === 'Ditolak' || tx.status === 'Disetujui' || tx.status === 'Dana Dikeluarkan') {
        return false;
      }
      if (selectedUnitFilter !== 'ALL' && tx.unit !== selectedUnitFilter) return false;
      const rows = appState.approvals
        .filter((a) => a.transaksi_id === tx.id)
        .sort((a, b) => a.urutan - b.urutan);
      const firstWaiting = rows.find((a) => a.keputusan === 'Menunggu');
      return firstWaiting?.jabatanKode === currentUser.peran;
    });
  }, [appState.transactions, appState.approvals, currentUser, selectedUnitFilter]);

  // ===========================================================================
  // 20. HELPER BADGE STATUS
  // ===========================================================================
  const renderStatusBadge = (status: string) => {
    if (status === 'Dana Dikeluarkan' || status === 'Dicatat') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          {status}
        </span>
      );
    }
    if (status === 'Disetujui') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
          {status} (Siap Cair)
        </span>
      );
    }
    if (status === 'Ditolak') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-red-50 text-red-800 border border-red-200">
          <XCircle className="w-3.5 h-3.5 text-red-600" />
          Ditolak
        </span>
      );
    }
    if (status === 'Draft') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
          <FileText className="w-3.5 h-3.5 text-slate-500" />
          Draft
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3.5 h-3.5 text-amber-600" />
        {status}
      </span>
    );
  };

  const totalWaitingMonitoringCount = useMemo(
    () => visibleTransactions.filter((t) => t.status.startsWith('Menunggu')).length,
    [visibleTransactions]
  );

  const [txSubMenuExpanded, setTxSubMenuExpanded] = useState<boolean>(true);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState<boolean>(false);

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

  const activeTabTitle =
    activeTab === 'DASHBOARD'
      ? 'Dashboard Buku Kas Kecil'
      : activeTab === 'TRANSAKSI'
      ? isGaPlantRole(currentUser.peran)
        ? 'Input & Daftar Transaksi Kas Kecil'
        : 'Daftar Transaksi Lintas 5 Plant'
      : activeTab === 'PERSETUJUAN'
      ? 'Layar Persetujuan Pejabat Headquarter'
      : activeTab === 'MONITORING'
      ? 'Monitoring Status Persetujuan'
      : activeTab === 'LAPORAN'
      ? 'Laporan Kas Harian (Tabel 1, Tabel 2 & Cetak A4)'
      : activeTab === 'AUDIT_UJI'
      ? 'Log Audit Permanen & Uji Penerimaan'
      : 'Pengaturan Sistem & Konfigurasi Jenjang';

  const pettyCashQuickMenus: {
    id: typeof activeTab;
    label: string;
    group: string;
    desc: string;
    visible: boolean;
  }[] = [
    {
      id: 'DASHBOARD',
      label: 'Dashboard Kas Kecil',
      group: 'UTAMA',
      desc: 'Ringkasan saldo kas kecil 5 Plant, grafik realisasi, dan antrean persetujuan',
      visible: true,
    },
    {
      id: 'TRANSAKSI',
      label: isGaPlantRole(currentUser.peran)
        ? 'Buat & Daftar Transaksi (KM / KK / KB)'
        : 'Daftar Transaksi Lintas 5 Plant',
      group: 'UTAMA',
      desc: 'Pencatatan Kas Masuk (KM), Kas Keluar (KK), Kasbon (KB), dan daftar buku kas',
      visible: true,
    },
    {
      id: 'PERSETUJUAN',
      label: 'Layar Persetujuan Pejabat HQ',
      group: 'UTAMA',
      desc: 'Pemeriksaan dan otorisasi berjenjang Tahap ② (AM/M/GM) & Tahap ③ (Kasi Keu/Dir. Fin)',
      visible: isHqExecutiveRole(currentUser.peran),
    },
    {
      id: 'MONITORING',
      label: 'Monitoring Status Persetujuan',
      group: 'LAPORAN & MONITORING',
      desc: 'Pemantauan posisi dokumen transaksi pada matriks persetujuan berjenjang',
      visible: true,
    },
    {
      id: 'LAPORAN',
      label: 'Laporan Kas & Cetak A4',
      group: 'LAPORAN & MONITORING',
      desc: 'Laporan Tabel 1 (Buku Kas Harian), Tabel 2 (Rincian Kasbon), dan cetak A4 resmi',
      visible: true,
    },
    {
      id: 'AUDIT_UJI',
      label: 'Log Audit & Uji Penerimaan',
      group: 'LAPORAN & MONITORING',
      desc: 'Rekam jejak waktu ter-freeze (Time Lock) dan pengujian kepatuhan aturan sistem',
      visible: true,
    },
    {
      id: 'PENGATURAN',
      label: 'Pengaturan Sistem & Jenjang',
      group: 'PENGATURAN',
      desc: 'Konfigurasi urutan jenjang persetujuan dan manajemen akun personel',
      visible: currentUser.peran === 'ADMIN_SISTEM',
    },
  ];

  return (
    <div
      style={{ backgroundColor: PETTY_CASH_THEME.appCanvasBg }}
      className="petty-cash-shell lpro-theme h-screen max-h-screen overflow-hidden bg-lpro-bg text-lpro-body lpro-app-shell font-sans print:block print:bg-white print:h-auto print:max-h-none print:overflow-visible"
    >
      {/* =====================================================================
          TOAST BANNER (MY IPG PALETTE)
      ===================================================================== */}
      {toast && (
        <div
          className={`no-print fixed top-4 right-4 z-50 max-w-md px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-semibold flex items-start gap-2.5 print:hidden ${
            toast.type === 'error'
              ? 'bg-red-950 text-white border-red-700'
              : toast.type === 'warning'
              ? 'bg-amber-950 text-white border-amber-700'
              : 'bg-[#1E3A8A] text-white border-blue-500'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          ) : toast.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 leading-relaxed">{toast.text}</div>
          <button
            onClick={() => setToast(null)}
            className="text-blue-200 hover:text-white text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* =====================================================================
          MOBILE BACKDROP OVERLAY
      ===================================================================== */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="no-print fixed inset-0 z-[var(--z-dropdown)] bg-lpro-title/40 backdrop-blur-xs lg:hidden print:hidden"
        />
      )}

      {/* =====================================================================
          SIDEBAR SEBELAH KIRI — IDENTIK DENGAN IR LEGAL (LProView)
      ===================================================================== */}
      <aside
        className={`petty-cash-sidebar no-print fixed top-0 left-0 bottom-0 h-screen max-h-screen overflow-hidden z-[var(--z-modal)] lg:sticky lg:top-0 lg:h-screen lg:max-h-screen lg:z-[var(--z-sidebar)] w-[256px] min-w-[256px] max-w-[256px] bg-lpro-surface border-r border-lpro-border flex flex-col transition-transform duration-200 ease-in-out shrink-0 print:hidden ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header — Identik dengan IR LEGAL */}
        <div className="h-16 px-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white shadow-[0_6px_20px_-4px_rgba(29,78,216,0.35)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 backdrop-blur-sm">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-white lpro-heading tracking-tight truncate">
                  PETTY CASH
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/20 text-white shrink-0">
                  GA OP
                </span>
              </div>
              <p className="text-[11px] text-blue-100 font-medium truncate">
                Sistem Buku Kas Kecil
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Ringkasan Saldo Unit Ringkas */}
        <div className="px-3 pt-3 shrink-0">
          <div className="p-3 rounded-xl bg-lpro-primary-tint/60 border border-lpro-border space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-lpro-primary">
              <span className="flex items-center gap-1 truncate">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                {isGaPlantRole(currentUser.peran) &&
                currentUser.unit &&
                currentUser.unit !== 'ALL_PLANTS'
                  ? PLANT_UNITS.find((p) => p.id === currentUser.unit)?.shortName
                  : 'Lintas 5 Plant (HQ)'}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-lpro-surface text-lpro-primary text-[10px] font-mono font-bold border border-lpro-border">
                {activeDate}
              </span>
            </div>
            <div className="text-sm font-bold text-lpro-title font-mono">
              {isGaPlantRole(currentUser.peran) &&
              currentUser.unit &&
              currentUser.unit !== 'ALL_PLANTS'
                ? formatRpPettyCash(ledgersByUnit[currentUser.unit].saldoAkhir)
                : formatRpPettyCash(
                    PLANT_UNITS.reduce((acc, p) => acc + ledgersByUnit[p.id].saldoAkhir, 0)
                  )}
            </div>
          </div>
        </div>

        {/* Scrollable Navigation — Identik dengan IR LEGAL */}
        <nav className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-3 space-y-5">
          {/* Kelompok Menu: UTAMA */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
              UTAMA
            </div>

            {/* Menu 1: Dashboard */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('DASHBOARD');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                activeTab === 'DASHBOARD'
                  ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                  : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Wallet
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'DASHBOARD' ? 'text-white' : 'text-lpro-muted'
                  }`}
                />
                <span className="truncate">Dashboard Kas Kecil</span>
              </div>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                  activeTab === 'DASHBOARD'
                    ? 'bg-white text-[#1D4ED8]'
                    : 'bg-lpro-primary-tint text-lpro-primary'
                }`}
              >
                5 Unit
              </span>
            </button>

            {/* Menu 2: Buat / Input & Daftar Transaksi + Accordion Sub-Menu Jenis & Plant */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'TRANSAKSI') {
                    setTxSubMenuExpanded((prev) => !prev);
                  } else {
                    setActiveTab('TRANSAKSI');
                    setTxSubMenuExpanded(true);
                  }
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                  activeTab === 'TRANSAKSI'
                    ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                    : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isGaPlantRole(currentUser.peran) ? (
                    <Plus
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'TRANSAKSI' ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                  ) : (
                    <FileText
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'TRANSAKSI' ? 'text-white' : 'text-lpro-muted'
                      }`}
                    />
                  )}
                  <span className="truncate">
                    {isGaPlantRole(currentUser.peran)
                      ? 'Buat & Daftar Transaksi'
                      : 'Daftar Transaksi'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      activeTab === 'TRANSAKSI'
                        ? 'bg-white text-[#1D4ED8]'
                        : 'bg-lpro-primary-tint text-lpro-primary'
                    }`}
                  >
                    {visibleTransactions.length}
                  </span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setTxSubMenuExpanded((prev) => !prev);
                    }}
                    className={`text-[10px] transition-transform ${
                      txSubMenuExpanded ? 'rotate-180' : ''
                    } ${activeTab === 'TRANSAKSI' ? 'text-white' : 'text-lpro-muted'}`}
                  >
                    ▼
                  </span>
                </div>
              </button>

              {/* Accordion Sub-Menu Filter Jenis Transaksi (KM / KK / KB) — Identik dengan IR LEGAL */}
              {txSubMenuExpanded && (
                <div className="ml-4 pl-3 border-l-2 border-lpro-border space-y-1 py-1">
                  {(
                    [
                      { id: 'ALL', label: 'Semua Transaksi (KM/KK/KB)' },
                      { id: 'KM', label: 'KM — Kas Masuk (Debit)' },
                      { id: 'KK', label: 'KK — Kas Keluar (Kredit)' },
                      { id: 'KB', label: 'KB — Kasbon Sementara' },
                    ] as const
                  ).map((sub) => {
                    const isSubSelected =
                      activeTab === 'TRANSAKSI' && filterJenis === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setActiveTab('TRANSAKSI');
                          setFilterJenis(sub.id);
                          setMobileSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer ${
                          isSubSelected
                            ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-[#BFDBFE]'
                            : 'text-lpro-muted hover:bg-lpro-bg hover:text-lpro-title font-medium'
                        }`}
                      >
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Menu 3: Layar Persetujuan (Khusus Pejabat HQ) */}
            {isHqExecutiveRole(currentUser.peran) && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('PERSETUJUAN');
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                  activeTab === 'PERSETUJUAN'
                    ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                    : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckSquare
                    className={`w-4 h-4 shrink-0 ${
                      activeTab === 'PERSETUJUAN' ? 'text-white' : 'text-lpro-muted'
                    }`}
                  />
                  <span className="truncate">Layar Persetujuan</span>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    activeTab === 'PERSETUJUAN'
                      ? 'bg-white text-[#1D4ED8]'
                      : 'bg-lpro-warning text-white'
                  }`}
                >
                  {executiveTurnTransactions.length}
                </span>
              </button>
            )}
          </div>

          {/* Kelompok Menu: LAPORAN & MONITORING */}
          <div className="space-y-1">
            <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
              LAPORAN &amp; MONITORING
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTab('MONITORING');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                activeTab === 'MONITORING'
                  ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                  : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Clock
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'MONITORING' ? 'text-white' : 'text-lpro-muted'
                  }`}
                />
                <span className="truncate">Monitoring Status</span>
              </div>
              {totalWaitingMonitoringCount > 0 && (
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    activeTab === 'MONITORING'
                      ? 'bg-white text-[#1D4ED8]'
                      : 'bg-lpro-primary-tint text-lpro-primary'
                  }`}
                >
                  {totalWaitingMonitoringCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('LAPORAN');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                activeTab === 'LAPORAN'
                  ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                  : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileSpreadsheet
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'LAPORAN' ? 'text-white' : 'text-lpro-muted'
                  }`}
                />
                <span className="truncate">Laporan &amp; Cetak A4</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('AUDIT_UJI');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                activeTab === 'AUDIT_UJI'
                  ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                  : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <History
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'AUDIT_UJI' ? 'text-white' : 'text-lpro-muted'
                  }`}
                />
                <span className="truncate">Log Audit &amp; Uji</span>
              </div>
            </button>

            {currentUser.peran === 'ADMIN_SISTEM' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('PENGATURAN');
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                  activeTab === 'PENGATURAN'
                    ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                    : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Settings
                    className={`w-4 h-4 shrink-0 ${
                      activeTab === 'PENGATURAN' ? 'text-white' : 'text-lpro-muted'
                    }`}
                  />
                  <span className="truncate">Pengaturan Sistem</span>
                </div>
              </button>
            )}
          </div>
        </nav>

        {/* Sidebar Footer — Identik dengan IR LEGAL */}
        <div className="p-3 border-t border-lpro-border bg-lpro-surface space-y-2 shrink-0">
          <button
            type="button"
            onClick={handleExitToGaOperational}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg lpro-btn-secondary text-xs cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Sub-Divisi IRGA</span>
          </button>
          <div className="px-2 flex items-center justify-between text-[11px] text-lpro-muted">
            <span>PT Indoprima Gemilang</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDemoData}
                className="text-[10px] font-semibold text-lpro-primary hover:underline cursor-pointer"
                title="Reset Data Demo ke 02/11/2026"
              >
                Reset
              </button>
              <span className="font-mono">v2.4.0</span>
            </div>
          </div>
        </div>
      </aside>

      {/* =====================================================================
          KOLOM KONTEN KANAN (CORPORATE TOP HEADER + MAIN WORKSPACE)
      ===================================================================== */}
      <div className="petty-cash-content app-content-column print:block print:w-full print:h-auto print:max-h-none print:overflow-visible">
        {/* CORPORATE TOP HEADER — Identik dengan IR LEGAL (LProView) */}
        <header className="petty-cash-topbar no-print min-h-16 h-auto py-2.5 bg-lpro-surface border-b border-lpro-border px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0 z-30 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-lpro-body hover:bg-lpro-bg border border-lpro-border cursor-pointer"
            >
              ☰
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold text-lpro-title lpro-heading truncate">
                  {activeTabTitle}
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-lpro-primary-tint text-lpro-primary">
                  PETTY CASH · GA OP
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-lpro-muted truncate">
                <button
                  type="button"
                  onClick={handleExitToMyIpg}
                  className="hover:text-lpro-primary transition-colors cursor-pointer"
                >
                  MY IPG
                </button>
                <span>/</span>
                <button
                  type="button"
                  onClick={handleExitToGaOperational}
                  className="hover:text-lpro-primary transition-colors cursor-pointer truncate"
                >
                  Divisi IRGA — Sub-Divisi GA Operational
                </button>
                <span>/</span>
                <span className="text-lpro-body font-medium truncate">
                  Buku Kas Kecil
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Quick Search Button (Ctrl+K) — Identik dengan IR LEGAL */}
            <button
              type="button"
              onClick={() => setIsQuickSearchOpen(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lpro-bg hover:bg-lpro-primary-tint border border-lpro-border text-xs text-lpro-muted hover:text-lpro-title transition-colors cursor-pointer"
              title="Cari menu Kas Kecil atau nomor bukti transaksi (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-lpro-primary" />
              <span className="hidden md:inline">
                {searchQuery ? `Filter: "${searchQuery}"` : 'Cari menu / no. bukti...'}
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-lpro-surface border border-lpro-border rounded-full text-lpro-muted">
                Ctrl+K
              </kbd>
            </button>

            {/* Indikator Waktu Realtime & Status Freeze Pill — Identik dengan IR LEGAL */}
            <div
              className="hidden xl:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-lpro-bg border border-lpro-border text-xs font-mono font-bold text-lpro-primary tabular-nums"
              title="Jam Realtime Aktual (Otomatis Ter-Freeze saat Pembuatan Transaksi / Persetujuan)"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  formFrozenTimeWib ? 'bg-amber-500' : 'bg-emerald-500 animate-ping'
                }`}
              />
              <Clock className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
              <span>{formFrozenTimeWib || liveClockWib}</span>
              <span
                className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-full ${
                  formFrozenTimeWib
                    ? 'bg-lpro-warning-tint text-lpro-warning'
                    : 'bg-lpro-success-tint text-lpro-success'
                }`}
              >
                {formFrozenTimeWib ? 'FREEZE' : 'LIVE'}
              </span>
            </div>

            {/* Simulasi Tanggal Sistem Pill */}
            <div className="flex items-center gap-1.5 bg-lpro-bg border border-lpro-border rounded-full px-3 py-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-lpro-primary" />
              <span className="text-lpro-muted hidden sm:inline">Tgl:</span>
              <select
                value={activeDate}
                onChange={(e) => handleSystemDateChange(e.target.value)}
                className="bg-transparent text-lpro-title font-semibold focus:outline-none cursor-pointer"
                title="Ubah tanggal sistem untuk menguji Tutup Buku Otomatis & Saldo Awal Hari ke-2"
              >
                <option value="02/11/2026" className="text-slate-900">
                  02/11/2026 (Hari 1)
                </option>
                <option value="03/11/2026" className="text-slate-900">
                  03/11/2026 (Hari 2)
                </option>
              </select>
            </div>

            {/* Notification Bell — Identik dengan IR LEGAL */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative w-9 h-9 rounded-full border border-lpro-border bg-lpro-surface hover:bg-lpro-primary-tint flex items-center justify-center text-lpro-body transition-colors cursor-pointer"
                title="Notifikasi Sistem Kas Kecil"
              >
                <Bell className="w-4 h-4 text-lpro-primary" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-lpro-danger text-white text-[10px] font-mono font-bold flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-lpro-surface text-lpro-body rounded-xl shadow-lpro-modal border border-lpro-border z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-lpro-bg border-b border-lpro-border flex items-center justify-between">
                    <span className="text-xs font-semibold text-lpro-title lpro-heading">
                      Notifikasi ({unreadNotifCount} belum dibaca)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppState((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) => ({
                            ...n,
                            sudah_dibaca: true,
                          })),
                        }));
                      }}
                      className="text-xs font-semibold text-lpro-primary hover:underline cursor-pointer"
                    >
                      Tandai semua dibaca
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto scrollbar-thin divide-y divide-lpro-border">
                    {userNotifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-lpro-muted">
                        Tidak ada notifikasi untuk peran/unit ini.
                      </div>
                    ) : (
                      userNotifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            setAppState((prev) => ({
                              ...prev,
                              notifications: prev.notifications.map((item) =>
                                item.id === n.id ? { ...item, sudah_dibaca: true } : item
                              ),
                            }));
                            setNotifOpen(false);
                          }}
                          className={`p-3 text-xs cursor-pointer hover:bg-lpro-bg transition ${
                            !n.sudah_dibaca ? 'bg-lpro-primary-tint/35' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-semibold text-lpro-title">{n.judul}</span>
                            <span className="text-[10px] font-mono text-lpro-muted shrink-0">
                              {n.waktu}
                            </span>
                          </div>
                          <p className="text-lpro-body leading-relaxed">{n.pesan}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Identitas Sesi Aktif MY IPG — Identik dengan IR LEGAL (LProView) */}
            <div className="flex items-center gap-2.5 bg-lpro-surface border border-lpro-border rounded-full pl-1.5 pr-2.5 py-1 shadow-2xs">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#1E40AF] to-[#2563EB] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {currentUser.nama.charAt(0).toUpperCase()}
              </div>
              <div className="text-left leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-lpro-title truncate max-w-[140px]">
                    {currentUser.nama}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-lpro-primary-tint text-lpro-primary">
                    {ROLE_LABELS_PETTY_CASH[currentUser.peran]}
                  </span>
                </div>
                <div className="text-[10px] text-lpro-muted truncate max-w-[190px]">
                  {currentUser.lokasi === 'Headquarter'
                    ? 'Headquarter (Approval & Pantau)'
                    : currentUser.unit === 'ALL_PLANTS'
                    ? 'Semua Plant'
                    : PLANT_UNITS.find((p) => p.id === currentUser.unit)?.shortName ||
                      currentUser.unit}
                </div>
              </div>
              <button
                type="button"
                onClick={handleExitToGaOperational}
                className="ml-1 px-2.5 py-1 rounded-full bg-lpro-bg hover:bg-lpro-primary-tint text-lpro-primary border border-lpro-border text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                title="Kembali ke Portal MY IPG / Sub-Divisi IRGA"
              >
                <ArrowLeft className="w-3 h-3" />
                <span className="hidden md:inline">Portal MY IPG</span>
              </button>
            </div>
          </div>
        </header>

        {/* Modal Navigasi Cepat Buku Kas Kecil (Ctrl+K) — Identik dengan IR LEGAL */}
        {isQuickSearchOpen && (
          <div className="no-print fixed inset-0 z-50 bg-lpro-title/50 backdrop-blur-xs flex items-start justify-center p-4 pt-16 print:hidden">
            <div className="bg-lpro-surface border border-lpro-border rounded-2xl shadow-lpro-modal max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-3 border-b border-lpro-border flex items-center justify-between bg-lpro-bg">
                <div className="flex items-center gap-2 text-xs font-semibold text-lpro-title">
                  <Search className="w-4 h-4 text-lpro-primary" />
                  <span>Navigasi Cepat &amp; Pencarian Buku Kas Kecil (Ctrl+K)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickSearchOpen(false)}
                  className="p-1 rounded-lg text-lpro-muted hover:text-lpro-title cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="p-4 space-y-3">
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik nama menu Kas Kecil, nomor bukti (KM/KK/KB), atau keterangan..."
                  className="w-full px-4 py-2.5 rounded-xl border border-lpro-border bg-lpro-bg focus:bg-lpro-surface text-xs font-medium text-lpro-title focus:outline-none focus:border-lpro-primary"
                />

                <div className="max-h-72 overflow-y-auto scrollbar-thin divide-y divide-lpro-border space-y-1">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-lpro-muted">
                    Lompat ke Menu Buku Kas Kecil (Petty Cash)
                  </div>
                  {pettyCashQuickMenus
                    .filter(
                      (m) =>
                        m.visible &&
                        (!searchQuery.trim() ||
                          m.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          m.desc.toLowerCase().includes(searchQuery.toLowerCase()))
                    )
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setIsQuickSearchOpen(false);
                        }}
                        className="w-full text-left py-2.5 px-3 hover:bg-lpro-bg rounded-xl flex items-center justify-between gap-2 text-xs cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-lpro-title">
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
                        <span className="px-2.5 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary text-[10px] font-bold shrink-0">
                          {activeTab === item.id ? 'Aktif' : 'Buka'}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MAIN CONTENT AREA
        =================================================================== */}
        <main className="petty-cash-main app-main-area max-w-[1440px] w-full mx-auto space-y-6 print:max-w-none print:p-0 print:m-0 print:space-y-4">
        {/* ===================================================================
            LAYAR 1: DASHBOARD (Per Unit untuk GA Plant; Ringkasan 5 Plant untuk HQ)
        =================================================================== */}
        {activeTab === 'DASHBOARD' && (
          <div className="space-y-6">
            {/* Banner Penjelasan Hak Akses Aktif */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-4 shadow-lpro-card flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-lpro-primary" />
                  <h2 className="text-base font-extrabold text-lpro-title">
                    Dashboard Kas Kecil —{' '}
                    {isGaPlantRole(currentUser.peran)
                      ? PLANT_UNITS.find((u) => u.id === currentUser.unit)?.name
                      : 'Ringkasan Lintas 5 Unit Buku Kas (Headquarter / Sistem)'}
                  </h2>
                </div>
                <p className="text-xs text-lpro-body">
                  {currentUser.peran === 'ADMIN_GA' &&
                    'Anda masuk sebagai Admin GA: dapat membuat KM/KK/KB, mengajukan persetujuan (TTD ①), merevisi transaksi Ditolak, mencatat Dana Dikeluarkan, membuat Transaksi Pembalik, dan Tutup Pembukuan.'}
                  {currentUser.peran === 'STAFF_GA' &&
                    'Anda masuk sebagai Staff GA: dapat membuat KM/KK/KB dan menyimpan Draft beserta lampiran bukti. Pengajuan persetujuan (TTD ①) dan pencairan dana dilakukan oleh Admin GA.'}
                  {isHqExecutiveRole(currentUser.peran) &&
                    `Anda masuk sebagai Pejabat Headquarter (${ROLE_LABELS_PETTY_CASH[currentUser.peran]}): HQ bukan unit buku kas. Anda hanya dapat memberikan keputusan Setuju/Tolak pada giliran Anda serta memantau laporan 5 plant.`}
                  {currentUser.peran === 'ADMIN_SISTEM' &&
                    'Anda masuk sebagai Admin Sistem (GA): mengelola pengguna, penugasan plant, Konfigurasi Jenjang persetujuan, dan Reset Data Demo.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isGaPlantRole(currentUser.peran) && (
                  <button
                    onClick={() => setActiveTab('TRANSAKSI')}
                    className="lpro-btn-primary px-3.5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Buat Transaksi Baru
                  </button>
                )}
                {isHqExecutiveRole(currentUser.peran) && (
                  <button
                    onClick={() => setActiveTab('PERSETUJUAN')}
                    className="lpro-btn-primary px-3.5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                  >
                    <CheckSquare className="w-4 h-4" />
                    Buka Giliran Persetujuan ({executiveTurnTransactions.length})
                  </button>
                )}
                <button
                  onClick={handleExitToGaOperational}
                  className="lpro-btn-secondary px-3 py-2 rounded-lg bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold flex items-center gap-1.5 border border-[#BFDBFE]"
                  title="Kembali ke halaman Sub-Divisi GA Operational (Tanpa Log Out)"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Ke GA Operational
                </button>
                <button
                  onClick={handleResetDemoData}
                  className="lpro-btn-secondary px-3 py-2 rounded-lg bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary text-xs font-bold flex items-center gap-1.5 border border-[#BFDBFE]"
                  title="Reset seluruh data ke seed awal 02/11/2026"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Data Demo
                </button>
              </div>
            </div>

            {/* BAR STATUS JENJANG OTORISASI APPROVAL PEJABAT HQ (AM, M, GM, Kasi Keuangan, Direktur Finansial) */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-4 shadow-lpro-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-lpro-primary block">
                    Status Antrean Otorisasi Berjenjang Buku Kas Kecil (Tahap ② &amp; Tahap ③)
                  </span>
                  <p className="text-xs text-lpro-muted mt-0.5">
                    <strong>AM, M, GM</strong> (Tahap ② Diperiksa) serta <strong>Kasi Keuangan, Direktur Finansial</strong> (Tahap ③ Disahkan) mengeksekusi persetujuan sesuai gilirannya. Hak akses Anda dikunci sesuai sesi login MY IPG:
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[11px] font-extrabold">
                  Sesi Aktif: {currentUser.nama} ({ROLE_LABELS_PETTY_CASH[currentUser.peran]})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {(['AM', 'M', 'GM', 'KASI_KEU', 'DIR_FINANCE'] as PettyCashRole[]).map((roleCode) => {
                  const execUser = appState.users.find((u) => u.aktif && u.peran === roleCode);
                  if (!execUser) return null;
                  const isCurrent = currentUser.id === execUser.id;
                  const canSwitch = !isSsoSessionLocked || currentUser.peran === 'ADMIN_SISTEM';
                  const turnCount = getTurnCountForExecutiveRole(roleCode);
                  const tahapLabel =
                    roleCode === 'AM' || roleCode === 'M' || roleCode === 'GM'
                      ? 'Tahap ② Diperiksa'
                      : 'Tahap ③ Disahkan';

                  return (
                    <div
                      key={roleCode}
                      onClick={() => {
                        if (!canSwitch) return;
                        setCurrentUserId(execUser.id);
                        setEditingTxId(null);
                      }}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                        isCurrent
                          ? 'bg-[#1D4ED8] text-white border-[#1E3A8A] shadow-md shadow-blue-600/20'
                          : canSwitch
                          ? 'bg-[#F8FAFF] hover:bg-[#EFF6FF] text-[#0F1B33] border-[#DBEAFE] cursor-pointer'
                          : 'bg-[#F8FAFF]/90 text-[#0F1B33] border-[#DBEAFE] opacity-90'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                            isCurrent
                              ? 'bg-white/20 text-white'
                              : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                          }`}
                        >
                          {tahapLabel}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            turnCount > 0
                              ? isCurrent
                                ? 'bg-amber-300 text-slate-950'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                              : isCurrent
                              ? 'bg-white/15 text-blue-100'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {turnCount} Giliran
                        </span>
                      </div>
                      <div>
                        <div className="text-xs font-extrabold truncate">
                          {ROLE_LABELS_PETTY_CASH[roleCode]}
                        </div>
                        <div
                          className={`text-[11px] font-semibold truncate ${
                            isCurrent ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {execUser.nama} · Pantau &amp; Approval
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ringkasan 5 Plant (Khusus HQ & Admin Sistem) ATAU Kartu Unit Tunggal (Khusus GA Plant) */}
            {isGaPlantRole(currentUser.peran) && currentUser.unit && currentUser.unit !== 'ALL_PLANTS' ? (
              (() => {
                const uLedger = ledgersByUnit[currentUser.unit];
                const unitTxs = appState.transactions.filter((t) => t.unit === currentUser.unit);
                const pendingCount = unitTxs.filter((t) => t.status.startsWith('Menunggu')).length;
                const rejectedCount = unitTxs.filter((t) => t.status === 'Ditolak').length;
                const readyDisburseCount = unitTxs.filter((t) => t.status === 'Disetujui').length;

                return (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="lpro-kpi-card bg-lpro-surface rounded-xl p-4 border border-lpro-border shadow-lpro-card">
                        <div className="text-xs font-bold text-lpro-muted uppercase">
                          Saldo Awal ({activeDate})
                        </div>
                        <div className="text-xl font-black text-lpro-title mt-1">
                          {formatRpPettyCash(uLedger.saldoAwal)}
                        </div>
                        <div className="text-[11px] text-lpro-muted mt-1">
                          Otomatis dari Saldo Akhir kemarin
                        </div>
                      </div>

                      <div className="lpro-kpi-card bg-lpro-surface rounded-xl p-4 border border-emerald-200 shadow-lpro-card">
                        <div className="text-xs font-bold text-lpro-success uppercase flex items-center gap-1">
                          <ArrowUpRight className="w-4 h-4" /> Total Debit Hari Ini (KM)
                        </div>
                        <div className="text-xl font-black text-lpro-success mt-1">
                          {formatRpPettyCash(uLedger.totalDebit)}
                        </div>
                        <div className="text-[11px] text-lpro-muted mt-1">
                          Kas Masuk tercatat
                        </div>
                      </div>

                      <div className="lpro-kpi-card bg-lpro-surface rounded-xl p-4 border border-red-200 shadow-lpro-card">
                        <div className="text-xs font-bold text-lpro-danger uppercase flex items-center gap-1">
                          <ArrowDownRight className="w-4 h-4" /> Total Kredit Hari Ini (KK/KB)
                        </div>
                        <div className="text-xl font-black text-lpro-danger mt-1">
                          {formatRpPettyCash(uLedger.totalKredit)}
                        </div>
                        <div className="text-[11px] text-lpro-muted mt-1">
                          Hanya status Dana Dikeluarkan
                        </div>
                      </div>

                      <div
                        style={{ background: PETTY_CASH_THEME.headerGradient }}
                        className="text-white rounded-xl p-4 shadow-lpro-card border border-lpro-primary"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-blue-100 uppercase">
                            Sisa Saldo Akhir
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                            {uLedger.statusSaldo}
                          </span>
                        </div>
                        <div className="text-xl font-black mt-1">
                          {formatRpPettyCash(uLedger.saldoAkhir)}
                        </div>
                        <div className="text-[11px] text-blue-100 mt-1 flex items-center justify-between">
                          <span>
                             Tertahan: {pendingCount} | Siap Cair: {readyDisburseCount} | Ditolak: {rejectedCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* Ringkasan Pemantauan Dashboard 5 Plant untuk AM, M, GM, Kasi Keuangan, Direktur Finansial & Admin Sistem */
              <div className="space-y-5">
                {/* 4 Kartu KPI Gabungan 5 Plant untuk Pemantauan Eksekutif HQ */}
                {(() => {
                  const totalSaldoAwal5 = PLANT_UNITS.reduce(
                    (acc, p) => acc + ledgersByUnit[p.id].saldoAwal,
                    0
                  );
                  const totalDebit5 = PLANT_UNITS.reduce(
                    (acc, p) => acc + ledgersByUnit[p.id].totalDebit,
                    0
                  );
                  const totalKredit5 = PLANT_UNITS.reduce(
                    (acc, p) => acc + ledgersByUnit[p.id].totalKredit,
                    0
                  );
                  const totalSaldoAkhir5 = PLANT_UNITS.reduce(
                    (acc, p) => acc + ledgersByUnit[p.id].saldoAkhir,
                    0
                  );
                  const totalWaitingAllPlants = appState.transactions.filter((t) =>
                    t.status.startsWith('Menunggu')
                  ).length;

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="lpro-kpi-card bg-lpro-surface rounded-xl p-4 border border-lpro-border shadow-lpro-card">
                        <div className="text-xs font-bold text-lpro-muted uppercase">
                          Total Saldo Awal 5 Plant ({activeDate})
                        </div>
                        <div className="text-xl font-black text-lpro-title mt-1 font-mono">
                          {formatRpPettyCash(totalSaldoAwal5)}
                        </div>
                        <div className="text-[11px] text-lpro-muted mt-1">
                          Akumulasi pembukaan buku kas 5 unit plant
                        </div>
                      </div>

                      <div className="lpro-kpi-card bg-lpro-surface rounded-xl p-4 border border-emerald-200 shadow-lpro-card">
                        <div className="text-xs font-bold text-lpro-success uppercase flex items-center gap-1">
                          <ArrowUpRight className="w-4 h-4" /> Total Mutasi 5 Plant Hari Ini
                        </div>
                        <div className="text-base font-black text-lpro-success mt-1 font-mono">
                          +{formatRpPettyCash(totalDebit5)}{' '}
                          <span className="text-lpro-danger text-sm">
                            / -{formatRpPettyCash(totalKredit5)}
                          </span>
                        </div>
                        <div className="text-[11px] text-lpro-muted mt-1">
                          Debit (Kas Masuk) vs Kredit (Dana Keluar)
                        </div>
                      </div>

                      <div
                        style={{ background: PETTY_CASH_THEME.headerGradient }}
                        className="text-white rounded-xl p-4 shadow-lpro-card border border-lpro-primary"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-blue-100 uppercase">
                            Total Sisa Saldo 5 Plant
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                            Positif
                          </span>
                        </div>
                        <div className="text-xl font-black mt-1 font-mono">
                          {formatRpPettyCash(totalSaldoAkhir5)}
                        </div>
                        <div className="text-[11px] text-blue-100 mt-1">
                          Pemantauan likuiditas realtime lintas 5 plant
                        </div>
                      </div>

                      <div className="lpro-kpi-card bg-lpro-surface rounded-xl p-4 border border-amber-300 shadow-lpro-card flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-extrabold text-amber-900 uppercase flex items-center justify-between">
                            <span>Giliran Approval Anda</span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black border border-amber-300">
                              Total Antrean HQ: {totalWaitingAllPlants}
                            </span>
                          </div>
                          <div className="text-xl font-black text-[#1E3A8A] mt-1">
                            {isHqExecutiveRole(currentUser.peran)
                              ? `${executiveTurnTransactions.length} Bukti Menunggu`
                              : `${totalWaitingAllPlants} Bukti Menunggu HQ`}
                          </div>
                        </div>
                        <div className="text-[11px] text-lpro-muted mt-1 flex items-center justify-between">
                          <span>{ROLE_LABELS_PETTY_CASH[currentUser.peran]}</span>
                          {isHqExecutiveRole(currentUser.peran) && (
                            <button
                              type="button"
                              onClick={() => setActiveTab('PERSETUJUAN')}
                              className="text-[#1D4ED8] font-extrabold hover:underline cursor-pointer"
                            >
                              Proses Approval →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {PLANT_UNITS.map((plant) => {
                    const ledger = ledgersByUnit[plant.id];
                    const plantTxs = appState.transactions.filter((t) => t.unit === plant.id);
                    const waitingCount = plantTxs.filter((t) => t.status.startsWith('Menunggu')).length;
                    const myTurnInPlantCount = plantTxs.filter((t) => canCurrentUserApproveTx(t)).length;
                    const readyCount = plantTxs.filter((t) => t.status === 'Disetujui').length;
                    const rejectedCount = plantTxs.filter((t) => t.status === 'Ditolak').length;
                    const insufficientWarning = plantTxs.some(
                      (t) => t.status === 'Disetujui' && t.nominal > ledger.saldoAkhir
                    );

                    return (
                      <div
                        key={plant.id}
                        className={`lpro-card bg-lpro-surface rounded-xl border p-4 shadow-lpro-card flex flex-col justify-between hover:border-lpro-primary transition ${
                          selectedUnitFilter === plant.id
                            ? 'border-[#1D4ED8] ring-2 ring-blue-500/20'
                            : 'border-lpro-border'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-extrabold text-[#1E3A8A] uppercase tracking-tight">
                              {plant.shortName}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                ledger.isClosed
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {ledger.isClosed ? 'Buku Terkunci' : ledger.statusSaldo}
                            </span>
                          </div>

                          <div className="text-lg font-black text-slate-900 font-mono">
                            {formatRpPettyCash(ledger.saldoAkhir)}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Saldo Awal: {formatRpPettyCash(ledger.saldoAwal)}
                          </div>

                          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Debit (KM):</span>
                              <span className="font-bold text-emerald-700">
                                +{formatRpPettyCash(ledger.totalDebit)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Kredit (Keluar):</span>
                              <span className="font-bold text-red-700">
                                -{formatRpPettyCash(ledger.totalKredit)}
                              </span>
                            </div>
                            <div className="flex justify-between pt-1">
                              <span className="text-slate-500">Menunggu HQ:</span>
                              <span className="font-bold text-amber-700">{waitingCount} bukti</span>
                            </div>
                            {isHqExecutiveRole(currentUser.peran) && (
                              <div className="flex justify-between">
                                <span className="text-slate-500">Giliran Anda:</span>
                                <span
                                  className={`font-extrabold ${
                                    myTurnInPlantCount > 0 ? 'text-[#1D4ED8]' : 'text-slate-400'
                                  }`}
                                >
                                  {myTurnInPlantCount} bukti
                                </span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className="text-slate-500">Siap Cair / Ditolak:</span>
                              <span className="font-bold text-slate-700">
                                {readyCount} / <span className="text-red-600">{rejectedCount}</span>
                              </span>
                            </div>
                          </div>

                          {insufficientWarning && (
                            <div className="mt-2.5 p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-800 font-semibold flex items-start gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                              <span>Peringatan: Ada KK Disetujui melebihi saldo kas!</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedUnitFilter((prev) =>
                                prev === plant.id ? 'ALL' : plant.id
                              )
                            }
                            className="text-[11px] font-bold text-slate-600 hover:text-[#1D4ED8] cursor-pointer"
                          >
                            {selectedUnitFilter === plant.id ? 'Semua Plant' : 'Filter Plant'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReportUnit(plant.id);
                              setActiveTab('LAPORAN');
                            }}
                            className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            Lihat Tabel 1 &amp; 2 →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Daftar Transaksi Tertahan / Perlu Tindakan (Beserta Tombol Approval Langsung di Dashboard untuk AM, M, GM, Kasi Keuangan, Dir. Finansial) */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
              <div className="px-4 py-3.5 bg-lpro-primary-tint border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-lpro-title">
                    Transaksi Tertahan &amp; Panel Eksekusi Approval Dashboard ({visibleTransactions.filter((t) => t.status !== 'Dana Dikeluarkan' && t.status !== 'Dicatat').length})
                  </h3>
                  <p className="text-xs text-lpro-muted">
                    {isHqExecutiveRole(currentUser.peran)
                      ? `Sebagai ${ROLE_LABELS_PETTY_CASH[currentUser.peran]}, Anda dapat langsung menekan tombol Setuju / Tolak pada transaksi yang berada di giliran Anda maupun memantau status seluruh plant.`
                      : 'Menampilkan transaksi berstatus Draft, Menunggu Persetujuan, Disetujui (Belum Dana Keluar), atau Ditolak.'}
                  </p>
                </div>

                {!isGaPlantRole(currentUser.peran) && (
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => setSelectedUnitFilter(e.target.value as PlantUnitId | 'ALL')}
                    className="px-3 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-bold bg-white text-lpro-primary"
                  >
                    <option value="ALL">Semua 5 Plant</option>
                    {PLANT_UNITS.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#EFF6FF]/70 text-[#1E40AF] border-b border-[#DBEAFE] uppercase text-[11px]">
                      <th className="py-2.5 px-3 font-extrabold">Plant</th>
                      <th className="py-2.5 px-3 font-extrabold">No. Bukti</th>
                      <th className="py-2.5 px-3 font-extrabold">Tanggal</th>
                      <th className="py-2.5 px-3 font-extrabold">Jenis</th>
                      <th className="py-2.5 px-3 font-extrabold">Keterangan</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Nominal</th>
                      <th className="py-2.5 px-3 font-extrabold">Status</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Aksi Cepat / Approval</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lpro-border">
                    {visibleTransactions
                      .filter((t) => t.status !== 'Dana Dikeluarkan' && t.status !== 'Dicatat')
                      .map((tx) => {
                        const plantShort =
                          PLANT_UNITS.find((p) => p.id === tx.unit)?.shortName || tx.unit;
                        const uLedger = ledgersByUnit[tx.unit];
                        const isInsufficient =
                          tx.status === 'Disetujui' && tx.nominal > uLedger.saldoAkhir;
                        const isMyApprovalTurn = canCurrentUserApproveTx(tx);

                        return (
                          <tr
                            key={tx.id}
                            className={`hover:bg-slate-50 ${
                              isMyApprovalTurn ? 'bg-amber-50/40' : ''
                            }`}
                          >
                            <td className="py-2.5 px-3 font-semibold text-slate-700">
                              {plantShort}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                              {tx.no_bukti}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">{tx.tanggal_transaksi}</td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-800">
                                {tx.jenis}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 max-w-md">
                              <div className="font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap">
                                <span>{tx.keterangan}</span>
                                {isMyApprovalTurn && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                                    GILIRAN APPROVAL ANDA
                                  </span>
                                )}
                              </div>
                              {tx.alasan_tolak && (
                                <div className="text-[11px] text-red-600 font-semibold mt-0.5">
                                  Alasan Tolak ({tx.ditolak_oleh}): "{tx.alasan_tolak}"
                                </div>
                              )}
                              {isInsufficient && (
                                <div className="text-[11px] text-red-700 font-bold mt-0.5 flex items-center gap-1">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  Peringatan: Saldo tidak cukup (Saldo: {formatRpPettyCash(uLedger.saldoAkhir)})
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              {formatRpPettyCash(tx.nominal)}
                            </td>
                            <td className="py-2.5 px-3">{renderStatusBadge(tx.status)}</td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  onClick={() => setDetailTxId(tx.id)}
                                  className="px-2.5 py-1 rounded bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary border border-[#BFDBFE] font-bold"
                                >
                                  Detail
                                </button>
                                <button
                                  onClick={() => setAuditHistoryTxId(tx.id)}
                                  className="px-2.5 py-1 rounded bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-bold flex items-center gap-1"
                                  title="Lihat Riwayat Audit Diperluas (Pembuatan hingga Pencairan)"
                                >
                                  <History className="w-3 h-3" />
                                  Audit
                                </button>
                                {/* Tombol Approval Setuju / Tolak Langsung di Dashboard untuk AM, M, GM, Kasi Keuangan, Direktur Finansial */}
                                {isMyApprovalTurn && (
                                  <>
                                    <button
                                      onClick={() => {
                                        ensureApprovalTimestampFrozen(tx.id);
                                        handleExecutiveDecision(tx, 'Setuju');
                                      }}
                                      className="lpro-btn-primary px-2.5 py-1 rounded bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold flex items-center gap-1"
                                      title={`Setujui sebagai ${ROLE_LABELS_PETTY_CASH[currentUser.peran]}`}
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      Setuju
                                    </button>
                                    <button
                                      onClick={() => {
                                        const frozen = ensureApprovalTimestampFrozen(tx.id);
                                        setRejectFrozenTime(frozen);
                                        setRejectModalTx(tx);
                                        setRejectReasonInput('');
                                      }}
                                      className="lpro-btn-danger px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1"
                                      title={`Tolak sebagai ${ROLE_LABELS_PETTY_CASH[currentUser.peran]} (Wajib Alasan)`}
                                    >
                                      <XCircle className="w-3 h-3" />
                                      Tolak
                                    </button>
                                  </>
                                )}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Draft' && (
                                    <button
                                      onClick={() => handleSubmitDraftByAdminGa(tx)}
                                      className="lpro-btn-primary px-2.5 py-1 rounded bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold"
                                    >
                                      Ajukan (TTD ①)
                                    </button>
                                  )}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Ditolak' && (
                                    <button
                                      onClick={() => handleLoadTxForEditOrRevise(tx)}
                                      className="px-2.5 py-1 rounded bg-lpro-warning hover:opacity-90 text-white font-bold"
                                    >
                                      Revisi &amp; Ajukan Ulang
                                    </button>
                                  )}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Disetujui' && (
                                    <button
                                      onClick={() => handleDisburseFunds(tx)}
                                      className="px-2.5 py-1 rounded bg-lpro-success hover:opacity-90 text-white font-bold"
                                    >
                                      Catat Dana Keluar
                                    </button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABEL AUDIT & SEARCH AUDIT CEPAT PADA DASHBOARD */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-[#1E5AA8]/25 shadow-lpro-card overflow-hidden">
              <div
                style={{ background: PETTY_CASH_THEME.headerGradient }}
                className="px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-sky-200" />
                  <div>
                    <h3 className="font-bold text-sm uppercase tracking-wider">
                      Tabel Audit &amp; Pencarian Jejak Audit (Search Audit)
                    </h3>
                    <p className="text-[11px] text-white/80">
                      Telusuri riwayat perubahan, persetujuan berjenjang, nomor voucher, pelaku, dan waktu aksi secara real-time
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('AUDIT_UJI')}
                  className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Buka Menu Tabel Audit Lengkap
                </button>
              </div>

              {/* Filter & Search Bar Audit */}
              <div className="p-4 bg-[#F0F7FF] border-b border-[#1E5AA8]/15 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-6 relative">
                  <Search className="w-4 h-4 text-[#1E5AA8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search Audit: cari No. Voucher, pelaku, peran, aksi, status, atau detail..."
                    className="w-full pl-10 pr-8 py-2 rounded-lg border border-[#1E5AA8]/30 bg-white text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#1E5AA8]"
                  />
                  {auditSearch && (
                    <button
                      onClick={() => setAuditSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="md:col-span-3">
                  <select
                    value={auditUnitFilter}
                    onChange={(e) => setAuditUnitFilter(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-[#1E5AA8]/30 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E5AA8]"
                  >
                    <option value="ALL">Semua Unit / HQ</option>
                    {PLANT_UNITS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                    <option value="HQ">Pusat (HQ)</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <select
                    value={auditActionFilter}
                    onChange={(e) => setAuditActionFilter(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-[#1E5AA8]/30 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E5AA8]"
                  >
                    <option value="ALL">Semua Kategori Aksi</option>
                    <option value="APPROVAL">Persetujuan (Approval)</option>
                    <option value="REJECTION_REVISION">Tolak &amp; Minta Revisi</option>
                    <option value="DISBURSEMENT">Pencairan Dana</option>
                    <option value="SUBMISSION">Input &amp; Pengajuan</option>
                    <option value="SYSTEM">Sistem &amp; Otorisasi</option>
                  </select>
                </div>
              </div>

              {/* Tabel Audit Ringkas di Dashboard */}
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3 text-left">ID Log</th>
                      <th className="py-2.5 px-3 text-left">Waktu (Timestamp)</th>
                      <th className="py-2.5 px-3 text-left">Pelaku &amp; Peran</th>
                      <th className="py-2.5 px-3 text-left">Unit</th>
                      <th className="py-2.5 px-3 text-left">Aksi Audit</th>
                      <th className="py-2.5 px-3 text-left">No. Ref / Transaksi</th>
                      <th className="py-2.5 px-3 text-left">Perubahan Status</th>
                      <th className="py-2.5 px-3 text-left">Rincian Audit</th>
                      <th className="py-2.5 px-3 text-center">Jejak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {appState.auditLogs
                      .filter((log) => {
                        if (isGaPlantRole(currentUser.peran) && currentUser.unit !== 'ALL_PLANTS') {
                          if (log.unit !== currentUser.unit && log.unit !== 'HQ' && log.unit !== 'SISTEM') return false;
                        } else if (selectedUnitFilter !== 'ALL') {
                          if (log.unit !== selectedUnitFilter && log.unit !== 'HQ' && log.unit !== 'SISTEM') return false;
                        }
                        if (auditUnitFilter !== 'ALL' && log.unit !== auditUnitFilter) return false;
                        if (auditActionFilter !== 'ALL') {
                          const act = log.aksi.toUpperCase();
                          if (auditActionFilter === 'APPROVAL' && !act.includes('SETUJU') && !act.includes('APPROV')) return false;
                          if (auditActionFilter === 'REJECTION_REVISION' && !act.includes('TOLAK') && !act.includes('REVISI')) return false;
                          if (auditActionFilter === 'DISBURSEMENT' && !act.includes('DANA KELUAR') && !act.includes('CAIR') && !act.includes('TOP UP')) return false;
                          if (auditActionFilter === 'SUBMISSION' && !act.includes('PENGAJUAN') && !act.includes('DRAFT') && !act.includes('SIMPAN')) return false;
                          if (auditActionFilter === 'SYSTEM' && !act.includes('SISTEM') && !act.includes('PERAN') && !act.includes('OTORISASI')) return false;
                        }
                        if (!auditSearch.trim()) return true;
                        const q = auditSearch.toLowerCase();
                        return (
                          log.id.toLowerCase().includes(q) ||
                          log.waktu.toLowerCase().includes(q) ||
                          log.pelaku_nama.toLowerCase().includes(q) ||
                          log.pelaku_peran.toLowerCase().includes(q) ||
                          log.unit.toLowerCase().includes(q) ||
                          log.aksi.toLowerCase().includes(q) ||
                          log.no_bukti.toLowerCase().includes(q) ||
                          (log.status_asal || '').toLowerCase().includes(q) ||
                          (log.status_tujuan || '').toLowerCase().includes(q) ||
                          log.keterangan.toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 25)
                      .map((log) => {
                        const matchedTx = appState.transactions.find(
                          (t) => t.id === log.no_bukti || t.no_bukti === log.no_bukti
                        );
                        return (
                          <tr key={log.id} className="hover:bg-[#F0F7FF]/70 transition">
                            <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-500">
                              {log.id}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {log.waktu}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-800">{log.pelaku_nama}</div>
                              <div className="text-[10px] font-semibold text-[#1E5AA8]">
                                {ROLE_LABELS_PETTY_CASH[log.pelaku_peran as PettyCashRole] || log.pelaku_peran}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-700">{log.unit}</td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded bg-[#1E5AA8]/10 text-[#1E5AA8] font-bold text-[10px]">
                                {log.aksi}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#1E5AA8]">
                              {matchedTx ? matchedTx.no_bukti : log.no_bukti}
                            </td>
                            <td className="py-2.5 px-3 text-[11px]">
                              {log.status_asal || log.status_tujuan ? (
                                <span className="font-semibold text-slate-700">
                                  {log.status_asal || '-'} →{' '}
                                  <strong className="text-[#1E5AA8]">{log.status_tujuan || '-'}</strong>
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate" title={log.keterangan}>
                              {log.keterangan}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              {matchedTx ? (
                                <button
                                  type="button"
                                  onClick={() => setAuditHistoryTxId(matchedTx.id)}
                                  className="px-2 py-1 rounded bg-[#1E5AA8] hover:bg-[#154282] text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <History className="w-3 h-3" />
                                  Detail Audit
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-400">Log Sistem</span>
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
        )}

        {/* ===================================================================
            LAYAR 2: FORM TRANSAKSI (Khusus GA Plant) & DAFTAR TRANSAKSI
            Catatan Penting Bagian 2.B: Untuk Pejabat HQ, Form/Tombol Input TIDAK dirender sama sekali!
        =================================================================== */}
        {activeTab === 'TRANSAKSI' && (
          <div className="space-y-6">
            {/* FORM INPUT TRANSAKSI — HANYA DIRENDER UNTUK GA PLANT (ADMIN_GA / STAFF_GA) */}
            {isGaPlantRole(currentUser.peran) && currentUser.unit && currentUser.unit !== 'ALL_PLANTS' && (
              <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
                <div
                  style={{ background: PETTY_CASH_THEME.headerGradient }}
                  className="px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold flex items-center gap-2 text-white">
                      <Plus className="w-4 h-4 text-blue-200" />
                      {editingTxId
                        ? `Edit / Revisi Transaksi (${formNoBukti})`
                        : `Form Input Transaksi Kas Kecil — ${
                            PLANT_UNITS.find((u) => u.id === currentUser.unit)?.name
                          }`}
                    </h2>
                    <p className="text-xs text-blue-100 mt-0.5">
                      Pembuat otomatis: <strong>{currentUser.nama}</strong> ({ROLE_LABELS_PETTY_CASH[currentUser.peran]}) · Waktu dibuat otomatis & read-only
                    </p>
                  </div>

                  {/* Tombol "Isi Contoh" (Bagian 7 & 10) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-blue-100 font-semibold mr-1">
                      Isi Contoh Cepat:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFillExample('KM')}
                      className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Isi Contoh KM
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFillExample('KK')}
                      className="px-2.5 py-1.5 rounded-lg bg-white text-lpro-primary hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1 shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Isi Contoh KK
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFillExample('KB')}
                      className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Isi Contoh KB
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Jenis Transaksi */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jenis Transaksi *
                      </label>
                      <select
                        value={formJenis}
                        disabled={Boolean(editingTxId)}
                        onChange={(e) => setFormJenis(e.target.value as TransactionType)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold bg-white disabled:bg-slate-100"
                      >
                        <option value="KM">KM — Kas Masuk (Debit, Tanpa Persetujuan)</option>
                        <option value="KK">KK — Kas Keluar (Kredit, Jenjang ①②③)</option>
                        <option value="KB">KB — Kasbon Sementara (Jenjang ①②③)</option>
                      </select>
                    </div>

                    {/* Nomor Bukti Otomatis (Unik per jenis/unit/tahun) */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        No. Bukti (Otomatis & Unik) *
                      </label>
                      <input
                        type="text"
                        value={formNoBukti}
                        onChange={(e) => setFormNoBukti(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold"
                        placeholder="KM-01 / KK 01 / KB 01"
                      />
                    </div>

                    {/* Tanggal Transaksi (Manual, Default Hari Ini, Dibatasi <= Tanggal Aktif Sistem) */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tanggal Transaksi (DD/MM/YYYY) *
                      </label>
                      <input
                        type="date"
                        max={ddMmYyyyToIso(activeDate)}
                        value={ddMmYyyyToIso(formTanggal)}
                        onChange={(e) => {
                          const nextDate = isoToDdMmYyyy(e.target.value);
                          setFormTanggal(nextDate);
                          validateDateIntegrity(nextDate, activeDate);
                        }}
                        className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold ${
                          !validateDateIntegrity(formTanggal, activeDate, { silent: true }).valid
                            ? 'border-red-400 bg-red-50/60 text-red-900'
                            : 'border-slate-300'
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2 text-[11px] mt-0.5">
                        <span className="text-slate-500">
                          Format tampil: <strong>{formTanggal}</strong>
                        </span>
                        <span className="text-slate-400 font-mono text-[10px]">
                          Maks: {activeDate}
                        </span>
                      </div>
                      {!validateDateIntegrity(formTanggal, activeDate, { silent: true }).valid && (
                        <div className="text-[11px] font-bold text-red-600 mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Tanggal masa depan (&gt; {activeDate}) diblokir oleh validateDateIntegrity.
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Waktu Dibuat & Pembuat (Realtime Auto-Detect & Freeze, Read-Only) */}
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <label className="block text-xs font-bold text-slate-700">
                          Waktu Dibuat (Auto-Freeze)
                        </label>
                        {formFrozenTimeWib ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                            <Lock className="w-2.5 h-2.5 text-amber-700" />
                            TER-FREEZE
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => ensureFormTimestampFrozen()}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary border border-[#BFDBFE] text-[10px] font-extrabold cursor-pointer"
                            title="Klik untuk langsung mengunci (freeze) waktu pembuatan sekarang"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            LIVE · Freeze
                          </button>
                        )}
                      </div>
                      <div
                        className={`w-full px-3 py-2 rounded-lg border text-xs font-mono font-bold flex items-center justify-between gap-1.5 ${
                          formFrozenTimeWib
                            ? 'border-amber-300 bg-amber-50/80 text-amber-950'
                            : 'border-[#BFDBFE] bg-lpro-primary-tint/60 text-lpro-primary'
                        }`}
                      >
                        <span className="truncate">
                          {activeDate} {formFrozenTimeWib || liveClockWib}
                        </span>
                        <span className="text-[10px] font-sans font-extrabold text-slate-600 shrink-0">
                          · {currentUser.nama.split(' ')[0]}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {formFrozenTimeWib
                          ? 'Waktu otomatis terdeteksi & berhenti (ter-freeze) saat mulai input.'
                          : 'Berdetak realtime — otomatis ter-freeze saat Anda mengisi form.'}
                      </div>
                    </div>
                  </div>

                  {/* Opsi Sub-Tipe KM: Pengisian Kas vs Pelunasan Kasbon (Bagian 3) */}
                  {formJenis === 'KM' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
                      <div>
                        <label className="block text-xs font-bold text-emerald-900 mb-1">
                          Tipe Kas Masuk (KM) *
                        </label>
                        <select
                          value={formKmSubType}
                          onChange={(e) => {
                            ensureFormTimestampFrozen();
                            setFormKmSubType(e.target.value as KmSubType);
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-emerald-300 text-xs font-bold bg-white"
                        >
                          <option value="PENGISIAN_KAS">Pengisian Kas Kecil (Top-Up Bank/HO)</option>
                          <option value="PELUNASAN_KASBON">
                            Pelunasan Kasbon (Memilih KB Asal yang Belum Lunas)
                          </option>
                        </select>
                      </div>

                      {formKmSubType === 'PELUNASAN_KASBON' && (
                        <div>
                          <label className="block text-xs font-bold text-emerald-900 mb-1">
                            Pilih KB Asal yang Belum Lunas *
                          </label>
                          <select
                            value={formRefKasbonId}
                            onChange={(e) => {
                              ensureFormTimestampFrozen();
                              const kbId = e.target.value;
                              setFormRefKasbonId(kbId);
                              const kb = appState.transactions.find((t) => t.id === kbId);
                              if (kb) {
                                setFormNominal(String(kb.nominal));
                                setFormKeterangan(
                                  `Pelunasan Kasbon atas ${kb.no_bukti} (${kb.peminjam || ''} - ${kb.tujuan_kasbon || kb.keterangan})`
                                );
                              }
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-emerald-300 text-xs font-bold bg-white"
                          >
                            <option value="">-- Pilih Bukti KB Belum Lunas --</option>
                            {appState.transactions
                              .filter(
                                (t) =>
                                  t.unit === currentUser.unit &&
                                  t.jenis === 'KB' &&
                                  !t.kasbon_lunas
                              )
                              .map((kb) => (
                                <option key={kb.id} value={kb.id}>
                                  {kb.no_bukti} — {kb.peminjam} ({formatRpPettyCash(kb.nominal)}) [{kb.status}]
                                </option>
                              ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Field Khusus KB (Kasbon): Peminjam, Tujuan, Rincian Uang dan Bon (Nominal = Uang + Bon) */}
                  {formJenis === 'KB' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                      <div>
                        <label className="block text-xs font-bold text-amber-950 mb-1">
                          Nama Peminjam Kasbon *
                        </label>
                        <input
                          type="text"
                          value={formPeminjam}
                          onChange={(e) => {
                            ensureFormTimestampFrozen();
                            setFormPeminjam(e.target.value);
                          }}
                          placeholder="Contoh: Siti Aminah"
                          className="w-full px-3 py-2 rounded-lg border border-amber-300 text-xs font-semibold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-amber-950 mb-1">
                          Tujuan Kasbon *
                        </label>
                        <input
                          type="text"
                          value={formTujuanKasbon}
                          onChange={(e) => {
                            ensureFormTimestampFrozen();
                            setFormTujuanKasbon(e.target.value);
                            setFormKeterangan(e.target.value);
                          }}
                          placeholder="Contoh: Kasbon perjalanan dinas"
                          className="w-full px-3 py-2 rounded-lg border border-amber-300 text-xs font-semibold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-amber-950 mb-1">
                          Rincian Uang (Rp) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formRincianUang}
                          onChange={(e) => {
                            ensureFormTimestampFrozen();
                            const u = e.target.value;
                            setFormRincianUang(u);
                            const sum = (Number(u) || 0) + (Number(formRincianBon) || 0);
                            setFormNominal(String(sum));
                          }}
                          placeholder="1000000"
                          className="w-full px-3 py-2 rounded-lg border border-amber-300 text-xs font-mono font-bold bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-amber-950 mb-1">
                          Rincian Bon (Rp) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={formRincianBon}
                          onChange={(e) => {
                            ensureFormTimestampFrozen();
                            const b = e.target.value;
                            setFormRincianBon(b);
                            const sum = (Number(formRincianUang) || 0) + (Number(b) || 0);
                            setFormNominal(String(sum));
                          }}
                          placeholder="200000"
                          className="w-full px-3 py-2 rounded-lg border border-amber-300 text-xs font-mono font-bold bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* Keterangan, Nominal (>0), dan Lampiran Bukti (<= 2 MB) */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-1">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Keterangan Transaksi (Wajib) *
                      </label>
                      <input
                        type="text"
                        value={formKeterangan}
                        onChange={(e) => {
                          ensureFormTimestampFrozen();
                          setFormKeterangan(e.target.value);
                        }}
                        placeholder="Contoh: Pembelian ATK Kantor"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nominal (&gt; Rp 0) {formJenis === 'KB' ? '(Otomatis = Uang + Bon)' : '*'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        readOnly={formJenis === 'KB'}
                        value={formNominal}
                        onChange={(e) => {
                          ensureFormTimestampFrozen();
                          setFormNominal(e.target.value);
                        }}
                        placeholder="350000"
                        className={`w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold ${
                          formJenis === 'KB' ? 'bg-slate-100' : ''
                        }`}
                      />
                      <div className="text-[11px] text-blue-700 font-bold mt-0.5">
                        Format: {formatRpPettyCash(Number(formNominal) || 0)}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Lampiran Bukti (Opsional, Maks 2 MB)
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>Pilih File</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={handleFileAttachment}
                            className="hidden"
                          />
                        </label>
                        {formLampiranNama ? (
                          <span className="text-xs font-semibold text-emerald-700 truncate">
                            {formLampiranNama} (
                            {formLampiranSize ? `${Math.round(formLampiranSize / 1024)} KB` : 'Valid'})
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Belum ada file</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Tombol Aksi Form sesuai Peran (Staff GA vs Admin GA) */}
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-500">
                      {currentUser.peran === 'STAFF_GA' ? (
                        <span className="text-amber-700 font-semibold">
                          Info Staff GA: Anda hanya dapat menyimpan KK/KB sebagai <strong>Draft</strong> (atau mencatat KM). Pengajuan TTD ① dilakukan oleh Admin GA.
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold">
                          Info Admin GA: Anda dapat menyimpan sebagai <strong>Draft</strong> atau langsung <strong>Ajukan Persetujuan (TTD ①)</strong> ke AM.
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {editingTxId && (
                        <button
                          type="button"
                          onClick={resetTransactionForm}
                          className="lpro-btn-secondary px-3.5 py-2 rounded-lg border border-lpro-border text-lpro-body text-xs font-bold hover:bg-lpro-bg"
                        >
                          Batal Edit
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!validateDateIntegrity(formTanggal, activeDate, { silent: true }).valid}
                        onClick={() => handleSaveOrSubmitTransaction('SAVE_DRAFT_OR_KM')}
                        className="px-4 py-2 rounded-lg bg-lpro-primary-tint hover:bg-[#DBEAFE] disabled:opacity-50 disabled:cursor-not-allowed text-lpro-primary border border-[#BFDBFE] text-xs font-bold flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {formJenis === 'KM' ? 'Catat Kas Masuk (Debit)' : 'Simpan sebagai Draft'}
                      </button>

                      {/* Tombol Ajukan Persetujuan (TTD ①) HANYA untuk Admin GA pada transaksi KK/KB */}
                      {currentUser.peran === 'ADMIN_GA' &&
                        (formJenis === 'KK' || formJenis === 'KB') && (
                          <button
                            type="button"
                            disabled={!validateDateIntegrity(formTanggal, activeDate, { silent: true }).valid}
                            onClick={() => handleSaveOrSubmitTransaction('SUBMIT_FOR_APPROVAL')}
                            className="lpro-btn-primary px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {editingTxId
                              ? 'Simpan Revisi & Ajukan Ulang (Reset Jenjang)'
                              : 'Simpan & Ajukan Persetujuan (TTD ①)'}
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* DAFTAR TRANSAKSI DENGAN PENCARIAN, FILTER TANGGAL & EMPTY STATE */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
              <div className="px-5 py-4 bg-lpro-primary-tint border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-lpro-title">
                    Daftar Transaksi Kas Kecil
                  </h3>
                  <p className="text-xs text-lpro-muted">
                    Klik "Detail" untuk melihat riwayat persetujuan lengkap atau melakukan aksi sesuai wewenang.
                  </p>
                </div>

                {/* Filter Pencarian, Plant, Status, Tanggal */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-lpro-muted absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      placeholder="Cari no. bukti / keterangan..."
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-[#BFDBFE] bg-white text-xs"
                    />
                  </div>

                  {!isGaPlantRole(currentUser.peran) && (
                    <select
                      value={selectedUnitFilter}
                      onChange={(e) => setSelectedUnitFilter(e.target.value as PlantUnitId | 'ALL')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-bold bg-white text-lpro-primary"
                    >
                      <option value="ALL">Semua Plant</option>
                      {PLANT_UNITS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.shortName}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={txStatusFilter}
                    onChange={(e) => setTxStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-semibold bg-white"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Draft">Draft</option>
                    <option value="MENUNGGU">Sedang Menunggu Persetujuan</option>
                    <option value="Disetujui">Disetujui (Belum Dana Keluar)</option>
                    <option value="Dana Dikeluarkan">Dana Dikeluarkan</option>
                    <option value="Dicatat">Dicatat (Kas Masuk)</option>
                    <option value="Ditolak">Ditolak</option>
                  </select>

                  <input
                    type="date"
                    value={txDateFilter ? ddMmYyyyToIso(txDateFilter) : ''}
                    onChange={(e) =>
                      setTxDateFilter(e.target.value ? isoToDdMmYyyy(e.target.value) : '')
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] bg-white text-xs"
                    title="Filter Tanggal Transaksi"
                  />
                  {txDateFilter && (
                    <button
                      onClick={() => setTxDateFilter('')}
                      className="text-xs text-lpro-danger font-bold hover:underline"
                    >
                      Reset Tgl
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#EFF6FF]/70 text-[#1E40AF] border-b border-[#DBEAFE] uppercase text-[11px]">
                      <th className="py-2.5 px-3 font-extrabold">Unit Plant</th>
                      <th className="py-2.5 px-3 font-extrabold">No. Bukti</th>
                      <th className="py-2.5 px-3 font-extrabold">Jenis</th>
                      <th className="py-2.5 px-3 font-extrabold">Tgl Transaksi</th>
                      <th className="py-2.5 px-3 font-extrabold">Keterangan</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Nominal</th>
                      <th className="py-2.5 px-3 font-extrabold">Pembuat</th>
                      <th className="py-2.5 px-3 font-extrabold">Status</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lpro-border">
                    {(() => {
                      const filtered = visibleTransactions.filter((t) => {
                        if (txDateFilter && t.tanggal_transaksi !== txDateFilter) return false;
                        if (txStatusFilter === 'MENUNGGU') {
                          if (!t.status.startsWith('Menunggu')) return false;
                        } else if (txStatusFilter !== 'ALL' && t.status !== txStatusFilter) {
                          return false;
                        }
                        if (txSearch.trim()) {
                          const q = txSearch.toLowerCase();
                          const matchNo = t.no_bukti.toLowerCase().includes(q);
                          const matchKet = t.keterangan.toLowerCase().includes(q);
                          const matchMaker = t.dibuat_oleh_nama.toLowerCase().includes(q);
                          if (!matchNo && !matchKet && !matchMaker) return false;
                        }
                        return true;
                      });

                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={9} className="py-10 text-center text-slate-500">
                              Tidak ada data transaksi yang sesuai dengan filter pencarian.
                            </td>
                          </tr>
                        );
                      }

                      return filtered.map((tx) => {
                        const plantShort =
                          PLANT_UNITS.find((p) => p.id === tx.unit)?.shortName || tx.unit;
                        return (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-700">
                              {plantShort}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                              {tx.no_bukti}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded font-bold ${
                                  tx.jenis === 'KM'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : tx.jenis === 'KB'
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {tx.jenis}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              <div className="font-semibold text-slate-800">{tx.tanggal_transaksi}</div>
                              <div
                                className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-lpro-primary-tint text-lpro-primary border border-[#BFDBFE] text-[10px] font-mono font-bold"
                                title="Waktu pembuatan aktual yang terdeteksi otomatis & ter-freeze"
                              >
                                <Lock className="w-2.5 h-2.5 shrink-0" />
                                {tx.waktu_dibuat}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 max-w-md">
                              <div className="font-semibold text-slate-900">{tx.keterangan}</div>
                              {tx.lampiran_nama && (
                                <div className="text-[11px] text-blue-600 flex items-center gap-1 mt-0.5">
                                  <Paperclip className="w-3 h-3" /> {tx.lampiran_nama}
                                </div>
                              )}
                              {tx.alasan_tolak && (
                                <div className="text-[11px] text-red-600 font-semibold mt-0.5">
                                  Ditolak ({tx.ditolak_oleh}): "{tx.alasan_tolak}"
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              {formatRpPettyCash(tx.nominal)}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              <div>{tx.dibuat_oleh_nama}</div>
                              <div className="text-[10px] text-slate-400">
                                {tx.dibuat_oleh_peran === 'ADMIN_GA' ? 'Admin GA' : 'Staff GA'}
                              </div>
                            </td>
                            <td className="py-2.5 px-3">{renderStatusBadge(tx.status)}</td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1">
                                <button
                                  onClick={() => setDetailTxId(tx.id)}
                                  className="px-2 py-1 rounded bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary border border-[#BFDBFE] font-bold flex items-center gap-1"
                                >
                                  <Eye className="w-3 h-3" /> Detail
                                </button>
                                <button
                                  onClick={() => setAuditHistoryTxId(tx.id)}
                                  className="px-2 py-1 rounded bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-bold flex items-center gap-1"
                                  title="Buka Riwayat Audit Diperluas (Kronologi Pembuatan → Pencairan)"
                                >
                                  <History className="w-3 h-3" /> Riwayat Audit
                                </button>

                                {/* Approval Setuju / Tolak untuk AM, M, GM, Kasi Keuangan, Direktur Finansial */}
                                {canCurrentUserApproveTx(tx) && (
                                  <>
                                    <button
                                      onClick={() => {
                                        ensureApprovalTimestampFrozen(tx.id);
                                        handleExecutiveDecision(tx, 'Setuju');
                                      }}
                                      className="lpro-btn-primary px-2 py-1 rounded bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold flex items-center gap-1"
                                    >
                                      <CheckCircle2 className="w-3 h-3" /> Setuju
                                    </button>
                                    <button
                                      onClick={() => {
                                        const frozen = ensureApprovalTimestampFrozen(tx.id);
                                        setRejectFrozenTime(frozen);
                                        setRejectModalTx(tx);
                                        setRejectReasonInput('');
                                      }}
                                      className="lpro-btn-danger px-2 py-1 rounded text-xs font-bold flex items-center gap-1"
                                    >
                                      <XCircle className="w-3 h-3" /> Tolak
                                    </button>
                                  </>
                                )}

                                {/* Edit Draft oleh GA Plant */}
                                {isGaPlantRole(currentUser.peran) &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Draft' && (
                                    <button
                                      onClick={() => handleLoadTxForEditOrRevise(tx)}
                                      className="lpro-btn-secondary px-2 py-1 rounded border border-lpro-border text-lpro-body font-bold flex items-center gap-1"
                                    >
                                      <Edit3 className="w-3 h-3" /> Edit
                                    </button>
                                  )}

                                {/* Ajukan TTD ① khusus Admin GA */}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Draft' && (
                                    <button
                                      onClick={() => handleSubmitDraftByAdminGa(tx)}
                                      className="lpro-btn-primary px-2 py-1 rounded bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold"
                                    >
                                      Ajukan ①
                                    </button>
                                  )}

                                {/* Revisi Ditolak khusus Admin GA */}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Ditolak' && (
                                    <button
                                      onClick={() => handleLoadTxForEditOrRevise(tx)}
                                      className="px-2 py-1 rounded bg-lpro-warning hover:opacity-90 text-white font-bold"
                                    >
                                      Revisi
                                    </button>
                                  )}

                                {/* Catat Dana Dikeluarkan khusus Admin GA */}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Disetujui' && (
                                    <button
                                      onClick={() => handleDisburseFunds(tx)}
                                      className="px-2 py-1 rounded bg-lpro-success hover:opacity-90 text-white font-bold"
                                    >
                                      Dana Keluar
                                    </button>
                                  )}

                                {/* Buat Transaksi Pembalik khusus Admin GA untuk status Dana Dikeluarkan (Aturan #8) */}
                                {currentUser.peran === 'ADMIN_GA' &&
                                  currentUser.unit === tx.unit &&
                                  tx.status === 'Dana Dikeluarkan' &&
                                  !tx.is_reversed && (
                                    <button
                                      onClick={() => handleCreateReversalTransaction(tx)}
                                      className="lpro-btn-primary px-2 py-1 rounded bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold"
                                      title="Koreksi transaksi terkunci dengan membuat Transaksi Pembalik"
                                    >
                                      Buat Pembalik
                                    </button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            LAYAR 3: LAYAR PERSETUJUAN (Khusus Pejabat HQ: hanya transaksi yang gilirannya)
        =================================================================== */}
        {activeTab === 'PERSETUJUAN' && (
          <div className="space-y-6">
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-5 shadow-lpro-card flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-lpro-title">
                  Layar Persetujuan Pejabat Headquarter — {ROLE_LABELS_PETTY_CASH[currentUser.peran]}
                </h2>
                <p className="text-xs text-lpro-muted mt-0.5">
                  Hanya menampilkan transaksi KK/KB lintas 5 plant yang saat ini tepat berada pada giliran persetujuan Anda.
                </p>
              </div>

              <select
                value={selectedUnitFilter}
                onChange={(e) => setSelectedUnitFilter(e.target.value as PlantUnitId | 'ALL')}
                className="px-3 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-bold bg-white text-lpro-primary"
              >
                <option value="ALL">Filter: Semua 5 Plant</option>
                {PLANT_UNITS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
              {executiveTurnTransactions.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                  <div className="text-sm font-bold text-slate-800">
                    Tidak Ada Antrean pada Giliran {ROLE_LABELS_PETTY_CASH[currentUser.peran]}
                  </div>
                  <p className="text-xs text-slate-500">
                    Seluruh transaksi pada giliran jabatan Anda telah diproses, atau sedang berada pada giliran jenjang lain.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {executiveTurnTransactions.map((tx) => {
                    const plantName =
                      PLANT_UNITS.find((p) => p.id === tx.unit)?.name || tx.unit;
                    const txApprovals = appState.approvals
                      .filter((a) => a.transaksi_id === tx.id)
                      .sort((a, b) => a.urutan - b.urutan);

                    return (
                      <div key={tx.id} className="p-5 hover:bg-slate-50/70 transition space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded bg-[#1E3A8A] text-white text-xs font-mono font-bold">
                                {tx.no_bukti}
                              </span>
                              <span className="text-xs font-bold text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                                {plantName}
                              </span>
                              <span className="text-xs text-slate-500">
                                Tanggal: <strong>{tx.tanggal_transaksi}</strong>
                              </span>
                              {renderStatusBadge(tx.status)}
                            </div>

                            <h3 className="text-sm font-extrabold text-slate-900">
                              {tx.keterangan}
                            </h3>
                            <div className="text-xs text-slate-600">
                              Diajukan oleh: <strong>{tx.dibuat_oleh_nama}</strong> (tgl pengajuan Admin GA: {tx.tanggal_pengajuan_admin || tx.tanggal_transaksi})
                              {tx.lampiran_nama && ` · Lampiran: ${tx.lampiran_nama}`}
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-xs text-slate-500 uppercase font-bold">
                              Nominal {tx.jenis}
                            </div>
                            <div className="text-lg font-black text-slate-900 font-mono">
                              {formatRpPettyCash(tx.nominal)}
                            </div>
                          </div>
                        </div>

                        {/* Jejak Persetujuan Berurutan */}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <span className="px-2 py-1 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            ① Admin GA: {tx.tanggal_pengajuan_admin || tx.tanggal_transaksi}
                          </span>
                          {txApprovals.map((ap) => (
                            <span
                              key={ap.id}
                              className={`px-2 py-1 rounded text-[11px] font-bold border ${
                                ap.keputusan === 'Setuju'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : ap.jabatanKode === currentUser.peran
                                  ? 'bg-amber-100 text-amber-950 border-amber-400 ring-2 ring-amber-300'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {ap.jabatan}:{' '}
                              {ap.keputusan === 'Setuju'
                                ? `Setuju (${ap.tanggal_persetujuan})`
                                : ap.jabatanKode === currentUser.peran
                                ? 'GILIRAN ANDA'
                                : 'Menunggu'}
                            </span>
                          ))}
                        </div>

                        {/* Input Catatan, Indikator Waktu Keputusan Auto-Freeze & Tombol Setuju / Tolak */}
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex-1 min-w-[240px] flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={approveNoteInput[tx.id] || ''}
                              onChange={(e) => {
                                ensureApprovalTimestampFrozen(tx.id);
                                setApproveNoteInput((prev) => ({
                                  ...prev,
                                  [tx.id]: e.target.value,
                                }));
                              }}
                              placeholder="Catatan persetujuan (opsional, otomatis freeze waktu)..."
                              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                            />
                            <div
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-bold ${
                                approvalFrozenTimes[tx.id]
                                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                                  : 'bg-lpro-primary-tint text-lpro-primary border-[#BFDBFE]'
                              }`}
                              title="Waktu keputusan pejabat HQ: otomatis terdeteksi & ter-freeze saat mengetik catatan atau menekan Setuju/Tolak"
                            >
                              {approvalFrozenTimes[tx.id] ? (
                                <>
                                  <Lock className="w-3 h-3 text-amber-700 shrink-0" />
                                  <span>TER-FREEZE: {activeDate} {approvalFrozenTimes[tx.id]}</span>
                                </>
                              ) : (
                                <>
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                  <span>LIVE: {activeDate} {liveClockWib}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setDetailTxId(tx.id)}
                              className="px-3 py-1.5 rounded-lg bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary border border-[#BFDBFE] text-xs font-bold"
                            >
                              Lihat Detail
                            </button>
                            <button
                              onClick={() => {
                                const frozen = ensureApprovalTimestampFrozen(tx.id);
                                setRejectFrozenTime(frozen);
                                setRejectModalTx(tx);
                                setRejectReasonInput('');
                              }}
                              className="lpro-btn-danger px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Tolak (Wajib Alasan)
                            </button>
                            <button
                              onClick={() => {
                                ensureApprovalTimestampFrozen(tx.id);
                                handleExecutiveDecision(tx, 'Setuju');
                              }}
                              className="lpro-btn-primary px-4 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Setuju ({ROLE_LABELS_PETTY_CASH[currentUser.peran]})
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================================================================
            LAYAR 4: MONITORING (Daftar "Menunggu ..." Filter Plant, Status, Pejabat, Tanggal)
        =================================================================== */}
        {activeTab === 'MONITORING' && (
          <div className="space-y-6">
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
              <div className="px-5 py-4 bg-lpro-primary-tint border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-lpro-title">
                    Monitoring Status Persetujuan ("Menunggu ...")
                  </h2>
                  <p className="text-xs text-lpro-muted">
                    Memantau posisi persetujuan berjenjang KK & KB dengan filter plant, status, pejabat penunggu, dan tanggal.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-lpro-muted absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={monSearch}
                      onChange={(e) => setMonSearch(e.target.value)}
                      placeholder="Cari no. bukti / transaksi..."
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-[#BFDBFE] bg-white text-xs"
                    />
                  </div>

                  {!isGaPlantRole(currentUser.peran) && (
                    <select
                      value={monPlantFilter}
                      onChange={(e) => setMonPlantFilter(e.target.value as PlantUnitId | 'ALL')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-bold bg-white text-lpro-primary"
                    >
                      <option value="ALL">Semua Plant</option>
                      {PLANT_UNITS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.shortName}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={monStatusFilter}
                    onChange={(e) => setMonStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-semibold bg-white"
                  >
                    <option value="ALL">Semua Status KK/KB</option>
                    <option value="ONLY_WAITING">Hanya Status "Menunggu ..."</option>
                    {activeJenjangSteps.map((s) => (
                      <option key={s.jabatanKode} value={`Menunggu ${s.jabatanLabel}`}>
                        Menunggu {s.jabatanLabel}
                      </option>
                    ))}
                    <option value="Disetujui">Disetujui</option>
                    <option value="Dana Dikeluarkan">Dana Dikeluarkan</option>
                    <option value="Ditolak">Ditolak</option>
                    <option value="Draft">Draft</option>
                  </select>

                  <select
                    value={monPejabatFilter}
                    onChange={(e) => setMonPejabatFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-semibold bg-white"
                  >
                    <option value="ALL">Semua Pejabat Penunggu</option>
                    {activeJenjangSteps.map((s) => (
                      <option key={s.jabatanKode} value={s.jabatanKode}>
                        Giliran: {s.jabatanLabel} ({s.tahap})
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={monDateFilter ? ddMmYyyyToIso(monDateFilter) : ''}
                    onChange={(e) =>
                      setMonDateFilter(e.target.value ? isoToDdMmYyyy(e.target.value) : '')
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#BFDBFE] bg-white text-xs"
                  />
                  {monDateFilter && (
                    <button
                      onClick={() => setMonDateFilter('')}
                      className="text-xs text-lpro-danger font-bold hover:underline"
                    >
                      Reset Tgl
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#EFF6FF]/70 text-[#1E40AF] border-b border-[#DBEAFE] uppercase text-[11px]">
                      <th className="py-2.5 px-3 font-extrabold">Plant</th>
                      <th className="py-2.5 px-3 font-extrabold">No. Bukti</th>
                      <th className="py-2.5 px-3 font-extrabold">Tgl Dibuat</th>
                      <th className="py-2.5 px-3 font-extrabold">Transaksi</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Nominal</th>
                      <th className="py-2.5 px-3 font-extrabold">Pejabat yang Ditunggu</th>
                      <th className="py-2.5 px-3 font-extrabold">Status Saat Ini</th>
                      <th className="py-2.5 px-3 font-extrabold text-right">Uji / Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lpro-border">
                    {(() => {
                      const kkKbList = appState.transactions.filter((tx) => {
                        if (tx.jenis === 'KM') return false;
                        if (isGaPlantRole(currentUser.peran) && tx.unit !== currentUser.unit) {
                          return false;
                        }
                        if (!isGaPlantRole(currentUser.peran) && monPlantFilter !== 'ALL' && tx.unit !== monPlantFilter) {
                          return false;
                        }
                        if (monDateFilter && tx.tanggal_transaksi !== monDateFilter) return false;
                        if (monStatusFilter === 'ONLY_WAITING') {
                          if (!tx.status.startsWith('Menunggu')) return false;
                        } else if (monStatusFilter !== 'ALL' && tx.status !== monStatusFilter) {
                          return false;
                        }

                        const rows = appState.approvals
                          .filter((a) => a.transaksi_id === tx.id)
                          .sort((a, b) => a.urutan - b.urutan);
                        const firstWaiting = rows.find((a) => a.keputusan === 'Menunggu');

                        if (monPejabatFilter !== 'ALL') {
                          if (! tx.status.startsWith('Menunggu')) return false;
                          if (firstWaiting?.jabatanKode !== monPejabatFilter) return false;
                        }

                        if (monSearch.trim()) {
                          const q = monSearch.toLowerCase();
                          if (
                            !tx.no_bukti.toLowerCase().includes(q) &&
                            !tx.keterangan.toLowerCase().includes(q)
                          ) {
                            return false;
                          }
                        }
                        return true;
                      });

                      if (kkKbList.length === 0) {
                        return (
                          <tr>
                            <td colSpan={8} className="py-10 text-center text-slate-500">
                              Tidak ada data monitoring KK/KB yang sesuai dengan filter.
                            </td>
                          </tr>
                        );
                      }

                      return kkKbList.map((tx) => {
                        const plantShort =
                          PLANT_UNITS.find((p) => p.id === tx.unit)?.shortName || tx.unit;
                        const rows = appState.approvals
                          .filter((a) => a.transaksi_id === tx.id)
                          .sort((a, b) => a.urutan - b.urutan);
                        const firstWaiting = rows.find((a) => a.keputusan === 'Menunggu');

                        return (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-semibold text-slate-700">
                              {plantShort}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                              {tx.no_bukti}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">{tx.tanggal_transaksi}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                              {tx.keterangan}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              {formatRpPettyCash(tx.nominal)}
                            </td>
                            <td className="py-2.5 px-3">
                              {tx.status.startsWith('Menunggu') && firstWaiting ? (
                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                                  {firstWaiting.jabatan} ({firstWaiting.tahap})
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3">{renderStatusBadge(tx.status)}</td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => setDetailTxId(tx.id)}
                                  className="px-2.5 py-1 rounded bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary border border-[#BFDBFE] font-bold"
                                >
                                  Detail
                                </button>
                                <button
                                  onClick={() => setAuditHistoryTxId(tx.id)}
                                  className="px-2.5 py-1 rounded bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-bold flex items-center gap-1"
                                  title="Lihat Riwayat Audit Diperluas (Kronologi Pembuatan → Pencairan)"
                                >
                                  <History className="w-3 h-3" /> Riwayat Audit
                                </button>
                                {/* Jika pejabat HQ mencoba menyetujui (termasuk uji coba lompat urutan di Bagian 11) */}
                                {isHqExecutiveRole(currentUser.peran) &&
                                  tx.status.startsWith('Menunggu') && (
                                    <button
                                      onClick={() => handleExecutiveDecision(tx, 'Setuju')}
                                      className="lpro-btn-primary px-2.5 py-1 rounded bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold"
                                      title="Setujui (Sistem akan memvalidasi apakah sesuai urutan giliran Anda)"
                                    >
                                      Setuju
                                    </button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            LAYAR 5: LAPORAN (TABEL 1, TABEL 2 & CETAK A4 DENGAN LOGO & TTD ①②③)
            Satu sumber data, tanpa input ganda!
        =================================================================== */}
        {activeTab === 'LAPORAN' && (
          <div className="space-y-6 print:space-y-4">
            {/* Toolbar Pemilihan Unit, Tanggal, Pencarian, Tutup Pembukuan, & Cetak A4 */}
            <div className="petty-cash-toolbar no-print lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-4 shadow-lpro-card flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setReportSubTab('TABEL_1')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
                    reportSubTab === 'TABEL_1'
                      ? 'bg-lpro-primary text-white shadow-sm'
                      : 'bg-lpro-primary-tint text-lpro-primary hover:bg-[#DBEAFE] border border-[#BFDBFE]'
                  }`}
                >
                  Tabel 1: Laporan Kas Harian
                </button>
                <button
                  onClick={() => setReportSubTab('TABEL_2')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
                    reportSubTab === 'TABEL_2'
                      ? 'bg-lpro-primary text-white shadow-sm'
                      : 'bg-lpro-primary-tint text-lpro-primary hover:bg-[#DBEAFE] border border-[#BFDBFE]'
                  }`}
                >
                  Tabel 2: Detail Persetujuan
                </button>
                <button
                  onClick={() => setReportSubTab('CETAK_A4')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition ${
                    reportSubTab === 'CETAK_A4'
                      ? 'bg-lpro-primary text-white shadow-sm'
                      : 'bg-lpro-primary-tint text-lpro-primary hover:bg-[#DBEAFE] border border-[#BFDBFE]'
                  }`}
                >
                  Pratinjau & Cetak A4 (Tabel 1 + Tabel 2 + TTD ①②③)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Filter Plant (Terkunci untuk GA Plant, bebas untuk HQ/Admin Sistem) */}
                <select
                  value={reportUnit}
                  disabled={isGaPlantRole(currentUser.peran)}
                  onChange={(e) => setReportUnit(e.target.value as PlantUnitId)}
                  className="px-3 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-bold bg-white text-lpro-primary disabled:bg-slate-100"
                >
                  {PLANT_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>

                {/* Filter Tanggal Laporan */}
                <input
                  type="date"
                  value={ddMmYyyyToIso(reportDate)}
                  onChange={(e) => setReportDate(isoToDdMmYyyy(e.target.value))}
                  className="px-3 py-1.5 rounded-lg border border-[#BFDBFE] text-xs font-bold bg-white"
                />

                {/* Pencarian di Tabel Laporan */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-lpro-muted absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder="Cari di laporan..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-[#BFDBFE] text-xs bg-white"
                  />
                </div>

                {/* Tombol Tutup Pembukuan Harian (Aturan #10 — Khusus Admin GA) */}
                {currentUser.peran === 'ADMIN_GA' && currentUser.unit === reportUnit && (
                  <button
                    onClick={() => handleCloseBookManual(reportUnit, reportDate)}
                    disabled={reportLedger.isClosed}
                    className="px-3 py-1.5 rounded-lg bg-lpro-warning hover:opacity-90 disabled:bg-slate-300 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {reportLedger.isClosed ? 'Pembukuan Terkunci' : 'Tutup Pembukuan'}
                  </button>
                )}

                <button
                  onClick={() => window.print()}
                  className="lpro-btn-primary px-3.5 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak A4
                </button>
              </div>
            </div>

            {/* LEMBAR LAPORAN A4 (Digunakan untuk tampilan layar maupun cetak A4) */}
            <div className="petty-cash-a4-sheet lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card p-6 sm:p-8 space-y-8 print:shadow-none print:border-none print:p-0 print:space-y-5">
              {/* KOP SURAT & LOGO PERUSAHAAN */}
              <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    style={{ backgroundColor: PETTY_CASH_THEME.primaryNavy }}
                    className="w-12 h-12 rounded-xl text-white flex items-center justify-center font-black text-lg tracking-tighter border border-slate-700"
                  >
                    {COMPANY_METADATA.logoPlaceholderText}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-900">
                      {COMPANY_METADATA.companyName}
                    </h2>
                    <p className="text-xs font-bold text-slate-700">
                      LAPORAN KAS KECIL (PETTY CASH) — {reportLedger.unitName.toUpperCase()}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tanggal Laporan: <strong>{reportDate}</strong> · Status Buku:{' '}
                      <strong>
                        {reportLedger.isClosed
                          ? `TERKUNCI (${reportLedger.closedInfo?.closedBy})`
                          : 'TERBUKA (AKTIF)'}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="text-right text-xs">
                  <div className="font-bold text-slate-600">Sisa Saldo Akhir ({reportDate}):</div>
                  <div className="text-lg font-black text-slate-900 font-mono">
                    {formatRpPettyCash(reportLedger.saldoAkhir)} ({reportLedger.statusSaldo})
                  </div>
                </div>
              </div>

              {/* ===============================================================
                  TABEL 1: LAPORAN KAS HARIAN (Bagian 8)
                  Kolom: No, Transaksi/Keterangan, REF, Debit, Kredit, Saldo, Keterangan (penanda ①②③ jenjang selesai)
                  Baris: Saldo Awal, transaksi, Total Pergerakan Hari Ini, Sisa Saldo Akhir (Positif/Minus)
              =============================================================== */}
              {(reportSubTab === 'TABEL_1' || reportSubTab === 'CETAK_A4') && (
                <div className="space-y-3 print:space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                      Tabel 1 — Laporan Kas Harian ({reportLedger.unitName} · {reportDate})
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      Hanya menampilkan KM tercatat & KK/KB yang telah Dana Dikeluarkan
                    </span>
                  </div>

                  <div className="petty-cash-table-wrap overflow-x-auto print:overflow-visible">
                    <table className="petty-cash-report-table w-full text-left border-collapse border border-slate-300 text-xs">
                      <thead>
                        <tr className="bg-[#1E3A8A] text-white uppercase text-[11px]">
                          <th className="py-2.5 px-3 border border-slate-300 w-12 text-center">
                            No
                          </th>
                          <th className="py-2.5 px-3 border border-slate-300">
                            Transaksi / Keterangan
                          </th>
                          <th className="py-2.5 px-3 border border-slate-300 w-24 text-center">
                            REF
                          </th>
                          <th className="py-2.5 px-3 border border-slate-300 text-right w-36">
                            Debit
                          </th>
                          <th className="py-2.5 px-3 border border-slate-300 text-right w-36">
                            Kredit
                          </th>
                          <th className="py-2.5 px-3 border border-slate-300 text-right w-40">
                            Saldo
                          </th>
                          <th className="py-2.5 px-3 border border-slate-300 w-56">
                            Keterangan (Penanda ①②③)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* BARIS 1: SALDO AWAL */}
                        <tr className="bg-slate-100 font-bold text-slate-900">
                          <td className="py-2.5 px-3 border border-slate-300 text-center">-</td>
                          <td className="py-2.5 px-3 border border-slate-300">
                            Saldo Awal ({reportDate})
                          </td>
                          <td className="py-2.5 px-3 border border-slate-300 text-center">-</td>
                          <td className="py-2.5 px-3 border border-slate-300 text-right">-</td>
                          <td className="py-2.5 px-3 border border-slate-300 text-right">-</td>
                          <td className="py-2.5 px-3 border border-slate-300 text-right font-mono">
                            {formatRpPettyCash(reportLedger.saldoAwal)}
                          </td>
                          <td className="py-2.5 px-3 border border-slate-300 text-slate-600">
                            Saldo Akhir Hari Sebelumnya
                          </td>
                        </tr>

                        {/* BARIS TRANSAKSI HARIAN */}
                        {(() => {
                          const filteredRows = reportLedger.rows.filter((r) => {
                            if (!reportSearch.trim()) return true;
                            const q = reportSearch.toLowerCase();
                            return (
                              r.ref.toLowerCase().includes(q) ||
                              r.tx.keterangan.toLowerCase().includes(q)
                            );
                          });

                          if (filteredRows.length === 0) {
                            return (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="py-6 px-3 border border-slate-300 text-center text-slate-500"
                                >
                                  Belum ada mutasi transaksi (KM atau KK/KB Dana Dikeluarkan) pada tanggal {reportDate}.
                                </td>
                              </tr>
                            );
                          }

                          return filteredRows.map((row) => (
                            <tr key={row.tx.id} className="hover:bg-slate-50">
                              <td className="py-2 px-3 border border-slate-300 text-center font-semibold">
                                {row.no}
                              </td>
                              <td className="py-2 px-3 border border-slate-300 font-medium text-slate-900">
                                {row.tx.keterangan}
                              </td>
                              <td className="py-2 px-3 border border-slate-300 text-center font-mono font-bold">
                                {row.ref}
                              </td>
                              <td className="py-2 px-3 border border-slate-300 text-right font-mono text-emerald-700 font-semibold">
                                {row.debit > 0 ? formatRpPettyCash(row.debit) : '-'}
                              </td>
                              <td className="py-2 px-3 border border-slate-300 text-right font-mono text-red-700 font-semibold">
                                {row.kredit > 0 ? formatRpPettyCash(row.kredit) : '-'}
                              </td>
                              <td className="py-2 px-3 border border-slate-300 text-right font-mono font-bold text-slate-900">
                                {formatRpPettyCash(row.runningBalance)}
                              </td>
                              <td className="py-2 px-3 border border-slate-300 text-[11px] font-semibold text-blue-900">
                                {row.keteranganTtd}
                              </td>
                            </tr>
                          ));
                        })()}

                        {/* BARIS TOTAL PERGERAKAN HARI INI */}
                        <tr className="bg-slate-100 font-extrabold text-slate-900">
                          <td colSpan={3} className="py-2.5 px-3 border border-slate-300 text-right">
                            Total Pergerakan Hari Ini
                          </td>
                          <td className="py-2.5 px-3 border border-slate-300 text-right font-mono text-emerald-800">
                            {formatRpPettyCash(reportLedger.totalDebit)}
                          </td>
                          <td className="py-2.5 px-3 border border-slate-300 text-right font-mono text-red-800">
                            {formatRpPettyCash(reportLedger.totalKredit)}
                          </td>
                          <td className="py-2.5 px-3 border border-slate-300 text-right font-mono">
                            {formatRpPettyCash(reportLedger.totalDebit - reportLedger.totalKredit)}
                          </td>
                          <td className="py-2.5 px-3 border border-slate-300 text-slate-600">
                            Total Debit &amp; Kredit ({reportDate})
                          </td>
                        </tr>

                        {/* BARIS SISA SALDO AKHIR (Positif / Minus) */}
                        <tr className="bg-blue-50 font-black text-[#1E3A8A]">
                          <td colSpan={5} className="py-3 px-3 border border-slate-300 text-right">
                            Sisa Saldo Akhir ({reportLedger.statusSaldo})
                          </td>
                          <td className="py-3 px-3 border border-slate-300 text-right font-mono text-sm">
                            {formatRpPettyCash(reportLedger.saldoAkhir)}
                          </td>
                          <td className="py-3 px-3 border border-slate-300">
                            Status Saldo: <strong>{reportLedger.statusSaldo}</strong>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ===============================================================
                  TABEL 2: DETAIL PERSETUJUAN (Bagian 8)
                  Kolom: No, Plant, Tanggal Dibuat, No. KK, Transaksi, Nominal,
                  tanggal Admin/AM/M/GM/Kasi Keu/Dir. Finance (kosong jika belum; sel kosong pertama = yang ditunggu), Status.
                  Satu baris per KK/KB.
              =============================================================== */}
              {(reportSubTab === 'TABEL_2' || reportSubTab === 'CETAK_A4') && (
                <div className="space-y-3 print:space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                      Tabel 2 — Detail Persetujuan KK &amp; KB ({reportLedger.unitName})
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      Sel kosong pertama yang disorot kuning menandakan pejabat yang sedang ditunggu
                    </span>
                  </div>

                  <div className="petty-cash-table-wrap overflow-x-auto print:overflow-visible">
                    <table className="petty-cash-report-table petty-cash-report-table-compact w-full text-left border-collapse border border-slate-300 text-xs">
                      <thead>
                        <tr className="bg-[#1D4ED8] text-white uppercase text-[10px]">
                          <th className="py-2 px-2 border border-blue-300 text-center">No</th>
                          <th className="py-2 px-2 border border-blue-300">Plant</th>
                          <th className="py-2 px-2 border border-blue-300">Tanggal Dibuat</th>
                          <th className="py-2 px-2 border border-blue-300">No. KK / KB</th>
                          <th className="py-2 px-2 border border-blue-300">Transaksi</th>
                          <th className="py-2 px-2 border border-blue-300 text-right">Nominal</th>
                          <th className="py-2 px-2 border border-blue-300 text-center bg-[#1E40AF]">
                            ① Admin GA
                          </th>
                          <th className="py-2 px-2 border border-blue-300 text-center bg-[#1D4ED8]">
                            ② AM
                          </th>
                          <th className="py-2 px-2 border border-blue-300 text-center bg-[#1D4ED8]">
                            ② M
                          </th>
                          <th className="py-2 px-2 border border-blue-300 text-center bg-[#1D4ED8]">
                            ② GM
                          </th>
                          <th className="py-2 px-2 border border-blue-300 text-center bg-[#1E40AF]">
                            ③ Kasi Keu
                          </th>
                          <th className="py-2 px-2 border border-blue-300 text-center bg-[#1E40AF]">
                            ③ Dir. Finance
                          </th>
                          <th className="py-2 px-2 border border-blue-300">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const unitKkKb = appState.transactions.filter((t) => {
                            if (t.unit !== reportUnit) return false;
                            if (t.jenis !== 'KK' && t.jenis !== 'KB') return false;
                            if (reportSearch.trim()) {
                              const q = reportSearch.toLowerCase();
                              return (
                                t.no_bukti.toLowerCase().includes(q) ||
                                t.keterangan.toLowerCase().includes(q)
                              );
                            }
                            return true;
                          });

                          if (unitKkKb.length === 0) {
                            return (
                              <tr>
                                <td
                                  colSpan={13}
                                  className="py-6 px-3 border border-slate-300 text-center text-slate-500"
                                >
                                  Tidak ada transaksi KK/KB pada unit ini.
                                </td>
                              </tr>
                            );
                          }

                          return unitKkKb.map((tx, idx) => {
                            const plantShort =
                              PLANT_UNITS.find((p) => p.id === tx.unit)?.shortName || tx.unit;
                            const txApprovals = appState.approvals.filter(
                              (a) => a.transaksi_id === tx.id
                            );

                            const getStepCell = (
                              kode: 'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE'
                            ) => {
                              return txApprovals.find((a) => a.jabatanKode === kode);
                            };

                            // Cari sel kosong pertama untuk penanda pejabat yang sedang ditunggu
                            const orderedCodes: Array<'ADMIN_GA' | 'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE'> = [
                              'ADMIN_GA',
                              'AM',
                              'M',
                              'GM',
                              'KASI_KEU',
                              'DIR_FINANCE',
                            ];

                            let firstEmptyCode: string | null = null;
                            if (!tx.tanggal_pengajuan_admin) {
                              firstEmptyCode = 'ADMIN_GA';
                            } else if (tx.status.startsWith('Menunggu')) {
                              for (const c of orderedCodes.slice(1)) {
                                const row = getStepCell(c as 'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE');
                                if (!row || !row.tanggal_persetujuan) {
                                  firstEmptyCode = c;
                                  break;
                                }
                              }
                            }

                            const renderDateCell = (
                              code: 'ADMIN_GA' | 'AM' | 'M' | 'GM' | 'KASI_KEU' | 'DIR_FINANCE'
                            ) => {
                              if (code === 'ADMIN_GA') {
                                const d = tx.tanggal_pengajuan_admin;
                                const isFirstEmpty = firstEmptyCode === 'ADMIN_GA';
                                return (
                                  <td
                                    className={`py-2 px-2 border border-slate-300 text-center font-mono ${
                                      d
                                        ? 'text-slate-900 font-semibold'
                                        : isFirstEmpty
                                        ? 'bg-amber-50 text-amber-800 font-bold'
                                        : 'text-slate-300'
                                    }`}
                                  >
                                    {d ? d.slice(0, 5) : isFirstEmpty ? 'Menunggu ①' : ''}
                                  </td>
                                );
                              }

                              const row = getStepCell(code);
                              const d = row?.tanggal_persetujuan;
                              const isRejectedHere = row?.keputusan === 'Tolak';
                              const isFirstEmpty = firstEmptyCode === code;

                              return (
                                <td
                                  className={`py-2 px-2 border border-slate-300 text-center font-mono ${
                                    isRejectedHere
                                      ? 'bg-red-50 text-red-700 font-bold'
                                      : d
                                      ? 'text-emerald-800 font-semibold'
                                      : isFirstEmpty
                                      ? 'bg-amber-50 text-amber-900 font-bold'
                                      : 'text-slate-300'
                                  }`}
                                >
                                  {isRejectedHere
                                    ? `Tolak (${d ? d.slice(0, 5) : ''})`
                                    : d
                                    ? d.slice(0, 5)
                                    : isFirstEmpty
                                    ? 'Ditunggu'
                                    : ''}
                                </td>
                              );
                            };

                            return (
                              <tr key={tx.id} className="hover:bg-slate-50">
                                <td className="py-2 px-2 border border-slate-300 text-center font-semibold">
                                  {idx + 1}
                                </td>
                                <td className="py-2 px-2 border border-slate-300 font-semibold">
                                  {plantShort}
                                </td>
                                <td className="py-2 px-2 border border-slate-300 font-mono">
                                  {tx.waktu_dibuat.split(' ')[0]}
                                </td>
                                <td className="py-2 px-2 border border-slate-300 font-mono font-bold">
                                  {tx.no_bukti}
                                </td>
                                <td className="py-2 px-2 border border-slate-300 font-medium text-slate-900">
                                  {tx.keterangan}
                                </td>
                                <td className="py-2 px-2 border border-slate-300 text-right font-mono font-bold">
                                  {formatRpPettyCash(tx.nominal)}
                                </td>
                                {renderDateCell('ADMIN_GA')}
                                {renderDateCell('AM')}
                                {renderDateCell('M')}
                                {renderDateCell('GM')}
                                {renderDateCell('KASI_KEU')}
                                {renderDateCell('DIR_FINANCE')}
                                <td className="py-2 px-2 border border-slate-300">
                                  {renderStatusBadge(tx.status)}
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ===============================================================
                  KOLOM TANDA TANGAN BASAH OFFLINE A4 (① Diajukan, ② Diperiksa, ③ Disahkan)
                  Sesuai Aturan Bisnis #11 & Bagian 8
              =============================================================== */}
              <div className="petty-cash-signature-section pt-6 border-t border-slate-300">
                <div className="text-xs font-bold text-slate-700 mb-3 uppercase">
                  Lembar Pengesahan &amp; Tanda Tangan Basah (Cetak A4 — Jenjang ①, ②, ③)
                </div>
                <div className="petty-cash-signature-grid grid grid-cols-1 md:grid-cols-3 print:grid-cols-3 gap-4 text-xs">
                  {/* Kolom ① Diajukan */}
                  <div className="border border-slate-400 rounded-lg p-3.5 flex flex-col justify-between min-h-[130px]">
                    <div className="font-extrabold text-slate-900 border-b border-slate-200 pb-1.5">
                      ① DIAJUKAN OLEH (GA PLANT)
                    </div>
                    <div className="py-6 text-center text-[11px] text-slate-400 italic">
                      (Tanda Tangan Basah &amp; Stempel Unit)
                    </div>
                    <div className="border-t border-slate-200 pt-1.5 flex justify-between text-[11px]">
                      <span className="font-bold text-slate-800">
                        Admin GA {PLANT_UNITS.find((p) => p.id === reportUnit)?.shortName}
                      </span>
                      <span className="text-slate-500">Tgl: {reportDate}</span>
                    </div>
                  </div>

                  {/* Kolom ② Diperiksa */}
                  <div className="border border-slate-400 rounded-lg p-3.5 flex flex-col justify-between min-h-[130px]">
                    <div className="font-extrabold text-slate-900 border-b border-slate-200 pb-1.5">
                      ② DIPERIKSA OLEH (AM / M / GM — HQ)
                    </div>
                    <div className="py-6 text-center text-[11px] text-slate-400 italic">
                      (Tanda Tangan Basah Pejabat Pemeriksa)
                    </div>
                    <div className="border-t border-slate-200 pt-1.5 flex justify-between text-[11px]">
                      <span className="font-bold text-slate-800">
                        Budi S. (AM) / Hendra W. (M) / Ratna D. (GM)
                      </span>
                      <span className="text-slate-500">Rekaman Sistem Aktif</span>
                    </div>
                  </div>

                  {/* Kolom ③ Disahkan */}
                  <div className="border border-slate-400 rounded-lg p-3.5 flex flex-col justify-between min-h-[130px]">
                    <div className="font-extrabold text-slate-900 border-b border-slate-200 pb-1.5">
                      ③ DISAHKAN OLEH (FINANCE — HQ)
                    </div>
                    <div className="py-6 text-center text-[11px] text-slate-400 italic">
                      (Tanda Tangan Basah Pengesahan Keuangan)
                    </div>
                    <div className="border-t border-slate-200 pt-1.5 flex justify-between text-[11px]">
                      <span className="font-bold text-slate-800">
                        Yusuf M. (Kasi Keu) &amp; Anton G. (Dir. Finance)
                      </span>
                      <span className="text-slate-500">Rekaman Sistem Aktif</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            LAYAR 6: LOG AUDIT (Immutable) & UJI PENERIMAAN (Bagian 11)
        =================================================================== */}
        {activeTab === 'AUDIT_UJI' && (
          <div className="space-y-6">
            {/* Panel Verifikasi Uji Penerimaan Bagian 11 */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-5 shadow-lpro-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-lpro-title">
                    Daftar Periksa Uji Penerimaan (Bagian 11)
                  </h2>
                  <p className="text-xs text-lpro-muted">
                    Seluruh skenario verifikasi Bagian 11 telah ditegakkan pada logika data &amp; dapat diuji langsung.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-lpro-success-tint text-lpro-success border border-emerald-200 text-xs font-extrabold">
                  100% Terverifikasi
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-lpro-primary-tint/60 border border-[#DBEAFE]">
                  <strong className="text-lpro-title">1. Brake Lining Saldo Awal &amp; Mutasi:</strong>{' '}
                  Saldo Awal Rp 5.000.000 + KM-01 Rp 2.000.000 = Rp 7.000.000, lalu KK 01 Rp 350.000 (Dana Dikeluarkan) = <strong>Rp 6.650.000 (Positif)</strong>.
                </div>
                <div className="p-3 rounded-lg bg-lpro-primary-tint/60 border border-[#DBEAFE]">
                  <strong className="text-lpro-title">2. KK Menunggu &amp; Ditolak Tidak Mengubah Saldo:</strong>{' '}
                  KK 02 (Menunggu M), KK 03 (Menunggu Kasi Keu), KK 04 (Ditolak M), KB 01 (Disetujui belum cair), dan KK 05 (Draft) tidak mengurangi saldo sebelum Dana Dikeluarkan.
                </div>
                <div className="p-3 rounded-lg bg-lpro-primary-tint/60 border border-[#DBEAFE]">
                  <strong className="text-lpro-title">3. Urutan Berjenjang &amp; Anti-Lompat:</strong>{' '}
                  Jika GM mencoba menyetujui KK 02 sebelum M menyetujui, sistem menolak dengan pesan pelanggaran urutan.
                </div>
                <div className="p-3 rounded-lg bg-lpro-primary-tint/60 border border-[#DBEAFE]">
                  <strong className="text-lpro-title">4. Revisi Mereset Persetujuan &amp; Saldo Hari ke-2:</strong>{' '}
                  Saat Admin GA merevisi KK 04 yang Ditolak, seluruh persetujuan direset kembali ke AM. Saat tanggal sistem diubah ke 03/11/2026, Saldo Awal otomatis menjadi Rp 6.650.000.
                </div>
                <div className="p-3 rounded-lg bg-lpro-primary-tint/60 border border-[#DBEAFE]">
                  <strong className="text-lpro-title">5. Peringatan Saldo Tidak Cukup:</strong>{' '}
                  Pada Plant Casting (Saldo Rp 5.280.000), pencairan KK 02 (Rp 8.000.000, Disetujui) diblokir dengan peringatan <em>"Saldo tidak cukup"</em>.
                </div>
                <div className="p-3 rounded-lg bg-lpro-primary-tint/60 border border-[#DBEAFE]">
                  <strong className="text-lpro-title">6. Kunci Dana Dikeluarkan &amp; Pemisahan Peran:</strong>{' '}
                  Transaksi Dana Dikeluarkan tidak bisa diedit (koreksi via Transaksi Pembalik). Pejabat HQ tidak memiliki form input transaksi sama sekali.
                </div>
              </div>
            </div>

            {/* Tabel Audit & Search Audit Terpadu (Tidak Bisa Dihapus - Bagian 4) */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
              <div className="px-5 py-4 bg-lpro-primary-tint border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-lpro-title flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
                    Tabel Audit Sistem &amp; Jejak Siklus Transaksi (Permanen / Tidak Dapat Dihapus)
                  </h3>
                  <p className="text-xs text-lpro-muted mt-0.5">
                    Dilengkapi fitur Search Audit untuk mencari bukti, pelaku, jabatan, unit plant, waktu freeze WIB, atau status asal → tujuan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAuditTableMode('LOG_AUDIT')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      auditTableMode === 'LOG_AUDIT'
                        ? 'bg-[#1D4ED8] text-white shadow-xs'
                        : 'bg-white text-[#1E3A8A] border border-[#BFDBFE] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    Tabel 1: Log Audit Sistem ({appState.auditLogs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuditTableMode('TABEL_AUDIT_TRANSAKSI')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      auditTableMode === 'TABEL_AUDIT_TRANSAKSI'
                        ? 'bg-[#1D4ED8] text-white shadow-xs'
                        : 'bg-white text-[#1E3A8A] border border-[#BFDBFE] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    Tabel 2: Audit Siklus Transaksi ({appState.transactions.length})
                  </button>
                </div>
              </div>

              {/* Search Audit Bar pada Layar Audit */}
              <div className="p-4 bg-[#F8FAFF] border-b border-[#DBEAFE] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#1D4ED8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search Audit: ketik No. Bukti, Nama Pelaku, Jabatan (Admin GA/AM/M/GM/Kasi Keu/Dir), Unit, Aksi, atau Waktu Freeze..."
                    className="w-full pl-9 pr-8 py-2 rounded-lg border border-[#BFDBFE] bg-white text-xs font-semibold text-[#0F1B33] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#1D4ED8]"
                  />
                  {auditSearch && (
                    <button
                      type="button"
                      onClick={() => setAuditSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <select
                  value={auditUnitFilter}
                  onChange={(e) =>
                    setAuditUnitFilter(e.target.value as PlantUnitId | 'ALL' | 'HQ')
                  }
                  className="px-3 py-2 rounded-lg border border-[#BFDBFE] bg-white text-xs font-bold text-[#1E3A8A]"
                >
                  <option value="ALL">Semua Unit Plant &amp; HQ</option>
                  <option value="HQ">Headquarter (HQ)</option>
                  {PLANT_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>

                <select
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#BFDBFE] bg-white text-xs font-bold text-[#1E3A8A]"
                >
                  <option value="ALL">Semua Kategori Aksi</option>
                  <option value="BUAT">Pembuatan &amp; Pencatatan Bukti</option>
                  <option value="AJUKAN">Pengajuan Tahap ① (Admin GA)</option>
                  <option value="SETUJU">Keputusan Setuju (Tahap ② &amp; ③)</option>
                  <option value="TOLAK">Keputusan Tolak &amp; Revisi</option>
                  <option value="DANA">Pencairan Dana Dikeluarkan</option>
                </select>
              </div>

              {auditTableMode === 'LOG_AUDIT' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#1D4ED8] text-white uppercase text-[10px]">
                        <th className="py-2.5 px-3 font-extrabold">No</th>
                        <th className="py-2.5 px-3 font-extrabold">Waktu (Freeze WIB)</th>
                        <th className="py-2.5 px-3 font-extrabold">Pelaku &amp; Peran</th>
                        <th className="py-2.5 px-3 font-extrabold">Unit</th>
                        <th className="py-2.5 px-3 font-extrabold">No. Bukti</th>
                        <th className="py-2.5 px-3 font-extrabold">Aksi</th>
                        <th className="py-2.5 px-3 font-extrabold">Status Asal → Tujuan</th>
                        <th className="py-2.5 px-3 font-extrabold">Keterangan</th>
                        <th className="py-2.5 px-3 font-extrabold text-right">Jejak Transaksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lpro-border">
                      {(() => {
                        const filteredLogs = appState.auditLogs.filter((log) => {
                          if (auditUnitFilter !== 'ALL' && log.unit !== auditUnitFilter) {
                            return false;
                          }
                          if (auditActionFilter !== 'ALL') {
                            const actUpper = log.aksi.toUpperCase();
                            if (auditActionFilter === 'BUAT' && !actUpper.includes('BUAT') && !actUpper.includes('CATAT')) return false;
                            if (auditActionFilter === 'AJUKAN' && !actUpper.includes('AJUKAN')) return false;
                            if (auditActionFilter === 'SETUJU' && !actUpper.includes('SETUJU')) return false;
                            if (auditActionFilter === 'TOLAK' && !actUpper.includes('TOLAK') && !actUpper.includes('REVISI')) return false;
                            if (auditActionFilter === 'DANA' && !actUpper.includes('DANA')) return false;
                          }
                          if (auditSearch.trim()) {
                            const q = auditSearch.toLowerCase();
                            return (
                              log.no_bukti.toLowerCase().includes(q) ||
                              log.pelaku_nama.toLowerCase().includes(q) ||
                              log.pelaku_peran.toLowerCase().includes(q) ||
                              log.unit.toLowerCase().includes(q) ||
                              log.aksi.toLowerCase().includes(q) ||
                              log.status_asal.toLowerCase().includes(q) ||
                              log.status_tujuan.toLowerCase().includes(q) ||
                              log.keterangan.toLowerCase().includes(q) ||
                              log.waktu.toLowerCase().includes(q)
                            );
                          }
                          return true;
                        });

                        if (filteredLogs.length === 0) {
                          return (
                            <tr>
                              <td colSpan={9} className="py-8 px-4 text-center text-slate-500">
                                Tidak ada log audit yang cocok dengan pencarian{' '}
                                <strong>"{auditSearch}"</strong>.
                              </td>
                            </tr>
                          );
                        }

                        return filteredLogs.map((log, idx) => {
                          const matchedTx = appState.transactions.find(
                            (t) =>
                              t.no_bukti === log.no_bukti &&
                              (log.unit === 'HQ' || log.unit === 'SISTEM' || t.unit === log.unit)
                          );
                          return (
                            <tr key={log.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-[#1D4ED8] whitespace-nowrap">
                                <span className="inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3 shrink-0" />
                                  {log.waktu}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-900">{log.pelaku_nama}</div>
                                <div className="text-[11px] text-slate-500">{log.pelaku_peran}</div>
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-700">{log.unit}</td>
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                                {log.no_bukti}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-lpro-primary">{log.aksi}</td>
                              <td className="py-2.5 px-3 font-mono text-[11px]">
                                <span className="text-slate-500">{log.status_asal}</span> →{' '}
                                <strong className="text-lpro-success">{log.status_tujuan}</strong>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700">{log.keterangan}</td>
                              <td className="py-2.5 px-3 text-right">
                                {matchedTx ? (
                                  <button
                                    type="button"
                                    onClick={() => setAuditHistoryTxId(matchedTx.id)}
                                    className="px-2.5 py-1 rounded bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                  >
                                    <History className="w-3 h-3" />
                                    Timeline Lengkap
                                  </button>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">-</span>
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#1D4ED8] text-white uppercase text-[10px]">
                        <th className="py-2.5 px-3 font-extrabold text-center">No</th>
                        <th className="py-2.5 px-3 font-extrabold">Plant</th>
                        <th className="py-2.5 px-3 font-extrabold">No. Bukti &amp; Jenis</th>
                        <th className="py-2.5 px-3 font-extrabold">Waktu Freeze Dibuat</th>
                        <th className="py-2.5 px-3 font-extrabold">Pembuat</th>
                        <th className="py-2.5 px-3 font-extrabold">Keterangan Transaksi</th>
                        <th className="py-2.5 px-3 font-extrabold text-right">Nominal</th>
                        <th className="py-2.5 px-3 font-extrabold text-center">① Diajukan</th>
                        <th className="py-2.5 px-3 font-extrabold text-center">② Diperiksa</th>
                        <th className="py-2.5 px-3 font-extrabold text-center">③ Disahkan</th>
                        <th className="py-2.5 px-3 font-extrabold text-center">Dana Keluar</th>
                        <th className="py-2.5 px-3 font-extrabold">Status</th>
                        <th className="py-2.5 px-3 font-extrabold text-right">Detail Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lpro-border">
                      {(() => {
                        const filteredTxs = appState.transactions.filter((tx) => {
                          if (auditUnitFilter !== 'ALL' && auditUnitFilter !== 'HQ') {
                            if (tx.unit !== auditUnitFilter) return false;
                          }
                          if (auditSearch.trim()) {
                            const q = auditSearch.toLowerCase();
                            const plantName =
                              PLANT_UNITS.find((p) => p.id === tx.unit)?.name.toLowerCase() || '';
                            return (
                              tx.no_bukti.toLowerCase().includes(q) ||
                              tx.keterangan.toLowerCase().includes(q) ||
                              tx.dibuat_oleh_nama.toLowerCase().includes(q) ||
                              tx.status.toLowerCase().includes(q) ||
                              tx.waktu_dibuat.toLowerCase().includes(q) ||
                              plantName.includes(q)
                            );
                          }
                          return true;
                        });

                        if (filteredTxs.length === 0) {
                          return (
                            <tr>
                              <td colSpan={13} className="py-8 px-4 text-center text-slate-500">
                                Tidak ada data pada Tabel Audit Siklus Transaksi yang cocok dengan{' '}
                                <strong>"{auditSearch}"</strong>.
                              </td>
                            </tr>
                          );
                        }

                        return filteredTxs.map((tx, idx) => {
                          const plantShort =
                            PLANT_UNITS.find((p) => p.id === tx.unit)?.shortName || tx.unit;
                          const txApps = appState.approvals.filter((a) => a.transaksi_id === tx.id);
                          const t2Setuju = txApps.filter(
                            (a) => a.tahap === '② Diperiksa' && a.keputusan === 'Setuju'
                          ).length;
                          const t3Setuju = txApps.filter(
                            (a) => a.tahap === '③ Disahkan' && a.keputusan === 'Setuju'
                          ).length;

                          return (
                            <tr key={tx.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-700">
                                {plantShort}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                                {tx.no_bukti}{' '}
                                <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] text-[10px]">
                                  {tx.jenis}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-[#1D4ED8] whitespace-nowrap">
                                <span className="inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3 shrink-0" />
                                  {tx.waktu_dibuat}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-800">
                                {tx.dibuat_oleh_nama}
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 max-w-xs">
                                {tx.keterangan}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                                {formatRpPettyCash(tx.nominal)}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                                {tx.jenis === 'KM'
                                  ? 'Langsung'
                                  : tx.tanggal_pengajuan_admin || 'Draft'}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[11px]">
                                {tx.jenis === 'KM' ? '-' : `${t2Setuju}/3 Setuju`}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[11px]">
                                {tx.jenis === 'KM' ? '-' : `${t3Setuju}/2 Setuju`}
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                                {tx.tanggal_dana_keluar || '-'}
                              </td>
                              <td className="py-2.5 px-3">{renderStatusBadge(tx.status)}</td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setAuditHistoryTxId(tx.id)}
                                  className="px-2.5 py-1 rounded bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                >
                                  <History className="w-3 h-3" />
                                  Timeline Audit
                                </button>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================================================================
            LAYAR 7: PENGATURAN (Khusus Admin Sistem: Pengguna, Plant, Jenjang, Reset Data Demo)
        =================================================================== */}
        {activeTab === 'PENGATURAN' && currentUser.peran === 'ADMIN_SISTEM' && (
          <div className="space-y-6">
            {/* Konfigurasi Jenjang Persetujuan */}
            <div className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-5 shadow-lpro-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-lpro-title flex items-center gap-2">
                    <Layers className="w-4 h-4 text-lpro-primary" />
                    Konfigurasi Jenjang Persetujuan (Editable oleh Admin Sistem)
                  </h2>
                  <p className="text-xs text-lpro-muted">
                    Default: Admin GA (① Diajukan) → AM → M → GM (② Diperiksa) → Kasi Keu → Dir. Finance (③ Disahkan). Nama status "Menunggu X" dibentuk otomatis dari label jabatan di bawah ini.
                  </p>
                </div>
                <button
                  onClick={handleResetDemoData}
                  className="lpro-btn-danger px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Data Demo
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {appState.jenjangConfig.map((step) => (
                  <div
                    key={step.jabatanKode}
                    className="p-3.5 rounded-xl border border-[#DBEAFE] bg-lpro-primary-tint/50 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-lpro-primary">Urutan #{step.urutan}</span>
                      <span className="px-2 py-0.5 rounded bg-white text-lpro-primary border border-[#BFDBFE] font-bold text-[10px]">
                        {step.tahap}
                      </span>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-lpro-body mb-1">
                        Label Jabatan ({step.jabatanKode})
                      </label>
                      <input
                        type="text"
                        value={step.jabatanLabel}
                        onChange={(e) =>
                          handleUpdateJenjangLabel(step.jabatanKode, e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-[#BFDBFE] text-xs font-bold bg-white"
                      />
                    </div>
                    <div className="text-[11px] text-lpro-muted">
                      Status: <strong>Menunggu {step.jabatanLabel}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Manajemen Pengguna & Validasi Peran/Lokasi (Bagian 2.C) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAddOrValidateUser}
                className="lpro-card bg-lpro-surface rounded-xl border border-lpro-border p-5 shadow-lpro-card space-y-3.5"
              >
                <h3 className="text-sm font-extrabold text-lpro-title flex items-center gap-2">
                  <Users className="w-4 h-4 text-lpro-primary" />
                  Tambah Pengguna &amp; Uji Validasi Peran
                </h3>
                <p className="text-xs text-lpro-muted">
                  Sistem memvalidasi aturan Bagian 2: pengguna HQ tidak boleh berperan GA, dan pengguna GA/Plant tidak boleh berperan pejabat HQ.
                </p>

                <div>
                  <label className="block text-xs font-bold text-lpro-body mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Contoh: Hendro Siswanto"
                    className="w-full px-3 py-2 rounded-lg border border-lpro-border text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-lpro-body mb-1">
                    Username Login *
                  </label>
                  <input
                    type="text"
                    value={newUserUsername}
                    onChange={(e) => setNewUserUsername(e.target.value)}
                    placeholder="hendro.siswanto"
                    className="w-full px-3 py-2 rounded-lg border border-lpro-border text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-lpro-body mb-1">
                    Atribut Lokasi *
                  </label>
                  <select
                    value={newUserLocation}
                    onChange={(e) => setNewUserLocation(e.target.value as UserLocationType)}
                    className="w-full px-3 py-2 rounded-lg border border-lpro-border text-xs font-bold bg-white"
                  >
                    <option value="Plant">Plant (Unit Buku Kas)</option>
                    <option value="Headquarter">Headquarter (HQ — Bukan Unit Buku Kas)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-lpro-body mb-1">
                    Peran *
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as PettyCashRole)}
                    className="w-full px-3 py-2 rounded-lg border border-lpro-border text-xs font-bold bg-white"
                  >
                    <option value="ADMIN_GA">Admin GA (Plant)</option>
                    <option value="STAFF_GA">Staff GA (Plant)</option>
                    <option value="AM">AM (Headquarter)</option>
                    <option value="M">M (Headquarter)</option>
                    <option value="GM">GM (Headquarter)</option>
                    <option value="KASI_KEU">Kasi Keu / AR-Keu (Headquarter)</option>
                    <option value="DIR_FINANCE">Dir. Finance (Headquarter)</option>
                    <option value="ADMIN_SISTEM">Admin Sistem (GA)</option>
                  </select>
                </div>

                {newUserLocation === 'Plant' && newUserRole !== 'ADMIN_SISTEM' && (
                  <div>
                    <label className="block text-xs font-bold text-lpro-body mb-1">
                      Penugasan Unit Plant *
                    </label>
                    <select
                      value={newUserUnit}
                      onChange={(e) => setNewUserUnit(e.target.value as PlantUnitId)}
                      className="w-full px-3 py-2 rounded-lg border border-lpro-border text-xs font-bold bg-white"
                    >
                      {PLANT_UNITS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  className="lpro-btn-primary w-full py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold"
                >
                  Simpan Pengguna Baru
                </button>
              </form>

              {/* Tabel Daftar Pengguna & Penugasan Plant */}
              <div className="lg:col-span-2 lpro-card bg-lpro-surface rounded-xl border border-lpro-border shadow-lpro-card overflow-hidden">
                <div className="px-5 py-4 bg-lpro-primary-tint border-b border-[#DBEAFE] flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-lpro-title">
                      Daftar Pengguna &amp; Penugasan Unit (Semua Password: demo123)
                    </h3>
                    <p className="text-xs text-lpro-muted">
                      Setiap Plant dijamin memiliki minimal 1 Admin GA aktif.
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#EFF6FF]/70 text-[#1E40AF] border-b border-[#DBEAFE] uppercase text-[11px]">
                        <th className="py-2.5 px-3 font-extrabold">Nama</th>
                        <th className="py-2.5 px-3 font-extrabold">Peran</th>
                        <th className="py-2.5 px-3 font-extrabold">Lokasi</th>
                        <th className="py-2.5 px-3 font-extrabold">Unit Buku Kas</th>
                        <th className="py-2.5 px-3 font-extrabold">Status</th>
                        <th className="py-2.5 px-3 font-extrabold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-lpro-border">
                      {appState.users.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-lpro-title">
                            {u.nama}
                            <div className="text-[10px] font-mono text-lpro-muted">
                              @{u.username}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-lpro-primary">
                            {ROLE_LABELS_PETTY_CASH[u.peran]}
                          </td>
                          <td className="py-2.5 px-3">{u.lokasi}</td>
                          <td className="py-2.5 px-3 font-semibold">
                            {u.unit === 'ALL_PLANTS'
                              ? 'Semua Plant'
                              : u.unit
                              ? PLANT_UNITS.find((p) => p.id === u.unit)?.shortName
                              : 'Headquarter (Tanpa Kas)'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                u.aktif
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {u.aktif ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => handleToggleUserActive(u)}
                              className="px-2.5 py-1 rounded bg-lpro-primary-tint hover:bg-[#DBEAFE] text-lpro-primary border border-[#BFDBFE] font-bold"
                            >
                              {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
        </main>
      </div>

      {/* =====================================================================
          MODAL DETAIL TRANSAKSI & RIWAYAT PERSETUJUAN
      ===================================================================== */}
      {detailTransaction && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-blue-200 overflow-hidden">
            <div
              style={{ background: PETTY_CASH_THEME.headerGradient }}
              className="px-5 py-4 text-white flex items-center justify-between"
            >
              <div>
                <h3 className="text-sm font-extrabold">
                  Detail Transaksi {detailTransaction.no_bukti} —{' '}
                  {PLANT_UNITS.find((p) => p.id === detailTransaction.unit)?.name}
                </h3>
                <p className="text-xs text-slate-300">
                  Waktu dibuat (read-only): {detailTransaction.waktu_dibuat}
                </p>
              </div>
              <button
                onClick={() => setDetailTxId(null)}
                className="text-slate-300 hover:text-white font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">No. Bukti / Jenis:</span>
                  <strong className="text-slate-900 font-mono text-sm">
                    {detailTransaction.no_bukti} ({detailTransaction.jenis})
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Tanggal Transaksi:</span>
                  <strong className="text-slate-900">{detailTransaction.tanggal_transaksi}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Nominal:</span>
                  <strong className="text-slate-900 font-mono text-sm">
                    {formatRpPettyCash(detailTransaction.nominal)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Dibuat Oleh:</span>
                  <strong className="text-slate-900">{detailTransaction.dibuat_oleh_nama}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Status Saat Ini:</span>
                  <div className="mt-0.5">{renderStatusBadge(detailTransaction.status)}</div>
                </div>
                <div>
                  <span className="text-slate-500 block">Tanggal Dana Keluar:</span>
                  <strong className="text-slate-900">
                    {detailTransaction.tanggal_dana_keluar || '-'}
                  </strong>
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-700 mb-1">Keterangan:</div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">
                  {detailTransaction.keterangan}
                </div>
              </div>

              {detailTransaction.jenis === 'KB' && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-amber-800 block">Peminjam:</span>
                    <strong>{detailTransaction.peminjam}</strong>
                  </div>
                  <div>
                    <span className="text-amber-800 block">Rincian Uang:</span>
                    <strong className="font-mono">
                      {formatRpPettyCash(detailTransaction.rincian_uang || 0)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-amber-800 block">Rincian Bon:</span>
                    <strong className="font-mono">
                      {formatRpPettyCash(detailTransaction.rincian_bon || 0)}
                    </strong>
                  </div>
                </div>
              )}

              {detailTransaction.alasan_tolak && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900">
                  <div className="font-extrabold">
                    Alasan Penolakan ({detailTransaction.ditolak_oleh}):
                  </div>
                  <p className="mt-1 font-semibold">"{detailTransaction.alasan_tolak}"</p>
                </div>
              )}

              {/* Tabel Riwayat Persetujuan Berjenjang */}
              {(detailTransaction.jenis === 'KK' || detailTransaction.jenis === 'KB') && (
                <div>
                  <div className="font-extrabold text-slate-800 mb-2 uppercase">
                    Riwayat Persetujuan Berjenjang (① Diajukan → ② Diperiksa → ③ Disahkan)
                  </div>
                  <table className="w-full text-left border-collapse border border-slate-200">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="py-2 px-2.5 border border-slate-200">Tahap</th>
                        <th className="py-2 px-2.5 border border-slate-200">Jabatan</th>
                        <th className="py-2 px-2.5 border border-slate-200">Pejabat</th>
                        <th className="py-2 px-2.5 border border-slate-200">Keputusan</th>
                        <th className="py-2 px-2.5 border border-slate-200">Tgl Keputusan</th>
                        <th className="py-2 px-2.5 border border-slate-200">Catatan</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-emerald-50/40">
                        <td className="py-2 px-2.5 border border-slate-200 font-bold">
                          ① Diajukan
                        </td>
                        <td className="py-2 px-2.5 border border-slate-200 font-bold">Admin GA</td>
                        <td className="py-2 px-2.5 border border-slate-200">
                          {detailTransaction.tanggal_pengajuan_admin
                            ? detailTransaction.dibuat_oleh_nama
                            : '-'}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-200 font-bold text-emerald-700">
                          {detailTransaction.tanggal_pengajuan_admin ? 'Diajukan' : 'Draft'}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-200 font-mono">
                          {detailTransaction.tanggal_pengajuan_admin || '-'}
                        </td>
                        <td className="py-2 px-2.5 border border-slate-200">
                          Pengajuan awal GA Plant
                        </td>
                      </tr>
                      {detailApprovals.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 px-2.5 border border-slate-200 font-semibold">
                            {row.tahap}
                          </td>
                          <td className="py-2 px-2.5 border border-slate-200 font-bold">
                            {row.jabatan}
                          </td>
                          <td className="py-2 px-2.5 border border-slate-200">
                            {row.pejabat_nama || '-'}
                          </td>
                          <td className="py-2 px-2.5 border border-slate-200 font-bold">
                            <span
                              className={
                                row.keputusan === 'Setuju'
                                  ? 'text-emerald-700'
                                  : row.keputusan === 'Tolak'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }
                            >
                              {row.keputusan}
                            </span>
                          </td>
                          <td className="py-2 px-2.5 border border-slate-200 font-mono">
                            {row.tanggal_persetujuan || '-'}
                          </td>
                          <td className="py-2 px-2.5 border border-slate-200">
                            {row.catatan || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-lpro-primary-tint border-t border-[#DBEAFE] flex flex-wrap items-center justify-between gap-2">
              {canCurrentUserApproveTx(detailTransaction) ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-[#1E3A8A]">
                    Giliran Approval Anda ({ROLE_LABELS_PETTY_CASH[currentUser.peran]}):
                  </span>
                  <button
                    onClick={() => {
                      ensureApprovalTimestampFrozen(detailTransaction.id);
                      handleExecutiveDecision(detailTransaction, 'Setuju');
                      setDetailTxId(null);
                    }}
                    className="lpro-btn-primary px-3.5 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Setuju
                  </button>
                  <button
                    onClick={() => {
                      const frozen = ensureApprovalTimestampFrozen(detailTransaction.id);
                      setRejectFrozenTime(frozen);
                      setRejectModalTx(detailTransaction);
                      setRejectReasonInput('');
                      setDetailTxId(null);
                    }}
                    className="lpro-btn-danger px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Tolak
                  </button>
                </div>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = detailTransaction.id;
                    setDetailTxId(null);
                    setAuditHistoryTxId(targetId);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-xs font-extrabold flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  Riwayat Audit Diperluas (Timeline Lengkap)
                </button>
                <button
                  onClick={() => setDetailTxId(null)}
                  className="lpro-btn-primary px-4 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL RIWAYAT AUDIT DIPERLUAS (KRONOLOGI PEMBUATAN → PENCAIRAN DANA)
      ===================================================================== */}
      {auditHistoryTransaction && (
        <TransactionAuditHistoryModal
          transaction={auditHistoryTransaction}
          approvals={appState.approvals}
          auditLogs={appState.auditLogs}
          allTransactions={appState.transactions}
          jenjangConfig={appState.jenjangConfig}
          onClose={() => setAuditHistoryTxId(null)}
          onOpenDetailModal={(txId) => setDetailTxId(txId)}
        />
      )}

      {/* =====================================================================
          MODAL TOLAK TRANSAKSI (Alasan Wajib — Aturan Bisnis #2 + Auto-Freeze Waktu)
      ===================================================================== */}
      {rejectModalTx && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 print:hidden">
          <div className="bg-lpro-surface rounded-2xl max-w-md w-full shadow-2xl border border-lpro-border overflow-hidden">
            <div className="px-5 py-4 bg-lpro-danger text-white flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                Tolak Transaksi {rejectModalTx.no_bukti} (Alasan Wajib)
              </h3>
              <button
                onClick={() => {
                  setRejectModalTx(null);
                  setRejectFrozenTime(null);
                }}
                className="text-red-200 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 flex items-center justify-between">
                <span className="font-bold text-amber-900 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  Waktu Penolakan (Ter-Freeze):
                </span>
                <span className="font-mono font-extrabold text-amber-950">
                  {activeDate} {rejectFrozenTime || liveClockWib}
                </span>
              </div>
              <p className="text-lpro-body">
                Masukkan alasan penolakan untuk <strong>{rejectModalTx.no_bukti}</strong> ({rejectModalTx.keterangan}). Status akan berubah menjadi <strong>Ditolak</strong> dan dikembalikan ke GA Plant beserta notifikasi.
              </p>
              <textarea
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => {
                  if (!rejectFrozenTime) {
                    setRejectFrozenTime(formatCurrentHmsWib());
                  }
                  setRejectReasonInput(e.target.value);
                }}
                placeholder="Contoh: Lampirkan 3 penawaran harga"
                className="w-full px-3 py-2 rounded-lg border border-lpro-border text-xs font-semibold"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setRejectModalTx(null);
                    setRejectFrozenTime(null);
                  }}
                  className="lpro-btn-secondary px-3.5 py-1.5 rounded-lg border border-lpro-border text-lpro-body font-bold"
                >
                  Batal
                </button>
                <button
                  onClick={() =>
                    handleExecutiveDecision(rejectModalTx, 'Tolak', rejectReasonInput)
                  }
                  className="px-4 py-1.5 rounded-lg bg-lpro-danger hover:opacity-90 text-white font-bold"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL LOGIN DEMO (Password Semua Akun: demo123)
      ===================================================================== */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 print:hidden">
          <div className="bg-lpro-surface rounded-2xl max-w-md w-full shadow-2xl border border-[#DBEAFE] overflow-hidden">
            <div
              style={{ background: PETTY_CASH_THEME.headerGradient }}
              className="px-5 py-4 text-white flex items-center justify-between"
            >
              <h3 className="text-sm font-extrabold text-white">
                Login Demo Sistem Kas Kecil — PT Indoprima Gemilang
              </h3>
              <button
                onClick={() => setIsLoginModalOpen(false)}
                className="text-blue-100 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const found = appState.users.find(
                  (u) =>
                    u.aktif &&
                    u.username.toLowerCase() === loginUsername.trim().toLowerCase() &&
                    u.password === loginPassword
                );
                if (!found) {
                  setLoginError('Username tidak ditemukan atau password salah (gunakan: demo123).');
                  return;
                }
                setCurrentUserId(found.id);
                setIsLoginModalOpen(false);
                showToastMsg('success', `Selamat datang, ${found.nama} (${ROLE_LABELS_PETTY_CASH[found.peran]})!`);
              }}
              className="p-5 space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pilih Akun Demo atau Ketik Username
                </label>
                <select
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-semibold bg-white"
                >
                  {appState.users
                    .filter((u) => u.aktif)
                    .map((u) => (
                      <option key={u.id} value={u.username}>
                        {u.nama} (@{u.username}) — {ROLE_LABELS_PETTY_CASH[u.peran]}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Password (Default: demo123)
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              {loginError && (
                <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 font-semibold">
                  {loginError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLoginModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-bold"
                >
                  Masuk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
