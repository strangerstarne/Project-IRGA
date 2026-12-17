import React, { useState, useMemo } from 'react';
import {
  Route,
  Users,
  Package,
  Car,
  User,
  MapPin,
  Clock,
  Fuel,
  Gauge,
  Plus,
  Sparkles,
  CheckCircle2,
  Building,
  RotateCcw,
  ArrowRight,
  TrendingDown,
  Leaf,
  Calendar,
  AlertTriangle,
  X,
  Layers,
  ChevronRight,
  Info,
  Check,
  Zap,
} from 'lucide-react';
import { OrderItem, Vehicle, Driver, UnexpectedTask } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { PLANT_2_NAME, PLANT_5_NAME } from '../data/masterLocations';

interface MultiTripViewProps {
  orders: OrderItem[];
  vehicles?: Vehicle[];
  drivers?: Driver[];
  unexpectedTasks?: UnexpectedTask[];
  onOpenOrder: (order: OrderItem) => void;
  onOpenUnexpectedModal?: (initialOrderId?: string, initialVehicleId?: string) => void;
}

interface ChainedTask {
  id: string;
  type: 'basis' | 'tugas' | 'kembali_basis';
  stepNumber?: number;
  orderNumber?: string;
  title: string;
  locationName: string;
  address: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  distanceKm: number;
  cargoSummary?: string;
  applicantName?: string;
  department?: string;
  order?: OrderItem;
  isInserted?: boolean;
  isUnexpectedTambahan?: boolean;
  isEmergencyLane?: boolean;
  impactColor?: 'HIJAU' | 'KUNING' | 'MERAH';
  estimatedCostRp?: number;
}

