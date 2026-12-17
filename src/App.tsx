import React, { useState, useMemo, useEffect } from 'react';
import {
  UserRole,
  UserProfile,
  OrderItem,
  OrderStatus,
  Vehicle,
  Driver,
  DefectTicket,
  DefectStatus,
  PreventiveAlert,
  WorkOrder,
  WorkOrderStatus,
  AuditLogItem,
  NotificationItem,
  VehicleChecksheet,
  ChecksheetTemplateItem,
  UnexpectedTask,
  UnexpectedTaskRules,
  UnexpectedTaskOptionChoice,
  ROLE_LABELS,
} from './types';
import {
  INITIAL_VEHICLES,
  INITIAL_DRIVERS,
  INITIAL_ORDERS,
  INITIAL_DEFECT_TICKETS,
  INITIAL_PREVENTIVE_ALERTS,
  INITIAL_WORK_ORDERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  resolveUserProfile,
} from './data/mockData';
import {
  INITIAL_CHECKSHEETS,
  INITIAL_CHECKSHEET_TEMPLATES,
} from './data/checksheetData';
import {
  INITIAL_UNEXPECTED_TASKS,
  DEFAULT_UNEXPECTED_TASK_RULES,
} from './data/unexpectedTasksData';
import { generateDailySimulation } from './data/liveDummy';
import { useNow } from './hooks/useNow';
import {
  getDefaultIMoveMenuForRole,
  isIMoveMenuAllowedForRole,
  authorizeIMoveEntry,
  canAccessPettyCashInMyIpg,
  authorizePettyCashEntry,
  isNonGaAdminProfile,
  IrgaSubDivisionId,
} from './utils/rbac';
import { SessionProvider, useSession } from './context/SessionContext';

// Views
import { LoginView } from './views/LoginView';
import { IrgaLandingView, PortalSection } from './views/IrgaLandingView';
import { DashboardView } from './views/DashboardView';
import { CreateOrderView } from './views/CreateOrderView';
import { OrdersView } from './views/OrdersView';
import { SmartAssignmentView } from './views/SmartAssignmentView';
import { HourlyScheduleView } from './views/HourlyScheduleView';
import { AvailabilityView } from './views/AvailabilityView';
import { MultiTripView } from './views/MultiTripView';
import { LiveTrackingView } from './views/LiveTrackingView';
import {
  UnexpectedTasksView,
  RecordUnexpectedTaskModal,
} from './views/UnexpectedTasksView';
import { VehiclesView } from './views/VehiclesView';
import { DriversView } from './views/DriversView';
import { ChecksheetView } from './views/ChecksheetView';
import { DefectTicketsView } from './views/DefectTicketsView';
import { PreventiveAlertsView } from './views/PreventiveAlertsView';
import { WorkOrdersView } from './views/WorkOrdersView';
import { AnalyticsView } from './views/AnalyticsView';
import { SatisfactionView } from './views/SatisfactionView';
import { MasterDataView } from './views/MasterDataView';
import { RolesPermissionsView } from './views/RolesPermissionsView';
import { SystemRulesView } from './views/SystemRulesView';
import { AuditLogView } from './views/AuditLogView';
import { LProView } from './views/LProView';
import { PelaporanPerusahaanView } from './modules/lpro/PelaporanPerusahaanView';

// Layout & Modals
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { Drawer, DrawerContent } from './components/layout/Drawer';
import { FullscreenPresentationBar } from './components/layout/FullscreenPresentationBar';
import { AssignVehicleModal } from './components/modals/AssignVehicleModal';
import { CreateDefectModal } from './components/modals/CreateDefectModal';
import { CreateOrderModal } from './components/modals/CreateOrderModal';
import { SpjPdfModal } from './components/modals/SpjPdfModal';
import { ICrewWorkspace } from './modules/icrew';
import { PettyCashApp } from './modules/petty-cash/PettyCashApp';
import { PettyCashUser } from './modules/petty-cash/types';

function mapUserRoleToLProNik(role: UserRole, usernameHint?: string): string {
  return resolveUserProfile(role, usernameHint || '').nik;
}

function mapPettyCashRoleToPortalRole(pettyRole: PettyCashUser['peran']): UserRole {
  switch (pettyRole) {
    case 'ADMIN_GA':
    case 'ADMIN_SISTEM':
      return 'ADMIN_GA';
    case 'STAFF_GA':
      return 'STAF_GA';
    case 'DIR_FINANCE':
    case 'GM':
      return 'TOP_MANAGEMENT';
    case 'AM':
    case 'M':
    case 'KASI_KEU':
    default:
      return 'MANAJERIAL_IRGA_UP';
  }
}

