import React, { useState } from 'react';
import {
  ClipboardList,
  Navigation,
  Clock,
  Car,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  MapPin,
  Calendar,
  ArrowRight,
  Filter,
  CheckCircle2,
  Users,
  Box,
  Truck,
  Bike,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  FileText,
  Wrench,
  ClipboardCheck,
} from 'lucide-react';
import { OrderItem, Vehicle, Driver, DefectTicket, PreventiveAlert, UserRole, VehicleChecksheet } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  DailySimulationResult,
  LiveActivityItem,
  generateHistorical30Days,
} from '../data/liveDummy';
import { AnalyticsView } from './AnalyticsView';
import { OFFICIAL_PLANTS } from '../data/masterLocations';

interface DashboardViewProps {
  vehicles: Vehicle[];
  orders: OrderItem[];
  drivers: Driver[];
  defects: DefectTicket[];
  preventives: PreventiveAlert[];
  checksheets?: VehicleChecksheet[];
  currentRole: UserRole;
  loggedInRole?: UserRole;
  wibDateStr?: string;
  isOutsideOperationalHours?: boolean;
  onJumpToMorningWib?: () => void;
  recentActivities?: LiveActivityItem[];
  simulationStats?: DailySimulationResult['summaryStats'];
  onOpenOrder: (order: OrderItem) => void;
  onOpenVehicle: (vehicle: Vehicle) => void;
  onOpenCreateOrder: () => void;
  onNavigateMenu: (menu: string, filterParam?: string) => void;
  onApproveOrder1: (orderId: string) => void;
  onApproveOrder2: (orderId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  vehicles,
  orders,
  drivers,
  defects,
  preventives,
  checksheets = [],
  currentRole,
  loggedInRole,
  wibDateStr = '2026-10-22',
  isOutsideOperationalHours = false,
  onJumpToMorningWib,
  recentActivities = [],
  simulationStats,
  onOpenOrder,
  onOpenVehicle,
  onOpenCreateOrder,
  onNavigateMenu,
  onApproveOrder1,
  onApproveOrder2,
}) => {
  const isManager =
    currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'TOP_MANAGEMENT';

  // Top filter states
  const [selectedPeriod, setSelectedPeriod] = useState<'hari_ini' | '7_hari' | 'bulan_ini'>('hari_ini');
  const [selectedLocation, setSelectedLocation] = useState<string>('semua');
  const [managerDataTab, setManagerDataTab] = useState<'semua' | 'order' | 'armada' | 'driver' | 'checksheet'>('semua');

  // Chart hover states
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null);
  const [hoveredDonutSlice, setHoveredDonutSlice] = useState<string | null>(null);
  const [hoveredBarGroup, setHoveredBarGroup] = useState<string | null>(null);

  // Table search & sort states
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tableSortBy, setTableSortBy] = useState<'orderNumber' | 'applicantName' | 'departureTime' | 'status'>('departureTime');
  const [tableSortDir, setTableSortDir] = useState<'asc' | 'desc'>('desc');

  const periodMultiplier = selectedPeriod === 'hari_ini' ? 1 : selectedPeriod === '7_hari' ? 1.15 : 1.3;

  const handleCardNavigateOrFocus = (
    targetMenu: string,
    filterParam?: string,
    managerTab?: 'semua' | 'order' | 'armada' | 'driver' | 'checksheet'
  ) => {
    if (isManager) {
      if (managerTab) setManagerDataTab(managerTab);
      const el = document.getElementById('manager-full-data-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    onNavigateMenu(targetMenu, filterParam);
  };

  // Deterministic 30-day historical metrics from wibDateStr
  const historical = React.useMemo(() => generateHistorical30Days(wibDateStr), [wibDateStr]);

  // Slice 15 points across the 30-day history (every 2 days) for crisp SVG rendering
  const trendDays = React.useMemo(() => {
    const raw = historical.days30.filter((_, idx) => idx % 2 === 1 || idx === historical.days30.length - 1);
    return raw.map((d) => ({
      day: d.dayLabel,
      fullDate: d.fullDateLabel,
      orang: Math.round(d.orang * (selectedPeriod === 'hari_ini' ? 1 : selectedPeriod === '7_hari' ? 1.08 : 1.15)),
      barang: Math.round(d.barang * (selectedPeriod === 'hari_ini' ? 1 : selectedPeriod === '7_hari' ? 1.08 : 1.15)),
    }));
  }, [historical, selectedPeriod]);

  // SVG Chart Dimensions
  const chartWidth = 560;
  const chartHeight = 180;
  const maxVal = Math.max(25, ...trendDays.map((d) => Math.max(d.orang, d.barang) + 3));

  const pointsOrang = trendDays
    .map((d, i) => {
      const x = (i / Math.max(1, trendDays.length - 1)) * (chartWidth - 40) + 20;
      const y = chartHeight - (d.orang / maxVal) * (chartHeight - 40) - 20;
      return `${x},${y}`;
    })
    .join(' ');

  const pointsBarang = trendDays
    .map((d, i) => {
      const x = (i / Math.max(1, trendDays.length - 1)) * (chartWidth - 40) + 20;
      const y = chartHeight - (d.barang / maxVal) * (chartHeight - 40) - 20;
      return `${x},${y}`;
    })
    .join(' ');

  // Dynamic Real-Time Fleet Status Counts & Percentages (responds to selectedLocation filter)
  const scopedVehicles = React.useMemo(() => {
    if (selectedLocation === 'semua') return vehicles;
    const matches = vehicles.filter((v) => v.baseLocation?.includes(selectedLocation));
    return matches.length > 0 ? matches : vehicles;
  }, [vehicles, selectedLocation]);

  const totalVehicles = Math.max(scopedVehicles.length, 1);
  const availCount = scopedVehicles.filter((v) => v.status === 'tersedia').length;
  const inUseCount = scopedVehicles.filter((v) => v.status === 'dipakai').length;
  const waitingCount = scopedVehicles.filter((v) => (v.status as string) === 'menunggu').length;
  const maintCount = scopedVehicles.filter((v) => v.status === 'perawatan').length;
  const blockedCount = scopedVehicles.filter((v) => v.status === 'diblokir').length;
  const inactiveCount = scopedVehicles.filter((v) => v.status === 'nonaktif').length;

  const pctNum = (cnt: number) => Number(((cnt / totalVehicles) * 100).toFixed(1));
  const pctStr = (cnt: number) => `${pctNum(cnt).toFixed(1)}%`;

  // Operational Readiness = Tersedia + Dipakai + Menunggu
  const operationalReadyCount = availCount + inUseCount + waitingCount;
  const operationalReadyPct = pctNum(operationalReadyCount);

  const fleetDistribution = [
    {
      label: 'Tersedia (Siap Jalan)',
      shortLabel: 'Tersedia',
      statusKey: 'tersedia',
      count: availCount,
      color: '#10B981',
      bgClass: 'bg-emerald-50/70 border-emerald-200 text-emerald-900',
      badgeClass: 'bg-emerald-100 text-emerald-800',
      pctValue: pctNum(availCount),
      percentage: pctStr(availCount),
    },
    {
      label: 'Sedang Dipakai (On-Trip)',
      shortLabel: 'Dipakai',
      statusKey: 'dipakai',
      count: inUseCount,
      color: '#013684',
      bgClass: 'bg-blue-50/70 border-blue-200 text-[#013684]',
      badgeClass: 'bg-blue-100 text-[#013684]',
      pctValue: pctNum(inUseCount),
      percentage: pctStr(inUseCount),
    },
    ...(waitingCount > 0
      ? [
          {
            label: 'Menunggu Keberangkatan',
            shortLabel: 'Menunggu',
            statusKey: 'menunggu',
            count: waitingCount,
            color: '#0284C7',
            bgClass: 'bg-sky-50/70 border-sky-200 text-sky-900',
            badgeClass: 'bg-sky-100 text-sky-800',
            pctValue: pctNum(waitingCount),
            percentage: pctStr(waitingCount),
          },
        ]
      : []),
    {
      label: 'Perawatan / Servis',
      shortLabel: 'Service',
      statusKey: 'perawatan',
      count: maintCount,
      color: '#F59E0B',
      bgClass: 'bg-amber-50/70 border-amber-200 text-amber-900',
      badgeClass: 'bg-amber-100 text-amber-800',
      pctValue: pctNum(maintCount),
      percentage: pctStr(maintCount),
    },
    {
      label: 'Diblokir (Temuan NG)',
      shortLabel: 'Diblokir',
      statusKey: 'diblokir',
      count: blockedCount,
      color: '#EE020E',
      bgClass: 'bg-rose-50/70 border-rose-200 text-rose-900',
      badgeClass: 'bg-rose-100 text-rose-800',
      pctValue: pctNum(blockedCount),
      percentage: pctStr(blockedCount),
    },
    {
      label: 'Nonaktif / Cadangan',
      shortLabel: 'Nonaktif',
      statusKey: 'nonaktif',
      count: inactiveCount,
      color: '#64748B',
      bgClass: 'bg-slate-50 border-slate-200 text-slate-800',
      badgeClass: 'bg-slate-200 text-slate-700',
      pctValue: pctNum(inactiveCount),
      percentage: pctStr(inactiveCount),
    },
  ];

  // Horizontal bar data: Utilisasi per Kelompok Kendaraan from historical generator
  const vehicleGroupUtilization = [
    {
      name: 'Mobil Operasional Umum',
      groupKey: 'Mobil Operasional Umum',
      icon: Car,
      percent: historical.groupUtilization[0]?.utilizationPct || 86,
      target: 80,
      count: '12 Unit',
    },
    {
      name: 'Mobil Operasional Tamu',
      groupKey: 'Mobil Operasional Tamu',
      icon: Users,
      percent: historical.groupUtilization[2]?.utilizationPct || 76,
      target: 70,
      count: '4 Unit',
    },
    {
      name: 'Truk & Box Logistik',
      groupKey: 'Truk',
      icon: Truck,
      percent: historical.groupUtilization[1]?.utilizationPct || 84,
      target: 75,
      count: '6 Unit',
    },
    {
      name: 'Sepeda Motor Dinas',
      groupKey: 'Sepeda Motor',
      icon: Bike,
      percent: historical.groupUtilization[3]?.utilizationPct || 68,
      target: 60,
      count: '2 Unit',
    },
  ];

  // Top 5 Drivers Bulan Ini (synchronized with deterministic 30d history + driver avatars)
  const topDrivers = historical.topDrivers30d.map((td, idx) => {
    const masterDrv = drivers.find((d) => d.id === td.id);
    return {
      rank: idx + 1,
      name: td.name,
      trips: td.trips30d,
      rating: td.rating,
      license: masterDrv?.licenseType || 'SIM A',
      avatar:
        masterDrv?.avatar ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
    };
  });

  // Dynamic counts for KPI cards
  const activeTripsCount = orders.filter((o) => o.status === 'dalam_perjalanan').length;
  const waitingAssignCount = orders.filter(
    (o) =>
      o.status === 'diajukan' ||
      o.status === 'direview' ||
      o.status === 'menunggu_approval_1' ||
      o.status === 'menunggu_approval_2' ||
      o.status === 'siap_penugasan'
  ).length;

  const filledChecksheetsCount = checksheets.filter((c) => c.status !== 'Belum diisi').length;
  const totalChecksheetsToday = Math.max(checksheets.length, 1);
  const ngChecksheetsCount = checksheets.filter((c) => c.hasCriticalNg || c.ngCount > 0).length;
  const lateChecksheetsCount = checksheets.filter((c) => c.status === 'Terlambat').length;
  const unfilledChecksheetsCount = checksheets.filter((c) => c.status === 'Belum diisi').length;

  const unexpectedCount = simulationStats?.unexpectedCount ?? orders.filter((o) => o.purpose.includes('TUGAS MENDADAK')).length;
  const unexpectedRed = simulationStats?.unexpectedRed ?? 1;
  const unexpectedYellow = simulationStats?.unexpectedYellow ?? 1;
  const unexpectedGreen = simulationStats?.unexpectedGreen ?? Math.max(0, unexpectedCount - 2);

  // Filtered and Sorted Orders (Full Data for Manager, Latest 6 for Operational Dashboard)
  const filteredSortedOrders = [...orders]
    .filter((ord) => {
      if (selectedLocation !== 'semua') {
        if (!ord.origin.includes(selectedLocation) && !ord.destination.includes(selectedLocation)) {
          return false;
        }
      }
      if (tableSearch.trim()) {
        const q = tableSearch.toLowerCase();
        return (
          ord.orderNumber.toLowerCase().includes(q) ||
          ord.applicantName.toLowerCase().includes(q) ||
          ord.department.toLowerCase().includes(q) ||
          ord.destination.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      const valA = String(a[tableSortBy] || '');
      const valB = String(b[tableSortBy] || '');
      return tableSortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });

  const latestOrders = isManager ? filteredSortedOrders : filteredSortedOrders.slice(0, 6);

  const handleSortTable = (col: 'orderNumber' | 'applicantName' | 'departureTime' | 'status') => {
    if (tableSortBy === col) {
      setTableSortDir(tableSortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setTableSortBy(col);
      setTableSortDir('asc');
    }
  };

  return (
    <div className="space-y-6">
      {/* ================= ATAS: FILTER PERIODE & FILTER LOKASI ================= */}
      <div className="bg-white rounded-2xl p-4.5 border border-[#E3E8F0] shadow-xs imove-title-grid">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#013684] uppercase tracking-wider">
            <span>I-MOVE · PT Indoprima Gemilang</span>
            <span>·</span>
            <span>iRGA Vehicle Management &amp; Monitoring Service</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-bold normal-case tracking-normal">
              <Sparkles className="w-3 h-3 text-amber-600" />
              Mode Simulasi: data ilustrasi
            </span>
            {isManager && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6EEFB] text-[#013684] border border-[#013684]/30 text-[10px] font-extrabold normal-case tracking-normal">
                Tampilan Eksekutif Manajerial: Analisa Utama (Full Data)
              </span>
            )}
            {isOutsideOperationalHours && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-bold normal-case tracking-normal">
                <Clock className="w-3 h-3 text-slate-500" />
                Di luar jam operasional (07.00–17.00 WIB)
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-0.5">
            <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33]">
              {isManager
                ? 'Analisa Utama Eksekutif — Full Data Operasional & Armada'
                : 'Dashboard Operasional Armada'}
            </h1>
            {isOutsideOperationalHours &&
              (currentRole === 'MANAJERIAL_IRGA_UP' || loggedInRole === 'MANAJERIAL_IRGA_UP') &&
              onJumpToMorningWib && (
                <button
                  onClick={onJumpToMorningWib}
                  className="px-3 py-1 rounded-lg bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                >
                  Simulasikan Jam Sibuk (09:00 WIB) →
                </button>
              )}
          </div>
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filter Periode */}
          <div className="flex items-center bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
            {[
              { id: 'hari_ini', label: 'Hari Ini' },
              { id: '7_hari', label: '7 Hari' },
              { id: 'bulan_ini', label: 'Bulan Ini' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPeriod(p.id as any)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  selectedPeriod === p.id
                    ? 'bg-[#013684] text-white shadow-xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Filter Lokasi */}
          <div className="flex items-center gap-1.5 bg-[#F4F6FA] px-3 py-1.5 rounded-xl border border-[#E3E8F0]">
            <MapPin className="w-3.5 h-3.5 text-[#013684] shrink-0" />
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#0F1B33] focus:outline-none cursor-pointer"
            >
              <option value="semua">Semua Lokasi Pangkalan</option>
              {OFFICIAL_PLANTS.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ================= BARIS 1: 6 KARTU KPI INTERAKTIF ================= */}
      <div className="imove-kpi-grid">
        <button
          type="button"
          onClick={() => handleCardNavigateOrFocus('Order Masuk', 'semua', 'order')}
          className="h-full min-h-[124px] min-w-0 bg-white rounded-xl p-4 border border-[#E3E8F0] shadow-xs hover:border-[#013684] transition-colors text-left cursor-pointer group flex flex-col justify-between box-border"
        >
          <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] font-bold text-[#5B6B85] uppercase line-clamp-2 [overflow-wrap:anywhere]">
              Order Hari Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#0F1B33] tabular-nums">
              {Math.round(orders.length * periodMultiplier)}
            </div>
            <div className="text-[11px] text-[#5B6B85] mt-1 line-clamp-2 [overflow-wrap:anywhere]">
              {unexpectedCount > 0
                ? `${unexpectedCount} Mendadak (${unexpectedGreen} Hijau · ${unexpectedYellow} Kuning · ${unexpectedRed} Merah)`
                : 'Seluruh order terjadwal normal'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleCardNavigateOrFocus('Live Tracking', undefined, 'order')}
          className="h-full min-h-[124px] min-w-0 bg-white rounded-xl p-4 border border-[#E3E8F0] shadow-xs hover:border-[#013684] transition-colors text-left cursor-pointer group flex flex-col justify-between box-border"
        >
          <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] font-bold text-[#5B6B85] uppercase line-clamp-2 [overflow-wrap:anywhere]">
              Sedang Berjalan
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <Navigation className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#0F1B33] tabular-nums">{activeTripsCount}</div>
            <div className="text-[11px] text-[#013684] font-semibold mt-1 line-clamp-2 [overflow-wrap:anywhere]">
              {isManager ? 'Lihat Rincian Trip →' : 'Pantau di Live Tracking →'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleCardNavigateOrFocus('Order Masuk', 'menunggu_penugasan', 'order')}
          className="h-full min-h-[124px] min-w-0 bg-white rounded-xl p-4 border border-[#E3E8F0] shadow-xs hover:border-[#013684] transition-colors text-left cursor-pointer group flex flex-col justify-between box-border"
        >
          <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] font-bold text-[#5B6B85] uppercase line-clamp-2 [overflow-wrap:anywhere]">
              Menunggu Penugasan
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#0F1B33] tabular-nums">{waitingAssignCount}</div>
            <div className="text-[11px] text-amber-700 font-semibold mt-1 line-clamp-2 [overflow-wrap:anywhere]">
              {isManager ? 'Lihat Data Order →' : 'Filter Order Masuk →'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleCardNavigateOrFocus('Data Kendaraan', 'status:tersedia', 'armada')}
          className="h-full min-h-[124px] min-w-0 bg-white rounded-xl p-4 border border-[#E3E8F0] shadow-xs hover:border-[#013684] transition-colors text-left cursor-pointer group flex flex-col justify-between box-border"
        >
          <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] font-bold text-[#5B6B85] uppercase line-clamp-2 [overflow-wrap:anywhere]">
              Kendaraan Tersedia
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Car className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#0F1B33] tabular-nums">
              {availCount} / {totalVehicles}
            </div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-1 line-clamp-2 [overflow-wrap:anywhere]">
              {pctStr(availCount)} kesiapan pool
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleCardNavigateOrFocus('Checksheet Kendaraan', undefined, 'checksheet')}
          className="h-full min-h-[124px] min-w-0 bg-white rounded-xl p-4 border border-[#E3E8F0] shadow-xs hover:border-[#013684] transition-colors text-left cursor-pointer group flex flex-col justify-between box-border"
        >
          <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] font-bold text-[#5B6B85] uppercase line-clamp-2 [overflow-wrap:anywhere]">
              Checksheet Hari Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#0F1B33] tabular-nums">
              {filledChecksheetsCount} / {totalChecksheetsToday}
            </div>
            <div className="text-[11px] text-[#5B6B85] mt-1 line-clamp-2 [overflow-wrap:anywhere]">
              {ngChecksheetsCount} NG · {lateChecksheetsCount} Telat · {unfilledChecksheetsCount} Belum
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleCardNavigateOrFocus('Defect Ticket', undefined, 'armada')}
          className="h-full min-h-[124px] min-w-0 bg-white rounded-xl p-4 border border-[#E3E8F0] shadow-xs hover:border-[#013684] transition-colors text-left cursor-pointer group flex flex-col justify-between box-border"
        >
          <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
            <span className="min-w-0 flex-1 text-[11px] font-bold text-[#5B6B85] uppercase line-clamp-2 [overflow-wrap:anywhere]">
              Bermasalah / Diblokir
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-bold text-[#0F1B33] tabular-nums">{blockedCount + maintCount}</div>
            <div className="text-[11px] text-rose-700 font-semibold mt-1 line-clamp-2 [overflow-wrap:anywhere]">
              {blockedCount} Diblokir · {maintCount} Servis
            </div>
          </div>
        </button>
      </div>

      {/* ================= KARTU RINGKASAN REAL-TIME: STATISTIK PERSENTASE KETERSEDIAAN ARMADA BERDASARKAN STATUS ================= */}
      <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#E3E8F0] pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </div>
              <h2 className="text-sm md:text-base font-extrabold text-[#0F1B33]">
                Ringkasan Statistik Persentase Ketersediaan Armada Berdasarkan Status
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Real-Time</span>
              </span>
            </div>
            <p className="text-xs text-[#5B6B85] mt-1">
              Proporsi real-time ketersediaan dan status operasional dari{' '}
              <b>{totalVehicles} unit armada</b>{' '}
              {selectedLocation === 'semua'
                ? 'di seluruh lokasi pangkalan'
                : `pada lokasi ${selectedLocation}`}
            </p>
          </div>

          {/* Highlight Badges: Ketersediaan Siap Pakai & Kesiapan Operasional */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-2.5">
              <div>
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                  Tersedia Siap Jalan
                </span>
                <span className="text-base font-extrabold text-emerald-700 font-mono">
                  {pctStr(availCount)} ({availCount}/{totalVehicles})
                </span>
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-[#E6EEFB]/70 border border-[#013684]/25 flex items-center gap-2.5">
              <div>
                <span className="text-[10px] font-bold text-[#013684] uppercase block">
                  Total Aktif &amp; Siap Operasi
                </span>
                <span className="text-base font-extrabold text-[#013684] font-mono">
                  {operationalReadyPct.toFixed(1)}% ({operationalReadyCount}/{totalVehicles})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Segment Stacked Percentage Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#5B6B85]">
            <span>Distribusi Proporsi Status Armada (100%)</span>
            <span className="font-mono text-[#0F1B33]">
              Siap Jalan {pctStr(availCount)} · Dipakai {pctStr(inUseCount)} · Downtime{' '}
              {pctStr(maintCount + blockedCount + inactiveCount)}
            </span>
          </div>
          <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex border border-[#E3E8F0]">
            {fleetDistribution.map((item) =>
              item.pctValue > 0 ? (
                <div
                  key={item.statusKey}
                  style={{
                    width: `${item.pctValue}%`,
                    backgroundColor: item.color,
                  }}
                  title={`${item.label}: ${item.percentage} (${item.count} Unit)`}
                  className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                />
              ) : null
            )}
          </div>
        </div>

        {/* Interactive Breakdown Cards per Status */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {fleetDistribution.map((item) => (
            <button
              key={item.statusKey}
              type="button"
              onClick={() =>
                handleCardNavigateOrFocus(
                  'Data Kendaraan',
                  `status:${item.statusKey}`,
                  'armada'
                )
              }
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer hover:shadow-xs group ${item.bgClass}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-extrabold truncate">
                    {item.shortLabel}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold ${item.badgeClass}`}
                >
                  {item.count} Unit
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold font-mono tracking-tight">
                  {item.percentage}
                </span>
                <span className="text-[10px] font-semibold opacity-80">
                  dari {totalVehicles} unit
                </span>
              </div>

              <div className="mt-2 w-full h-1.5 rounded-full bg-white/80 overflow-hidden border border-black/5">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, item.pctValue)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>

              <span className="mt-1.5 block text-[10px] font-medium opacity-85 truncate">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ================= BARIS 2: GRAFIK GARIS (2/3) & DONAT STATUS ARMADA (1/3) ================= */}
      <div className="imove-chart-donut-grid">
        {/* Kiri (2/3): Grafik Garis 30 Hari Terakhir */}
        <div className="min-w-0 bg-white rounded-xl p-5 border border-[#E3E8F0] shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E3E8F0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F1B33]">
                Jumlah Order 30 Hari Terakhir ({selectedPeriod === 'hari_ini' ? 'Harian' : selectedPeriod === '7_hari' ? '7 Hari' : 'Bulanan'})
              </h2>
              <p className="text-xs text-[#5B6B85]">Tren harian pemesanan armada Transportasi Orang vs Logistik Barang</p>
            </div>

            {/* Legend Garis */}
            <div className="flex items-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-[#013684]" />
                <span className="text-[#0F1B33]">Orang (Penumpang)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-[#EE020E]" />
                <span className="text-[#0F1B33]">Barang (Logistik)</span>
              </div>
            </div>
          </div>

          {/* SVG Line Chart */}
          <div className="relative pt-2">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-44 overflow-visible"
            >
              {/* Grid Lines */}
              {[0, 1, 2, 3].map((row) => {
                const y = (chartHeight - 40) * (row / 3) + 10;
                return (
                  <line
                    key={row}
                    x1="20"
                    y1={y}
                    x2={chartWidth - 20}
                    y2={y}
                    stroke="#E3E8F0"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Garis Orang (#013684) */}
              <polyline
                fill="none"
                stroke="#013684"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsOrang}
              />

              {/* Garis Barang (#EE020E) */}
              <polyline
                fill="none"
                stroke="#EE020E"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsBarang}
              />

              {/* Data points */}
              {trendDays.map((d, i) => {
                const x = (i / (trendDays.length - 1)) * (chartWidth - 40) + 20;
                const yOrang = chartHeight - (d.orang / maxVal) * (chartHeight - 40) - 20;
                const yBarang = chartHeight - (d.barang / maxVal) * (chartHeight - 40) - 20;
                const isHovered = hoveredTrendIndex === i;

                return (
                  <g
                    key={i}
                    onMouseEnter={() => setHoveredTrendIndex(i)}
                    onMouseLeave={() => setHoveredTrendIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={x}
                      cy={yOrang}
                      r={isHovered ? 5 : 3}
                      fill="#013684"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      className="transition-all"
                    />
                    <circle
                      cx={x}
                      cy={yBarang}
                      r={isHovered ? 5 : 3}
                      fill="#EE020E"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      className="transition-all"
                    />
                  </g>
                );
              })}
            </svg>

            {/* X-Axis labels */}
            <div className="flex justify-between text-[10px] text-[#5B6B85] px-2 pt-1 font-medium">
              {trendDays.filter((_, idx) => idx % 3 === 0 || idx === trendDays.length - 1).map((d) => (
                <span key={d.day}>{d.day}</span>
              ))}
            </div>

            {/* Hover Tooltip Box */}
            {hoveredTrendIndex !== null && (
              <div className="absolute top-2 right-4 bg-[#0F1B33] text-white p-2.5 rounded-lg text-xs shadow-lg animate-in fade-in duration-150">
                <span className="font-bold block">
                  Tanggal: {trendDays[hoveredTrendIndex].day} 2026
                </span>
                <div className="mt-1 flex items-center gap-3">
                  <span className="flex items-center gap-1 text-blue-300">
                    <span className="w-2 h-2 rounded-full bg-[#013684]" />
                    Orang: <b>{trendDays[hoveredTrendIndex].orang}</b>
                  </span>
                  <span className="flex items-center gap-1 text-rose-300">
                    <span className="w-2 h-2 rounded-full bg-[#EE020E]" />
                    Barang: <b>{trendDays[hoveredTrendIndex].barang}</b>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Kanan (1/3): Donat Status Armada (Clickable to Data Kendaraan with status filter) */}
        <div className="min-w-0 overflow-visible bg-white rounded-xl p-5 border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4 relative">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#0F1B33]">Status Armada</h2>
              <p className="text-xs text-[#5B6B85]">Klik donat / status untuk filter Data Kendaraan</p>
            </div>
            <span className="text-[10px] font-bold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded-md shrink-0">
              Interaktif
            </span>
          </div>

          {/* SVG Donut Visual */}
          <div className="flex items-center justify-center relative py-2 shrink-0">
            <svg width="156" height="156" viewBox="0 0 100 100" className="transform -rotate-90 overflow-visible shrink-0">
              {/* Tersedia: 54.2% -> 129.4 */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#10B981"
                strokeWidth={hoveredDonutSlice === 'Tersedia' ? '15' : '12'}
                strokeDasharray="129.4 238.8"
                strokeDashoffset="0"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredDonutSlice('Tersedia')}
                onMouseLeave={() => setHoveredDonutSlice(null)}
                onClick={() => onNavigateMenu('Data Kendaraan', 'status:tersedia')}
              />
              {/* Dipakai: 25.0% -> 59.7 */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#013684"
                strokeWidth={hoveredDonutSlice === 'Dipakai' ? '15' : '12'}
                strokeDasharray="59.7 238.8"
                strokeDashoffset="-129.4"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredDonutSlice('Dipakai')}
                onMouseLeave={() => setHoveredDonutSlice(null)}
                onClick={() => onNavigateMenu('Data Kendaraan', 'status:dipakai')}
              />
              {/* Service: 8.3% -> 19.8 */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#F59E0B"
                strokeWidth={hoveredDonutSlice === 'Service' ? '15' : '12'}
                strokeDasharray="19.8 238.8"
                strokeDashoffset="-189.1"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredDonutSlice('Service')}
                onMouseLeave={() => setHoveredDonutSlice(null)}
                onClick={() => onNavigateMenu('Data Kendaraan', 'status:perawatan')}
              />
              {/* Diblokir: 8.3% -> 19.8 */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#EE020E"
                strokeWidth={hoveredDonutSlice === 'Diblokir' ? '15' : '12'}
                strokeDasharray="19.8 238.8"
                strokeDashoffset="-208.9"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredDonutSlice('Diblokir')}
                onMouseLeave={() => setHoveredDonutSlice(null)}
                onClick={() => onNavigateMenu('Data Kendaraan', 'status:rusak')}
              />
              {/* Nonaktif: 4.2% -> 10.0 */}
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#64748B"
                strokeWidth={hoveredDonutSlice === 'Nonaktif' ? '15' : '12'}
                strokeDasharray="10.0 238.8"
                strokeDashoffset="-228.7"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredDonutSlice('Nonaktif')}
                onMouseLeave={() => setHoveredDonutSlice(null)}
                onClick={() => onNavigateMenu('Data Kendaraan', 'status:rusak')}
              />
            </svg>

            {/* Inner text inside Donut */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-[#0F1B33]">
                {hoveredDonutSlice
                  ? fleetDistribution.find((f) => f.label === hoveredDonutSlice)?.count
                  : 24}
              </span>
              <span className="text-[10px] text-[#5B6B85] font-semibold uppercase">
                {hoveredDonutSlice || 'Total Unit'}
              </span>
            </div>
          </div>

          {/* Legenda Angka (Clickable rows to filter Data Kendaraan by Status) */}
          <div className="space-y-1 pt-1 border-t border-[#E3E8F0] text-xs">
            {fleetDistribution.map((item) => (
              <button
                key={item.label}
                type="button"
                onMouseEnter={() => setHoveredDonutSlice(item.label)}
                onMouseLeave={() => setHoveredDonutSlice(null)}
                onClick={() => onNavigateMenu('Data Kendaraan', `status:${item.statusKey}`)}
                className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg border border-transparent hover:border-[#013684]/20 hover:bg-[#E6EEFB]/60 transition-colors cursor-pointer group box-border"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-[#0F1B33] font-semibold group-hover:text-[#013684] truncate">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold text-[#0F1B33] group-hover:text-[#013684] tabular-nums">{item.count} Unit</span>
                  <span className="text-[11px] text-[#5B6B85] w-11 text-right tabular-nums">({item.percentage})</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#5B6B85] group-hover:text-[#013684] shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ================= BARIS 3: UTILISASI PER KELOMPOK (KIRI) & TOP 5 DRIVER (KANAN) ================= */}
      <div className="imove-two-col-grid">
        {/* Kiri: Utilisasi per Kelompok Kendaraan (Clickable to open Data Kendaraan on that group tab) */}
        <div className="min-w-0 bg-white rounded-xl p-5 border border-[#E3E8F0] shadow-xs space-y-4 relative">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F1B33]">Utilisasi per Kelompok Kendaraan</h2>
              <p className="text-xs text-[#5B6B85]">
                Klik batang grafik untuk membuka Data Kendaraan pada kelompok terkait
              </p>
            </div>
            <span className="text-[10px] font-bold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded-md">
              Klik Batang
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {vehicleGroupUtilization.map((grp) => {
              const Icon = grp.icon;
              const isOverTarget = grp.percent >= grp.target;
              const isHovered = hoveredBarGroup === grp.name;

              return (
                <div
                  key={grp.name}
                  onMouseEnter={() => setHoveredBarGroup(grp.name)}
                  onMouseLeave={() => setHoveredBarGroup(null)}
                  onClick={() => onNavigateMenu('Data Kendaraan', `group:${grp.groupKey}`)}
                  className="p-2.5 rounded-xl border border-transparent hover:border-[#013684]/20 hover:bg-[#F0F5FF] transition-colors cursor-pointer space-y-1.5 group relative box-border"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-[#0F1B33] group-hover:text-[#013684] flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 text-[#013684] shrink-0" />
                      <span className="truncate">{grp.name}</span>
                      <span className="text-[11px] text-[#5B6B85] shrink-0">({grp.count})</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-[#5B6B85] tabular-nums">Target {grp.target}%</span>
                      <span className="font-bold text-sm text-[#013684] tabular-nums">{grp.percent}%</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#013684] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                  </div>

                  {/* Horizontal Bar */}
                  <div className="w-full h-3.5 bg-[#F4F6FA] rounded-full overflow-hidden border border-[#E3E8F0]/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOverTarget ? 'bg-[#013684] group-hover:bg-[#EE020E]' : 'bg-amber-500'
                      }`}
                      style={{ width: `${grp.percent}%` }}
                    />
                  </div>

                  <div
                    className={`text-[10px] font-semibold text-[#013684] flex items-center justify-between gap-2 pt-0.5 transition-opacity ${
                      isHovered ? 'opacity-100 visible' : 'opacity-0 invisible'
                    }`}
                  >
                    <span className="truncate">Klik untuk buka tab "{grp.groupKey}" di Data Kendaraan</span>
                    <span className="shrink-0 tabular-nums">Utilisasi {grp.percent}% vs Target {grp.target}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kanan: Top 5 Driver Bulan Ini */}
        <div className="min-w-0 bg-white rounded-xl p-5 border border-[#E3E8F0] shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F1B33]">Top 5 Driver Berdasarkan Jumlah Trip</h2>
              <p className="text-xs text-[#5B6B85]">Pengemudi paling aktif &amp; berdedikasi bulan ini</p>
            </div>
            <button
              onClick={() => onNavigateMenu('Data Driver')}
              className="text-xs font-semibold text-[#013684] hover:underline"
            >
              Lihat Roster
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            {topDrivers.map((drv) => (
              <div
                key={drv.name}
                onClick={() => onNavigateMenu('Data Driver')}
                className="flex items-center justify-between p-2.5 rounded-xl border border-[#E3E8F0] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  {/* Rank badge */}
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                      drv.rank === 1
                        ? 'bg-amber-400 text-amber-950 shadow-2xs'
                        : drv.rank === 2
                        ? 'bg-slate-300 text-slate-900'
                        : drv.rank === 3
                        ? 'bg-amber-700/30 text-amber-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    #{drv.rank}
                  </span>

                  <img
                    src={drv.avatar}
                    alt={drv.name}
                    className="w-8 h-8 rounded-full object-cover border border-[#E3E8F0]"
                  />

                  <div>
                    <span className="font-bold text-xs text-[#0F1B33] block">{drv.name}</span>
                    <span className="text-[10px] text-[#5B6B85]">
                      {drv.license} · ★ {drv.rating}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-[#F4F6FA] rounded-full overflow-hidden hidden sm:block">
                    <div
                      className="h-full bg-[#013684] rounded-full"
                      style={{ width: `${(drv.trips / 50) * 100}%` }}
                    />
                  </div>
                  <span className="font-bold text-xs text-[#013684] bg-[#E6EEFB] px-2.5 py-1 rounded-lg">
                    {drv.trips} Trip
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================= BARIS 4: TABEL ORDER (KIRI) & KARTU PERLU TINDAKAN (KANAN) ================= */}
      <div className="imove-chart-donut-grid">
        {/* Kiri (2/3): Tabel Order (Full Data untuk Manager, 6 Terbaru untuk Staf/Admin) */}
        <div className="min-w-0 bg-white rounded-xl p-5 border border-[#E3E8F0] shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E3E8F0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F1B33]">
                {isManager
                  ? `Data Lengkap Seluruh Order Hari Ini (${filteredSortedOrders.length} Order)`
                  : 'Order Terbaru'}
              </h2>
              <p className="text-xs text-[#5B6B85]">
                {isManager
                  ? 'Menampilkan seluruh data order tanpa pemotongan baris — klik baris untuk melihat rincian'
                  : 'Klik judul kolom untuk mengurutkan atau cari cepat'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Cari kode / pemesan..."
                className="text-xs px-3 py-1.5 rounded-lg border border-[#E3E8F0] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#013684]"
              />
              {!isManager && (
                <button
                  onClick={() => onNavigateMenu('Order Masuk')}
                  className="text-xs font-semibold text-[#013684] hover:underline flex items-center gap-1 shrink-0"
                >
                  Semua Order <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC] select-none">
                  <th
                    onClick={() => handleSortTable('orderNumber')}
                    className="py-2.5 px-3 font-semibold cursor-pointer hover:text-[#013684]"
                  >
                    Kode Order {tableSortBy === 'orderNumber' ? (tableSortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th
                    onClick={() => handleSortTable('applicantName')}
                    className="py-2.5 px-3 font-semibold cursor-pointer hover:text-[#013684]"
                  >
                    Pemesan {tableSortBy === 'applicantName' ? (tableSortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">Rute (Asal ➔ Tujuan)</th>
                  <th
                    onClick={() => handleSortTable('departureTime')}
                    className="py-2.5 px-3 font-semibold cursor-pointer hover:text-[#013684]"
                  >
                    Jadwal {tableSortBy === 'departureTime' ? (tableSortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">Kelompok</th>
                  <th
                    onClick={() => handleSortTable('status')}
                    className="py-2.5 px-3 font-semibold cursor-pointer hover:text-[#013684]"
                  >
                    Status {tableSortBy === 'status' ? (tableSortDir === 'asc' ? '↑' : '↓') : '↕'}
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {latestOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => onOpenOrder(ord)}
                    className="hover:bg-[#F4F6FA] cursor-pointer transition-colors group"
                  >
                    <td className="py-3 px-3 font-bold text-[#013684] whitespace-nowrap">
                      {ord.orderNumber.split('/').slice(-2).join('/')}
                    </td>

                    <td className="py-3 px-3">
                      <span className="font-semibold text-[#0F1B33] block">{ord.applicantName}</span>
                      <span className="text-[10px] text-[#5B6B85] block truncate max-w-[120px]">
                        {ord.department}
                      </span>
                    </td>

                    <td className="py-3 px-3 max-w-[170px]">
                      <span className="text-[#0F1B33] font-medium block truncate">
                        {ord.origin.split(' ')[0]} ➔ {ord.destination.split('(')[0]}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-[#5B6B85] whitespace-nowrap">
                      {ord.departureTime.split(' ')[1]} WIB
                    </td>

                    <td className="py-3 px-3">
                      <span className="text-[11px] font-medium text-[#0F1B33] bg-[#F4F6FA] px-2 py-0.5 rounded-md border border-[#E3E8F0]/60 whitespace-nowrap">
                        {ord.vehicleCategoryRequested}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusBadge status={ord.status} />
                    </td>

                    <td
                      className="py-3 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onOpenOrder(ord)}
                        className="px-3 py-1.5 bg-[#013684] hover:bg-[#0A2457] text-white rounded-lg text-xs font-bold transition-all shadow-2xs"
                      >
                        {isManager ? 'Detail' : 'Proses'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Live Aktivitas Terbaru (10 Peristiwa Terakhir hingga Jam Sekarang) */}
          {recentActivities.length > 0 && (
            <div className="pt-3 border-t border-[#E3E8F0] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <h3 className="text-xs font-bold text-[#0F1B33]">
                    Aktivitas Terbaru Hari Ini (Hingga Jam Sekarang · WIB)
                  </h3>
                </div>
                <span className="text-[10px] font-semibold text-[#5B6B85]">
                  {recentActivities.length} Peristiwa Terkini
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-2.5 p-2 rounded-lg bg-[#F8FAFC] border border-[#E3E8F0]/80 text-[11px]"
                  >
                    <span
                      className={`mt-1 w-2 h-2 rounded-full shrink-0 ${act.badgeColor}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono font-bold text-[#013684] text-[10px]">
                          {act.time} WIB
                        </span>
                        <span className="text-[9px] uppercase font-bold text-[#5B6B85] bg-white px-1.5 py-0.2 rounded border border-[#E3E8F0]">
                          {act.category}
                        </span>
                      </div>
                      <p className="text-[#0F1B33] font-medium truncate mt-0.5" title={act.text}>
                        {act.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Kanan (1/3): Kartu Perlu Tindakan */}
        <div className="min-w-0 bg-white rounded-xl p-5 border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-3">
          <div className="border-b border-[#E3E8F0] pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0F1B33] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#EE020E]" />
                <span>Perlu Tindakan &amp; Eskalasi</span>
              </h2>
              <p className="text-xs text-[#5B6B85]">Peringatan mendesak &amp; batas SLA</p>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-[#EE020E] animate-ping" />
          </div>

          <div className="space-y-3 text-xs">
            {/* 1. Checksheet NG Kritis - Kendaraan Diblokir */}
            {(() => {
              const blockedVeh = vehicles.find((v) => v.status === 'diblokir');
              return (
                <div className="p-3 rounded-xl bg-red-50/70 border border-red-300 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#EE020E] flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5" /> Item NG Kritis (Diblokir)
                    </span>
                    <span className="text-[10px] font-bold text-white bg-[#EE020E] px-2 py-0.5 rounded-md">
                      Kendaraan Diblokir
                    </span>
                  </div>
                  <p className="text-[#0F1B33] font-medium leading-relaxed">
                    {blockedVeh ? (
                      <>
                        {blockedVeh.brand} {blockedVeh.model} <b>{blockedVeh.nopol}</b>:{' '}
                        {blockedVeh.blockedReason || 'Temuan kritis Pre-Trip (Blokir Otomatis)'}
                      </>
                    ) : (
                      <>
                        Mitsubishi Colt DS FE71 <b>L 8391 AK</b>: Ban belakang kembangan gundul &amp; kawat terlihat (NG).
                      </>
                    )}
                  </p>
                  <div className="pt-1 flex justify-end gap-1.5">
                    <button
                      onClick={() => handleCardNavigateOrFocus('Checksheet Kendaraan', undefined, 'checksheet')}
                      className="px-2.5 py-1 bg-[#EE020E] hover:bg-[#D0020C] text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {isManager ? 'Lihat Data Checksheet' : 'Buka Checksheet'}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* 2. Checksheet Terlambat & Belum Diisi */}
            {(() => {
              const unfilledChk = checksheets.find((c) => c.status === 'Belum diisi' || c.status === 'Terlambat');
              return (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-300 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-800 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Checksheet {unfilledChk?.status || 'Belum Diisi'}
                    </span>
                    <span className="text-[10px] font-bold text-amber-900 bg-amber-200 px-2 py-0.5 rounded-md">
                      {unfilledChecksheetsCount} Belum Diisi
                    </span>
                  </div>
                  <p className="text-[#0F1B33] font-medium leading-relaxed">
                    {unfilledChk ? (
                      <>
                        {unfilledChk.vehicleName} <b>{unfilledChk.vehicleNopol}</b> (Driver:{' '}
                        {unfilledChk.driverName}): {unfilledChk.type} ({unfilledChk.tripCode}) wajib segera dilengkapi.
                      </>
                    ) : (
                      <>
                        Daihatsu Xenia <b>L 1982 VX</b> (Driver: Eko Saputro): Pre-Trip pagi belum diisi &amp; terlambat &gt; 40 menit.
                      </>
                    )}
                  </p>
                  <div className="pt-1 flex justify-end">
                    <button
                      onClick={() => handleCardNavigateOrFocus('Checksheet Kendaraan', undefined, 'checksheet')}
                      className="px-2.5 py-1 bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Tinjau Kepatuhan
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* 3. Defect Kritis Terbuka */}
            <div className="p-3 rounded-xl bg-red-50/60 border border-red-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#EE020E] flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Defect Kritis Terbuka
                </span>
                <span className="text-[10px] font-bold text-white bg-[#EE020E] px-2 py-0.5 rounded-md">
                  Kritis
                </span>
              </div>
              <p className="text-[#0F1B33] font-medium leading-relaxed">
                {defects[0] ? (
                  <>
                    {defects[0].vehicleModel} <b>{defects[0].nopol}</b>: {defects[0].title} ({defects[0].ticketNumber}).
                  </>
                ) : (
                  <>
                    Hilux <b>L 8832 AG</b>: Rem depan bergetar &amp; minyak rem NG (DEF-0038).
                  </>
                )}
              </p>
              <div className="pt-1 flex justify-end">
                <button
                  onClick={() => handleCardNavigateOrFocus('Defect Ticket', undefined, 'armada')}
                  className="px-2.5 py-1 bg-white hover:bg-red-50 border border-red-300 text-red-800 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                >
                  {isManager ? 'Lihat Status Unit' : 'Kirim ke Bengkel'}
                </button>
              </div>
            </div>

            {/* 4. STNK Jatuh Tempo */}
            <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#013684] flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> STNK Jatuh Tempo
                </span>
                <span className="text-[10px] font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded-md">
                  5 Hari Lagi
                </span>
              </div>
              <p className="text-[#0F1B33] font-medium leading-relaxed">
                Pajak STNK tahunan Avanza <b>L 1953 PG</b> berakhir pada 25 Okt 2026.
              </p>
              <div className="pt-1 flex justify-end">
                <button
                  onClick={() => handleCardNavigateOrFocus('Pengingat Preventif', undefined, 'armada')}
                  className="px-2.5 py-1 bg-white hover:bg-blue-50 border border-blue-300 text-[#013684] rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                >
                  {isManager ? 'Lihat Armada' : 'Perpanjang'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= KHUSUS MANAJERIAL IRGA UP: ANALISA UTAMA & TABEL FULL DATA ================= */}
      {isManager && (
        <div id="manager-full-data-section" className="space-y-6 pt-2">
          {/* Embedded Full-Data 4-Pillar Executive Analytics */}
          <div className="bg-[#F8FAFC] p-5 rounded-3xl border-2 border-[#013684]/20 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E3E8F0]">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#EE020E] block">
                  Analisa Utama Manajerial · Full Data 4 Pilar
                </span>
                <h2 className="text-lg font-extrabold text-[#0F1B33]">
                  Evaluasi Menyeluruh: Pemanfaatan, Layanan SLA, Biaya BBM &amp; Perawatan Armada
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#013684] text-white text-xs font-bold self-start sm:self-auto">
                Mode Full Data Aktif
              </span>
            </div>
            <AnalyticsView fullDataMode={true} />
          </div>

          {/* Full Master & Operational Data Tables (Armada 24 Unit, Driver 18 Personel, Checksheet & Defect) */}
          <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E3E8F0] pb-3.5">
              <div>
                <h2 className="text-base font-extrabold text-[#0F1B33]">
                  Rekapitulasi Data Lengkap (Full Data): Armada, Driver &amp; Checksheet
                </h2>
                <p className="text-xs text-[#5B6B85]">
                  Data lengkap seluruh 24 kendaraan, {drivers.length} pengemudi, dan {checksheets.length} checksheet harian tanpa diringkas
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
                {[
                  { id: 'semua', label: 'Tampilkan Semua Data' },
                  { id: 'armada', label: `Semua Kendaraan (${vehicles.length})` },
                  { id: 'driver', label: `Semua Driver (${drivers.length})` },
                  { id: 'checksheet', label: `Semua Checksheet (${checksheets.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setManagerDataTab(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      managerDataTab === tab.id
                        ? 'bg-[#013684] text-white shadow-2xs'
                        : 'text-[#5B6B85] hover:text-[#0F1B33]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tabel Lengkap 24 Kendaraan */}
            {(managerDataTab === 'semua' || managerDataTab === 'armada') && (
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#013684]">
                  1. Inventaris Lengkap Seluruh Kendaraan ({vehicles.length} Unit)
                </h3>
                <div className="overflow-x-auto border border-[#E3E8F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                        <th className="py-2.5 px-3 font-semibold">Nopol &amp; Unit</th>
                        <th className="py-2.5 px-3 font-semibold">Kelompok</th>
                        <th className="py-2.5 px-3 font-semibold">Lokasi Pool</th>
                        <th className="py-2.5 px-3 font-semibold">Odometer</th>
                        <th className="py-2.5 px-3 font-semibold">BBM / Baterai</th>
                        <th className="py-2.5 px-3 font-semibold">Status Saat Ini</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8F0]">
                      {vehicles.map((v) => (
                        <tr
                          key={v.id}
                          onClick={() => onOpenVehicle(v)}
                          className="hover:bg-[#F4F6FA] cursor-pointer"
                        >
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-bold text-[#013684] block">{v.nopol}</span>
                            <span className="text-[11px] text-[#0F1B33] font-medium">
                              {v.brand} {v.model}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[#0F1B33]">{v.vehicleGroup || v.category}</td>
                          <td className="py-2.5 px-3 text-[#5B6B85]">{v.poolLocation}</td>
                          <td className="py-2.5 px-3 font-mono text-[#0F1B33]">
                            {v.odometerKm.toLocaleString('id-ID')} km
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#013684]">
                            {v.fuelPercent}%
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusBadge status={v.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tabel Lengkap Driver */}
            {(managerDataTab === 'semua' || managerDataTab === 'driver') && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#013684]">
                  2. Daftar Lengkap Personel Pengemudi ({drivers.length} Driver)
                </h3>
                <div className="overflow-x-auto border border-[#E3E8F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                        <th className="py-2.5 px-3 font-semibold">Nama &amp; NIK</th>
                        <th className="py-2.5 px-3 font-semibold">Lisensi SIM</th>
                        <th className="py-2.5 px-3 font-semibold">Lokasi Pangkalan</th>
                        <th className="py-2.5 px-3 font-semibold">Jam Kerja Hari Ini</th>
                        <th className="py-2.5 px-3 font-semibold">Total Trip &amp; Rating</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8F0]">
                      {drivers.map((d) => (
                        <tr key={d.id} className="hover:bg-[#F4F6FA]">
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-[#0F1B33] block">{d.name}</span>
                            <span className="text-[11px] text-[#5B6B85] font-mono">{d.nik}</span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#013684]">{d.licenseType}</td>
                          <td className="py-2.5 px-3 text-[#5B6B85]">{d.basePool}</td>
                          <td className="py-2.5 px-3 font-mono text-[#0F1B33]">
                            {d.hoursToday ?? 0} / {d.maxHoursDay ?? 8} jam
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#0F1B33]">
                            {d.totalTripsMonth} Trip · ★ {d.rating}
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusBadge status={d.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tabel Lengkap Checksheet Hari Ini */}
            {(managerDataTab === 'semua' || managerDataTab === 'checksheet') && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#013684]">
                  3. Rekap Lengkap Checksheet Pre-Trip &amp; Post-Trip Hari Ini ({checksheets.length} Tugas)
                </h3>
                <div className="overflow-x-auto border border-[#E3E8F0] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                        <th className="py-2.5 px-3 font-semibold">Kode Trip &amp; Jenis</th>
                        <th className="py-2.5 px-3 font-semibold">Kendaraan</th>
                        <th className="py-2.5 px-3 font-semibold">Driver</th>
                        <th className="py-2.5 px-3 font-semibold">Waktu Isi</th>
                        <th className="py-2.5 px-3 font-semibold">Hasil &amp; Skor</th>
                        <th className="py-2.5 px-3 font-semibold">Status Kepatuhan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8F0]">
                      {checksheets.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F4F6FA]">
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-bold text-[#013684] block">{c.tripCode}</span>
                            <span className="text-[11px] text-[#5B6B85]">{c.type}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-[#0F1B33] block">{c.vehicleNopol}</span>
                            <span className="text-[11px] text-[#5B6B85]">{c.vehicleName}</span>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#0F1B33]">{c.driverName}</td>
                          <td className="py-2.5 px-3 font-mono text-[#5B6B85]">
                            {c.submittedAt || 'Belum diisi'}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold">
                            <span className={c.ngCount > 0 ? 'text-[#EE020E]' : 'text-emerald-700'}>
                              Skor {c.score}% ({c.okCount} OK · {c.ngCount} NG)
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.status === 'Tepat waktu'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : c.status === 'Terlambat'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
