import React, { useState, useMemo } from 'react';
import {
  CalendarClock,
  Filter,
  ChevronLeft,
  ChevronRight,
  Car,
  User,
  MapPin,
  Clock,
  Plus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Building,
  Truck,
  Bike,
  Sparkles,
  Users,
  Package,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  ArrowRight,
  ShieldAlert,
  GripVertical,
  Zap,
} from 'lucide-react';
import { Vehicle, OrderItem, Driver, VehicleCategory, UnexpectedTask } from '../types';

interface HourlyScheduleViewProps {
  vehicles: Vehicle[];
  orders: OrderItem[];
  drivers: Driver[];
  unexpectedTasks?: UnexpectedTask[];
  onOpenOrder: (order: OrderItem) => void;
  onOpenVehicle: (vehicle: Vehicle) => void;
  onOpenDriver?: (driver: Driver) => void;
  onOpenUnexpectedModal?: (initialOrderId?: string, initialVehicleId?: string) => void;
  onScheduleOrder?: (
    orderId: string,
    vehicleId: string,
    driverId?: string,
    startHour?: string,
    endHour?: string
  ) => void;
  onCreateOrderAtSlot?: (newOrderData: any) => void;
  wibHourFloat?: number;
  wibShortTimeStr?: string;
}

// Timeline hours: 05:00 to 22:00 (18 hours)
const TIMELINE_HOURS = [
  '05:00', '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
  '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
  '19:00', '20:00', '21:00', '22:00',
];

interface ScheduleBlock {
  id: string;
  orderId?: string;
  orderNumber?: string;
  vehicleId: string;
  driverName: string;
  routeShort: string;
  startHour: number; // e.g. 8.5 for 08:30
  endHour: number;   // e.g. 12.0 for 12:00
  status: 'dipakai' | 'tersedia' | 'menunggu' | 'service' | 'diblokir' | 'tak_terduga';
  isUrgent?: boolean;
  notes?: string;
  order?: OrderItem;
  unexpectedTask?: UnexpectedTask;
}

