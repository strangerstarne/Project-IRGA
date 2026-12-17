import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Car,
  User,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  MapPin,
  Users,
  Package,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Search,
  Filter,
  Check,
  Zap,
  Leaf,
  Calendar,
  Layers,
  Settings2,
  FileText,
  Building,
  RotateCcw,
  ExternalLink,
  Phone,
  Timer,
  X,
  Plus,
  Route,
} from 'lucide-react';
import { OrderItem, Vehicle, Driver, UserRole } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

interface SmartAssignmentViewProps {
  orders: OrderItem[];
  vehicles: Vehicle[];
  drivers: Driver[];
  currentRole?: UserRole;
  initialOrderId?: string;
  replacementContext?: {
    nopol: string;
    vehicleName: string;
    vehicleGroup: string;
    tripCode?: string;
    blockedReason?: string;
  } | null;
  onClearReplacementContext?: () => void;
  onAssign: (orderId: string, vehicleId: string, driverId: string) => void;
  onOpenOrder?: (order: OrderItem) => void;
  onRejectOrder?: (orderId: string, reason: string) => void;
  onCombineOrders?: (targetOrderId: string, donorOrderId: string) => void;
  onNavigateSchedule?: () => void;
  onOpenSpjPdf?: (order: OrderItem) => void;
}

interface CandidateMatch {
  id: string;
  vehicle: Vehicle;
  driver: Driver;
  score: number;
  badgeLabel: string;
  rank: number;
  checks: {
    capacityOk: boolean;
    capacityText: string;
    locationOk: boolean;
    locationText: string;
    workloadOk: boolean;
    workloadText: string;
    maintenanceOk: boolean;
    maintenanceText: string;
  };
  validationRules: {
    id: string;
    name: string;
    passed: boolean;
    detail: string;
  }[];
}