const AppContent: React.FC = () => {
  const session = useSession();

  // Authentication & Portal Navigation State — Runtut dari Login MY IPG -> Portal MY IPG -> Modul (I-MOVE, I-CREW, L-PRO, PETTY CASH)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('my_ipg_sso_authenticated') === 'true';
    } catch {
      return false;
    }
  });
  const [loggedInRole, setLoggedInRole] = useState<UserRole>(() => {
    try {
      return (sessionStorage.getItem('my_ipg_sso_role') as UserRole) || 'MANAJERIAL_IRGA_UP';
    } catch {
      return 'MANAJERIAL_IRGA_UP';
    }
  });
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    try {
      return (sessionStorage.getItem('my_ipg_sso_role') as UserRole) || 'MANAJERIAL_IRGA_UP';
    } catch {
      return 'MANAJERIAL_IRGA_UP';
    }
  });
  const [usernameHint, setUsernameHint] = useState<string>(() => {
    try {
      return sessionStorage.getItem('my_ipg_sso_username') || 'manager';
    } catch {
      return 'manager';
    }
  });
  const [workspaceMode, setWorkspaceMode] = useState<'portal' | 'imove' | 'icrew' | 'pettycash'>('portal');
  const [portalSection, setPortalSection] = useState<PortalSection>('my-ipg');
  const [irgaInitialSubDivision, setIrgaInitialSubDivision] = useState<IrgaSubDivisionId | null>(null);

  // I-MOVE Navigation & Layout State
  const [currentMenu, setCurrentMenu] = useState<string>('Dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Real-time / Simulated WIB Clock
  const {
    evaluatedNow,
    wib,
    lastEvaluatedTimeStr,
    speed: simSpeed,
    setSpeed: setSimSpeed,
    isSimulated,
    isOutsideOperationalHours,
    jumpToTimeWib,
    resetToRealTime,
  } = useNow(7, 17);

  const [selectedDate, setSelectedDate] = useState<string>(() => wib.dateStr);

  // Core Operational Data State
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [drivers, setDrivers] = useState<Driver[]>(INITIAL_DRIVERS);
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [defects, setDefects] = useState<DefectTicket[]>(INITIAL_DEFECT_TICKETS);
  const [preventives] = useState<PreventiveAlert[]>(INITIAL_PREVENTIVE_ALERTS);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(INITIAL_WORK_ORDERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [checksheets, setChecksheets] =
    useState<VehicleChecksheet[]>(INITIAL_CHECKSHEETS);
  const [checksheetTemplates, setChecksheetTemplates] = useState<
    ChecksheetTemplateItem[]
  >(INITIAL_CHECKSHEET_TEMPLATES);
  const [unexpectedTasks, setUnexpectedTasks] = useState<UnexpectedTask[]>(
    INITIAL_UNEXPECTED_TASKS
  );
  const [unexpectedRules, setUnexpectedRules] = useState<UnexpectedTaskRules>(
    DEFAULT_UNEXPECTED_TASK_RULES
  );

  // Sub-view filters & contexts
  const [ordersInitialTab, setOrdersInitialTab] = useState<string | undefined>(
    undefined
  );
  const [vehiclesGroupFilter, setVehiclesGroupFilter] = useState<
    string | undefined
  >(undefined);
  const [vehiclesStatusFilter, setVehiclesStatusFilter] = useState<
    string | undefined
  >(undefined);
  const [smartAssignOrderId, setSmartAssignOrderId] = useState<
    string | undefined
  >(undefined);
  const [replacementContext, setReplacementContext] = useState<{
    nopol: string;
    vehicleName: string;
    vehicleGroup: string;
    tripCode?: string;
    blockedReason?: string;
  } | null>(null);

  // Drawers & Modals
  const [drawerContent, setDrawerContent] = useState<DrawerContent>(null);
  const [assignModalOrder, setAssignModalOrder] = useState<OrderItem | null>(
    null
  );
  const [isCreateDefectOpen, setIsCreateDefectOpen] = useState<boolean>(false);
  const [isCreateOrderModalOpen, setIsCreateOrderModalOpen] =
    useState<boolean>(false);
  const [spjModalOrder, setSpjModalOrder] = useState<OrderItem | null>(null);
  const [unexpectedModalState, setUnexpectedModalState] = useState<{
    isOpen: boolean;
    orderId?: string;
    vehicleId?: string;
  }>({ isOpen: false });

  const [sessionSnapshotProfile, setSessionSnapshotProfile] =
    useState<UserProfile | null>(null);

  const userProfile: UserProfile = useMemo(
    () => sessionSnapshotProfile || resolveUserProfile(currentRole, usernameHint),
    [sessionSnapshotProfile, currentRole, usernameHint]
  );

  // Pastikan sesi global (L-PRO, Kontrak Saya, Payroll & Personel) selalu sinkron dengan personel login aktif
  useEffect(() => {
    if (isAuthenticated && userProfile?.nik && session.currentUser?.nik !== userProfile.nik) {
      session.login(userProfile.nik);
    }
  }, [isAuthenticated, userProfile?.nik, session]);

  // Detect direct URL / deep link / hash navigation to I-CREW (e.g., ?workspace=icrew, ?module=icrew, #/icrew, #icrew)
  useEffect(() => {
    const checkICrewDeepLink = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const ws = (params.get('workspace') || params.get('module') || '').toLowerCase();
        const hash = (window.location.hash || '').toLowerCase();
        if (
          ws === 'icrew' ||
          hash === '#icrew' ||
          hash.startsWith('#/icrew') ||
          hash.startsWith('#icrew/')
        ) {
          setWorkspaceMode('icrew');
        }
      } catch {
        // Ignore URL parsing errors
      }
    };
    checkICrewDeepLink();
    window.addEventListener('hashchange', checkICrewDeepLink);
    window.addEventListener('popstate', checkICrewDeepLink);
    return () => {
      window.removeEventListener('hashchange', checkICrewDeepLink);
      window.removeEventListener('popstate', checkICrewDeepLink);
    };
  }, []);

  // Daily Simulation Data
  const dailySim = useMemo(
    () => generateDailySimulation(selectedDate, evaluatedNow, 7, 17),
    [selectedDate, evaluatedNow]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const addAuditLog = (action: string, module: string, details: string) => {
    const newLog: AuditLogItem = {
      id: `log-${Date.now()}`,
      timestamp: `${wib.dateStr} ${wib.timeStr}`,
      userName: userProfile.name,
      userRole: ROLE_LABELS[currentRole],
      ipAddress: '192.168.10.45',
      action,
      module,
      details,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Login & Logout Handlers (Snapshot level jabatan pada sesi login)
  const handleLogin = (role: UserRole, username?: string) => {
    const resolved = resolveUserProfile(role, username || '');
    setSessionSnapshotProfile({ ...resolved });
    setLoggedInRole(role);
    setCurrentRole(role);
    setUsernameHint(username || '');
    setIsAuthenticated(true);
    try {
      sessionStorage.setItem('my_ipg_sso_authenticated', 'true');
      sessionStorage.setItem('my_ipg_sso_role', role);
      sessionStorage.setItem('my_ipg_sso_username', username || '');
    } catch {
      // Ignore storage errors
    }

    // Check if login was triggered on a deep link to I-CREW
    let openICrewDirectly = false;
    try {
      const params = new URLSearchParams(window.location.search);
      const ws = (params.get('workspace') || params.get('module') || '').toLowerCase();
      const hash = (window.location.hash || '').toLowerCase();
      if (
        ws === 'icrew' ||
        hash === '#icrew' ||
        hash.startsWith('#/icrew') ||
        hash.startsWith('#icrew/')
      ) {
        openICrewDirectly = true;
      }
    } catch {
      // Ignore
    }

    setWorkspaceMode(openICrewDirectly ? 'icrew' : 'portal');
    setPortalSection('my-ipg');
    setCurrentMenu(getDefaultIMoveMenuForRole(role));
    session.login(resolved.nik);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setSessionSnapshotProfile(null);
    setDrawerContent(null);
    setWorkspaceMode('portal');
    setPortalSection('my-ipg');
    try {
      sessionStorage.removeItem('my_ipg_sso_authenticated');
      sessionStorage.removeItem('my_ipg_sso_role');
      sessionStorage.removeItem('my_ipg_sso_username');
    } catch {
      // Ignore storage errors
    }
    session.logout();
  };

  const handleChangeRole = (newRole: UserRole, customHint?: string) => {
    const nextHint =
      customHint !== undefined
        ? customHint
        : newRole === loggedInRole
        ? usernameHint
        : '';
    const resolved = resolveUserProfile(newRole, nextHint);
    setUsernameHint(nextHint);
    setSessionSnapshotProfile({ ...resolved });
    setCurrentRole(newRole);
    try {
      sessionStorage.setItem('my_ipg_sso_role', newRole);
      sessionStorage.setItem('my_ipg_sso_username', nextHint);
    } catch {
      // Ignore storage errors
    }
    session.login(resolved.nik);

    if (workspaceMode === 'pettycash' && !canAccessPettyCashInMyIpg(newRole, resolved)) {
      setWorkspaceMode('portal');
      showToast(
        'Akses Ditolak (RBAC): Role ini tidak memiliki menu atau akses ke Buku Kas Kecil (Petty Cash).'
      );
      return;
    }

    if (workspaceMode === 'imove') {
      if (!isIMoveMenuAllowedForRole(currentMenu, newRole)) {
        setCurrentMenu(getDefaultIMoveMenuForRole(newRole));
      }
    }
  };

  const handleEnterPettyCash = () => {
    const auth = authorizePettyCashEntry(currentRole, userProfile);
    if (!auth.allowed) {
      showToast(
        auth.reason ||
          'Akses Ditolak (RBAC): Fitur Buku Kas Kecil (Petty Cash) hanya ada pada GA Operational (Admin/Staff GA) serta AM, M, GM, Kasi Keuangan, dan Dir. Finansial.'
      );
      return;
    }
    setWorkspaceMode('pettycash');
  };

  const handleEnterIMove = () => {
    const auth = authorizeIMoveEntry(
      currentRole,
      portalSection === 'irga-landing'
        ? 'IRGA_GA_OPERATIONAL'
        : 'EMPLOYEE_SERVICE_SHORTCUT'
    );
    if (!auth.allowed) {
      showToast(auth.reason || 'Akses ke I-MOVE ditolak.');
      return;
    }
    if (!isIMoveMenuAllowedForRole(currentMenu, currentRole)) {
      setCurrentMenu(getDefaultIMoveMenuForRole(currentRole));
    }
    setWorkspaceMode('imove');
  };

  // Counts for badges
  const pendingOrderCount = useMemo(
    () =>
      orders.filter((o) =>
        [
          'diajukan',
          'direview',
          'menunggu_approval_1',
          'menunggu_approval_2',
          'siap_penugasan',
        ].includes(o.status)
      ).length,
    [orders]
  );

  const urgentDefectCount = useMemo(
    () =>
      defects.filter(
        (d) =>
          (d.priority === 'kritis' || d.priority === 'berat') &&
          d.status !== 'selesai'
      ).length,
    [defects]
  );

  const unhandledNgCount = useMemo(
    () =>
      checksheets.filter((c) => (c.unhandledNgCount || 0) > 0 || c.hasCriticalNg)
        .length,
    [checksheets]
  );

  const pendingUnexpectedCount = useMemo(
    () =>
      unexpectedTasks.filter((t) =>
        ['Dicatat', 'Dianalisis', 'Menunggu Keputusan'].includes(t.status)
      ).length,
    [unexpectedTasks]
  );

  const activeVehicleCount = useMemo(
    () =>
      vehicles.filter((v) => v.status === 'tersedia' || v.status === 'dipakai')
        .length,
    [vehicles]
  );

  // Order Handlers
  const handleApproveOrder1 = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'menunggu_approval_2',
              approval1By: `${userProfile.name} (${ROLE_LABELS[currentRole]})`,
              approval1At: `${wib.dateStr} ${wib.shortTimeStr}`,
            }
          : o
      )
    );
    addAuditLog(
      'APPROVAL_TINGKAT_1',
      'Order Masuk',
      `Menyetujui Tingkat 1 untuk Order ID ${orderId}`
    );
    showToast('Order disetujui pada Tingkat 1.');
  };

  const handleApproveOrder2 = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'siap_penugasan',
              approval2By: `${userProfile.name} (${ROLE_LABELS[currentRole]})`,
              approval2At: `${wib.dateStr} ${wib.shortTimeStr}`,
            }
          : o
      )
    );
    addAuditLog(
      'APPROVAL_TINGKAT_2',
      'Order Masuk',
      `Memberikan persetujuan akhir Tingkat 2 untuk Order ID ${orderId}`
    );
    showToast('Order disetujui Tingkat 2 dan siap ditugaskan.');
  };

  const handleRejectOrder = (orderId: string, reason: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'ditolak',
              rejectionReason: reason,
            }
          : o
      )
    );
    addAuditLog(
      'REJECT_ORDER',
      'Order Masuk',
      `Menolak Order ID ${orderId}: ${reason}`
    );
    showToast('Order telah ditolak.');
  };

  const handleAssignVehicleDriver = (
    orderId: string,
    vehicleId: string,
    driverId: string
  ) => {
    const veh = vehicles.find((v) => v.id === vehicleId);
    const drv = drivers.find((d) => d.id === driverId);
    if (!veh || !drv) return;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'dijadwalkan',
              assignedVehicleId: veh.id,
              assignedVehicleNopol: veh.nopol,
              assignedVehicleModel: `${veh.brand} ${veh.model}`,
              assignedDriverId: drv.id,
              assignedDriverName: drv.name,
            }
          : o
      )
    );
    addAuditLog(
      'PENUGASAN_ARMADA',
      'Smart Assignment',
      `Menugaskan ${veh.nopol} & Driver ${drv.name} pada Order ${orderId}`
    );
    showToast(`Armada ${veh.nopol} & Driver ${drv.name} berhasil ditugaskan.`);
  };

  const handleCreateOrder = (
    newOrderData: Omit<OrderItem, 'id' | 'orderNumber' | 'createdAt' | 'status'>,
    directApprove?: boolean
  ) => {
    const nextNum = 50 + orders.length + 1;
    const exactNowWib = `${wib.dateStr} ${wib.timeStr} WIB`;
    const newOrder: OrderItem = {
      ...newOrderData,
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-2610-00${nextNum}`,
      createdAt: `${wib.dateStr} ${wib.shortTimeStr}`,
      initiationWib: newOrderData.initiationWib || exactNowWib,
      completionWib: newOrderData.completionWib || exactNowWib,
      durationElapsedStr: newOrderData.durationElapsedStr || '00:00:12',
      proportionalRealtimePct: newOrderData.proportionalRealtimePct ?? 100,
      isTimeLocked: true,
      status: directApprove ? 'siap_penugasan' : 'menunggu_approval_1',
    };
    setOrders((prev) => [newOrder, ...prev]);
    addAuditLog(
      'CREATE_ORDER_TIMELOCK',
      'Buat Order Baru',
      `Membuat order ${newOrder.orderNumber} tujuan ${newOrder.destination} | Time Lock Mulai: ${newOrder.initiationWib} → Selesai & Ter-Freeze: ${newOrder.completionWib} (Durasi Aktual: ${newOrder.durationElapsedStr})`
    );
    showToast(
      `Order ${newOrder.orderNumber} berhasil diajukan & Time Lock ter-freeze (${newOrder.durationElapsedStr}).`
    );
    setCurrentMenu('Order Masuk');
    setDrawerContent({ type: 'order', data: newOrder });
  };

  const handleUpdateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    showToast(`Status order diperbarui menjadi ${newStatus}.`);
  };

  // Navigate inside I-MOVE with optional filter
  const handleNavigateMenu = (menu: string, filterParam?: string) => {
    if (menu === 'Order Masuk' && filterParam) {
      setOrdersInitialTab(filterParam);
    } else if (menu === 'Data Kendaraan' && filterParam) {
      setVehiclesStatusFilter(filterParam);
    }
    setCurrentMenu(menu);
  };

  // 1. Render Login View (with corporate video background) when not authenticated
  if (!isAuthenticated) {
    return (
      <LoginView
        onLogin={handleLogin}
        onLoginSuccess={handleLogin}
      />
    );
  }

  // 1B. Render Buku Kas Kecil (Petty Cash) Workspace (MY IPG > IRGA > GA Operational > Petty Cash)
  // Dijaga ketat dengan canAccessPettyCashInMyIpg: hanya GA Operational (Admin/Staff GA) & AM, M, GM, Kasi Keuangan, Dir. Finansial
  if (workspaceMode === 'pettycash' && canAccessPettyCashInMyIpg(currentRole, userProfile)) {
    return (
      <PettyCashApp
        initialRoleHint={currentRole}
        initialUsernameHint={usernameHint || userProfile.name}
        onExitToGaOperational={(activePettyUser) => {
          setIsAuthenticated(true);
          setIrgaInitialSubDivision('GA OPERATIONAL');
          setPortalSection('irga-landing');
          setWorkspaceMode('portal');
          showToast(
            `Kembali ke halaman GA Operational sebagai ${userProfile.name || activePettyUser.nama} (Sesi tetap aktif)`
          );
        }}
        onExitToMyIpg={(activePettyUser) => {
          setIsAuthenticated(true);
          setIrgaInitialSubDivision(null);
          setPortalSection('my-ipg');
          setWorkspaceMode('portal');
          showToast(
            `Berpindah ke Beranda MY IPG sebagai ${userProfile.name || activePettyUser.nama} (Sesi tetap aktif)`
          );
        }}
        onOpenLegacyPortal={() => {
          setIsAuthenticated(true);
          setIrgaInitialSubDivision('GA OPERATIONAL');
          setPortalSection('irga-landing');
          setWorkspaceMode('portal');
        }}
      />
    );
  }

  // 2. Render Portal Mode (MyIPG -> IRGA / IPG ONE -> L-PRO / Insurance & Service / I-MOVE / I-CREW / Petty Cash)
  if (
    workspaceMode === 'portal' ||
    (workspaceMode === 'pettycash' && !canAccessPettyCashInMyIpg(currentRole, userProfile)) ||
    (workspaceMode === 'icrew' && isNonGaAdminProfile(userProfile, currentRole))
  ) {
    return (
      <>
        {toastMessage && (
          <div className="fixed top-4 right-4 z-50 bg-[#0F172A] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 text-xs font-bold flex items-center gap-2">
            <span>{toastMessage}</span>
          </div>
        )}
        <IrgaLandingView
          activeSection={portalSection}
          onChangeSection={(sec) => {
            if (sec === 'my-ipg') {
              setIrgaInitialSubDivision(null);
            }
            setPortalSection(sec);
          }}
          onEnterIMove={handleEnterIMove}
          onEnterICrew={() => {
            if (isNonGaAdminProfile(userProfile, currentRole)) {
              showToast(
                'Akses Ditolak (RBAC): Fitur SOK / SIGAP dihapus untuk seluruh jabatan Admin selain Admin GA.'
              );
              return;
            }
            setWorkspaceMode('icrew');
          }}
          onEnterPettyCash={handleEnterPettyCash}
          initialSubDivision={irgaInitialSubDivision}
          currentRole={currentRole}
          loggedInRole={loggedInRole}
          userProfile={userProfile}
          onChangeRole={handleChangeRole}
          onLogout={handleLogout}
          wibFullLabel={wib.fullDisplayLabel}
          activeVehicleCount={activeVehicleCount}
          pendingOrderCount={pendingOrderCount}
          pendingUnexpectedCount={pendingUnexpectedCount}
          onAccessDenied={(reason) => showToast(reason)}
        />
      </>
    );
  }

  // 2B. Render I-CREW Operational Workspace (MY IPG > IRGA > GA Operational > I-CREW)
  if (workspaceMode === 'icrew') {
    return (
      <ICrewWorkspace
        currentPortalRole={currentRole}
        userProfile={userProfile}
        wibDateStr={wib.dateStr}
        wibTimeStr={wib.timeStr}
        wibFullLabel={wib.fullDisplayLabel}
        onBackToIrga={() => {
          setIrgaInitialSubDivision('GA OPERATIONAL');
          setWorkspaceMode('portal');
          setPortalSection('irga-landing');
        }}
        onBackToMyIpg={() => {
          setIrgaInitialSubDivision(null);
          setWorkspaceMode('portal');
          setPortalSection('my-ipg');
        }}
      />
    );
  }

  // 3. Render I-MOVE Operational Workspace (Standardized to IR LEGAL Navigation Shell)
  return (
    <div className="lpro-theme h-screen max-h-screen overflow-hidden bg-lpro-bg text-lpro-body lpro-app-shell font-sans">
      {toastMessage && (
        <div className="fixed top-4 right-4 z-[var(--z-modal)] bg-[#0F172A] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 text-xs font-bold flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}

      <Sidebar
        currentMenu={currentMenu}
        onSelectMenu={(menu) => setCurrentMenu(menu)}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        currentRole={currentRole}
        userProfile={userProfile}
        pendingOrderCount={pendingOrderCount}
        urgentDefectCount={urgentDefectCount}
        unhandledNgCount={unhandledNgCount}
        pendingUnexpectedCount={pendingUnexpectedCount}
        activeOrderTab={ordersInitialTab}
        onSelectOrderTab={(tab) => setOrdersInitialTab(tab)}
        activeVehicleFilter={vehiclesGroupFilter}
        onSelectVehicleFilter={(grp) => setVehiclesGroupFilter(grp)}
        onLogout={handleLogout}
        onBackToIrga={() => {
          setIrgaInitialSubDivision('GA OPERATIONAL');
          setWorkspaceMode('portal');
          setPortalSection('irga-landing');
        }}
      />

      <div className="app-content-column">
        <TopBar
          currentMenu={currentMenu}
          onSelectMenu={(menu) => setCurrentMenu(menu)}
          currentRole={currentRole}
          loggedInRole={loggedInRole}
          userProfile={userProfile}
          onChangeRole={handleChangeRole}
          onOpenCreateOrder={() => setCurrentMenu('Buat Order Baru')}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          notifications={notifications}
          onSelectNotification={(notif) => {
            setNotifications((prev) =>
              prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
            );
            if (notif.linkMenu) {
              setCurrentMenu(notif.linkMenu);
            }
          }}
          onMarkAllNotificationsRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          wibFullLabel={wib.fullDisplayLabel}
          lastEvaluatedTimeStr={lastEvaluatedTimeStr}
          simSpeed={simSpeed}
          onChangeSimSpeed={setSimSpeed}
          isSimulated={isSimulated}
          isOutsideOperationalHours={isOutsideOperationalHours}
          onJumpToMorningWib={() => jumpToTimeWib(8, 30)}
          onResetToRealTime={resetToRealTime}
          onNavigateMyIpg={() => {
            setIrgaInitialSubDivision(null);
            setWorkspaceMode('portal');
            setPortalSection('my-ipg');
          }}
          onNavigateIrga={() => {
            setIrgaInitialSubDivision('GA OPERATIONAL');
            setWorkspaceMode('portal');
            setPortalSection('irga-landing');
          }}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
        />

        <main className="app-main-area">
          {currentMenu === 'Dashboard' && (
            <DashboardView
              vehicles={vehicles}
              orders={orders}
              drivers={drivers}
              defects={defects}
              preventives={preventives}
              checksheets={checksheets}
              currentRole={currentRole}
              loggedInRole={loggedInRole}
              wibDateStr={selectedDate}
              isOutsideOperationalHours={isOutsideOperationalHours}
              onJumpToMorningWib={() => jumpToTimeWib(8, 30)}
              recentActivities={dailySim.recentActivities}
              simulationStats={dailySim.summaryStats}
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onOpenVehicle={(vehicle) =>
                setDrawerContent({ type: 'vehicle', data: vehicle })
              }
              onOpenCreateOrder={() => setCurrentMenu('Buat Order Baru')}
              onNavigateMenu={handleNavigateMenu}
              onApproveOrder1={handleApproveOrder1}
              onApproveOrder2={handleApproveOrder2}
            />
          )}

          {currentMenu === 'Buat Order Baru' && (
            <CreateOrderView
              vehicles={vehicles}
              drivers={drivers}
              currentRole={currentRole}
              userProfile={userProfile}
              onSubmitOrder={handleCreateOrder}
              onSaveDraft={() => showToast('Draft order berhasil disimpan.')}
              onCancel={() => setCurrentMenu('Order Masuk')}
            />
          )}

          {currentMenu === 'Order Masuk' && (
            <OrdersView
              orders={orders}
              currentRole={currentRole}
              userProfile={userProfile}
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onOpenCreateOrder={() => setCurrentMenu('Buat Order Baru')}
              onApproveOrder1={handleApproveOrder1}
              onApproveOrder2={handleApproveOrder2}
              onRejectOrder={handleRejectOrder}
              onAssignModal={(order) => setAssignModalOrder(order)}
              onNavigateSmartAssignment={(orderId) => {
                setSmartAssignOrderId(orderId);
                setCurrentMenu('Smart Assignment');
              }}
              initialStatusTab={ordersInitialTab}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onOpenSpjPdf={(order) => setSpjModalOrder(order)}
              unexpectedTasks={unexpectedTasks}
              onStartUnexpectedTask={(taskId) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId ? { ...t, status: 'Berjalan' } : t
                  )
                );
                showToast('Tugas tak terduga dimulai.');
              }}
              onCompleteUnexpectedTask={(taskId) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId ? { ...t, status: 'Selesai' } : t
                  )
                );
                showToast('Tugas tak terduga selesai.');
              }}
            />
          )}

          {currentMenu === 'Smart Assignment' && (
            <SmartAssignmentView
              orders={orders}
              vehicles={vehicles}
              drivers={drivers}
              currentRole={currentRole}
              initialOrderId={smartAssignOrderId}
              replacementContext={replacementContext}
              onClearReplacementContext={() => setReplacementContext(null)}
              onAssign={handleAssignVehicleDriver}
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onRejectOrder={handleRejectOrder}
              onNavigateSchedule={() => setCurrentMenu('Peta Jadwal Per Jam')}
              onOpenSpjPdf={(order) => setSpjModalOrder(order)}
            />
          )}

          {currentMenu === 'Peta Jadwal Per Jam' && (
            <HourlyScheduleView
              vehicles={vehicles}
              orders={orders}
              drivers={drivers}
              unexpectedTasks={unexpectedTasks}
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onOpenVehicle={(vehicle) =>
                setDrawerContent({ type: 'vehicle', data: vehicle })
              }
              onOpenDriver={(driver) =>
                setDrawerContent({ type: 'driver', data: driver })
              }
              onOpenUnexpectedModal={(orderId, vehicleId) =>
                setUnexpectedModalState({ isOpen: true, orderId, vehicleId })
              }
              onScheduleOrder={(orderId, vehicleId, driverId) => {
                if (driverId) {
                  handleAssignVehicleDriver(orderId, vehicleId, driverId);
                }
              }}
              wibHourFloat={wib.hourFloat}
              wibShortTimeStr={wib.shortTimeStr}
            />
          )}

          {currentMenu === 'Cek Kesediaan' && (
            <AvailabilityView
              vehicles={vehicles}
              orders={orders}
              drivers={drivers}
              onOpenVehicle={(vehicle) =>
                setDrawerContent({ type: 'vehicle', data: vehicle })
              }
              onOpenDriver={(driver) =>
                setDrawerContent({ type: 'driver', data: driver })
              }
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onOpenCreateOrder={() => setCurrentMenu('Buat Order Baru')}
            />
          )}

          {currentMenu === 'Multi-Trip & Rute' && (
            <MultiTripView
              orders={orders}
              vehicles={vehicles}
              drivers={drivers}
              unexpectedTasks={unexpectedTasks}
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onOpenUnexpectedModal={(orderId, vehicleId) =>
                setUnexpectedModalState({ isOpen: true, orderId, vehicleId })
              }
            />
          )}

          {currentMenu === 'Live Tracking' && (
            <LiveTrackingView
              vehicles={vehicles}
              orders={orders}
              drivers={drivers}
              unexpectedTasks={unexpectedTasks}
              onOpenVehicle={(vehicle) =>
                setDrawerContent({ type: 'vehicle', data: vehicle })
              }
              onOpenOrder={(order) =>
                setDrawerContent({ type: 'order', data: order })
              }
              onOpenUnexpectedModal={(orderId, vehicleId) =>
                setUnexpectedModalState({ isOpen: true, orderId, vehicleId })
              }
            />
          )}

          {currentMenu === 'Tugas Tak Terduga' && (
            <UnexpectedTasksView
              tasks={unexpectedTasks}
              rules={unexpectedRules}
              orders={orders}
              vehicles={vehicles}
              drivers={drivers}
              currentRole={currentRole}
              onOpenRecordModal={(orderId, vehicleId) =>
                setUnexpectedModalState({ isOpen: true, orderId, vehicleId })
              }
              onApproveTask={(
                taskId,
                optionChoice?: UnexpectedTaskOptionChoice,
                altNopol?: string,
                altDriver?: string
              ) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId
                      ? {
                          ...t,
                          status:
                            optionChoice === 'kirim_kendaraan_lain'
                              ? 'Dialihkan'
                              : 'Disetujui',
                          selectedOption: optionChoice || t.selectedOption,
                          assignedAlternateNopol: altNopol,
                          assignedAlternateDriver: altDriver,
                          approvedBy: userProfile.name,
                          approvedByRole: ROLE_LABELS[currentRole],
                          approvedAt: `${wib.dateStr} ${wib.shortTimeStr}`,
                        }
                      : t
                  )
                );
                showToast('Tugas tak terduga berhasil disetujui.');
              }}
              onEscalateTask={(taskId) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId ? { ...t, status: 'Menunggu Keputusan' } : t
                  )
                );
                showToast('Tugas tak terduga dieskalasi ke Manajerial IRGA Up.');
              }}
              onRejectTask={(taskId, reason) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId
                      ? { ...t, status: 'Ditolak', rejectionReason: reason }
                      : t
                  )
                );
                showToast('Tugas tak terduga ditolak.');
              }}
              onAcknowledgeEmergency={(taskId) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId
                      ? {
                          ...t,
                          emergencyAcknowledgedBy: userProfile.name,
                          emergencyAcknowledgedAt: `${wib.dateStr} ${wib.shortTimeStr}`,
                        }
                      : t
                  )
                );
                showToast('Jalur darurat telah di-acknowledge.');
              }}
              onUpdateTaskStatus={(taskId, newStatus) => {
                setUnexpectedTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId ? { ...t, status: newStatus } : t
                  )
                );
              }}
            />
          )}

          {currentMenu === 'Data Kendaraan' && (
            <VehiclesView
              vehicles={vehicles}
              orders={orders}
              workOrders={workOrders}
              checksheets={checksheets}
              currentRole={currentRole}
              onOpenVehicle={(vehicle) =>
                setDrawerContent({ type: 'vehicle', data: vehicle })
              }
              onUpdateVehicle={(updated) => {
                setVehicles((prev) =>
                  prev.map((v) => (v.id === updated.id ? updated : v))
                );
                showToast(`Data kendaraan ${updated.nopol} diperbarui.`);
              }}
              onAddVehicle={(newVeh) => {
                setVehicles((prev) => [newVeh, ...prev]);
                showToast(`Kendaraan ${newVeh.nopol} ditambahkan.`);
              }}
              onOpenChecksheet={(cs) =>
                setDrawerContent({ type: 'checksheet', data: cs })
              }
              onNavigateChecksheet={() => setCurrentMenu('Checksheet Kendaraan')}
              initialGroupFilter={vehiclesGroupFilter}
              initialStatusFilter={vehiclesStatusFilter}
            />
          )}

          {currentMenu === 'Data Driver' && (
            <DriversView
              drivers={drivers}
              orders={orders}
              currentRole={currentRole}
              onOpenDriver={(driver) =>
                setDrawerContent({ type: 'driver', data: driver })
              }
              onUpdateDriver={(updated) => {
                setDrivers((prev) =>
                  prev.map((d) => (d.id === updated.id ? updated : d))
                );
                showToast(`Data driver ${updated.name} diperbarui.`);
              }}
              onAddDriver={(newDrv) => {
                setDrivers((prev) => [newDrv, ...prev]);
                showToast(`Driver ${newDrv.name} ditambahkan.`);
              }}
            />
          )}

          {currentMenu === 'Checksheet Kendaraan' && (
            <ChecksheetView
              checksheets={checksheets}
              templates={checksheetTemplates}
              drivers={drivers}
              currentRole={currentRole}
              onOpenChecksheet={(cs) =>
                setDrawerContent({ type: 'checksheet', data: cs })
              }
              onCreateDefectFromChecksheet={(cs) => {
                const newDef: DefectTicket = {
                  id: `def-${Date.now()}`,
                  ticketNumber: `DEF/2026/10/00${defects.length + 45}`,
                  vehicleId: cs.vehicleId,
                  nopol: cs.vehicleNopol,
                  vehicleModel: cs.vehicleName,
                  reportedBy: cs.driverName,
                  reporterRole: 'Driver (Checksheet)',
                  title:
                    cs.criticalNgSummary ||
                    `Temuan Checksheet ${cs.code} (${cs.vehicleNopol})`,
                  description: `Diteruskan dari Checksheet ${cs.code} oleh ${cs.driverName}.`,
                  priority: cs.hasCriticalNg ? 'kritis' : 'sedang',
                  status: 'baru',
                  reportedAt: `${wib.dateStr} ${wib.shortTimeStr}`,
                  category: 'Rem & Ban',
                  sourceChecksheetId: cs.id,
                };
                setDefects((prev) => [newDef, ...prev]);
                showToast(`Defect Ticket ${newDef.ticketNumber} berhasil dibuat.`);
              }}
              onAssignReplacementVehicle={(cs) => {
                setReplacementContext({
                  nopol: cs.vehicleNopol,
                  vehicleName: cs.vehicleName,
                  vehicleGroup: cs.vehicleGroup,
                  tripCode: cs.tripCode,
                  blockedReason: cs.criticalNgSummary,
                });
                setCurrentMenu('Smart Assignment');
              }}
              onAddTemplateItem={(item) =>
                setChecksheetTemplates((prev) => [
                  ...prev,
                  { ...item, id: `tpl-${Date.now()}` },
                ])
              }
              onUpdateTemplateItem={(item) =>
                setChecksheetTemplates((prev) =>
                  prev.map((t) => (t.id === item.id ? item : t))
                )
              }
              onDeleteTemplateItem={(id) =>
                setChecksheetTemplates((prev) =>
                  prev.filter((t) => t.id !== id)
                )
              }
              onSendReminderToast={(driverName, nopol) =>
                showToast(
                  `Pengingat pengisian checksheet dikirim ke ${driverName} (${nopol}).`
                )
              }
            />
          )}

          {currentMenu === 'Defect Ticket' && (
            <DefectTicketsView
              defects={defects}
              onOpenDefect={(defect) =>
                setDrawerContent({ type: 'defect', data: defect })
              }
              onOpenCreateDefect={() => setIsCreateDefectOpen(true)}
              onEscalateToWorkOrder={(defect) => {
                const newWo: WorkOrder = {
                  id: `wo-${Date.now()}`,
                  woNumber: `WO/2026/10/00${workOrders.length + 93}`,
                  vehicleId: defect.vehicleId,
                  nopol: defect.nopol,
                  vehicleModel: defect.vehicleModel,
                  serviceType: defect.title,
                  maintenanceCategory: 'Korektif',
                  vendorName: 'Bengkel Rekanan Resmi Indoprima',
                  estimatedCost: defect.estimatedCost || 1250000,
                  requestedBy: `${userProfile.name} (${ROLE_LABELS[currentRole]})`,
                  createdAt: `${wib.dateStr} ${wib.shortTimeStr}`,
                  status: 'dibuat',
                  items: [
                    {
                      description: defect.title,
                      cost: defect.estimatedCost || 1250000,
                    },
                  ],
                  notes: defect.description,
                };
                setWorkOrders((prev) => [newWo, ...prev]);
                setDefects((prev) =>
                  prev.map((d) =>
                    d.id === defect.id
                      ? {
                          ...d,
                          status: 'diteruskan_wo',
                          workOrderId: newWo.woNumber,
                        }
                      : d
                  )
                );
                showToast(`Work Order ${newWo.woNumber} berhasil diterbitkan.`);
              }}
              onUpdateDefectStatus={(defectId: string, newStatus: DefectStatus) =>
                setDefects((prev) =>
                  prev.map((d) =>
                    d.id === defectId ? { ...d, status: newStatus } : d
                  )
                )
              }
            />
          )}

          {currentMenu === 'Pengingat Preventif' && (
            <PreventiveAlertsView
              alerts={preventives}
              vehicles={vehicles}
              drivers={drivers}
              onCreateWorkOrderFromAlert={(
                alert,
                vendorName,
                estimatedCost,
                notes
              ) => {
                const newWo: WorkOrder = {
                  id: `wo-${Date.now()}`,
                  woNumber: `WO/2026/10/00${workOrders.length + 93}`,
                  vehicleId: alert.vehicleId,
                  nopol: alert.nopol,
                  vehicleModel: alert.vehicleModel,
                  serviceType: alert.type,
                  maintenanceCategory: 'Preventif',
                  vendorName,
                  estimatedCost,
                  requestedBy: `${userProfile.name} (${ROLE_LABELS[currentRole]})`,
                  createdAt: `${wib.dateStr} ${wib.shortTimeStr}`,
                  status: 'dibuat',
                  items: [{ description: alert.type, cost: estimatedCost }],
                  notes,
                };
                setWorkOrders((prev) => [newWo, ...prev]);
                showToast(
                  `Work Order Preventif ${newWo.woNumber} berhasil dibuat.`
                );
              }}
            />
          )}

          {currentMenu === 'Work Order & Service' && (
            <WorkOrdersView
              workOrders={workOrders}
              currentRole={currentRole}
              onOpenWorkOrder={(wo) =>
                setDrawerContent({ type: 'work_order', data: wo })
              }
              onApproveWorkOrder={(woId) => {
                setWorkOrders((prev) =>
                  prev.map((w) =>
                    w.id === woId
                      ? {
                          ...w,
                          status: 'disetujui',
                          approvedBy: `${userProfile.name} (${ROLE_LABELS[currentRole]})`,
                          approvedAt: `${wib.dateStr} ${wib.shortTimeStr}`,
                        }
                      : w
                  )
                );
                showToast('Work Order berhasil disetujui.');
              }}
              onUpdateWorkOrderStatus={(
                woId: string,
                nextStatus: WorkOrderStatus,
                actualCost?: number
              ) => {
                setWorkOrders((prev) =>
                  prev.map((w) =>
                    w.id === woId
                      ? {
                          ...w,
                          status: nextStatus,
                          actualCost:
                            actualCost !== undefined ? actualCost : w.actualCost,
                        }
                      : w
                  )
                );
                showToast(`Status Work Order diperbarui.`);
              }}
              onAddWorkOrder={(wo) => {
                setWorkOrders((prev) => [wo, ...prev]);
                showToast(`Work Order ${wo.woNumber} ditambahkan.`);
              }}
            />
          )}

          {currentMenu === 'Laporan & Analitik' && (
            <AnalyticsView unexpectedTasks={unexpectedTasks} />
          )}

          {currentMenu === 'Kepuasan & Keluhan' && <SatisfactionView />}

          {currentMenu === 'Master Data' && (
            <MasterDataView currentRole={currentRole} />
          )}

          {currentMenu === 'Role & Hak Akses' && (
            <RolesPermissionsView
              currentRole={currentRole}
              onAddAuditLog={addAuditLog}
            />
          )}

          {currentMenu === 'Aturan Sistem' && (
            <SystemRulesView
              currentRole={currentRole}
              unexpectedRules={unexpectedRules}
              onUpdateUnexpectedRules={(newRules) => {
                setUnexpectedRules(newRules);
                showToast('Aturan sistem berhasil disimpan.');
              }}
              onAddAuditLog={addAuditLog}
            />
          )}

          {currentMenu === 'Audit Log' && (
            <AuditLogView logs={auditLogs} currentRole={currentRole} />
          )}

          {currentMenu === 'L-PRO' && (
            <LProView
              currentRole={currentRole}
              userProfile={userProfile}
              onBackToIrga={() => setCurrentMenu('Dashboard')}
              initialMenu="Pelaporan Perusahaan"
            />
          )}

          {(currentMenu === 'Pelaporan Perusahaan' ||
            currentMenu === 'LKPM' ||
            currentMenu === 'WLKP' ||
            currentMenu === 'SIINAS') && (
            <PelaporanPerusahaanView
              activeSubMenu={
                currentMenu === 'WLKP'
                  ? 'WLKP'
                  : currentMenu === 'SIINAS'
                  ? 'SIINAS'
                  : 'LKPM'
              }
              onChangeSubMenu={(sub) => setCurrentMenu(sub)}
            />
          )}
        </main>
      </div>

      {/* Drawers & Modals */}
      <Drawer
        content={drawerContent}
        onClose={() => setDrawerContent(null)}
        currentRole={currentRole}
        onApproveOrder1={handleApproveOrder1}
        onApproveOrder2={handleApproveOrder2}
        onRejectOrder={handleRejectOrder}
        onAssignOrderModal={(order) => setAssignModalOrder(order)}
        onCompleteOrder={(orderId) =>
          handleUpdateOrderStatus(orderId, 'selesai')
        }
        onApproveWorkOrder={(woId) => {
          setWorkOrders((prev) =>
            prev.map((w) =>
              w.id === woId ? { ...w, status: 'disetujui' } : w
            )
          );
          showToast('Work Order disetujui.');
        }}
        onQuickAssignCandidate={handleAssignVehicleDriver}
        onOpenSpjPdf={(order) => setSpjModalOrder(order)}
        checksheets={checksheets}
        onNavigateChecksheet={() => {
          setDrawerContent(null);
          setCurrentMenu('Checksheet Kendaraan');
        }}
        onUpdateChecksheet={(updated) =>
          setChecksheets((prev) =>
            prev.map((c) => (c.id === updated.id ? updated : c))
          )
        }
        unexpectedTasks={unexpectedTasks}
        onOpenUnexpectedModal={(orderId, vehicleId) =>
          setUnexpectedModalState({ isOpen: true, orderId, vehicleId })
        }
      />

      <AssignVehicleModal
        order={assignModalOrder}
        vehicles={vehicles}
        drivers={drivers}
        isOpen={Boolean(assignModalOrder)}
        onClose={() => setAssignModalOrder(null)}
        onAssign={(orderId, vehicleId, driverId) => {
          handleAssignVehicleDriver(orderId, vehicleId, driverId);
          setAssignModalOrder(null);
        }}
      />

      <CreateDefectModal
        isOpen={isCreateDefectOpen}
        onClose={() => setIsCreateDefectOpen(false)}
        vehicles={vehicles}
        onSubmit={(ticketData) => {
          const newTicket: DefectTicket = {
            ...ticketData,
            id: `def-${Date.now()}`,
            ticketNumber: `DEF/2026/10/00${defects.length + 45}`,
            reportedAt: `${wib.dateStr} ${wib.shortTimeStr}`,
            status: 'baru',
          };
          setDefects((prev) => [newTicket, ...prev]);
          showToast(`Defect Ticket ${newTicket.ticketNumber} berhasil dibuat.`);
        }}
      />

      <CreateOrderModal
        isOpen={isCreateOrderModalOpen}
        userProfile={userProfile}
        onClose={() => setIsCreateOrderModalOpen(false)}
        onSubmit={(newOrderData) => handleCreateOrder(newOrderData)}
      />

      <SpjPdfModal
        order={spjModalOrder}
        vehicles={vehicles}
        drivers={drivers}
        isOpen={Boolean(spjModalOrder)}
        onClose={() => setSpjModalOrder(null)}
        onAssignIfUnassigned={handleAssignVehicleDriver}
        onShowToast={showToast}
      />

      <RecordUnexpectedTaskModal
        isOpen={unexpectedModalState.isOpen}
        onClose={() => setUnexpectedModalState({ isOpen: false })}
        orders={orders}
        vehicles={vehicles}
        drivers={drivers}
        existingTasks={unexpectedTasks}
        rules={unexpectedRules}
        currentRole={currentRole}
        preselectedOrderId={unexpectedModalState.orderId}
        preselectedVehicleId={unexpectedModalState.vehicleId}
        onSubmitTask={(newTask) => {
          setUnexpectedTasks((prev) => [newTask, ...prev]);
          showToast(`Tugas Tak Terduga ${newTask.code} berhasil dicatat.`);
          setUnexpectedModalState({ isOpen: false });
        }}
      />
    </div>
  );
};

export function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  return (
    <SessionProvider>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <AppContent />
      <FullscreenPresentationBar />
    </SessionProvider>
  );
}

export default App;