export const HourlyScheduleView: React.FC<HourlyScheduleViewProps> = ({
  vehicles,
  orders,
  drivers,
  unexpectedTasks = [],
  onOpenOrder,
  onOpenVehicle,
  onOpenDriver,
  onOpenUnexpectedModal,
  onScheduleOrder,
  onCreateOrderAtSlot,
  wibHourFloat = 14.25,
  wibShortTimeStr = '14:15',
}) => {
  // Navigation & View Mode
  const [viewMode, setViewMode] = useState<'kendaraan' | 'driver'>('kendaraan');
  const [timeRangeMode, setTimeRangeMode] = useState<'hari' | 'minggu'>('hari');
  const [currentDateIndex, setCurrentDateIndex] = useState<number>(0);
  const [isSidebarQueueOpen, setIsSidebarQueueOpen] = useState<boolean>(true);

  // Group collapse states (All expanded by default)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    'Mobil Operasional Umum': false,
    'Mobil Operasional Tamu': false,
    'Truk': false,
    'Sepeda Motor': false,
  });

  const toggleGroupCollapse = (grpName: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [grpName]: !prev[grpName] }));
  };

  // Dates for day navigation
  const sampleDates = [
    'Rabu, 21 Okt 2026 (Hari Ini)',
    'Kamis, 22 Okt 2026',
    'Jumat, 23 Okt 2026',
    'Sabtu, 24 Okt 2026',
  ];

  // Pool filter
  const [selectedPool, setSelectedPool] = useState('semua');

  // Modal: "Buat Order pada Slot Ini"
  const [slotModalData, setSlotModalData] = useState<{
    vehicle: Vehicle;
    hour: string;
    endHour: string;
  } | null>(null);

  const [slotApplicant, setSlotApplicant] = useState('Dimas Wicaksono (QA/QC)');
  const [slotDestination, setSlotDestination] = useState('Vendor PT Kayaba (SIER Rungkut)');
  const [slotPurpose, setSlotPurpose] = useState('Audit berkala mutu rem');
  const [slotPassengerCount, setSlotPassengerCount] = useState(3);

  // Drag / Move state with collision detection
  const [draggedOrder, setDraggedOrder] = useState<OrderItem | null>(null);
  const [collisionWarning, setCollisionWarning] = useState<string | null>(null);

  // Reassignment modal for moving existing block
  const [movingBlock, setMovingBlock] = useState<ScheduleBlock | null>(null);
  const [targetVehicleId, setTargetVehicleId] = useState<string>('');
  const [targetStartHour, setTargetStartHour] = useState<number>(9);
  const [targetEndHour, setTargetEndHour] = useState<number>(12);

  // Helper to convert time string (e.g. "08:30") to float hour (8.5)
  const parseHourToFloat = (timeStr: string): number => {
    if (!timeStr) return 8;
    const parts = timeStr.includes(' ') ? timeStr.split(' ')[1] : timeStr;
    const [h, m] = (parts || '08:00').split(':').map(Number);
    return (h || 8) + (m || 0) / 60;
  };

  // Map 4 official vehicle categories
  const getVehicleGroup = (veh: Vehicle): string => {
    if (veh.category === 'Sepeda Motor Dinas' || veh.model.toLowerCase().includes('vario') || veh.model.toLowerCase().includes('pcx')) {
      return 'Sepeda Motor';
    }
    if (
      veh.category === 'Pick Up / Utility' ||
      veh.category === 'Blind Van Logistik' ||
      veh.model.toLowerCase().includes('traga') ||
      veh.model.toLowerCase().includes('hilux') ||
      veh.model.toLowerCase().includes('box') ||
      veh.model.toLowerCase().includes('gran max') ||
      veh.model.toLowerCase().includes('colt')
    ) {
      return 'Truk';
    }
    if (
      veh.category === 'Sedan Direksi' ||
      veh.model.toLowerCase().includes('camry') ||
      veh.model.toLowerCase().includes('premio') ||
      veh.model.toLowerCase().includes('tamu') ||
      veh.model.toLowerCase().includes('jaecoo')
    ) {
      return 'Mobil Operasional Tamu';
    }
    return 'Mobil Operasional Umum';
  };

  // Build scheduled blocks from actual orders + unexpected tasks
  const vehicleScheduleMap = useMemo(() => {
    const map: Record<string, ScheduleBlock[]> = {};

    vehicles.forEach((v) => {
      map[v.id] = [];
    });

    // Populate blocks from orders (Tugas Utama = blok biru penuh)
    orders.forEach((ord) => {
      if (ord.assignedVehicleId && map[ord.assignedVehicleId]) {
        const start = parseHourToFloat(ord.departureTime);
        const end = parseHourToFloat(ord.returnTime) || (start + 3.5);

        let status: ScheduleBlock['status'] = 'menunggu';
        if (ord.status === 'dalam_perjalanan') status = 'dipakai';
        else if (ord.status === 'dijadwalkan' || ord.status === 'siap_penugasan') status = 'menunggu';
        else if (ord.status === 'selesai') status = 'tersedia';

        map[ord.assignedVehicleId].push({
          id: `block-${ord.id}`,
          orderId: ord.id,
          orderNumber: ord.orderNumber,
          vehicleId: ord.assignedVehicleId,
          driverName: ord.assignedDriverName || 'Driver Terjadwal',
          routeShort: `${ord.origin.split(' ')[0]} ➔ ${ord.destination.split(' ')[0]}`,
          startHour: Math.max(5, start),
          endHour: Math.min(22, end),
          status,
          isUrgent: ord.isUrgent,
          order: ord,
        });
      }
    });

    // Populate blocks from active/approved/pending Unexpected Tasks (blok kuning bergaris miring berlabel "Tak terduga")
    unexpectedTasks.forEach((ut) => {
      if (ut.id.startsWith('ut-hist-')) return; // Skip historical records on today's Gantt
      // Match by vehicleId or nopol
      const matchedVehicle =
        vehicles.find((v) => v.id === ut.vehicleId || v.nopol === ut.vehicleNopol) ||
        vehicles[0];
      if (matchedVehicle && map[matchedVehicle.id]) {
        const start = parseHourToFloat(ut.scheduledStartTime || '11:30');
        const durationHours = Math.max(0.75, (ut.extraDurationMinutes || 35) / 60);
        const end = Math.min(21.8, start + durationHours);

        map[matchedVehicle.id].push({
          id: `ut-block-${ut.id}`,
          orderId: ut.parentOrderId,
          orderNumber: `Tak terduga (${ut.code})`,
          vehicleId: matchedVehicle.id,
          driverName: ut.driverName,
          routeShort: `${ut.fromLocation.split('-')[0].trim()} ➔ ${ut.toLocation.split('-')[0].trim()}`,
          startHour: Math.max(5.5, start),
          endHour: end,
          status: 'tak_terduga',
          isUrgent: ut.impactColor === 'MERAH' || ut.isEmergencyLane,
          notes: `${ut.itemDescription} (${ut.impactColor})`,
          unexpectedTask: ut,
        });
      }
    });

    // Add service / blocked blocks if vehicle status is perawatan
    vehicles.forEach((v) => {
      if (v.status === 'perawatan') {
        map[v.id].push({
          id: `service-${v.id}`,
          vehicleId: v.id,
          driverName: 'Mekanik Bengkel',
          routeShort: 'Servis Berkala & Uji Emisi',
          startHour: 8,
          endHour: 16.5,
          status: 'service',
          notes: 'SPK Servis Bengkel Resmi Auto2000',
        });
      } else if (v.status === 'diblokir' || v.status === 'nonaktif') {
        map[v.id].push({
          id: `blocked-${v.id}`,
          vehicleId: v.id,
          orderNumber: 'Diblokir (checksheet NG)',
          driverName: 'Diblokir Sistem',
          routeShort: v.blockedReason || 'Item kritis rem/ban/lampu rem NG pada Checksheet Pre-Trip',
          startHour: 5,
          endHour: 22,
          status: 'diblokir',
          notes: v.blockedReason || 'Diblokir (checksheet NG): Tombol Mulai Trip driver nonaktif sampai ditangani',
        });
      }

      // Sort blocks by startHour
      map[v.id].sort((a, b) => a.startHour - b.startHour);
    });

    return map;
  }, [vehicles, orders, unexpectedTasks]);

  // Unscheduled Orders (Belum Terjadwal) for the Right Panel
  const unscheduledOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        (!o.assignedVehicleId || o.status === 'diajukan' || o.status === 'menunggu_approval_1' || o.status === 'menunggu_approval_2' || o.status === 'siap_penugasan') &&
        o.status !== 'selesai' &&
        o.status !== 'ditolak'
    );
  }, [orders]);

  // Group vehicles into 4 categories
  const groupedVehicles = useMemo(() => {
    const groups: Record<string, Vehicle[]> = {
      'Mobil Operasional Umum': [],
      'Mobil Operasional Tamu': [],
      'Truk': [],
      'Sepeda Motor': [],
    };

    vehicles.forEach((v) => {
      if (selectedPool !== 'semua' && !v.poolLocation.includes(selectedPool)) return;
      const grp = getVehicleGroup(v);
      if (groups[grp]) {
        groups[grp].push(v);
      } else {
        groups['Mobil Operasional Umum'].push(v);
      }
    });

    return groups;
  }, [vehicles, selectedPool]);

  // Current time position in WIB (clamped to timeline range 05:00 to 22:00)
  const currentTimeHour = Math.max(5.1, Math.min(21.9, wibHourFloat));
  const currentTimePercent = ((currentTimeHour - 5) / 17) * 100;

  // Collision checking helper
  const checkCollision = (vehicleId: string, start: number, end: number, excludeBlockId?: string): boolean => {
    const existing = vehicleScheduleMap[vehicleId] || [];
    return existing.some((b) => {
      if (excludeBlockId && b.id === excludeBlockId) return false;
      // Overlap formula: max(start1, start2) < min(end1, end2)
      return Math.max(start, b.startHour) < Math.min(end, b.endHour);
    });
  };

  // Handle slot click on empty area
  const handleSlotClick = (veh: Vehicle, hourStr: string) => {
    const startH = parseInt(hourStr.split(':')[0], 10);
    const endH = Math.min(22, startH + 3);
    const endStr = `${String(endH).padStart(2, '0')}:00`;

    // Check collision
    if (checkCollision(veh.id, startH, endH)) {
      setCollisionWarning(`⚠️ Peringatan: Jam ${hourStr} - ${endStr} pada armada ${veh.nopol} bertabrakan dengan jadwal tugas lain!`);
      setTimeout(() => setCollisionWarning(null), 4000);
      return;
    }

    setSlotModalData({
      vehicle: veh,
      hour: hourStr,
      endHour: endStr,
    });
  };

  // Submit modal "Buat Order pada Slot Ini"
  const handleSaveSlotOrder = () => {
    if (!slotModalData) return;
    const { vehicle, hour, endHour } = slotModalData;

    if (onCreateOrderAtSlot) {
      onCreateOrderAtSlot({
        applicantName: slotApplicant,
        department: 'QA/QC PT Indoprima',
        origin: vehicle.poolLocation,
        destination: slotDestination,
        departureTime: `2026-10-21 ${hour}`,
        returnTime: `2026-10-21 ${endHour}`,
        passengerCount: slotPassengerCount,
        cargoType: 'orang',
        cargoDetail: `${slotPassengerCount} Penumpang`,
        purpose: slotPurpose,
        assignedVehicleId: vehicle.id,
        assignedVehicleNopol: vehicle.nopol,
        assignedVehicleModel: vehicle.model,
      });
    }

    setSlotModalData(null);
  };

  // Handle Drag over and drop to timeline
  const handleDropOrderOnVehicle = (vehicle: Vehicle, dropHour: number) => {
    if (!draggedOrder) return;

    const start = dropHour;
    const end = Math.min(22, dropHour + 3);

    if (checkCollision(vehicle.id, start, end)) {
      setCollisionWarning(
        `⚠️ JADWAL BENTROK (OVERLAP DETECTED): Unit ${vehicle.nopol} sudah memiliki tugas aktif pada jam ${start}:00 - ${end}:00. Pindahkan ke slot lain atau ganti armada!`
      );
      setTimeout(() => setCollisionWarning(null), 5000);
      setDraggedOrder(null);
      return;
    }

    if (onScheduleOrder) {
      const startStr = `${String(start).padStart(2, '0')}:00`;
      const endStr = `${String(end).padStart(2, '0')}:00`;
      onScheduleOrder(draggedOrder.id, vehicle.id, drivers[0]?.id, startStr, endStr);
    }

    setDraggedOrder(null);
  };

  // Execute Block Move with collision warning
  const handleExecuteMoveBlock = () => {
    if (!movingBlock || !targetVehicleId) return;

    if (checkCollision(targetVehicleId, targetStartHour, targetEndHour, movingBlock.id)) {
      setCollisionWarning(
        `⚠️ GAGAL MEMINDAHKAN TUGAS: Terjadi bentrok jadwal pada armada tujuan pada rentang ${targetStartHour}:00 - ${targetEndHour}:00. Silakan tentukan jam yang steril!`
      );
      setTimeout(() => setCollisionWarning(null), 5000);
      return;
    }

    if (movingBlock.order && onScheduleOrder) {
      const startStr = `${String(targetStartHour).padStart(2, '0')}:00`;
      const endStr = `${String(targetEndHour).padStart(2, '0')}:00`;
      onScheduleOrder(movingBlock.order.id, targetVehicleId, undefined, startStr, endStr);
    }

    setMovingBlock(null);
  };

  return (
    <div className="space-y-4">
      {/* ================= HEADER CONTROLS ================= */}
      <div className="bg-white p-4.5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <CalendarClock className="w-4 h-4 text-[#EE020E]" />
            <span>Gantt Resource Management</span>
            <span>·</span>
            <span>PT Indoprima Gemilang</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Peta Jadwal Per Jam (Gantt Armada &amp; Pengemudi)
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Visualisasi alokasi 05.00 – 22.00, Tugas Utama blok biru penuh, Tugas Tak Terduga blok kuning bergaris miring, dan deteksi bentrok.
          </p>
        </div>

        {/* View Switchers & Date Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Tombol "+ Tugas Mendadak" */}
          {onOpenUnexpectedModal && (
            <button
              type="button"
              onClick={() => onOpenUnexpectedModal()}
              className="px-3.5 py-2 rounded-xl bg-[#EE020E] hover:bg-[#c5020c] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>+ Tugas Mendadak</span>
            </button>
          )}

          {/* Toggle Kendaraan vs Driver */}
          <div className="flex items-center bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
            <button
              type="button"
              onClick={() => setViewMode('kendaraan')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'kendaraan'
                  ? 'bg-[#013684] text-white shadow-2xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Per Kendaraan</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('driver')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'driver'
                  ? 'bg-[#013684] text-white shadow-2xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Per Driver</span>
            </button>
          </div>

          {/* Toggle Hari vs Minggu */}
          <div className="flex items-center bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
            <button
              type="button"
              onClick={() => setTimeRangeMode('hari')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                timeRangeMode === 'hari'
                  ? 'bg-white text-[#013684] shadow-2xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              Hari
            </button>
            <button
              type="button"
              onClick={() => setTimeRangeMode('minggu')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                timeRangeMode === 'minggu'
                  ? 'bg-white text-[#013684] shadow-2xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              Minggu
            </button>
          </div>

          {/* Date Navigator */}
          <div className="flex items-center bg-white border border-[#E3E8F0] rounded-xl px-2 py-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setCurrentDateIndex(Math.max(0, currentDateIndex - 1))}
              disabled={currentDateIndex === 0}
              className="p-1 rounded-lg text-[#5B6B85] hover:text-[#0F1B33] disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-[#0F1B33] px-2 whitespace-nowrap">
              {sampleDates[currentDateIndex]}
            </span>
            <button
              type="button"
              onClick={() => setCurrentDateIndex(Math.min(sampleDates.length - 1, currentDateIndex + 1))}
              disabled={currentDateIndex === sampleDates.length - 1}
              className="p-1 rounded-lg text-[#5B6B85] hover:text-[#0F1B33] disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Toggle Right Panel */}
          <button
            type="button"
            onClick={() => setIsSidebarQueueOpen(!isSidebarQueueOpen)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
              isSidebarQueueOpen
                ? 'bg-[#E6EEFB] text-[#013684] border-[#013684]/30'
                : 'bg-white text-[#5B6B85] border-[#E3E8F0]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Order Belum Terjadwal ({unscheduledOrders.length})</span>
          </button>
        </div>
      </div>

      {/* ================= COLLISION / OVERLAP ALERT BANNER ================= */}
      {collisionWarning && (
        <div className="p-3.5 bg-red-100 border border-red-300 text-red-950 rounded-2xl flex items-center justify-between text-xs font-bold animate-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#EE020E] shrink-0" />
            <span>{collisionWarning}</span>
          </div>
          <button onClick={() => setCollisionWarning(null)} className="p-1 hover:bg-red-200 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================= LEGEND BAR ================= */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-bold text-[#0F1B33] text-[11px] uppercase tracking-wider">
            Status Blok Jadwal:
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-[#2E7BE6]" />
            <span className="text-[#5B6B85] font-semibold">Tugas Utama (Biru Penuh)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="w-5 h-3.5 rounded-md border border-amber-600"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, #F59E0B, #F59E0B 4px, #D97706 4px, #D97706 8px)',
              }}
            />
            <span className="text-amber-800 font-bold">
              Tugas Tak Terduga (Kuning Bergaris Miring &quot;Tak terduga&quot;)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="w-5 h-3.5 rounded-md border-2 border-[#EE020E] ring-1 ring-[#EE020E]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, #F59E0B, #F59E0B 4px, #D97706 4px, #D97706 8px)',
              }}
            />
            <span className="text-[#EE020E] font-bold">Dampak MERAH (Garis Tepi Merah)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-[#12A150]" />
            <span className="text-[#5B6B85]">Hijau: Tersedia / Selesai</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-[#9AA5B8]" />
            <span className="text-[#5B6B85]">Abu: Service</span>
          </div>
          <div className="flex items-center gap-1.5 border-l border-[#E3E8F0] pl-3">
            <span className="w-6 h-3 border-b-2 border-dashed border-[#013684]" />
            <span className="text-[#013684] font-semibold">Garis Putus-Putus: Kembali ke Lokasi Basis</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#5B6B85]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EE020E] animate-pulse" />
          <span>Garis Merah Vertikal = Waktu Sekarang ({wibShortTimeStr} WIB)</span>
        </div>
      </div>

      {/* ================= MAIN TIMELINE & SIDEBAR CONTAINER ================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* TIMELINE GANTT (Cols 1 to 9 or 12) */}
        <div
          className={`${
            isSidebarQueueOpen ? 'xl:col-span-9' : 'xl:col-span-12'
          } bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden transition-all duration-200`}
        >
          <div className="overflow-x-auto">
            <div className="min-w-[1100px]">
              {/* Timeline Header (Hours 05:00 - 22:00) */}
              <div className="grid grid-cols-21 border-b border-[#E3E8F0] bg-[#F8FAFC] text-[11px] font-bold text-[#5B6B85] py-3 sticky top-0 z-20">
                <div className="col-span-3 px-4 flex items-center justify-between">
                  <span>{viewMode === 'kendaraan' ? 'Armada / Kelompok' : 'Pengemudi / Pool'}</span>
                  <span className="text-[10px] text-[#5B6B85] font-normal">Klik slot kosong: + Order</span>
                </div>
                {TIMELINE_HOURS.map((hr) => (
                  <div key={hr} className="text-center border-l border-[#E3E8F0]/80">
                    {hr}
                  </div>
                ))}
              </div>

              {/* VIEW MODE 1: PER KENDARAAN (WITH 4 COLLAPSIBLE ACCORDION GROUPS) */}
              {viewMode === 'kendaraan' && (
                <div className="divide-y divide-[#E3E8F0]">
                  {Object.entries(groupedVehicles).map(([groupName, groupVehicles]) => {
                    const isCollapsed = collapsedGroups[groupName];
                    let groupIcon = Car;
                    if (groupName === 'Mobil Operasional Tamu') groupIcon = Users;
                    if (groupName === 'Truk') groupIcon = Truck;
                    if (groupName === 'Sepeda Motor') groupIcon = Bike;
                    const IconComponent = groupIcon;

                    return (
                      <div key={groupName} className="bg-white">
                        {/* Group Accordion Header */}
                        <div
                          onClick={() => toggleGroupCollapse(groupName)}
                          className="px-4 py-2.5 bg-[#F4F6FA] border-y border-[#E3E8F0] flex items-center justify-between cursor-pointer hover:bg-[#E6EEFB]/50 transition-colors select-none"
                        >
                          <div className="flex items-center gap-2.5">
                            <IconComponent className="w-4 h-4 text-[#013684]" />
                            <span className="text-xs font-bold text-[#0F1B33]">
                              {groupName} ({groupVehicles.length} Unit)
                            </span>
                            <span className="text-[10px] text-[#5B6B85] bg-white px-2 py-0.5 rounded-md border border-[#E3E8F0]">
                              {groupName === 'Mobil Operasional Umum' && 'Innova, Avanza, Xpander'}
                              {groupName === 'Mobil Operasional Tamu' && 'Jaecoo J5 EV, Camry Hybrid, HiAce VIP'}
                              {groupName === 'Truk' && 'Colt DS FE71, Traga Box, Gran Max Van'}
                              {groupName === 'Sepeda Motor' && 'Vario 160, PCX 160 Dinas'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-[#5B6B85]">
                            <span>{isCollapsed ? 'Bentangkan' : 'Ciutkan'}</span>
                            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                          </div>
                        </div>

                        {/* Group Rows (If not collapsed) */}
                        {!isCollapsed && (
                          <div className="divide-y divide-[#E3E8F0]/70">
                            {groupVehicles.map((veh) => {
                              const blocks = vehicleScheduleMap[veh.id] || [];

                              return (
                                <div
                                  key={veh.id}
                                  className="grid grid-cols-21 py-2.5 hover:bg-[#F8FAFC]/90 transition-colors relative items-center"
                                >
                                  {/* Left Vehicle Card Column (3 cols) */}
                                  <div
                                    onClick={() => onOpenVehicle(veh)}
                                    className="col-span-3 px-4 flex items-center gap-2.5 cursor-pointer group"
                                  >
                                    <img
                                      src={veh.image}
                                      alt={veh.model}
                                      className="w-9 h-9 rounded-xl object-cover border border-[#E3E8F0] shadow-2xs shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <span className="font-bold text-xs text-[#0F1B33] group-hover:text-[#013684] truncate block">
                                        {veh.nopol}
                                      </span>
                                      <span className="text-[10px] text-[#5B6B85] block truncate">
                                        {veh.model} · {veh.poolLocation.split(' ')[0]}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Timeline 18-Hour Interactive Track (18 cols) */}
                                  <div className="col-span-18 relative h-12 flex items-center border-l border-[#E3E8F0]">
                                    {/* Background Hour Slot Grid for Clicking Empty Slots */}
                                    <div className="absolute inset-0 grid grid-cols-18 pointer-events-auto">
                                      {TIMELINE_HOURS.map((hr, idx) => (
                                        <div
                                          key={hr}
                                          onClick={() => handleSlotClick(veh, hr)}
                                          onDragOver={(e) => e.preventDefault()}
                                          onDrop={() => handleDropOrderOnVehicle(veh, 5 + idx)}
                                          title={`Klik untuk menjadwalkan order pada ${veh.nopol} mulai jam ${hr}`}
                                          className="border-r border-[#E3E8F0]/40 h-full hover:bg-emerald-50/40 transition-colors cursor-cell group/slot relative"
                                        >
                                          <span className="opacity-0 group-hover/slot:opacity-100 absolute bottom-1 right-1 text-[9px] text-emerald-600 font-bold pointer-events-none">
                                            + Slot
                                          </span>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Red Vertical Line Marker = Current Time (14:15 WIB) */}
                                    <div
                                      className="absolute top-0 bottom-0 w-[2px] bg-[#EE020E] z-30 pointer-events-none shadow-sm"
                                      style={{ left: `${currentTimePercent}%` }}
                                    >
                                      <div className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-[#EE020E]" />
                                    </div>

                                    {/* Render "Kembali ke Lokasi Basis" segments between multiple trips */}
                                    {blocks.map((blk, bIdx) => {
                                      const nextBlk = blocks[bIdx + 1];
                                      if (!nextBlk) return null;

                                      // Distance between end of current block and start of next block
                                      const gapStart = blk.endHour;
                                      const gapEnd = nextBlk.startHour;
                                      if (gapEnd - gapStart < 0.5) return null; // Too tight or overlapping

                                      const returnLeft = ((gapStart - 5) / 17) * 100;
                                      const returnWidth = ((gapEnd - gapStart) / 17) * 100;

                                      return (
                                        <div
                                          key={`return-${blk.id}-${nextBlk.id}`}
                                          style={{
                                            left: `${Math.max(0, returnLeft)}%`,
                                            width: `${Math.min(100 - returnLeft, returnWidth)}%`,
                                          }}
                                          title={`Kembali ke basis ${veh.poolLocation} setelah tugas ${blk.orderNumber || ''} sebelum tugas ${nextBlk.orderNumber || ''}`}
                                          className="absolute h-7 rounded-md border-2 border-dashed border-[#013684]/50 bg-blue-50/70 z-10 flex items-center justify-center px-1 text-[10px] text-[#013684] font-semibold truncate pointer-events-none select-none"
                                        >
                                          <RotateCcw className="w-3 h-3 mr-1 text-[#013684] shrink-0" />
                                          <span className="truncate">Kembali ke Pool {veh.poolLocation.split(' ')[0]}</span>
                                        </div>
                                      );
                                    })}

                                    {/* Render Scheduled Task Blocks */}
                                    {blocks.map((blk) => {
                                      const left = ((blk.startHour - 5) / 17) * 100;
                                      const width = ((blk.endHour - blk.startHour) / 17) * 100;

                                      const isUnexpected = blk.status === 'tak_terduga';
                                      const isRedImpact =
                                        isUnexpected &&
                                        (blk.unexpectedTask?.impactColor === 'MERAH' ||
                                          blk.unexpectedTask?.isEmergencyLane);

                                      // Background color according to status
                                      let bgClass = 'bg-[#2E7BE6] text-white border border-white/20'; // Tugas Utama biru penuh
                                      if (blk.status === 'tersedia') bgClass = 'bg-[#12A150] text-white border border-white/20'; // hijau
                                      if (blk.status === 'menunggu') bgClass = 'bg-[#2E7BE6] text-white border border-white/20'; // Tugas Utama biru penuh
                                      if (blk.status === 'service') bgClass = 'bg-[#9AA5B8] text-white border border-white/20'; // abu
                                      if (blk.status === 'diblokir') bgClass = 'bg-[#EE020E] text-white border border-white/20'; // merah
                                      if (isUnexpected) {
                                        bgClass = isRedImpact
                                          ? 'text-white border-2 border-[#EE020E] ring-2 ring-[#EE020E] shadow-md'
                                          : 'text-white border border-amber-700';
                                      }

                                      return (
                                        <div
                                          key={blk.id}
                                          onClick={() => {
                                            if (blk.order) onOpenOrder(blk.order);
                                            else if (blk.unexpectedTask && onOpenUnexpectedModal) {
                                              onOpenUnexpectedModal(blk.unexpectedTask.parentOrderId, blk.vehicleId);
                                            } else setMovingBlock(blk);
                                          }}
                                          style={{
                                            left: `${Math.max(0, left)}%`,
                                            width: `${Math.max(5, Math.min(100 - left, width))}%`,
                                            ...(isUnexpected
                                              ? {
                                                  backgroundImage:
                                                    'repeating-linear-gradient(45deg, #F59E0B, #F59E0B 8px, #D97706 8px, #D97706 16px)',
                                                }
                                              : {}),
                                          }}
                                          title={
                                            isUnexpected
                                              ? `TUGAS TAK TERDUGA (${blk.unexpectedTask?.impactColor}) · ${blk.driverName} · ${blk.routeShort} · ${blk.unexpectedTask?.itemDescription}`
                                              : `${blk.orderNumber || 'Tugas Utama'} · ${blk.driverName} · ${blk.routeShort} (${blk.startHour}:00 - ${blk.endHour}:00)`
                                          }
                                          className={`absolute h-9 rounded-xl cursor-pointer px-2.5 flex items-center justify-between shadow-xs hover:brightness-110 hover:shadow-md transition-all z-20 overflow-hidden select-none group/card ${bgClass}`}
                                        >
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            {isUnexpected ? (
                                              <Zap className="w-3.5 h-3.5 text-white shrink-0 animate-pulse" />
                                            ) : (
                                              <GripVertical className="w-3 h-3 text-white/50 shrink-0 group-hover/card:text-white" />
                                            )}
                                            <div className="min-w-0">
                                              <span className="font-extrabold text-[10px] block truncate leading-tight">
                                                {isUnexpected
                                                  ? `Tak terduga · ${blk.unexpectedTask?.impactColor}`
                                                  : blk.orderNumber || (blk.status === 'service' ? 'SERVIS' : 'DIBLOKIR')}
                                              </span>
                                              <span className="text-[9px] opacity-95 block truncate leading-tight">
                                                {blk.routeShort}
                                              </span>
                                            </div>
                                          </div>

                                          <div className="text-right shrink-0 ml-1.5 hidden sm:block">
                                            <span className="text-[9px] font-semibold block leading-tight">
                                              {blk.driverName.split(' ')[0]}
                                            </span>
                                            <span className="text-[8px] opacity-80 block leading-tight">
                                              {Math.floor(blk.startHour)}:00 - {Math.ceil(blk.endHour)}:00
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* VIEW MODE 2: PER DRIVER */}
              {viewMode === 'driver' && (
                <div className="divide-y divide-[#E3E8F0]">
                  {drivers.map((drv) => {
                    const drvOrders = orders.filter(
                      (o) => o.assignedDriverId === drv.id || o.assignedDriverName === drv.name
                    );
                    const drvUnexpected = unexpectedTasks.filter(
                      (ut) =>
                        !ut.id.startsWith('ut-hist-') &&
                        (ut.driverId === drv.id || ut.driverName.toLowerCase() === drv.name.toLowerCase())
                    );

                    return (
                      <div
                        key={drv.id}
                        className="grid grid-cols-21 py-2.5 hover:bg-[#F8FAFC]/90 transition-colors relative items-center"
                      >
                        {/* Driver Profile Column (3 cols) */}
                        <div
                          onClick={() => onOpenDriver && onOpenDriver(drv)}
                          className="col-span-3 px-4 flex items-center gap-2.5 cursor-pointer group"
                        >
                          <img
                            src={drv.avatar}
                            alt={drv.name}
                            className="w-9 h-9 rounded-full object-cover border border-[#E3E8F0] shadow-2xs shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-[#0F1B33] group-hover:text-[#013684] truncate block">
                              {drv.name}
                            </span>
                            <span className="text-[10px] text-[#5B6B85] block truncate">
                              {drv.licenseType} · Rating ★ {drv.rating}
                            </span>
                          </div>
                        </div>

                        {/* Driver Timeline Track (18 cols) */}
                        <div className="col-span-18 relative h-12 flex items-center border-l border-[#E3E8F0]">
                          {/* Background Grid */}
                          <div className="absolute inset-0 grid grid-cols-18 pointer-events-none">
                            {TIMELINE_HOURS.map((hr) => (
                              <div key={hr} className="border-r border-[#E3E8F0]/40 h-full" />
                            ))}
                          </div>

                          {/* Current Time Line Marker */}
                          <div
                            className="absolute top-0 bottom-0 w-[2px] bg-[#EE020E] z-30 pointer-events-none"
                            style={{ left: `${currentTimePercent}%` }}
                          />

                          {/* Driver Active Orders */}
                          {drvOrders.map((ord) => {
                            const start = parseHourToFloat(ord.departureTime);
                            const end = parseHourToFloat(ord.returnTime) || start + 3;
                            const left = ((start - 5) / 17) * 100;
                            const width = ((end - start) / 17) * 100;

                            return (
                              <div
                                key={ord.id}
                                onClick={() => onOpenOrder(ord)}
                                style={{
                                  left: `${Math.max(0, left)}%`,
                                  width: `${Math.max(4, Math.min(100 - left, width))}%`,
                                }}
                                className="absolute h-9 rounded-xl bg-[#2E7BE6] text-white px-2.5 flex items-center justify-between text-xs cursor-pointer shadow-xs hover:brightness-110 z-20 overflow-hidden"
                              >
                                <div className="truncate">
                                  <span className="font-bold text-[10px] block truncate">{ord.orderNumber} (Tugas Utama)</span>
                                  <span className="text-[9px] text-white/80 block truncate">
                                    {ord.assignedVehicleNopol || 'Armada'} · {ord.destination}
                                  </span>
                                </div>
                              </div>
                            );
                          })}

                          {/* Driver Unexpected Tasks */}
                          {drvUnexpected.map((ut) => {
                            const start = parseHourToFloat(ut.calculatedStartTime || '11:30');
                            const end = Math.min(21.8, start + Math.max(0.75, (ut.extraTimeMinutes || 35) / 60));
                            const left = ((start - 5) / 17) * 100;
                            const width = ((end - start) / 17) * 100;
                            const isRed = ut.impactColor === 'MERAH' || ut.isEmergencyLane;

                            return (
                              <div
                                key={ut.id}
                                onClick={() => onOpenUnexpectedModal && onOpenUnexpectedModal(ut.parentOrderId, ut.vehicleId)}
                                style={{
                                  left: `${Math.max(0, left)}%`,
                                  width: `${Math.max(5, Math.min(100 - left, width))}%`,
                                  backgroundImage:
                                    'repeating-linear-gradient(45deg, #F59E0B, #F59E0B 8px, #D97706 8px, #D97706 16px)',
                                }}
                                className={`absolute h-9 rounded-xl text-white px-2.5 flex items-center justify-between text-xs cursor-pointer shadow-xs hover:brightness-110 z-25 overflow-hidden ${
                                  isRed ? 'border-2 border-[#EE020E] ring-2 ring-[#EE020E]' : 'border border-amber-700'
                                }`}
                              >
                                <div className="truncate">
                                  <span className="font-extrabold text-[10px] block truncate">
                                    Tak terduga ({ut.impactColor})
                                  </span>
                                  <span className="text-[9px] text-white/95 block truncate">
                                    {ut.vehicleNopol} · {ut.toLocation}
                                  </span>
                                </div>
                              </div>
                            );
                          })}

                          {drvOrders.length === 0 && drvUnexpected.length === 0 && (
                            <span className="text-[11px] text-emerald-600 font-semibold px-4 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Standby di Pool {drv.basePool} (Siap Penugasan)</span>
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
        </div>

        {/* ============================================================== */}
        {/* PANEL KANAN: ORDER BARU BELUM TERJADWAL                         */}
        {/* ============================================================== */}
        {isSidebarQueueOpen && (
          <div className="xl:col-span-3 bg-white rounded-2xl p-4.5 border border-[#E3E8F0] shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">Order Belum Terjadwal</h3>
                <span className="text-[11px] text-[#5B6B85]">Bisa diseret ke timeline armada</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EE020E] text-white text-xs font-bold">
                {unscheduledOrders.length}
              </span>
            </div>

            <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
              {unscheduledOrders.map((ord) => (
                <div
                  key={ord.id}
                  draggable
                  onDragStart={() => setDraggedOrder(ord)}
                  onDragEnd={() => setDraggedOrder(null)}
                  onClick={() => onOpenOrder(ord)}
                  className="p-3.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#013684] hover:shadow-xs transition-all cursor-grab active:cursor-grabbing space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#013684] group-hover:underline">
                      {ord.orderNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900">
                      Siap Jadwal
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-[#0F1B33] block">{ord.applicantName}</span>
                    <span className="text-[11px] text-[#5B6B85] block truncate">{ord.department}</span>
                  </div>

                  <div className="p-2 bg-white rounded-lg border border-[#E3E8F0] text-[11px] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#0F1B33] font-medium truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#013684] shrink-0" />
                      <span>{ord.origin.split(' ')[0]} ➔ <b>{ord.destination}</b></span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#5B6B85]">
                      <span>Jam: {ord.departureTime.split(' ')[1] || '08:30'} WIB</span>
                      <span>{ord.cargoDetail || `${ord.passengerCount} Pax`}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-[#5B6B85] italic">Tarik ke baris armada</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        // Fast assign to first available vehicle in category
                        const matchVeh = vehicles.find((v) => v.status === 'tersedia') || vehicles[0];
                        if (matchVeh && onScheduleOrder) {
                          onScheduleOrder(ord.id, matchVeh.id, drivers[0]?.id);
                        }
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold bg-[#E6EEFB] hover:bg-[#d4e4fb] text-[#013684] rounded-lg transition-colors border border-[#013684]/20"
                    >
                      + Pasang Cepat
                    </button>
                  </div>
                </div>
              ))}

              {unscheduledOrders.length === 0 && (
                <div className="text-center py-12 px-3 text-xs text-[#5B6B85] bg-[#F8FAFC] rounded-xl border border-dashed border-[#E3E8F0]">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto mb-2" />
                  <span className="font-bold block text-[#0F1B33]">Semua Order Telah Terjadwal!</span>
                  <span>Tidak ada antrean tertunda saat ini.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: BUAT ORDER PADA SLOT INI (KLIK AREA KOSONG)           */}
      {/* ============================================================== */}
      {slotModalData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center">
                  <CalendarClock className="w-5 h-5 text-[#013684]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F1B33]">Buat Order pada Slot Ini</h3>
                  <span className="text-xs text-[#5B6B85]">
                    Pemesanan langsung pada slot kosong armada
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSlotModalData(null)}
                className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Pre-filled Vehicle & Slot Details */}
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Kendaraan Terpilih:
                  </span>
                  <span className="font-bold text-[#013684] text-xs block mt-0.5">
                    {slotModalData.vehicle.nopol} ({slotModalData.vehicle.model})
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">
                    Pool: {slotModalData.vehicle.poolLocation}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Rentang Waktu Slot:
                  </span>
                  <span className="font-mono font-bold text-xs text-emerald-700 block mt-0.5">
                    {slotModalData.hour} — {slotModalData.endHour} WIB
                  </span>
                  <span className="text-[10px] text-emerald-600">Slot kosong terverifikasi</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">Nama Pemohon &amp; Divisi:</label>
                <input
                  type="text"
                  value={slotApplicant}
                  onChange={(e) => setSlotApplicant(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">Destinasi / Titik Tujuan:</label>
                <input
                  type="text"
                  value={slotDestination}
                  onChange={(e) => setSlotDestination(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] font-semibold text-[#013684]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F1B33] mb-1">Keperluan:</label>
                  <input
                    type="text"
                    value={slotPurpose}
                    onChange={(e) => setSlotPurpose(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F1B33] mb-1">Jumlah Penumpang:</label>
                  <input
                    type="number"
                    min={1}
                    max={slotModalData.vehicle.capacity}
                    value={slotPassengerCount}
                    onChange={(e) => setSlotPassengerCount(parseInt(e.target.value, 10) || 1)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSlotModalData(null)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveSlotOrder}
                className="px-5 py-2.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-all shadow-sm"
              >
                Jadwalkan ke Timeline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: PINDAHKAN BLOK / REASSIGN KE ARMADA LAIN              */}
      {/* ============================================================== */}
      {movingBlock && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <h3 className="text-base font-bold text-[#0F1B33]">Pindahkan Jadwal Penugasan</h3>
              <button onClick={() => setMovingBlock(null)}>
                <X className="w-5 h-5 text-[#5B6B85]" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0]">
                <span className="font-bold text-[#013684] block">{movingBlock.orderNumber || 'Tugas Terpilih'}</span>
                <span className="text-[11px] text-[#5B6B85] block">{movingBlock.routeShort}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">Pindahkan ke Armada:</label>
                <select
                  value={targetVehicleId || movingBlock.vehicleId}
                  onChange={(e) => setTargetVehicleId(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0] font-semibold"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nopol} — {v.model} ({v.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F1B33] mb-1">Jam Mulai:</label>
                  <input
                    type="number"
                    min={5}
                    max={21}
                    value={targetStartHour}
                    onChange={(e) => setTargetStartHour(parseInt(e.target.value, 10))}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F1B33] mb-1">Jam Selesai:</label>
                  <input
                    type="number"
                    min={6}
                    max={22}
                    value={targetEndHour}
                    onChange={(e) => setTargetEndHour(parseInt(e.target.value, 10))}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMovingBlock(null)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteMoveBlock}
                className="px-4 py-2 rounded-xl bg-[#013684] text-white text-xs font-bold"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