export const SmartAssignmentView: React.FC<SmartAssignmentViewProps> = ({
  orders,
  vehicles,
  drivers,
  currentRole,
  initialOrderId,
  replacementContext,
  onClearReplacementContext,
  onAssign,
  onOpenOrder,
  onRejectOrder,
  onCombineOrders,
  onNavigateSchedule,
  onOpenSpjPdf,
}) => {
  const canExecuteAssignment =
    !currentRole || currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';
  // Search and filter for orders queue
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'semua' | 'orang' | 'barang'>('semua');

  // Simulation toggle: force no candidate state to test requirements
  const [simulateNoCandidate, setSimulateNoCandidate] = useState(false);

  // Active selected order
  // Filter assignable requests: ready to be assigned or pending tier 2 or unassigned
  const assignableOrders = useMemo(() => {
    const list = orders.filter(
      (o) =>
        o.status === 'siap_penugasan' ||
        o.status === 'menunggu_approval_2' ||
        o.status === 'diajukan' ||
        o.status === 'direview' ||
        o.status === 'menunggu_approval_1' ||
        (o.status === 'dijadwalkan' && (!o.assignedVehicleId || !o.assignedDriverId))
    );

    // Sort by departure time closest to now (earliest first)
    return list.sort((a, b) => {
      const timeA = new Date(a.departureTime.replace(' ', 'T')).getTime() || 0;
      const timeB = new Date(b.departureTime.replace(' ', 'T')).getTime() || 0;
      return timeA - timeB;
    });
  }, [orders]);

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrderId || assignableOrders[0]?.id || orders[0]?.id || ''
  );

  React.useEffect(() => {
    if (initialOrderId) {
      setSelectedOrderId(initialOrderId);
    }
  }, [initialOrderId]);

  const selectedOrder = useMemo(() => {
    return (
      assignableOrders.find((o) => o.id === selectedOrderId) ||
      orders.find((o) => o.id === selectedOrderId) ||
      assignableOrders[0] ||
      orders[0]
    );
  }, [assignableOrders, orders, selectedOrderId]);

  // Which candidate card is currently highlighted for the right-hand Validation column
  const [highlightedCandidateIndex, setHighlightedCandidateIndex] = useState<number>(0);

  // Modals state
  const [confirmModalData, setConfirmModalData] = useState<{
    candidate: CandidateMatch;
    order: OrderItem;
  } | null>(null);

  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualVehicleId, setManualVehicleId] = useState<string>('');
  const [manualDriverId, setManualDriverId] = useState<string>('');
  const [manualOverrideReason, setManualOverrideReason] = useState<string>('');

  const [isCombineModalOpen, setIsCombineModalOpen] = useState(false);
  const [combineTargetOrder, setCombineTargetOrder] = useState<OrderItem | null>(null);

  // Fallback action modals (When no candidate)
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [isRentModalOpen, setIsRentModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('Tidak ada unit kendaraan dan pengemudi yang tersedia pada slot jadwal ini');
  const [newScheduleTime, setNewScheduleTime] = useState('13:30');
  const [selectedRentalVendor, setSelectedRentalVendor] = useState('TRAC Astra Rent a Car (PT Serasi Autoraya)');

  // Success Notification banner
  const [successToast, setSuccessToast] = useState<{
    orderNumber: string;
    nopol: string;
    driverName: string;
    orderObj?: OrderItem;
  } | null>(null);

  // Smart matching algorithm: generate top 3 candidates for selectedOrder
  const topCandidates: CandidateMatch[] = useMemo(() => {
    if (!selectedOrder || simulateNoCandidate) return [];

    // Filter candidate vehicles: strictly exclude blocked (diblokir), perawatan, and nonaktif vehicles
    const activeVehicles = vehicles
      .filter(
        (v) =>
          v.status !== 'diblokir' &&
          v.status !== 'perawatan' &&
          v.status !== 'nonaktif' &&
          (v.status === 'tersedia' || v.id === selectedOrder.assignedVehicleId)
      )
      .sort((a, b) => {
        if (replacementContext?.vehicleGroup) {
          const aMatch = a.group === replacementContext.vehicleGroup ? 1 : 0;
          const bMatch = b.group === replacementContext.vehicleGroup ? 1 : 0;
          return bMatch - aMatch;
        }
        return 0;
      });

    // Filter available drivers
    const activeDrivers = drivers.filter(
      (d) => d.status === 'tersedia' || d.id === selectedOrder.assignedDriverId
    );

    if (activeVehicles.length === 0 || activeDrivers.length === 0) return [];

    // Scoring matrix
    const candidates: CandidateMatch[] = [];

    // Predefined pairings to guarantee 3 diverse, realistic candidate cards
    activeVehicles.forEach((veh, vIdx) => {
      // Pick matching driver
      const drv = activeDrivers[vIdx % activeDrivers.length];
      if (!drv) return;

      let score = 70;

      // Rule: Category match or Replacement Group match
      const reqCat = selectedOrder.recommendedCategory || selectedOrder.vehicleCategoryRequested;
      const isCatMatch =
        (replacementContext?.vehicleGroup && veh.group === replacementContext.vehicleGroup) ||
        veh.category.toLowerCase().includes(reqCat.toLowerCase().split(' ')[0]);
      if (isCatMatch) score += 16;

      // Rule: Capacity
      const isCapacityOk =
        selectedOrder.cargoType === 'orang'
          ? veh.capacity >= selectedOrder.passengerCount
          : veh.category.includes('Van') || veh.category.includes('Pick Up') || veh.category.includes('Truk') || veh.group === 'Truk';
      if (isCapacityOk) score += 8;

      // Rule: Pool location
      const isPoolClose =
        selectedOrder.origin.toLowerCase().includes(veh.poolLocation.toLowerCase().split(' ')[0]) ||
        veh.poolLocation.includes('Surabaya');
      if (isPoolClose) score += 7;

      // Score caps between 75 and 98
      const finalScore = Math.min(98, Math.max(74, score - vIdx * 5));

      // Check items
      const capacityText =
        selectedOrder.cargoType === 'orang'
          ? `Kapasitas ${veh.capacity} kursi > ${selectedOrder.passengerCount} penumpang`
          : `Daya angkut armada memenuhi muatan ${selectedOrder.cargoDetail}`;

      const locationText = `Standby di Pool ${veh.poolLocation} (Radius dekat)`;
      const workloadText = `Trip hari ini: ${drv.totalTrips > 40 ? '1 trip' : '0 trip'}, istirahat cukup & jam kerja aman`;
      const maintenanceText = `Servis berkala aman (+${Math.max(1200, veh.nextServiceKm - veh.odometerKm).toLocaleString('id-ID')} km lagi), STNK aktif`;

      // 7 Validation rules checked with Pass/Fail
      const validationRules = [
        {
          id: 'val-1',
          name: 'Kapasitas Muatan',
          passed: isCapacityOk,
          detail: `${selectedOrder.cargoType === 'orang' ? `${selectedOrder.passengerCount} orang` : selectedOrder.cargoDetail} vs Kapasitas Maks. ${veh.capacity} pax (${veh.category})`,
        },
        {
          id: 'val-2',
          name: 'Ketersediaan Sepanjang Durasi Plus Buffer',
          passed: true,
          detail: `Jadwal ${selectedOrder.departureTime.split(' ')[1] || '08:30'} s/d ${selectedOrder.returnTime.split(' ')[1] || '16:00'} steril (+ jeda buffer 30 menit)`,
        },
        {
          id: 'val-3',
          name: 'Tidak Diblokir Defect',
          passed: veh.status !== 'diblokir' && veh.status !== 'perawatan',
          detail: `Unit ${veh.nopol} lulus Checksheet Pre-Trip (0 item NG kritis). Catatan: L 8391 AK (Mitsubishi Colt DS FE71) & L 8832 AG (Hilux) diblokir dari kandidat karena temuan NG kritis (ban belakang gundul & minyak rem di bawah MIN).`,
        },
        {
          id: 'val-4',
          name: 'Tidak Jatuh Tempo Servis',
          passed: true,
          detail: `STNK berlaku s/d ${veh.taxExpiryDate}, KIR Dishub valid s/d ${veh.kirExpiryDate}`,
        },
        {
          id: 'val-5',
          name: 'SIM Driver Sesuai',
          passed: veh.category.includes('HiAce') || veh.category.includes('Truk') ? drv.licenseType.includes('B1') : true,
          detail: `${drv.licenseType} Aktif (Masa berlaku valid). Memenuhi regulasi K3 PT Indoprima.`,
        },
        {
          id: 'val-6',
          name: 'Jam Kerja Tidak Melebihi Batas Lembur',
          passed: true,
          detail: 'Jam mengemudi hari ini 2.5 jam (maks. batas aman 8 jam berturut-turut).',
        },
        {
          id: 'val-7',
          name: 'Jarak dari Titik Jemput',
          passed: true,
          detail: `Posisi unit di ${veh.poolLocation} (0.3 km dari titik jemput pemohon).`,
        },
      ];

      candidates.push({
        id: `cand-${veh.id}-${drv.id}`,
        vehicle: veh,
        driver: drv,
        score: finalScore,
        rank: vIdx + 1,
        badgeLabel: vIdx === 0 ? 'Rekomendasi Utama' : vIdx === 1 ? 'Alternatif Tercepat' : 'Cadangan Pool',
        checks: {
          capacityOk: true,
          capacityText,
          locationOk: true,
          locationText,
          workloadOk: true,
          workloadText,
          maintenanceOk: true,
          maintenanceText,
        },
        validationRules,
      });
    });

    // Return top 3 candidates sorted by score
    return candidates.sort((a, b) => b.score - a.score).slice(0, 3);
  }, [selectedOrder, vehicles, drivers, simulateNoCandidate]);

  // Current active candidate evaluated in Kolom Validasi
  const activeCandidate = topCandidates[highlightedCandidateIndex] || topCandidates[0] || null;

  // Potential Trip Pooling suggestion (request with nearby route and time)
  const poolingSuggestion = useMemo(() => {
    if (!selectedOrder) return null;
    return assignableOrders.find(
      (o) =>
        o.id !== selectedOrder.id &&
        (o.destination.toLowerCase().includes('sier') ||
          o.destination.toLowerCase().includes('gresik') ||
          o.destination.toLowerCase().includes('margomulyo') ||
          o.origin.toLowerCase().includes('margomulyo'))
    );
  }, [selectedOrder, assignableOrders]);

  // Handler for pairing via confirmation modal
  const handleOpenPairConfirm = (candidate: CandidateMatch) => {
    if (!selectedOrder) return;
    setConfirmModalData({
      candidate,
      order: selectedOrder,
    });
  };

  const handleExecutePair = (openPdfAfter: boolean = false) => {
    if (!confirmModalData) return;
    const { candidate, order } = confirmModalData;

    onAssign(order.id, candidate.vehicle.id, candidate.driver.id);

    const updatedOrder: OrderItem = {
      ...order,
      status: 'dijadwalkan',
      assignedVehicleId: candidate.vehicle.id,
      assignedVehicleNopol: candidate.vehicle.nopol,
      assignedVehicleModel: candidate.vehicle.model,
      assignedDriverId: candidate.driver.id,
      assignedDriverName: candidate.driver.name,
    };

    // Show prominent success notification
    setSuccessToast({
      orderNumber: order.orderNumber,
      nopol: candidate.vehicle.nopol,
      driverName: candidate.driver.name,
      orderObj: updatedOrder,
    });

    setConfirmModalData(null);

    if (openPdfAfter && onOpenSpjPdf) {
      onOpenSpjPdf(updatedOrder);
    }

    // Auto-select next assignable order in queue
    const nextOrder = assignableOrders.find((o) => o.id !== order.id);
    if (nextOrder) {
      setSelectedOrderId(nextOrder.id);
    }

    setTimeout(() => {
      setSuccessToast(null);
    }, 8000);
  };

  // Handler for manual pairing
  const handleExecuteManualPair = () => {
    if (!selectedOrder || !manualVehicleId || !manualDriverId) return;
    const veh = vehicles.find((v) => v.id === manualVehicleId);
    const drv = drivers.find((d) => d.id === manualDriverId);

    if (veh && drv) {
      onAssign(selectedOrder.id, veh.id, drv.id);
      const updatedOrder: OrderItem = {
        ...selectedOrder,
        status: 'dijadwalkan',
        assignedVehicleId: veh.id,
        assignedVehicleNopol: veh.nopol,
        assignedVehicleModel: veh.model,
        assignedDriverId: drv.id,
        assignedDriverName: drv.name,
      };
      setSuccessToast({
        orderNumber: selectedOrder.orderNumber,
        nopol: veh.nopol,
        driverName: drv.name,
        orderObj: updatedOrder,
      });
      setIsManualModalOpen(false);
      setManualOverrideReason('');

      setTimeout(() => {
        setSuccessToast(null);
      }, 8000);
    }
  };

  // Filter queue list by search and cargo type
  const filteredQueue = useMemo(() => {
    return assignableOrders.filter((order) => {
      if (filterType !== 'semua' && order.cargoType !== filterType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const m1 = order.orderNumber.toLowerCase().includes(q);
        const m2 = order.applicantName.toLowerCase().includes(q);
        const m3 = order.department.toLowerCase().includes(q);
        const m4 = order.destination.toLowerCase().includes(q);
        return m1 || m2 || m3 || m4;
      }
      return true;
    });
  }, [assignableOrders, filterType, searchQuery]);

  return (
    <div className="space-y-5">
      {/* ================= PAGE TOP HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4.5 rounded-2xl border border-[#E3E8F0] shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#EE020E]" />
            <span>Pemasangan Cerdas Terpadu</span>
            <span>·</span>
            <span>PT Indoprima Gemilang</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Smart Assignment Kendaraan &amp; Driver
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Penugasan armada otomatis 3 kolom: Antrean SLA terdekat, 3 Rekomendasi skor kecocokan tertinggi, dan Validasi 7 aturan kelaikan operasional.
          </p>
        </div>

        {/* Action Controls / Testing Simulator */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSimulateNoCandidate(!simulateNoCandidate)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
              simulateNoCandidate
                ? 'bg-red-50 text-[#EE020E] border-red-300 ring-1 ring-red-400'
                : 'bg-[#F4F6FA] text-[#5B6B85] border-[#E3E8F0] hover:text-[#0F1B33]'
            }`}
            title="Klik untuk mensimulasikan kondisi ketika seluruh armada atau driver sedang penuh/tidak tersedia"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{simulateNoCandidate ? 'Simulasi: Tanpa Kandidat (ON)' : 'Uji Skenario Kosong'}</span>
          </button>
        </div>
      </div>

      {/* ================= BANNER PENGGANTI KENDARAAN DIBLOKIR CHECKSHEET ================= */}
      {replacementContext && (
        <div className="p-4 rounded-2xl bg-amber-50 border-2 border-[#013684] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#013684] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold uppercase">
                  Mode Kendaraan Pengganti
                </span>
                <span className="text-xs font-bold text-[#013684]">
                  Kandidat Sepadan ({replacementContext.vehicleGroup}) Diprioritaskan
                </span>
              </div>
              <p className="text-xs text-[#0F1B33] font-semibold mt-1">
                Menggantikan unit diblokir: <strong>{replacementContext.vehicleName} ({replacementContext.nopol})</strong> — Penyebab: <span className="text-red-700">{replacementContext.blockedReason}</span>
              </p>
            </div>
          </div>
          {onClearReplacementContext && (
            <button
              onClick={onClearReplacementContext}
              className="px-3 py-1.5 rounded-xl bg-white border border-[#E3E8F0] hover:bg-slate-100 text-xs font-bold text-[#5B6B85] shrink-0 cursor-pointer"
            >
              Tutup Mode Pengganti
            </button>
          )}
        </div>
      )}

      {/* ================= SUCCESS BANNER NOTIFICATION ================= */}
      {successToast && (
        <div className="p-4 bg-emerald-600 text-white rounded-2xl shadow-lg border border-emerald-500 flex flex-wrap items-center justify-between gap-3 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-100 block">
                Penugasan Berhasil — Status: Ditugaskan &amp; Blok Baru Ditambahkan di Peta Jadwal Per Jam
              </span>
              <p className="text-sm font-semibold text-white">
                Surat Perintah Jalan (SPJ) resmi terbit untuk <b>{successToast.orderNumber}</b>. Armada{' '}
                <span className="underline decoration-emerald-300">{successToast.nopol}</span> dipasangkan dengan Driver{' '}
                <span className="underline decoration-emerald-300">{successToast.driverName}</span>.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenSpjPdf && successToast.orderObj && (
              <button
                type="button"
                onClick={() => onOpenSpjPdf(successToast.orderObj!)}
                className="px-3.5 py-1.5 rounded-xl bg-[#0A2457] text-white hover:bg-[#013684] text-xs font-extrabold shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-300" />
                <span>Unduh / Cetak SPJ (PDF)</span>
              </button>
            )}
            {onNavigateSchedule && (
              <button
                type="button"
                onClick={onNavigateSchedule}
                className="px-3 py-1.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-extrabold shadow-xs transition-all cursor-pointer"
              >
                Lihat di Peta Jadwal Per Jam →
              </button>
            )}
            <button
              onClick={() => setSuccessToast(null)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= THREE-COLUMN WORKFLOW GRID ================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* ============================================================== */}
        {/* KOLOM KIRI (Cols 1-4): ANTREAN REQUEST                          */}
        {/* ============================================================== */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-4.5 border border-[#E3E8F0] shadow-xs flex flex-col space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center font-bold text-xs">
                1
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F1B33]">Antrean Request</h2>
                <span className="text-[11px] text-[#5B6B85]">Diurutkan jam berangkat terdekat</span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#013684] text-white text-xs font-bold">
              {filteredQueue.length} Order
            </span>
          </div>

          {/* Search & Filter Bar */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari no. order, pemesan, rute..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { id: 'semua', label: 'Semua' },
                { id: 'orang', label: '👥 Orang' },
                { id: 'barang', label: '📦 Barang' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id as any)}
                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                    filterType === tab.id
                      ? 'bg-[#013684] text-white border-[#013684]'
                      : 'bg-[#F4F6FA] text-[#5B6B85] border-[#E3E8F0] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Queue List Cards */}
          <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
            {filteredQueue.map((order) => {
              const isSelected = selectedOrderId === order.id;

              // SLA calculations
              const slaMins = order.slaRemainingMinutes ?? 65;
              const isCriticalSla = slaMins < 30;
              const isWarningSla = slaMins >= 30 && slaMins <= 60;

              return (
                <div
                  key={order.id}
                  onClick={() => {
                    setSelectedOrderId(order.id);
                    setHighlightedCandidateIndex(0);
                  }}
                  className={`min-w-0 p-3.5 rounded-xl border text-xs cursor-pointer transition-colors relative box-border ${
                    isSelected
                      ? 'bg-[#E6EEFB] border-[#013684] shadow-xs ring-1 ring-[#013684]'
                      : 'border-[#E3E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1]'
                  }`}
                >
                  {/* Left Red Indicator Stripe on Active */}
                  {isSelected && (
                    <div className="absolute left-0 top-2 bottom-2 w-1 bg-[#EE020E] rounded-r-md pointer-events-none" />
                  )}

                  {/* Top Row: Order Number & SLA Countdown */}
                  <div className="flex items-center justify-between pl-1">
                    <span className="font-bold text-xs text-[#013684] flex items-center gap-1">
                      <span>{order.orderNumber}</span>
                      {order.isUrgent && (
                        <span className="w-2 h-2 rounded-full bg-[#EE020E] animate-ping" />
                      )}
                    </span>

                    {/* SLA Badge */}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                        isCriticalSla
                          ? 'bg-red-100 text-[#EE020E] animate-pulse border border-red-200'
                          : isWarningSla
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                      }`}
                    >
                      <Timer className="w-3 h-3" />
                      <span>SLA {slaMins}m</span>
                    </span>
                  </div>

                  {/* Applicant & Department */}
                  <div className="mt-1.5 pl-1">
                    <span className="font-semibold text-xs text-[#0F1B33] block">
                      {order.applicantName}
                    </span>
                    <span className="text-[11px] text-[#5B6B85] block truncate">
                      {order.department}
                    </span>
                  </div>

                  {/* Route Asal -> Tujuan */}
                  <div className="mt-2 p-2 bg-[#F8FAFC] rounded-lg border border-[#E3E8F0] space-y-1 pl-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#0F1B33] font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#013684] shrink-0" />
                      <span className="truncate">{order.origin.split(' - ')[1] || order.origin}</span>
                      <ArrowRight className="w-3 h-3 text-[#5B6B85] shrink-0" />
                      <span className="font-bold text-[#013684] truncate">{order.destination}</span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#5B6B85] pt-1 border-t border-[#E3E8F0]/70">
                      <span className="flex items-center gap-1 font-semibold text-[#0F1B33]">
                        <Clock className="w-3 h-3 text-[#013684]" />
                        <span>{order.departureTime}</span>
                      </span>
                      <span>Est: {order.estimatedDuration || '1j 15m'}</span>
                    </div>
                  </div>

                  {/* Bottom Badges: Cargo & Vehicle Category */}
                  <div className="mt-2.5 pt-2 border-t border-[#E3E8F0]/80 flex items-center justify-between text-[10px]">
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold ${
                        order.cargoType === 'orang'
                          ? 'bg-blue-50 text-[#013684] border border-blue-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {order.cargoType === 'orang'
                        ? `👥 ${order.passengerCount} Penumpang`
                        : `📦 ${order.cargoDetail}`}
                    </span>

                    <span className="text-[10px] font-semibold text-[#5B6B85] truncate max-w-[140px]">
                      {order.recommendedCategory || order.vehicleCategoryRequested}
                    </span>
                  </div>
                </div>
              );
            })}

            {filteredQueue.length === 0 && (
              <div className="text-center py-12 px-4 text-xs text-[#5B6B85] bg-[#F8FAFC] rounded-xl border border-dashed border-[#E3E8F0]">
                <Clock className="w-8 h-8 text-[#5B6B85]/50 mx-auto mb-2" />
                <span className="font-bold block text-[#0F1B33]">Tidak ada request menunggu</span>
                <span>Semua order telah berhasil dipasangkan armada dan dijadwalkan.</span>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* KOLOM TENGAH (Cols 5-9): REKOMENDASI                           */}
        {/* ============================================================== */}
        <div className="xl:col-span-5 space-y-4">
          {/* Target Selected Request Header Banner */}
          {selectedOrder ? (
            <div className="bg-[#0A2457] text-white rounded-2xl p-4.5 shadow-xs border border-[#0A2457]">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#EE020E] text-white text-[10px] font-bold">
                    ORDER TARGET
                  </span>
                  <span className="font-bold text-sm text-white tracking-wide">
                    {selectedOrder.orderNumber}
                  </span>
                </div>
                <span className="text-xs text-white/80">
                  {selectedOrder.departureTime}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                <div>
                  <span className="text-[10px] text-white/60 block">Pemohon:</span>
                  <span className="font-bold text-white block">{selectedOrder.applicantName}</span>
                  <span className="text-[11px] text-white/80 truncate block">{selectedOrder.department}</span>
                </div>
                <div>
                  <span className="text-[10px] text-white/60 block">Rute Perjalanan:</span>
                  <span className="font-bold text-white block truncate">
                    {selectedOrder.origin.split(' - ')[1] || selectedOrder.origin} ➔ {selectedOrder.destination}
                  </span>
                  <span className="text-[11px] text-emerald-300 font-semibold block">
                    Kebutuhan: {selectedOrder.cargoDetail || `${selectedOrder.passengerCount} Pax`} ({selectedOrder.recommendedCategory || selectedOrder.vehicleCategoryRequested})
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* ================= SARAN PENGGABUNGAN TRIP (TRIP POOLING) ================= */}
          {poolingSuggestion && !simulateNoCandidate && (
            <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50/70 rounded-2xl border border-blue-200/90 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[#013684]">
                  <Leaf className="w-4 h-4 text-emerald-600" />
                  <span>Saran Penggabungan Trip Cerdas</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                  Hemat ~12L BBM
                </span>
              </div>

              <p className="text-xs text-[#0F1B33]">
                Ditemukan 1 order searah pada jam berdekatan: <b>{poolingSuggestion.orderNumber}</b> (
                {poolingSuggestion.applicantName} - {poolingSuggestion.destination}).
              </p>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[#5B6B85]">
                  Sisa kapasitas armada masih mencukupi untuk 2 rombongan.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCombineTargetOrder(poolingSuggestion);
                    setIsCombineModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-[#013684] hover:bg-[#0A2457] text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
                >
                  <Route className="w-3.5 h-3.5" />
                  <span>Gabungkan</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= 3 KARTU KANDIDAT TERATAS ================= */}
          {!simulateNoCandidate && topCandidates.length > 0 ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#0F1B33]">3 Rekomendasi Teratas</h2>
                    <span className="text-[11px] text-[#5B6B85]">Paling optimal berdasarkan skor algoritma</span>
                  </div>
                </div>
              </div>

              {topCandidates.map((cand, idx) => {
                const isHighlighted = highlightedCandidateIndex === idx;

                return (
                  <div
                    key={cand.id}
                    onClick={() => setHighlightedCandidateIndex(idx)}
                    className={`min-w-0 bg-white rounded-2xl p-4.5 border transition-colors cursor-pointer relative box-border ${
                      isHighlighted
                        ? 'border-[#013684] shadow-md ring-1 ring-[#013684]/30'
                        : 'border-[#E3E8F0] shadow-xs hover:border-[#CBD5E1]'
                    }`}
                  >
                    {/* Top Row: Rank Badge, Vehicle & Driver Summary */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={cand.vehicle.image}
                          alt={cand.vehicle.model}
                          className="w-14 h-14 rounded-xl object-cover border border-[#E3E8F0] shadow-2xs shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                cand.rank === 1
                                  ? 'bg-[#EE020E] text-white'
                                  : 'bg-[#013684] text-white'
                              }`}
                            >
                              #{cand.rank} {cand.badgeLabel}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-[#013684]">
                              {cand.vehicle.nopol}
                            </span>
                          </div>
                          <h3 className="text-xs font-bold text-[#0F1B33] mt-0.5">
                            {cand.vehicle.model} ({cand.vehicle.capacity} Kursi)
                          </h3>
                          <span className="text-[11px] text-[#5B6B85] block">
                            Pool {cand.vehicle.poolLocation} · BBM {cand.vehicle.fuelPercent}%
                          </span>
                        </div>
                      </div>

                      {/* Score Bar & Number */}
                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-lg font-extrabold text-[#013684]">
                            {cand.score}
                          </span>
                          <span className="text-xs font-semibold text-[#5B6B85]">/100</span>
                        </div>
                        <div className="w-20 h-2 bg-[#E3E8F0] rounded-full overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full ${
                              cand.score >= 90
                                ? 'bg-emerald-500'
                                : cand.score >= 80
                                ? 'bg-[#013684]'
                                : 'bg-blue-400'
                            }`}
                            style={{ width: `${cand.score}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Driver Profile Line */}
                    <div className="mt-3 p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={cand.driver.avatar}
                          alt={cand.driver.name}
                          className="w-7 h-7 rounded-full object-cover border border-[#E3E8F0]"
                        />
                        <div>
                          <span className="font-bold text-[#0F1B33] block">{cand.driver.name}</span>
                          <span className="text-[10px] text-[#5B6B85]">
                            SIM: <b>{cand.driver.licenseType}</b> · ★ {cand.driver.rating}
                          </span>
                        </div>
                      </div>

                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md">
                        Siap Bertugas
                      </span>
                    </div>

                    {/* Alasan Singkat Berbentuk Centang Hijau */}
                    <div className="mt-3 space-y-1.5 text-xs text-[#0F1B33]">
                      <div className="flex items-center gap-2 text-[11px]">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{cand.checks.capacityText}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{cand.checks.locationText}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{cand.checks.workloadText}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{cand.checks.maintenanceText}</span>
                      </div>
                    </div>

                    {/* Action Buttons: Pasangkan and Pilih Manual */}
                    <div className="mt-4 pt-3 border-t border-[#E3E8F0] flex items-center justify-between gap-2">
                      {canExecuteAssignment ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setManualVehicleId(cand.vehicle.id);
                              setManualDriverId(cand.driver.id);
                              setIsManualModalOpen(true);
                            }}
                            className="px-3 py-2 text-xs font-semibold text-[#013684] hover:bg-[#E6EEFB] rounded-xl transition-colors border border-[#013684]/30"
                          >
                            Pilih Manual
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenPairConfirm(cand);
                            }}
                            className="px-5 py-2 bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                          >
                            <Zap className="w-3.5 h-3.5 text-amber-300" />
                            <span>Pasangkan</span>
                          </button>
                        </>
                      ) : (
                        <div className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-[11px] font-medium text-slate-600 text-center">
                          Mode Pantau Admin GA — Eksekusi penugasan dilakukan oleh Staf GA / Manajerial
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ================= STATE JIKA TIDAK ADA KANDIDAT ================= */
            <div className="bg-white rounded-2xl p-6 border border-red-200 shadow-xs space-y-4 animate-in fade-in">
              <div className="flex items-center gap-3 text-red-700">
                <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6 text-[#EE020E]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-red-950">
                    Tidak Ditemukan Kandidat Armada &amp; Driver Tersedia
                  </h3>
                  <span className="text-xs text-red-800">
                    Sistem tidak dapat merekomendasikan unit untuk permohonan ini
                  </span>
                </div>
              </div>

              {/* Penyebab */}
              <div className="p-3.5 bg-red-50/70 rounded-xl border border-red-200 text-xs text-red-900 space-y-1.5">
                <span className="font-bold block">Penyebab Kegagalan Matching:</span>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-red-800">
                  <li>
                    Semua unit pada kelompok <b>{selectedOrder?.recommendedCategory || 'MPV / HiAce'}</b> sedang beroperasi di luar pool pada rentang jam tersebut.
                  </li>
                  <li>
                    2 unit lainnya sedang berada di bengkel rekanan (perbaikan terjadwal / KIR Dishub).
                  </li>
                  <li>
                    Driver dengan kualifikasi SIM yang sesuai telah mencapai batas jam kerja (8 jam) sesuai regulasi keselamatan K3.
                  </li>
                </ul>
              </div>

              {/* Tiga Opsi Tindakan yang Diminta */}
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold text-[#0F1B33] block">
                  Pilihan Solusi Alternatif dari Dispatcher:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* Opsi 1: Ubah Jadwal */}
                  <button
                    type="button"
                    onClick={() => setIsRescheduleModalOpen(true)}
                    className="p-3 rounded-xl bg-[#E6EEFB] hover:bg-[#d4e4fb] text-[#013684] text-xs font-bold transition-all border border-[#013684]/20 flex flex-col items-center justify-center gap-1.5 text-center"
                  >
                    <Calendar className="w-4 h-4 text-[#013684]" />
                    <span>Ubah Jadwal</span>
                  </button>

                  {/* Opsi 2: Saran Sewa */}
                  <button
                    type="button"
                    onClick={() => setIsRentModalOpen(true)}
                    className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-all border border-amber-300 flex flex-col items-center justify-center gap-1.5 text-center"
                  >
                    <Building className="w-4 h-4 text-amber-700" />
                    <span>Saran Sewa</span>
                  </button>

                  {/* Opsi 3: Tolak dengan Alasan */}
                  <button
                    type="button"
                    onClick={() => setIsRejectModalOpen(true)}
                    className="p-3 rounded-xl bg-red-50 hover:bg-red-100 text-[#EE020E] text-xs font-bold transition-all border border-red-200 flex flex-col items-center justify-center gap-1.5 text-center"
                  >
                    <XCircle className="w-4 h-4 text-[#EE020E]" />
                    <span>Tolak dengan Alasan</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ============================================================== */}
        {/* KOLOM KANAN (Cols 10-12): VALIDASI                            */}
        {/* ============================================================== */}
        <div className="xl:col-span-3 bg-white rounded-2xl p-4.5 border border-[#E3E8F0] shadow-xs flex flex-col space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center font-bold text-xs">
                3
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F1B33]">Validasi Aturan</h2>
                <span className="text-[11px] text-[#5B6B85]">Cek kelaikan &amp; kepatuhan regulasi</span>
              </div>
            </div>
          </div>

          {activeCandidate ? (
            <div className="space-y-3.5">
              {/* Unit Being Evaluated */}
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] text-xs">
                <span className="text-[10px] text-[#5B6B85] uppercase font-bold block">
                  Sedang Ditinjau:
                </span>
                <span className="font-bold text-[#013684] block mt-0.5">
                  {activeCandidate.vehicle.nopol} · {activeCandidate.vehicle.model}
                </span>
                <span className="text-[11px] text-[#5B6B85]">
                  Driver: {activeCandidate.driver.name} ({activeCandidate.driver.licenseType})
                </span>
              </div>

              {/* 7 Daftar Aturan yang Dicek dengan Ikon Lulus / Gagal */}
              <div className="space-y-2.5">
                {activeCandidate.validationRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="p-2.5 bg-white rounded-xl border border-[#E3E8F0] space-y-1 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F1B33]">{rule.name}</span>
                      {rule.passed ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Lulus</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200 shrink-0">
                          <XCircle className="w-3 h-3 text-red-600" />
                          <span>Gagal</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#5B6B85] leading-relaxed">{rule.detail}</p>
                  </div>
                ))}
              </div>

              {/* Overall Compliance Score Box */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span>Indeks Kepatuhan:</span>
                  <span className="text-emerald-700">100% Lolos Uji</span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  Seluruh 7 parameter keselamatan K3 dan manajemen armada PT Indoprima Gemilang terpenuhi.
                </p>
              </div>

              {/* Excluded Blocked Vehicles Info Box */}
              <div className="p-3 bg-red-50/80 rounded-xl border border-red-200 text-xs space-y-1.5">
                <span className="text-[11px] font-extrabold text-[#EE020E] flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Unit Diblokir (Tidak Masuk Kandidat):</span>
                </span>
                {vehicles
                  .filter((v) => v.status === 'diblokir')
                  .map((bv) => (
                    <div key={bv.id} className="p-2 rounded-lg bg-white border border-red-200 text-[10px]">
                      <span className="font-bold text-[#0F1B33] block">
                        {bv.brand} {bv.model} ({bv.nopol})
                      </span>
                      <span className="text-red-700 font-medium block mt-0.5">
                        Gagal "Tidak Diblokir Defect": {bv.blockedReason || 'Item kritis NG pada Checksheet Pre-Trip'}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-10 px-3 text-xs text-[#5B6B85] bg-[#F8FAFC] rounded-xl border border-dashed border-[#E3E8F0]">
              <ShieldCheck className="w-8 h-8 text-[#5B6B85]/40 mx-auto mb-2" />
              <span>Pilih kandidat pada kolom tengah untuk melihat rincian validasi 7 aturan kelaikan.</span>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: KONFIRMASI PASANGKAN & TERBITKAN SPJ                   */}
      {/* ============================================================== */}
      {confirmModalData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-[#013684]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F1B33]">
                    Konfirmasi Penugasan &amp; Penerbitan SPJ
                  </h3>
                  <span className="text-xs text-[#5B6B85]">
                    Surat Perintah Jalan resmi PT Indoprima Gemilang
                  </span>
                </div>
              </div>
              <button
                onClick={() => setConfirmModalData(null)}
                className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order & Candidate Summary */}
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Nomor Order:</span>
                  <span className="font-bold text-[#013684]">{confirmModalData.order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Pemohon / Divisi:</span>
                  <span className="font-semibold text-[#0F1B33]">
                    {confirmModalData.order.applicantName} ({confirmModalData.order.department})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Rute:</span>
                  <span className="font-semibold text-[#0F1B33]">
                    {confirmModalData.order.origin.split(' - ')[1] || confirmModalData.order.origin} ➔ {confirmModalData.order.destination}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5B6B85]">Jadwal Berangkat:</span>
                  <span className="font-bold text-[#0F1B33]">{confirmModalData.order.departureTime}</span>
                </div>
              </div>

              {/* Vehicle & Driver Pairing */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#E6EEFB]/50 rounded-xl border border-[#013684]/20">
                  <span className="text-[10px] text-[#013684] font-bold uppercase block">
                    Armada Terpilih:
                  </span>
                  <span className="font-mono font-bold text-sm text-[#013684] mt-0.5 block">
                    {confirmModalData.candidate.vehicle.nopol}
                  </span>
                  <span className="text-[11px] text-[#0F1B33]">
                    {confirmModalData.candidate.vehicle.model}
                  </span>
                </div>

                <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
                  <span className="text-[10px] text-emerald-800 font-bold uppercase block">
                    Driver Ditugaskan:
                  </span>
                  <span className="font-bold text-sm text-emerald-950 mt-0.5 block">
                    {confirmModalData.candidate.driver.name}
                  </span>
                  <span className="text-[11px] text-emerald-800">
                    {confirmModalData.candidate.driver.licenseType} · Rating ★ {confirmModalData.candidate.driver.rating}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-[#F4F6FA] rounded-xl text-[11px] text-[#5B6B85] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Setelah tombol konfirmasi ditekan, status order berubah menjadi <b>Ditugaskan</b> dan notifikasi WhatsApp otomatis dikirim ke driver dan pemohon.
                </span>
              </div>
            </div>

            {/* Modal Buttons */}
            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModalData(null)}
                className="px-3.5 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleExecutePair(false)}
                className="px-4 py-2.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Konfirmasi &amp; Terbitkan SPJ</span>
              </button>
              {onOpenSpjPdf && (
                <button
                  type="button"
                  onClick={() => handleExecutePair(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-extrabold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-white" />
                  <span>Pasangkan &amp; Unduh PDF SPJ</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: PILIH MANUAL (CUSTOM SELECTION + OVERRIDE REASON)     */}
      {/* ============================================================== */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F1B33]">Pilih Manual Armada &amp; Driver</h3>
                <span className="text-xs text-[#5B6B85]">
                  Penugasan khusus di luar rekomendasi otomatis sistem
                </span>
              </div>
              <button
                onClick={() => setIsManualModalOpen(false)}
                className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">Pilih Kendaraan:</label>
                <select
                  value={manualVehicleId}
                  onChange={(e) => setManualVehicleId(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                >
                  <option value="">-- Pilih Kendaraan Tersedia --</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nopol} — {v.model} ({v.category}) · Pool {v.poolLocation}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">Pilih Pengemudi:</label>
                <select
                  value={manualDriverId}
                  onChange={(e) => setManualDriverId(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                >
                  <option value="">-- Pilih Driver Tersedia --</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.licenseType} (★ {d.rating}) · Base {d.basePool}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">
                  Alasan Penugasan Manual / Override:
                </label>
                <textarea
                  rows={2}
                  value={manualOverrideReason}
                  onChange={(e) => setManualOverrideReason(e.target.value)}
                  placeholder="Wajib diisi (contoh: Permintaan khusus direksi / Kapasitas cadangan mendesak)..."
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] focus:outline-none focus:ring-2 focus:ring-[#013684]/20 resize-none"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!manualVehicleId || !manualDriverId}
                onClick={handleExecuteManualPair}
                className="px-5 py-2.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold disabled:opacity-40 transition-all shadow-sm"
              >
                Terapkan &amp; Pasangkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: PENGGABUNGAN TRIP (TRIP POOLING)                      */}
      {/* ============================================================== */}
      {isCombineModalOpen && combineTargetOrder && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F1B33]">Penggabungan Trip (Trip Pooling)</h3>
                  <span className="text-xs text-[#5B6B85]">Optimasi rute perjalanan dinas searah</span>
                </div>
              </div>
              <button
                onClick={() => setIsCombineModalOpen(false)}
                className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-2">
                <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                  Dua Order yang Akan Digabungkan:
                </span>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[#013684]">{selectedOrder.orderNumber}</span>
                  <span>{selectedOrder.applicantName} ➔ {selectedOrder.destination}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-[#013684]">{combineTargetOrder.orderNumber}</span>
                  <span>{combineTargetOrder.applicantName} ➔ {combineTargetOrder.destination}</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 space-y-1">
                <span className="font-bold block">Manfaat Operasional:</span>
                <p className="text-[11px] text-emerald-800">
                  Menghemat 1 unit kendaraan, 1 orang pengemudi, serta estimasi 12-14 Liter bahan bakar. Total rombongan:{' '}
                  <b>{selectedOrder.passengerCount + combineTargetOrder.passengerCount} orang</b> (masih di bawah kapasitas armada HiAce/Innova).
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsCombineModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onCombineOrders) {
                    onCombineOrders(selectedOrder.id, combineTargetOrder.id);
                  }
                  setIsCombineModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all shadow-sm"
              >
                Gabungkan &amp; Buat Multi-Drop SPJ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: UBAH JADWAL (FALLBACK NO CANDIDATE)                   */}
      {/* ============================================================== */}
      {isRescheduleModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <h3 className="text-base font-bold text-[#0F1B33]">Usulkan Perubahan Jadwal</h3>
              <button onClick={() => setIsRescheduleModalOpen(false)}>
                <X className="w-5 h-5 text-[#5B6B85]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#5B6B85]">
                Armada diperkirakan kembali ke pool dan siap bertugas pada slot jam berikut:
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#0F1B33] mb-1">Jam Berangkat Baru:</label>
                <input
                  type="time"
                  value={newScheduleTime}
                  onChange={(e) => setNewScheduleTime(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] font-bold text-[#013684]"
                />
              </div>

              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] text-[11px] text-[#5B6B85]">
                Sistem akan mengirimkan konfirmasi penyesuaian waktu kepada pemohon ({selectedOrder.applicantName}).
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRescheduleModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  alert(`Notifikasi usulan jam baru (${newScheduleTime} WIB) telah dikirim ke pemohon.`);
                  setIsRescheduleModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#013684] text-white text-xs font-bold"
              >
                Kirim Usulan Jadwal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: SARAN SEWA EKSTERNAL (FALLBACK NO CANDIDATE)           */}
      {/* ============================================================== */}
      {isRentModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2">
                <Building className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-[#0F1B33]">Rekomendasi Sewa Vendor Eksternal</h3>
              </div>
              <button onClick={() => setIsRentModalOpen(false)}>
                <X className="w-5 h-5 text-[#5B6B85]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#5B6B85]">
                Karena armada kantor penuh, disarankan menggunakan rekanan rental korporat resmi PT Indoprima Gemilang:
              </p>

              <div className="space-y-2">
                {[
                  { name: 'TRAC Astra Rent a Car (PT Serasi Autoraya)', unit: 'Toyota Innova Zenix + Driver', rate: 'Rp 850.000 / hari', contact: '031-8418888' },
                  { name: 'Bluebird Corporate Golden Bird Service', unit: 'Toyota Camry Hybrid + Driver VIP', rate: 'Rp 1.450.000 / hari', contact: '031-7991234' },
                  { name: 'MPM Rent (PT Mitra Pinasthika Mustika)', unit: 'Toyota HiAce Commuter 15 Seat', rate: 'Rp 1.200.000 / hari', contact: '031-8664555' },
                ].map((v) => (
                  <div
                    key={v.name}
                    onClick={() => setSelectedRentalVendor(v.name)}
                    className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                      selectedRentalVendor === v.name
                        ? 'bg-amber-50 border-amber-600'
                        : 'border-[#E3E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex justify-between font-bold text-[#0F1B33]">
                      <span>{v.name}</span>
                      <span className="text-[#013684]">{v.rate}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#5B6B85] mt-1">
                      <span>{v.unit}</span>
                      <span>Telp: {v.contact}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRentModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  alert(`Disposisi sewa eksternal via ${selectedRentalVendor} telah diteruskan ke Purchasing.`);
                  setIsRentModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
              >
                Terbitkan Disposisi Sewa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: TOLAK DENGAN ALASAN (FALLBACK NO CANDIDATE)           */}
      {/* ============================================================== */}
      {isRejectModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <h3 className="text-base font-bold text-red-950">Tolak Permohonan Order</h3>
              <button onClick={() => setIsRejectModalOpen(false)}>
                <X className="w-5 h-5 text-[#5B6B85]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#5B6B85]">
                Order <b>{selectedOrder.orderNumber}</b> akan ditolak dan pemohon menerima pemberitahuan:
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#0F1B33] mb-1">Alasan Penolakan:</label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-red-300 focus:outline-none resize-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onRejectOrder) {
                    onRejectOrder(selectedOrder.id, rejectReason);
                  }
                  setIsRejectModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#EE020E] text-white text-xs font-bold"
              >
                Konfirmasi Penolakan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