export const MultiTripView: React.FC<MultiTripViewProps> = ({
  orders,
  vehicles = [],
  drivers = [],
  unexpectedTasks = [],
  onOpenOrder,
  onOpenUnexpectedModal,
}) => {
  // Vehicle & Date selection
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    vehicles[0]?.id || 'veh-1'
  );
  const [selectedDate, setSelectedDate] = useState<string>('2026-10-21');

  // Currently chosen vehicle
  const currentVehicle = useMemo(() => {
    return vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0] || {
      id: 'veh-1',
      nopol: 'L 1394 IJ',
      model: 'Toyota Kijang Innova 2.0 G',
      category: 'MPV Operasional',
      capacity: 7,
      fuelPercent: 82,
      poolLocation: PLANT_2_NAME,
      image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
    };
  }, [vehicles, selectedVehicleId]);

  // Assigned driver for this vehicle
  const currentDriver = useMemo(() => {
    return drivers.find((d) => d.id === 'drv-1') || drivers[0] || {
      id: 'drv-1',
      name: 'Agus Setiawan',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
      licenseType: 'SIM A',
      rating: 4.9,
    };
  }, [drivers]);

  // Chained task itinerary state (includes Tugas Utama + Segmen Tugas Tak Terduga berlabel "Tambahan")
  const [chainedTasks, setChainedTasks] = useState<ChainedTask[]>([
    {
      id: 'step-basis-start',
      type: 'basis',
      title: 'Lokasi Basis (Start Point)',
      locationName: 'Surabaya - Headquarter',
      address: 'Jl. Gardu Induk PLN Margomulyo No. 5, Tandes, Surabaya',
      startTime: '08:00',
      endTime: '08:30',
      durationMinutes: 30,
      distanceKm: 0,
      cargoSummary: 'Checklist pre-trip P2H 27 titik OK, bahan bakar siap',
    },
    {
      id: 'step-task-1',
      type: 'tugas',
      stepNumber: 1,
      orderNumber: 'ORD-2610-0051',
      title: 'Tugas Utama: Surabaya - Headquarter ➔ Gresik - Plant Casting',
      locationName: PLANT_5_NAME,
      address: 'Kawasan Industri Mayjend Sungkono KM 18, Kebomas, Gresik',
      startTime: '08:30',
      endTime: '11:30',
      durationMinutes: 180,
      distanceKm: 22,
      cargoSummary: '👥 3 Penumpang (Tim Engineering & Produksi Casting)',
      applicantName: 'Dimas Wicaksono',
      department: 'Engineering & QA Casting',
      order: orders.find((o) => o.orderNumber === 'ORD-2610-0051') || orders[0],
    },
    {
      id: 'step-unexpected-1',
      type: 'tugas',
      stepNumber: 2,
      orderNumber: 'UT-2610-001',
      title: 'Segmen Tugas Tak Terduga: Ambil 3 dus sampel dari Gresik - Plant Casting ke Surabaya - Plant Breaklining',
      locationName: 'Surabaya - Plant Breaklining',
      address: 'Jl. Margomulyo Indah Blok A-14, Tandes, Surabaya',
      startTime: '11:30',
      endTime: '11:48',
      durationMinutes: 18,
      distanceKm: 9,
      cargoSummary: '📦 3 dus sampel kampas rem & casting (45 kg)',
      applicantName: 'Ir. Bambang Suryono (Manajer Produksi)',
      department: 'Produksi Plant 2 & Casting (Telepon ke driver)',
      isInserted: true,
      isUnexpectedTambahan: true,
      impactColor: 'HIJAU',
      estimatedCostRp: 27000,
    },
    {
      id: 'step-return-1',
      type: 'kembali_basis',
      title: 'Kembali ke Lokasi Basis',
      locationName: PLANT_2_NAME,
      address: 'Jl. Margomulyo Indah Blok A-14, Surabaya',
      startTime: '11:48',
      endTime: '12:45',
      durationMinutes: 57,
      distanceKm: 13,
      cargoSummary: 'Istirahat makan siang, cek sterilisasi kabin & jeda pengemudi',
    },
    {
      id: 'step-task-2',
      type: 'tugas',
      stepNumber: 3,
      orderNumber: 'ORD-2610-0045',
      title: 'Tugas Utama 2: Kunjungan Audit Mutu Vendor SIER',
      locationName: 'PT Kayaba Indonesia (Kawasan SIER Rungkut)',
      address: 'Jl. Rungkut Industri III No. 12, Surabaya Selatan',
      startTime: '13:00',
      endTime: '16:00',
      durationMinutes: 180,
      distanceKm: 38,
      cargoSummary: '👥 4 Penumpang (Tim QA/QC & Audit Material)',
      applicantName: 'Bagus Pratama',
      department: `Produksi ${PLANT_2_NAME}`,
      order: orders[1],
    },
    {
      id: 'step-return-2',
      type: 'kembali_basis',
      title: 'Kembali ke Lokasi Basis (Akhir Operasional)',
      locationName: PLANT_2_NAME,
      address: 'Jl. Margomulyo Indah Blok A-14, Surabaya',
      startTime: '16:00',
      endTime: '17:00',
      durationMinutes: 60,
      distanceKm: 38,
      cargoSummary: 'Parkir resmi pool, pencatatan odometer & serah terima SPJ',
    },
  ]);

  // Combine dynamic approved unexpected tasks from state if not already in chainedTasks
  const combinedChainedTasks = useMemo(() => {
    const approvedExtra = unexpectedTasks.filter(
      (ut) =>
        !ut.id.startsWith('ut-hist-') &&
        ut.id !== 'ut-active-a' &&
        (ut.status === 'Disetujui' ||
          ut.status === 'Dikirim ke Driver' ||
          ut.status === 'Berjalan' ||
          ut.status === 'Selesai' ||
          ut.isEmergencyLane)
    );
    if (approvedExtra.length === 0) return chainedTasks;

    const list = [...chainedTasks];
    approvedExtra.forEach((ut) => {
      if (!list.some((item) => item.orderNumber === ut.code)) {
        list.splice(list.length - 1, 0, {
          id: `dyn-ut-${ut.id}`,
          type: 'tugas',
          stepNumber: list.filter((t) => t.type === 'tugas').length + 1,
          orderNumber: ut.code,
          title: `Segmen Tugas Tak Terduga: ${ut.itemDescription}`,
          locationName: ut.toLocation,
          address: `${ut.fromLocation} ➔ ${ut.toLocation}`,
          startTime: ut.scheduledStartTime || '13:30',
          endTime: ut.newEta || '14:15',
          durationMinutes: ut.extraDurationMinutes,
          distanceKm: ut.extraDistanceKm,
          cargoSummary:
            ut.taskType === 'Jemput orang'
              ? `👥 ${ut.passengerCount || 1} Penumpang (${ut.itemDescription})`
              : `📦 ${ut.cargoWeightKg || 20} kg (${ut.itemDescription})`,
          applicantName: `${ut.giverName} (${ut.giverTitle})`,
          department: `${ut.giverDepartment} (${ut.channel})`,
          isInserted: true,
          isUnexpectedTambahan: true,
          isEmergencyLane: ut.isEmergencyLane,
          impactColor: ut.impactColor,
          estimatedCostRp: ut.estimatedCostRp,
        });
      }
    });
    return list;
  }, [chainedTasks, unexpectedTasks]);

  // Modal: "+ Sisipkan Tugas" & Map Mode
  const [isInsertModalOpen, setIsInsertModalOpen] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [multiMapType, setMultiMapType] = useState<'default' | 'satelit'>('default');
  const [showMultiTraffic, setShowMultiTraffic] = useState<boolean>(true);

  // Suggestions for inserting candidate requests (searched by matching city / corridor)
  const insertableCandidates = [
    {
      id: 'cand-gresik-1',
      orderNumber: 'ORD-2610-0048',
      applicantName: 'Ferry Ardiansyah',
      department: 'Sales & Aftermarket IPG',
      corridor: 'Surabaya ➔ Gresik (Gudang Semen) ➔ Surabaya',
      destination: 'Gudang Semen Indonesia Gresik (Jl. Veteran)',
      cargoSummary: '👥 2 Penumpang + 50 kg Brosur Katalog',
      timeSlot: '14:30 - 15:45 WIB',
      distanceSavedKm: 42,
      fuelSavedLiter: 4.8,
      costSavedRp: 65000,
      badgeText: 'Hemat 42 km jika digabung',
      reason: 'Satu koridor dengan rute Manyar Gresik, hanya deviasi 6.5 km dari exit Tol Kebomas.',
    },
    {
      id: 'cand-sier-2',
      orderNumber: 'ORD-2610-0051',
      applicantName: 'Andi Nugroho',
      department: 'Engineering & R&D',
      corridor: 'Surabaya Margomulyo ➔ SIER Rungkut',
      destination: 'PT Astra Otoparts Divisi Winteq (SIER)',
      cargoSummary: '👥 2 Penumpang (Engineer R&D)',
      timeSlot: '09:00 - 11:00 WIB',
      distanceSavedKm: 34,
      fuelSavedLiter: 3.9,
      costSavedRp: 52000,
      badgeText: 'Hemat 34 km jika digabung',
      reason: 'Berada di kawasan industri yang sama dengan Tugas 1 (Kayaba SIER).',
    },
  ];

  // Insert a task into the chained itinerary
  const handleInsertCandidate = (candidate: typeof insertableCandidates[0]) => {
    const newTask: ChainedTask = {
      id: `inserted-${candidate.id}`,
      type: 'tugas',
      stepNumber: chainedTasks.filter((t) => t.type === 'tugas').length + 1,
      orderNumber: candidate.orderNumber,
      title: `Tugas Tambahan: ${candidate.destination.split('(')[0]}`,
      locationName: candidate.destination,
      address: `${candidate.destination}, Jawa Timur`,
      startTime: candidate.timeSlot.split(' - ')[0],
      endTime: candidate.timeSlot.split(' - ')[1].replace(' WIB', ''),
      durationMinutes: 75,
      distanceKm: 18,
      cargoSummary: candidate.cargoSummary,
      applicantName: candidate.applicantName,
      department: candidate.department,
      isInserted: true,
      isUnexpectedTambahan: true,
    };

    // Insert between Tugas 2 and Final Return
    const updated = [...chainedTasks];
    updated.splice(updated.length - 1, 0, newTask);
    setChainedTasks(updated);

    setIsInsertModalOpen(false);
    setSuccessToast(
      `Tugas ${candidate.orderNumber} berhasil disisipkan! Rute dioptimasi: ${candidate.badgeText}.`
    );
    setTimeout(() => setSuccessToast(null), 4500);
  };

  // ================= METRICS CALCULATIONS =================
  const totalKm = useMemo(() => {
    return combinedChainedTasks.reduce((acc, t) => acc + t.distanceKm, 0);
  }, [combinedChainedTasks]);

  const unexpectedKm = useMemo(() => {
    return combinedChainedTasks
      .filter((t) => t.isUnexpectedTambahan)
      .reduce((acc, t) => acc + t.distanceKm, 0);
  }, [combinedChainedTasks]);

  const unexpectedMinutes = useMemo(() => {
    return combinedChainedTasks
      .filter((t) => t.isUnexpectedTambahan)
      .reduce((acc, t) => acc + t.durationMinutes, 0);
  }, [combinedChainedTasks]);

  const totalWorkingMinutes = useMemo(() => {
    return combinedChainedTasks.reduce((acc, t) => acc + t.durationMinutes, 0);
  }, [combinedChainedTasks]);

  const totalWorkingHoursFormatted = useMemo(() => {
    const h = Math.floor(totalWorkingMinutes / 60);
    const m = totalWorkingMinutes % 60;
    return `${h} jam ${m} menit`;
  }, [totalWorkingMinutes]);

  // Driver Overtime limit: 8 hours (480 minutes)
  const remainingMinutesBeforeOvertime = useMemo(() => {
    return Math.max(0, 480 - totalWorkingMinutes);
  }, [totalWorkingMinutes]);

  const remainingHoursFormatted = useMemo(() => {
    const h = Math.floor(remainingMinutesBeforeOvertime / 60);
    const m = remainingMinutesBeforeOvertime % 60;
    return `${h} jam ${m} menit tersisa`;
  }, [remainingMinutesBeforeOvertime]);

  // Fuel consumption: ~9 km/liter for MPV
  const estimatedFuelLiter = useMemo(() => {
    return (totalKm / 9.0).toFixed(1);
  }, [totalKm]);

  const estimatedFuelCostRp = useMemo(() => {
    // Pertamax ~Rp 13.000/L
    return Math.round((totalKm / 9.0) * 13000);
  }, [totalKm]);

  // Selected map pin to highlight
  const [activePinId, setActivePinId] = useState<string>('step-task-1');

  return (
    <div className="space-y-6">
      {/* ================= PAGE HEADER ================= */}
      <div className="bg-white p-4.5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <Route className="w-4 h-4 text-[#EE020E]" />
            <span>Optimalisasi Rantai Rute Harian</span>
            <span>·</span>
            <span>PT Indoprima Gemilang</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Multi-Trip &amp; Rute Harian Kendaraan
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Rantai tugas satu kendaraan dalam sehari: Alur vertikal pangkalan basis, tugas bertahap, dan visualisasi peta rute berurutan.
          </p>
        </div>

        {/* Vehicle & Date Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Vehicle Picker */}
          <div>
            <label className="block text-[10px] font-bold text-[#5B6B85] uppercase mb-1">
              Pilih Kendaraan Operasional:
            </label>
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#013684] shadow-2xs focus:bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nopol} — {v.model} ({v.category}) · Pool {v.poolLocation.split(' ')[0]}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div>
            <label className="block text-[10px] font-bold text-[#5B6B85] uppercase mb-1">
              Tanggal Operasional:
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-semibold text-[#0F1B33] shadow-2xs"
            />
          </div>

          {/* "+ Sisipkan Tugas" Action Button */}
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setIsInsertModalOpen(true)}
              className="px-4 py-2 bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>+ Sisipkan Tugas Searah</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= SUCCESS NOTIFICATION BANNER ================= */}
      {successToast && (
        <div className="p-3.5 bg-emerald-600 text-white rounded-2xl shadow-md border border-emerald-500 flex items-center justify-between text-xs font-bold animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-white" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast(null)} className="p-1 hover:bg-emerald-700 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================= VEHICLE & DRIVER SUMMARY CARD ================= */}
      <div className="bg-[#0A2457] text-white rounded-2xl p-4.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={currentVehicle.image}
            alt={currentVehicle.model}
            className="w-16 h-16 rounded-xl object-cover border border-white/20 shadow-md shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm text-amber-300">
                {currentVehicle.nopol}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/10 text-white/90">
                {currentVehicle.category}
              </span>
            </div>
            <h2 className="text-base font-bold text-white mt-0.5">
              {currentVehicle.model}
            </h2>
            <span className="text-xs text-white/80 block">
              Pangkalan Basis: <b>{currentVehicle.poolLocation}</b> · Kapasitas: {currentVehicle.capacity} Kursi
            </span>
          </div>
        </div>

        {/* Assigned Driver Box */}
        <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl border border-white/15 shrink-0">
          <img
            src={currentDriver.avatar}
            alt={currentDriver.name}
            className="w-10 h-10 rounded-full object-cover border border-white/30"
          />
          <div className="text-xs">
            <span className="text-[10px] text-white/60 block uppercase font-bold">
              Driver Bertugas:
            </span>
            <span className="font-bold text-white block">{currentDriver.name}</span>
            <span className="text-[11px] text-emerald-300">
              {currentDriver.licenseType} · Rating ★ {currentDriver.rating}
            </span>
          </div>
        </div>
      </div>

      {/* ================= 2-COLUMN MAIN: VERTICAL STEPPER (LEFT) & ROUTE MAP (RIGHT) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ================= LEFT COLUMN (Cols 1-6): ALUR VERTIKAL ================= */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center font-bold text-xs">
                1
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">
                  Alur Vertikal Rantai Perjalanan Harian
                </h3>
                <span className="text-[11px] text-[#5B6B85]">
                  Konsep: Lokasi Basis ➔ Tugas 1 ➔ Kembali ke Basis ➔ Tugas 2 ➔ Basis
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsInsertModalOpen(true)}
              className="text-xs font-bold text-[#013684] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Sisipkan</span>
            </button>
          </div>

          {/* Stepper Timeline Container */}
          <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#E3E8F0]">
            {combinedChainedTasks.map((step) => {
              const isBasis = step.type === 'basis' || step.type === 'kembali_basis';
              const isTask = step.type === 'tugas';
              const isActive = activePinId === step.id;

              return (
                <div
                  key={step.id}
                  onClick={() => setActivePinId(step.id)}
                  className={`relative p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                    isActive
                      ? 'bg-[#E6EEFB]/50 border-[#013684] shadow-xs ring-1 ring-[#013684]/30'
                      : step.isUnexpectedTambahan
                      ? 'bg-amber-50/40 border-amber-300 hover:border-amber-500'
                      : isBasis
                      ? 'bg-[#F8FAFC] border-dashed border-[#CBD5E1] hover:bg-[#F1F5F9]'
                      : 'bg-white border-[#E3E8F0] hover:border-[#013684]'
                  }`}
                >
                  {/* Step Icon on the vertical line */}
                  <div
                    className={`absolute -left-6 top-3.5 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-white shadow-2xs ${
                      step.type === 'basis'
                        ? 'bg-[#013684]'
                        : step.type === 'kembali_basis'
                        ? 'bg-blue-500'
                        : step.isUnexpectedTambahan
                        ? 'bg-amber-600'
                        : step.isInserted
                        ? 'bg-emerald-600'
                        : 'bg-[#EE020E]'
                    }`}
                  >
                    {step.type === 'basis' ? (
                      <Building className="w-3 h-3" />
                    ) : step.type === 'kembali_basis' ? (
                      <RotateCcw className="w-3 h-3" />
                    ) : (
                      step.stepNumber
                    )}
                  </div>

                  {/* Header Row: Title & Times */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-bold text-xs ${
                            isBasis ? 'text-[#013684]' : 'text-[#0F1B33]'
                          }`}
                        >
                          {step.title}
                        </span>
                        {step.orderNumber && (
                          <span className="font-mono text-[10px] bg-[#E6EEFB] text-[#013684] px-1.5 py-0.2 rounded font-bold">
                            {step.orderNumber}
                          </span>
                        )}
                        {step.isUnexpectedTambahan ? (
                          <span className="text-[9px] bg-amber-500 text-white px-2 py-0.5 rounded-md font-extrabold uppercase tracking-wider">
                            Tambahan
                          </span>
                        ) : (
                          step.isInserted && (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-md font-bold">
                              Tugas Sisipan
                            </span>
                          )
                        )}
                        {step.isEmergencyLane && (
                          <span className="text-[9px] bg-[#EE020E] text-white px-2 py-0.5 rounded-md font-extrabold">
                            Jalur Darurat
                          </span>
                        )}
                        {step.impactColor && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                              step.impactColor === 'HIJAU'
                                ? 'bg-emerald-100 text-emerald-800'
                                : step.impactColor === 'KUNING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            Dampak {step.impactColor}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-[#5B6B85] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#013684] shrink-0" />
                        <span className="font-semibold text-[#0F1B33]">{step.locationName}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-bold text-[#013684] text-xs block">
                        {step.startTime} - {step.endTime}
                      </span>
                      <span className="text-[10px] text-[#5B6B85]">
                        {step.distanceKm} km · {step.durationMinutes} mnt
                      </span>
                    </div>
                  </div>

                  {/* Cargo & Applicant Detail if it's an operational task */}
                  {isTask && (
                    <div className="mt-2.5 pt-2 border-t border-[#E3E8F0] space-y-1 bg-white/70 p-2 rounded-lg">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#5B6B85]">Muatan:</span>
                        <span className="font-bold text-[#013684]">{step.cargoSummary}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#5B6B85]">
                          {step.isUnexpectedTambahan ? 'Pemberi Tugas:' : 'Pemesan:'}
                        </span>
                        <span className="font-medium text-[#0F1B33]">
                          {step.applicantName} ({step.department})
                        </span>
                      </div>

                      {step.isUnexpectedTambahan && (
                        <div className="pt-1 border-t border-amber-200/70 flex items-center justify-between text-[10px] text-amber-900 font-semibold">
                          <span>Segmen dihitung terpisah dari Tugas Utama:</span>
                          <span className="font-mono font-bold">
                            +{step.distanceKm} km · +{step.durationMinutes} mnt · Rp{' '}
                            {(step.estimatedCostRp || step.distanceKm * 2500).toLocaleString('id-ID')}
                          </span>
                        </div>
                      )}

                      {step.order && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (step.order) onOpenOrder(step.order);
                            }}
                            className="text-[10px] font-bold text-[#013684] hover:underline"
                          >
                            Lihat Dokumen SPJ &rarr;
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Return to Base explanation note */}
                  {step.type === 'kembali_basis' && (
                    <div className="mt-2 text-[11px] text-[#5B6B85] italic bg-blue-50/60 p-2 rounded-lg border border-blue-100 flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-[#013684] shrink-0" />
                      <span>{step.cargoSummary}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ================= RIGHT COLUMN (Cols 7-12): PETA RUTE DENGAN GARIS & PENANDA ================= */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
                2
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">
                  Peta Rute &amp; Penanda Berurutan (Visual Tracking)
                </h3>
                <span className="text-[11px] text-[#5B6B85]">
                  Jalur perjalanan Surabaya – Gresik – Sidoarjo
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center bg-[#F4F6FA] p-0.5 rounded-lg border border-[#E3E8F0]">
                <button
                  type="button"
                  onClick={() => setMultiMapType('default')}
                  className={`px-2 py-1 text-[10px] font-bold rounded-md cursor-pointer ${
                    multiMapType === 'default'
                      ? 'bg-[#013684] text-white'
                      : 'text-[#5B6B85]'
                  }`}
                >
                  Peta Default
                </button>
                <button
                  type="button"
                  onClick={() => setMultiMapType('satelit')}
                  className={`px-2 py-1 text-[10px] font-bold rounded-md cursor-pointer ${
                    multiMapType === 'satelit'
                      ? 'bg-[#0A2457] text-white'
                      : 'text-[#5B6B85]'
                  }`}
                >
                  Satelit
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowMultiTraffic(!showMultiTraffic)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                  showMultiTraffic
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#F4F6FA] text-[#5B6B85] border border-[#E3E8F0]'
                }`}
              >
                Lalu Lintas {showMultiTraffic ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Google Maps Route & Traffic Canvas */}
          <div
            className={`relative w-full h-[480px] rounded-2xl border border-[#CBD5E1] overflow-hidden shadow-inner flex items-center justify-center transition-colors ${
              multiMapType === 'satelit' ? 'bg-[#12201B]' : 'bg-[#E8EEF5]'
            }`}
          >
            <iframe
              key={multiMapType}
              title="Google Maps Multi-Trip Route Jawa Timur"
              src={`https://maps.google.com/maps?q=-7.2458,112.6775&t=${
                multiMapType === 'satelit' ? 'h' : 'm'
              }&z=11&output=embed&hl=id`}
              className="absolute inset-0 w-full h-full border-0 z-0"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />

            {/* Traffic Overlay Representation */}
            {showMultiTraffic && (
              <div className="absolute inset-0 opacity-80 pointer-events-none z-10">
                <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                  <path d="M 50 120 Q 150 175 210 215" stroke="#188038" strokeWidth="5" fill="none" />
                  <path d="M 210 215 Q 280 265 340 305" stroke="#EA4335" strokeWidth="6" fill="none" />
                  <path d="M 340 305 L 460 380" stroke="#F59E0B" strokeWidth="5" fill="none" />
                </svg>
              </div>
            )}

            {/* SVG Chained Polyline Routes */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M 190 210 Q 280 300 360 390"
                stroke="#013684"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 360 390 Q 250 310 190 210"
                stroke="#013684"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                fill="none"
              />
              <path
                d="M 190 210 Q 150 150 110 95"
                stroke="#EE020E"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M 110 95 Q 170 140 190 210"
                stroke="#EE020E"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                fill="none"
              />
            </svg>

            {/* PIN BASIS: Plant 2 Breaklining Surabaya (190, 210) */}
            <div
              onClick={() => setActivePinId('step-basis-start')}
              style={{ left: '190px', top: '210px' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 group"
            >
              <div className="relative flex flex-col items-center">
                <div className="px-2 py-0.5 rounded-md bg-[#0A2457] text-white text-[10px] font-bold shadow-md whitespace-nowrap mb-1">
                  BASIS: Plant 2 Breaklining Surabaya
                </div>
                <div className="w-8 h-8 rounded-full bg-[#013684] text-white flex items-center justify-center border-2 border-white shadow-lg">
                  <Building className="w-4 h-4" />
                </div>
                <div className="w-2 h-2 rounded-full bg-[#013684] mt-0.5 animate-ping" />
              </div>
            </div>

            {/* PIN 1: PT Kayaba SIER Rungkut (360, 390) */}
            <div
              onClick={() => setActivePinId('step-task-1')}
              style={{ left: '360px', top: '390px' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 group"
            >
              <div className="relative flex flex-col items-center">
                <div className="px-2 py-0.5 rounded-md bg-[#EE020E] text-white text-[10px] font-bold shadow-md whitespace-nowrap mb-1">
                  1. PT Kayaba (SIER Surabaya)
                </div>
                <div className="w-8 h-8 rounded-full bg-[#EE020E] text-white flex items-center justify-center font-bold text-xs border-2 border-white shadow-lg">
                  1
                </div>
              </div>
            </div>

            {/* PIN 2: Plant 5 Rubber Gresik (110, 95) */}
            <div
              onClick={() => setActivePinId('step-task-2')}
              style={{ left: '110px', top: '95px' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-20 group"
            >
              <div className="relative flex flex-col items-center">
                <div className="px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold shadow-md whitespace-nowrap mb-1">
                  2. Plant 5 Rubber Gresik
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-xs border-2 border-white shadow-lg">
                  2
                </div>
              </div>
            </div>

            {/* Map Legend Overlay in bottom left */}
            <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs p-3 rounded-xl border border-[#CBD5E1] shadow-md text-xs space-y-1.5 z-20">
              <span className="font-bold text-[#0F1B33] text-[10px] uppercase tracking-wider block">
                Urutan Lintasan &amp; Lalin:
              </span>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="w-3 h-3 rounded-full bg-[#013684]" />
                <span>Basis: Plant 2 Breaklining Surabaya</span>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="w-3 h-3 rounded-full bg-[#EE020E]" />
                <span>Tugas 1: SIER Rungkut (38 km)</span>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="w-3 h-3 rounded-full bg-amber-600" />
                <span>Tugas 2: Plant 5 Rubber Gresik (45 km)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= RINGKASAN DI BAWAH: 4 METRIK KUNCI ================= */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-2.5">
          <h3 className="text-xs font-bold text-[#013684] uppercase tracking-wider">
            Ringkasan Efisiensi Operasional Rute Harian
          </h3>
          <span className="text-[11px] text-[#5B6B85]">
            Unit {currentVehicle.nopol} · Driver {currentDriver.name} ({selectedDate})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total Jarak */}
          <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#013684] flex items-center justify-center shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-[#5B6B85] uppercase font-bold block">
                Total Jarak Tempuh
              </span>
              <span className="text-xl font-bold text-[#0F1B33]">{totalKm} km</span>
              <span className="text-[10px] text-emerald-600 font-semibold block">
                Utama: {totalKm - unexpectedKm} km · Tambahan: +{unexpectedKm} km
              </span>
            </div>
          </div>

          {/* 2. Total Jam Kerja Driver */}
          <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-[#013684] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-[#5B6B85] uppercase font-bold block">
                Total Jam Kerja Driver
              </span>
              <span className="text-xl font-bold text-[#0F1B33]">
                {totalWorkingHoursFormatted}
              </span>
              <span className="text-[10px] text-[#5B6B85] block">
                Segmen Tambahan: +{unexpectedMinutes} menit
              </span>
            </div>
          </div>

          {/* 3. Sisa Jam Sebelum Batas Lembur */}
          <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <span className="text-[11px] text-emerald-900 uppercase font-bold block">
                Sisa Jam Sebelum Lembur
              </span>
              <span className="text-xl font-bold text-emerald-900">
                {remainingHoursFormatted}
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold block">
                Regulasi K3 (Batas 8 Jam Aman)
              </span>
            </div>
          </div>

          {/* 4. Estimasi Konsumsi BBM */}
          <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Fuel className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <span className="text-[11px] text-amber-950 uppercase font-bold block">
                Estimasi Konsumsi BBM
              </span>
              <span className="text-xl font-bold text-amber-950">
                {estimatedFuelLiter} Liter
              </span>
              <span className="text-[10px] text-amber-800 font-semibold block">
                ≈ Rp {estimatedFuelCostRp.toLocaleString('id-ID')} (Pertamax)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL: "+ SISIPKAN TUGAS" (DENGAN SARAN SEARAH / SATU KOTA) ================= */}
      {isInsertModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 border border-[#E3E8F0] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#EE020E]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F1B33]">
                    Sisipkan Tugas Searah / Satu Kota
                  </h3>
                  <span className="text-xs text-[#5B6B85]">
                    Deteksi order yang searah dengan koridor rute eksisting {currentVehicle.nopol}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsInsertModalOpen(false)}
                className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {insertableCandidates.map((cand) => (
                <div
                  key={cand.id}
                  className="p-4 bg-white rounded-xl border border-[#E3E8F0] hover:border-[#013684] hover:shadow-xs transition-all space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#013684]">
                          {cand.orderNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {cand.badgeText}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-[#0F1B33] mt-1">
                        {cand.corridor}
                      </h4>
                      <span className="text-[11px] text-[#5B6B85] block">
                        Pemohon: <b>{cand.applicantName}</b> ({cand.department})
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-emerald-700 font-bold block">
                        Hemat +{cand.fuelSavedLiter}L BBM
                      </span>
                      <span className="text-[10px] text-[#5B6B85]">
                        ≈ Rp {cand.costSavedRp.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 bg-[#F8FAFC] rounded-lg text-xs space-y-1 border border-[#E3E8F0]/70">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#5B6B85]">Muatan:</span>
                      <span className="font-semibold text-[#0F1B33]">{cand.cargoSummary}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#5B6B85]">Estimasi Waktu:</span>
                      <span className="font-semibold text-[#013684]">{cand.timeSlot}</span>
                    </div>
                    <p className="text-[10px] text-[#5B6B85] italic pt-1 border-t border-[#E3E8F0]/60">
                      Alasan: {cand.reason}
                    </p>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleInsertCandidate(cand)}
                      className="px-4 py-2 bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber-300" />
                      <span>Sisipkan ke Rantai Rute Ini</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIsInsertModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
