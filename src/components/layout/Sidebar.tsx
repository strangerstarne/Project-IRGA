import React from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  Sparkles,
  CalendarClock,
  CalendarCheck2,
  Route,
  Navigation,
  Car,
  Users,
  AlertTriangle,
  BellRing,
  Wrench,
  BarChart3,
  MessageSquare,
  Database,
  ShieldCheck,
  Sliders,
  History,
  ArrowLeft,
  LogOut,
  ClipboardCheck,
  Zap,
  X,
} from 'lucide-react';
import { UserRole, UserProfile, ROLE_LABELS } from '../../types';
import { isIMoveMenuAllowedForRole, canAccessIrgaPortal } from '../../utils/rbac';

export interface SubMenuItem {
  id: string;
  label: string;
  targetMenu: string;
  filterValue?: string;
  badge?: number;
  badgeColor?: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeColor?: string;
  allowedRoles: UserRole[];
  subItems?: SubMenuItem[];
}

interface MenuGroup {
  groupTitle: string;
  items: MenuItem[];
}

interface SidebarProps {
  currentMenu: string;
  onSelectMenu: (menu: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  currentRole: UserRole;
  userProfile: UserProfile;
  pendingOrderCount: number;
  urgentDefectCount: number;
  unhandledNgCount?: number;
  pendingUnexpectedCount?: number;
  activeOrderTab?: string;
  onSelectOrderTab?: (tab?: string) => void;
  activeVehicleFilter?: string;
  onSelectVehicleFilter?: (group?: string) => void;
  onLogout?: () => void;
  onBackToIrga?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentMenu,
  onSelectMenu,
  mobileOpen = false,
  onCloseMobile,
  currentRole,
  userProfile,
  pendingOrderCount,
  urgentDefectCount,
  unhandledNgCount = 3,
  pendingUnexpectedCount = 0,
  activeOrderTab,
  onSelectOrderTab,
  activeVehicleFilter,
  onSelectVehicleFilter,
  onLogout,
  onBackToIrga,
}) => {
  const [expandedMenus, setExpandedMenus] = React.useState<Record<string, boolean>>({
    'Order Masuk': true,
    'Data Kendaraan': false,
  });

  const toggleMenuExpand = (menuId: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [menuId]: !prev[menuId],
    }));
  };

  React.useEffect(() => {
    if (currentMenu === 'Order Masuk') {
      setExpandedMenus((prev) => ({ ...prev, 'Order Masuk': true }));
    } else if (currentMenu === 'Data Kendaraan') {
      setExpandedMenus((prev) => ({ ...prev, 'Data Kendaraan': true }));
    }
  }, [currentMenu]);

  const orderMenuLabel =
    currentRole === 'DRIVER'
      ? 'Tugas Saya'
      : currentRole === 'PEMESAN' || currentRole === 'IR_LEGAL_STAFF'
      ? 'Order Saya'
      : 'Order Masuk';

  const isManager =
    currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'TOP_MANAGEMENT';

  const allMenuGroups: MenuGroup[] = [
    {
      groupTitle: isManager ? 'ANALISA EKSEKUTIF' : 'UTAMA',
      items: [
        {
          id: 'Dashboard',
          label:
            currentRole === 'TOP_MANAGEMENT'
              ? 'Ringkasan Eksekutif'
              : isManager
              ? 'Analisa Utama (Full Data)'
              : 'Dashboard',
          icon: isManager ? BarChart3 : LayoutDashboard,
          allowedRoles: ['TOP_MANAGEMENT', 'MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Buat Order Baru',
          label: 'Buat Order Baru',
          icon: PlusCircle,
          allowedRoles: [
            'MANAJERIAL_IRGA_UP',
            'ADMIN_GA',
            'STAF_GA',
            'PEMESAN',
            'IR_LEGAL_STAFF',
          ],
        },
        {
          id: 'Order Masuk',
          label: orderMenuLabel,
          icon: ClipboardList,
          badge: pendingOrderCount > 0 ? pendingOrderCount : undefined,
          badgeColor: 'bg-lpro-primary',
          allowedRoles: [
            'MANAJERIAL_IRGA_UP',
            'ADMIN_GA',
            'STAF_GA',
            'DRIVER',
            'PEMESAN',
            'IR_LEGAL_STAFF',
          ],
          subItems: [
            {
              id: 'order-all',
              label: 'Semua Order & Jadwal',
              targetMenu: 'Order Masuk',
              filterValue: 'Semua',
            },
            {
              id: 'order-waiting',
              label: 'Menunggu Approval',
              targetMenu: 'Order Masuk',
              filterValue: 'Menunggu Persetujuan Atasan',
              badge: pendingOrderCount > 0 ? pendingOrderCount : undefined,
              badgeColor: 'bg-lpro-warning text-white',
            },
            {
              id: 'order-assigned',
              label: 'Terjadwal & Ditugaskan',
              targetMenu: 'Order Masuk',
              filterValue: 'Sudah Ditugaskan',
            },
            {
              id: 'order-active',
              label: 'Sedang Berjalan (On Trip)',
              targetMenu: 'Order Masuk',
              filterValue: 'Sedang Berjalan',
            },
            {
              id: 'order-done',
              label: 'Perjalanan Selesai',
              targetMenu: 'Order Masuk',
              filterValue: 'Selesai',
            },
          ],
        },
      ],
    },
    {
      groupTitle: 'OPERASIONAL',
      items: [
        {
          id: 'Smart Assignment',
          label: 'Smart Assignment',
          icon: Sparkles,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Peta Jadwal Per Jam',
          label: 'Peta Jadwal Per Jam',
          icon: CalendarClock,
          allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Cek Kesediaan',
          label: 'Cek Kesediaan',
          icon: CalendarCheck2,
          allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Multi-Trip & Rute',
          label: 'Multi-Trip & Rute',
          icon: Route,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Live Tracking',
          label: 'Live Tracking',
          icon: Navigation,
          allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Tugas Tak Terduga',
          label: 'Tugas Tak Terduga',
          icon: Zap,
          badge: pendingUnexpectedCount > 0 ? pendingUnexpectedCount : undefined,
          badgeColor: 'bg-lpro-primary',
          allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
      ],
    },
    {
      groupTitle: 'ARMADA & PEMELIHARAAN',
      items: [
        {
          id: 'Data Kendaraan',
          label: 'Data Kendaraan',
          icon: Car,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
          subItems: [
            {
              id: 'veh-all',
              label: 'Semua Unit Armada',
              targetMenu: 'Data Kendaraan',
              filterValue: undefined,
            },
            {
              id: 'veh-mpv',
              label: 'MPV & Penumpang',
              targetMenu: 'Data Kendaraan',
              filterValue: 'Operasional Penumpang',
            },
            {
              id: 'veh-pickup',
              label: 'Pickup & Logistik',
              targetMenu: 'Data Kendaraan',
              filterValue: 'Logistik & Barang',
            },
            {
              id: 'veh-vip',
              label: 'Kendaraan Direksi / VIP',
              targetMenu: 'Data Kendaraan',
              filterValue: 'VIP & Direksi',
            },
          ],
        },
        {
          id: 'Data Driver',
          label: 'Data Driver',
          icon: Users,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Checksheet Kendaraan',
          label: 'Checksheet Kendaraan',
          icon: ClipboardCheck,
          badge: unhandledNgCount > 0 ? unhandledNgCount : undefined,
          badgeColor: 'bg-lpro-primary',
          allowedRoles: ['ADMIN_GA', 'STAF_GA', 'DRIVER'],
        },
        {
          id: 'Defect Ticket',
          label: 'Defect Ticket',
          icon: AlertTriangle,
          badge: urgentDefectCount > 0 ? urgentDefectCount : undefined,
          badgeColor: 'bg-lpro-warning',
          allowedRoles: ['ADMIN_GA', 'STAF_GA', 'DRIVER'],
        },
        {
          id: 'Pengingat Preventif',
          label: 'Pengingat Preventif',
          icon: BellRing,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Work Order & Service',
          label: 'Work Order & Service',
          icon: Wrench,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
        },
      ],
    },
    {
      groupTitle: 'ANALISIS & LAPORAN',
      items: [
        {
          id: 'Laporan & Analitik',
          label: 'Laporan & Analitik',
          icon: BarChart3,
          allowedRoles: ['TOP_MANAGEMENT', 'MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
        {
          id: 'Kepuasan & Keluhan',
          label: 'Kepuasan & Keluhan',
          icon: MessageSquare,
          allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA', 'STAF_GA'],
        },
      ],
    },
    {
      groupTitle: 'PENGATURAN SISTEM',
      items: [
        {
          id: 'Master Data',
          label: 'Master Data',
          icon: Database,
          allowedRoles: ['ADMIN_GA'],
        },
        {
          id: 'Role & Hak Akses',
          label: 'Role & Hak Akses',
          icon: ShieldCheck,
          allowedRoles: ['ADMIN_GA'],
        },
        {
          id: 'Aturan Sistem',
          label: 'Aturan Sistem',
          icon: Sliders,
          allowedRoles: ['MANAJERIAL_IRGA_UP', 'ADMIN_GA'],
        },
        {
          id: 'Audit Log',
          label: 'Audit Log',
          icon: History,
          allowedRoles: ['ADMIN_GA', 'STAF_GA'],
        },
      ],
    },
  ];

  const visibleMenuGroups = allMenuGroups
    .map((grp) => ({
      ...grp,
      items: grp.items.filter(
        (item) =>
          item.allowedRoles.includes(currentRole) &&
          isIMoveMenuAllowedForRole(item.id, currentRole)
      ),
    }))
    .filter((grp) => grp.items.length > 0);

  const canReturnToIrgaPortal = canAccessIrgaPortal(currentRole);

  return (
    <>
      {mobileOpen && (
        <div
          onClick={() => onCloseMobile && onCloseMobile()}
          className="fixed inset-0 z-[var(--z-dropdown)] bg-lpro-title/40 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 h-screen max-h-screen overflow-hidden z-[var(--z-modal)] lg:sticky lg:top-0 lg:h-screen lg:max-h-screen lg:z-[var(--z-sidebar)] w-[256px] min-w-[256px] max-w-[256px] bg-lpro-surface border-r border-lpro-border flex flex-col transition-transform duration-200 ease-in-out select-none shrink-0 box-border ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header — Identik dengan IR LEGAL (LProView) */}
        <div className="h-16 px-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white shadow-[0_6px_20px_-4px_rgba(29,78,216,0.35)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 backdrop-blur-sm">
              <Car className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-white lpro-heading tracking-tight truncate">
                  I-MOVE
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/20 text-white shrink-0">
                  GA OP
                </span>
              </div>
              <p className="text-[11px] text-blue-100 font-medium truncate">
                Vehicle &amp; Fleet Management
              </p>
            </div>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Items — Identik dengan IR LEGAL (LProView) */}
        <nav className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-3 space-y-5">
          {visibleMenuGroups.map((group) => (
            <div key={group.groupTitle} className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-lpro-muted">
                {group.groupTitle}
              </div>

              {group.items.map((item) => {
                const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
                const isActive = currentMenu === item.id;
                const isItemExpanded = Boolean(expandedMenus[item.id]);
                const Icon = item.icon;

                return (
                  <div key={item.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectMenu(item.id);
                        if (hasSubItems) {
                          if (currentMenu === item.id) {
                            toggleMenuExpand(item.id);
                          } else {
                            setExpandedMenus((prev) => ({ ...prev, [item.id]: true }));
                          }
                        } else if (mobileOpen && onCloseMobile) {
                          onCloseMobile();
                        }
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-[#1E40AF] to-[#2563EB] text-white font-semibold shadow-[0_8px_18px_-4px_rgba(29,78,216,0.38)]'
                          : 'text-lpro-body hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={
                            isActive ? 'text-white shrink-0' : 'text-lpro-muted shrink-0'
                          }
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.badge !== undefined && (
                          <span
                            className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              isActive
                                ? 'bg-white text-[#1D4ED8]'
                                : `${item.badgeColor || 'bg-lpro-primary'} text-white`
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {hasSubItems && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMenuExpand(item.id);
                            }}
                            className={`text-[10px] transition-transform ${
                              isItemExpanded ? 'rotate-180' : ''
                            } ${isActive ? 'text-white' : 'text-lpro-muted'}`}
                          >
                            ▼
                          </span>
                        )}
                      </div>
                    </button>

                    {/* Sub-menu Accordion ala IR LEGAL */}
                    {hasSubItems && isItemExpanded && (
                      <div className="ml-4 pl-3 border-l-2 border-lpro-border space-y-1 py-1">
                        {item.subItems?.map((sub) => {
                          const isSubSelected =
                            currentMenu === sub.targetMenu &&
                            (item.id === 'Order Masuk'
                              ? (activeOrderTab || 'Semua') === (sub.filterValue || 'Semua')
                              : activeVehicleFilter === sub.filterValue);

                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                onSelectMenu(sub.targetMenu);
                                if (item.id === 'Order Masuk' && onSelectOrderTab) {
                                  onSelectOrderTab(sub.filterValue);
                                } else if (
                                  item.id === 'Data Kendaraan' &&
                                  onSelectVehicleFilter
                                ) {
                                  onSelectVehicleFilter(sub.filterValue);
                                }
                                if (mobileOpen && onCloseMobile) {
                                  onCloseMobile();
                                }
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer ${
                                isSubSelected
                                  ? 'bg-[#EFF6FF] text-[#1D4ED8] font-bold border border-[#BFDBFE]'
                                  : 'text-lpro-muted hover:bg-lpro-bg hover:text-lpro-title font-medium'
                              }`}
                            >
                              <span className="truncate">{sub.label}</span>
                              {sub.badge !== undefined && (
                                <span
                                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                                    sub.badgeColor || 'bg-lpro-primary-tint text-lpro-primary'
                                  }`}
                                >
                                  {sub.badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer — Identik dengan IR LEGAL (LProView) */}
        <div className="p-3 border-t border-lpro-border bg-lpro-surface space-y-2 shrink-0">
          {onBackToIrga && (
            <button
              type="button"
              onClick={onBackToIrga}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg lpro-btn-secondary text-xs cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>
                {canReturnToIrgaPortal
                  ? 'Kembali ke Sub-Divisi IRGA'
                  : 'Kembali ke Portal MY IPG'}
              </span>
            </button>
          )}
          <div className="px-2 flex items-center justify-between text-[11px] text-lpro-muted">
            <span className="truncate" title={`${userProfile.name} (${ROLE_LABELS[currentRole]})`}>
              PT Indoprima Gemilang
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono">v2.4.0</span>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Keluar dari Sesi MY IPG"
                  className="text-lpro-muted hover:text-lpro-danger transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
