import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
  Users,
  Package,
  ArrowRight,
  X,
  Lock,
  Info,
  Zap,
  Check,
  XCircle,
  Search,
  Filter,
  Navigation,
  FileText,
  Scale,
  History,
  BookOpen,
} from 'lucide-react';
import {
  UnexpectedTask,
  UnexpectedTaskRules,
  UnexpectedTaskChannel,
  UnexpectedTaskUrgency,
  UnexpectedTaskType,
  UnexpectedTaskOptionChoice,
  ImpactColor,
  OrderItem,
  Vehicle,
  Driver,
  UserRole,
  ROLE_LABELS,
} from '../types';
import {
  TASK_GIVERS_LIST,
  CITY_LOCATION_OPTIONS,
} from '../data/unexpectedTasksData';
import { EAST_JAVA_CITIES } from '../data/masterLocations';

interface RecordUnexpectedTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderItem[];
  vehicles: Vehicle[];
  drivers: Driver[];
  existingTasks: UnexpectedTask[];
  rules: UnexpectedTaskRules;
  currentRole: UserRole;
  preselectedOrderId?: string;
  preselectedVehicleId?: string;
  onSubmitTask: (newTask: UnexpectedTask, actionType: 'approve' | 'escalate' | 'reject') => void;
}

export const RecordUnexpectedTaskModal: React.FC<RecordUnexpectedTaskModalProps> = ({
  isOpen,
  onClose,
  orders,
  vehicles,
  existingTasks,
  rules,
  currentRole,
  preselectedOrderId,
  preselectedVehicleId,
  onSubmitTask,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Sumber
  const [selectedGiverId, setSelectedGiverId] = useState<string>(TASK_GIVERS_LIST[0].id);
  const [channel, setChannel] = useState<UnexpectedTaskChannel>('Telepon ke driver');
  const [urgency, setUrgency] = useState<UnexpectedTaskUrgency>('Mendesak');
  const [requestedTimeStr, setRequestedTimeStr] = useState<string>('13:45');
  const [recordingDelayMins, setRecordingDelayMins] = useState<number>(8);
  const [isFollowUpChecked, setIsFollowUpChecked] = useState<boolean>(false);
  const [emergencyNote, setEmergencyNote] = useState<string>(
    'Permintaan mendesak operasional lapangan yang harus segera dieksekusi searah koridor perjalanan.'
  );

  // Step 2: Trip
  const [tripSelectionMode, setTripSelectionMode] = useState<'active_trip' | 'other_vehicle'>('active_trip');
  const activeTrips = useMemo(() => {
    const running = orders.filter(
      (o) => o.status === 'dalam_perjalanan' || o.status === 'dijadwalkan'
    );
    return running.length > 0 ? running : orders.slice(0, 5);
  }, [orders]);

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    preselectedOrderId || activeTrips[0]?.id || 'ord-ut-0051'
  );
  const [selectedOtherVehicleId, setSelectedOtherVehicleId] = useState<string>(
    preselectedVehicleId || vehicles[0]?.id || 'veh-1'
  );

  // Step 3: Detail Tugas
  const [taskType, setTaskType] = useState<UnexpectedTaskType>('Ambil barang');
  const [fromLocationChoice, setFromLocationChoice] = useState<string>('Gresik - Plant Casting');
  const [fromCustomCity, setFromCustomCity] = useState<string>('Gresik');
  const [fromCustomDetail, setFromCustomDetail] = useState<string>('');
  const [toLocationChoice, setToLocationChoice] = useState<string>('Surabaya - Plant Breaklining');
  const [toCustomCity, setToCustomCity] = useState<string>('Surabaya');
  const [toCustomDetail, setToCustomDetail] = useState<string>('');
  const [itemDesc, setItemDesc] = useState<string>('3 dus sampel produk & dokumen QC');
  const [cargoWeightKg, setCargoWeightKg] = useState<number>(45);
  const [passengerCount, setPassengerCount] = useState<number>(2);
  const [reasonCategory, setReasonCategory] = useState<string>('Sampel Produksi & QC Mendesak');

  // Step 4: Analisis Dampak & Keputusan
  const [selectedOption, setSelectedOption] = useState<UnexpectedTaskOptionChoice>('sisipkan_trip_ini');
  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState<number>(0);
  const [showRejectInput, setShowRejectInput] = useState<boolean>(false);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  React.useEffect(() => {
    if (preselectedOrderId) {
      setSelectedOrderId(preselectedOrderId);
      setTripSelectionMode('active_trip');
    } else if (preselectedVehicleId) {
      const matchedOrd = activeTrips.find((o) => o.assignedVehicleId === preselectedVehicleId);
      if (matchedOrd) {
        setSelectedOrderId(matchedOrd.id);
        setTripSelectionMode('active_trip');
      } else {
        setSelectedOtherVehicleId(preselectedVehicleId);
        setTripSelectionMode('other_vehicle');
      }
    }
  }, [preselectedOrderId, preselectedVehicleId, activeTrips]);

  if (!isOpen) return null;

  const selectedGiver =
    TASK_GIVERS_LIST.find((g) => g.id === selectedGiverId) || TASK_GIVERS_LIST[0];

  const selectedOrder =
    activeTrips.find((o) => o.id === selectedOrderId) || activeTrips[0];

  const chosenVehicle =
    tripSelectionMode === 'active_trip'
      ? vehicles.find(
          (v) =>
            v.id === selectedOrder?.assignedVehicleId ||
            v.nopol === selectedOrder?.assignedVehicleNopol
        ) || vehicles[0]
      : vehicles.find((v) => v.id === selectedOtherVehicleId) || vehicles[0];

  const finalFromLocation =
    fromLocationChoice === 'LAINNYA'
      ? `${fromCustomCity} - ${fromCustomDetail.trim() || 'Lokasi Eksternal'}`
      : fromLocationChoice;

  const finalToLocation =
    toLocationChoice === 'LAINNYA'
      ? `${toCustomCity} - ${toCustomDetail.trim() || 'Lokasi Eksternal'}`
      : toLocationChoice;

  // Hitung kuota harian kendaraan ini
  const vehicleDailyCount = existingTasks.filter(
    (t) =>
      t.vehicleNopol === chosenVehicle?.nopol &&
      !t.id.includes('hist') &&
      t.status !== 'Ditolak'
  ).length;

  // Estimasi muatan saat ini pada trip
  const currentTripLoadKg =
    selectedOrder?.orderNumber === 'ORD-2610-0044'
      ? 2400
      : selectedOrder?.cargoType === 'barang'
      ? 350
      : 45;
  const maxVehCapacityKg =
    chosenVehicle?.nopol.includes('8391') || chosenVehicle?.model.toLowerCase().includes('colt')
      ? 3000
      : chosenVehicle?.group === 'Truk'
      ? 4000
      : 450;

  const addedWeightKg = taskType === 'Jemput orang' ? passengerCount * 65 : cargoWeightKg;
  const totalProjectedLoadKg = currentTripLoadKg + addedWeightKg;
  const isCapacitySafe = totalProjectedLoadKg <= maxVehCapacityKg;

  // Estimasi apakah searah rute pulang / koridor
  const fromCity = finalFromLocation.split(' - ')[0]?.trim() || 'Surabaya';
  const toCity = finalToLocation.split(' - ')[0]?.trim() || 'Surabaya';

  const isSameCorridor =
    (fromCity === 'Gresik' && toCity === 'Surabaya') ||
    (fromCity === 'Surabaya' && toCity === 'Surabaya') ||
    (fromCity === 'Surabaya' && toCity === 'Sidoarjo') ||
    fromCity === toCity;

  // Hitung tambahan jarak (km) & waktu (menit) otomatis
  const computedExtraKm = isSameCorridor
    ? fromCity === toCity
      ? 9
      : 14
    : fromCity === 'Nganjuk' || toCity === 'Nganjuk'
    ? 96
    : 34;

  const computedExtraMinutes = isSameCorridor
    ? Math.min(rules.greenMaxMinutes - 4, Math.round(computedExtraKm * 2))
    : computedExtraKm > 60
    ? 115
    : 48;

  const driverCurrentHours = 5.5;
  const driverMaxHours = 8.0;
  const projectedDriverHours = Number((driverCurrentHours + computedExtraMinutes / 60).toFixed(1));
  const isWorkingHoursSafe = projectedDriverHours <= driverMaxHours;

  const isQuotaExceeded = vehicleDailyCount >= rules.maxDailyQuotaPerVehicle;

  // Tentukan Warna Dampak (HIJAU, KUNING, MERAH) berdasarkan Aturan Main
  let impactColor: ImpactColor = 'HIJAU';
  if (
    !isCapacitySafe ||
    !isWorkingHoursSafe ||
    computedExtraMinutes > rules.yellowMaxMinutes ||
    isQuotaExceeded
  ) {
    impactColor = 'MERAH';
  } else if (
    computedExtraMinutes > rules.greenMaxMinutes ||
    computedExtraKm > rules.greenMaxKm ||
    !isSameCorridor
  ) {
    impactColor = 'KUNING';
  }

  const isEmergencyLaneEligible =
    urgency === 'Darurat' && selectedGiver.isManagerial;

  const isLateRecord =
    isFollowUpChecked || recordingDelayMins > rules.maxRecordDelayMinutes;

  // Kandidat kendaraan pengganti (3 terdekat kosong dengan skor)
  const alternateCandidates = [
    {
      vehicleId: 'veh-5',
      nopol: 'L 9412 IG',
      model: 'Mitsubishi Canter FE 74 HD',
      driverId: 'drv-5',
      driverName: 'Wahyu Hidayat',
      poolLocation: 'Surabaya - Plant Breaklining',
      distanceKm: 4.8,
      score: 96,
      maxLoadKg: 4500,
      capacitySeats: 3,
      reason: 'Standby kosong di Pool Surabaya, sisa kapasitas 4.500 kg & jam kerja driver masih 4,5 jam.',
    },
    {
      vehicleId: 'veh-6',
      nopol: 'L 8110 PG',
      model: 'Isuzu Traga Box Logistik',
      driverId: 'drv-6',
      driverName: 'Joko Susilo',
      poolLocation: 'Gresik - Plant Casting',
      distanceKm: 2.1,
      score: 92,
      maxLoadKg: 2500,
      capacitySeats: 3,
      reason: 'Posisi terdekat di Pool Gresik, siap jalan tanpa mengganggu order lain.',
    },
    {
      vehicleId: 'veh-2',
      nopol: 'L 1953 PG',
      model: 'Toyota Avanza 1.5 G CVT',
      driverId: 'drv-3',
      driverName: 'Slamet Riyadi',
      poolLocation: 'Surabaya - Headquarter',
      distanceKm: 5.5,
      score: 87,
      maxLoadKg: 400,
      capacitySeats: 7,
      reason: 'Cocok untuk dokumen/sampel ringan atau penjemputan penumpang di koridor Surabaya–Gresik.',
    },
  ];

  // Cek wewenang persetujuan berdasarkan role & warna dampak
  const canDirectApprove = () => {
    if (isEmergencyLaneEligible) return true; // Jalur Darurat boleh langsung jalan dengan catatan wajib
    if (impactColor === 'HIJAU') {
      return (
        currentRole === 'STAF_GA' ||
        currentRole === 'ADMIN_GA' ||
        currentRole === 'MANAJERIAL_IRGA_UP'
      );
    }
    if (impactColor === 'KUNING') {
      return currentRole === 'ADMIN_GA' || currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';
    }
    // MERAH atau kuota ke-3 hanya Manajerial IRGA Up (kecuali dialihkan ke kendaraan lain)
    if (selectedOption === 'kirim_kendaraan_lain') {
      return (
        currentRole === 'STAF_GA' ||
        currentRole === 'ADMIN_GA' ||
        currentRole === 'MANAJERIAL_IRGA_UP'
      );
    }
    return currentRole === 'MANAJERIAL_IRGA_UP';
  };

  const handleFinalize = (actionType: 'approve' | 'escalate' | 'reject') => {
    if (actionType === 'reject') {
      if (!showRejectInput) {
        setShowRejectInput(true);
        return;
      }
      if (!rejectReason.trim()) {
        setRejectError('Alasan penolakan wajib diisi sebelum menolak permintaan.');
        return;
      }
    }

    const chosenAlt = alternateCandidates[selectedCandidateIdx];
    const newCode = `TTD-2610-${String(existingTasks.length + 5).padStart(3, '0')}`;

    let nextStatus: UnexpectedTask['status'] = 'Menunggu Keputusan';
    if (actionType === 'reject') {
      nextStatus = 'Ditolak';
    } else if (actionType === 'escalate') {
      nextStatus = 'Menunggu Keputusan';
    } else if (actionType === 'approve') {
      if (selectedOption === 'kirim_kendaraan_lain') {
        nextStatus = 'Dialihkan';
      } else if (selectedOption === 'jadwalkan_setelah_utama') {
        nextStatus = 'Dijadwalkan Ulang';
      } else if (isEmergencyLaneEligible) {
        nextStatus = 'Berjalan';
      } else {
        nextStatus = 'Disetujui';
      }
    }

    const newTask: UnexpectedTask = {
      id: `ut-${Date.now()}`,
      code: newCode,
      parentOrderId: selectedOrder?.id || 'ord-ut-0051',
      parentOrderNumber: selectedOrder?.orderNumber || 'ORD-2610-0051',
      parentOrigin: selectedOrder?.origin || 'Surabaya - Headquarter',
      parentDestination: selectedOrder?.destination || 'Gresik - Plant Casting',
      parentApplicantName: selectedOrder?.applicantName || 'Dimas Wicaksono, S.T.',
      parentDepartment: selectedOrder?.department || 'Quality Assurance (QA/QC)',
      parentOriginalEta: '14:30 WIB',
      vehicleId: chosenVehicle?.id || 'veh-1',
      vehicleNopol: chosenVehicle?.nopol || 'L 1394 IJ',
      vehicleModel: `${chosenVehicle?.brand || 'Toyota'} ${chosenVehicle?.model || 'Innova'}`,
      driverId: selectedOrder?.assignedDriverId || 'drv-1',
      driverName: selectedOrder?.assignedDriverName || 'Agus Setiawan',
      currentPosition: `Sedang menuju / berada di ${selectedOrder?.destination || 'Gresik - Plant Casting'}`,
      nextDestination: `${selectedOrder?.origin || 'Surabaya - Headquarter'} (Rute Pulang)`,
      currentLoadKg: currentTripLoadKg,
      maxCapacityKg: maxVehCapacityKg,
      currentPassengers: selectedOrder?.passengerCount || 2,
      maxPassengers: chosenVehicle?.capacity || 7,
      dailyUnexpectedQuotaUsed: vehicleDailyCount + 1,
      giverName: selectedGiver.name,
      giverTitle: selectedGiver.title,
      giverDepartment: selectedGiver.department,
      isManagerialGiver: selectedGiver.isManagerial,
      channel,
      urgency,
      requestedAt: `2026-10-21 ${requestedTimeStr}`,
      recordedAt: `2026-10-21 ${requestedTimeStr}`,
      recordingDelayMinutes: recordingDelayMins,
      isLateFollowUp: isLateRecord,
      taskType,
      fromLocation: finalFromLocation,
      toLocation: finalToLocation,
      itemDescription:
        taskType === 'Jemput orang'
          ? `${passengerCount} Penumpang — ${itemDesc}`
          : `${itemDesc} (${cargoWeightKg} kg)`,
      cargoWeightKg: taskType === 'Jemput orang' ? undefined : cargoWeightKg,
      passengerCount: taskType === 'Jemput orang' ? passengerCount : undefined,
      reasonCategory,
      extraDistanceKm: computedExtraKm,
      extraDurationMinutes: computedExtraMinutes,
      estimatedCostRp: computedExtraKm * 2800,
      newEta: impactColor === 'HIJAU' ? '14:48 WIB' : impactColor === 'KUNING' ? '15:18 WIB' : '16:25 WIB',
      scheduledStartTime: '14:00',
      scheduledEndTime: '14:45',
      shiftedNextTasks:
        impactColor === 'HIJAU'
          ? []
          : ['ORD-2610-0058 (Jadwal berikutnya mundur ' + Math.max(15, computedExtraMinutes - 15) + ' menit)'],
      capacitySafe: isCapacitySafe,
      capacityWarning: !isCapacitySafe
        ? `Melebihi kapasitas maksimum unit (${totalProjectedLoadKg} kg / ${maxVehCapacityKg} kg)`
        : undefined,
      workingHoursSafe: isWorkingHoursSafe,
      driverCurrentHours,
      driverMaxHours,
      isSameDirection: isSameCorridor,
      impactColor,
      impactSummary:
        impactColor === 'HIJAU'
          ? `Searah rute perjalanan (+${computedExtraMinutes} menit, +${computedExtraKm} km). Kapasitas & jam kerja aman.`
          : impactColor === 'KUNING'
          ? `Mengganggu sebagian (+${computedExtraMinutes} menit, +${computedExtraKm} km). Memerlukan persetujuan Admin GA / Manajerial.`
          : `Dampak MERAH (+${computedExtraMinutes} menit, +${computedExtraKm} km${
              !isCapacitySafe ? ', melebihi kapasitas muatan' : ''
            }). Hanya Manajerial IRGA Up yang memutuskan atau dialihkan ke kendaraan lain.`,
      selectedOption,
      alternateCandidates,
      assignedAlternateVehicleNopol:
        selectedOption === 'kirim_kendaraan_lain' ? chosenAlt.nopol : undefined,
      assignedAlternateDriverName:
        selectedOption === 'kirim_kendaraan_lain' ? chosenAlt.driverName : undefined,
      isEmergencyLane: isEmergencyLaneEligible,
      emergencyMandatoryNote: isEmergencyLaneEligible ? emergencyNote : undefined,
      emergencyAckDeadline: isEmergencyLaneEligible ? '2026-10-22 13:45 WIB (Dalam 24 Jam)' : undefined,
      status: nextStatus,
      approvedBy:
        actionType === 'approve'
          ? isEmergencyLaneEligible
            ? `Jalur Darurat (${ROLE_LABELS[currentRole]})`
            : ROLE_LABELS[currentRole]
          : undefined,
      approvedByRole: actionType === 'approve' ? ROLE_LABELS[currentRole] : undefined,
      approvedAt: actionType === 'approve' ? '2026-10-21 13:50' : undefined,
      rejectionReason: actionType === 'reject' ? rejectReason : undefined,
      createdByRole: currentRole,
      notifiedMainApplicant: actionType === 'approve',
    };

    onSubmitTask(newTask, actionType);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div
        className="bg-white rounded-3xl max-w-4xl w-full border border-[#E3E8F0] shadow-2xl overflow-hidden my-6 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="bg-[#0A2457] text-white px-6 py-4 flex items-center justify-between border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#EE020E] text-[10px] font-extrabold uppercase tracking-wider">
                Prinsip: Tugas Utama Terlindungi
              </span>
              <span className="text-[11px] text-[#A6C4F4] font-semibold">
                Segmen Terpisah · Tidak Mengubah Rute Awal
              </span>
            </div>
            <h2 className="text-lg font-extrabold mt-1">
              Catat Tugas Tak Terduga (Form 4 Langkah)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Stepper Indicator */}
        <div className="bg-[#F4F6FA] px-6 py-3 border-b border-[#E3E8F0] grid grid-cols-4 gap-2">
          {[
            { num: 1, title: '1. Sumber & Urgensi' },
            { num: 2, title: '2. Pilih Trip / Unit' },
            { num: 3, title: '3. Detail Tugas' },
            { num: 4, title: '4. Analisis Dampak' },
          ].map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num as 1 | 2 | 3 | 4)}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#013684] text-white border-[#013684] shadow-xs'
                    : done
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-white text-[#5B6B85] border-[#E3E8F0]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-white text-[#013684]'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {done ? '✓' : s.num}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5 text-xs">
          {/* ================= LANGKAH 1: SUMBER ================= */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#E6EEFB]/60 border border-[#013684]/20 flex items-start gap-3">
                <Info className="w-4 h-4 text-[#013684] shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-[#0A2457] block">
                    Langkah 1 — Sumber Permintaan &amp; Pencatatan Maksimal 15 Menit
                  </span>
                  <span className="text-[11px] text-[#5B6B85]">
                    Catat siapa pemberi instruksi, saluran komunikasi, tingkat urgensi, serta waktu permintaan diterima.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Pemberi Tugas */}
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1.5">
                    Pemberi Tugas (Nama &amp; Jabatan) *
                  </label>
                  <select
                    value={selectedGiverId}
                    onChange={(e) => setSelectedGiverId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
                  >
                    {TASK_GIVERS_LIST.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} — {g.title} ({g.department})
                      </option>
                    ))}
                  </select>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#013684] font-bold text-[10px] border border-blue-200">
                      Jabatan: {selectedGiver.title}
                    </span>
                    {selectedGiver.isManagerial && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200">
                        Level Manager ke Atas (Eligible Jalur Darurat)
                      </span>
                    )}
                  </div>
                </div>

                {/* Saluran Komunikasi */}
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1.5">
                    Saluran Permintaan *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        'Telepon ke driver',
                        'Telepon ke GA',
                        'WhatsApp',
                        'Langsung',
                      ] as UnexpectedTaskChannel[]
                    ).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChannel(ch)}
                        className={`py-2 px-3 rounded-xl font-bold border text-left flex items-center justify-between cursor-pointer ${
                          channel === ch
                            ? 'bg-[#013684] text-white border-[#013684]'
                            : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:bg-[#F4F6FA]'
                        }`}
                      >
                        <span>{ch}</span>
                        {channel === ch && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Urgensi */}
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1.5">
                    Tingkat Urgensi *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Biasa', 'Mendesak', 'Darurat'] as UnexpectedTaskUrgency[]).map((urg) => (
                      <button
                        key={urg}
                        type="button"
                        onClick={() => setUrgency(urg)}
                        className={`py-2.5 px-3 rounded-xl font-extrabold border text-center cursor-pointer transition-all ${
                          urgency === urg
                            ? urg === 'Darurat'
                              ? 'bg-[#EE020E] text-white border-[#EE020E] shadow-xs'
                              : urg === 'Mendesak'
                              ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                              : 'bg-[#013684] text-white border-[#013684] shadow-xs'
                            : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:bg-[#F4F6FA]'
                        }`}
                      >
                        {urg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Waktu Permintaan Diterima & Selisih Pencatatan */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-[#0F1B33] mb-1.5">
                      Waktu Permintaan Diterima *
                    </label>
                    <input
                      type="time"
                      value={requestedTimeStr}
                      onChange={(e) => setRequestedTimeStr(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-mono font-bold text-[#0F1B33]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F1B33] mb-1.5">
                      Selisih Waktu Catat (Menit)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={recordingDelayMins}
                      onChange={(e) => setRecordingDelayMins(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-mono font-bold text-[#013684]"
                    />
                    <span className="text-[10px] text-[#5B6B85] block mt-0.5">
                      Wajib dicatat ≤ {rules.maxRecordDelayMinutes} mnt
                    </span>
                  </div>
                </div>
              </div>

              {/* Checkbox Catat Susulan */}
              <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFollowUpChecked}
                  onChange={(e) => setIsFollowUpChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-amber-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-amber-950">
                      Catat susulan (driver sudah bergerak)
                    </span>
                    {isLateRecord && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-extrabold uppercase">
                        Penanda: Susulan
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-amber-900 mt-0.5">
                    Wajib dicatat paling lambat {rules.maxRecordDelayMinutes} menit setelah permintaan diterima. Jika dicentang atau melewati {rules.maxRecordDelayMinutes} menit, sistem memberi penanda <b>"Susulan"</b>.
                  </p>
                </div>
              </label>

              {/* Jalur Darurat Box */}
              {isEmergencyLaneEligible && (
                <div className="p-4 rounded-2xl bg-red-50 border-2 border-[#EE020E] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EE020E] text-white text-[11px] font-extrabold uppercase tracking-wider">
                      <Zap className="w-3.5 h-3.5" />
                      Jalur Darurat Aktif (Level Manager ke Atas)
                    </span>
                    <span className="text-[11px] font-bold text-red-900">
                      Wajib Pengakuan Manajerial ≤ {rules.emergencyAckWindowHours} Jam
                    </span>
                  </div>
                  <p className="text-[11px] text-red-900">
                    Karena urgensi <b>Darurat</b> dan pemberi tugas level <b>Manager ke atas</b> ({selectedGiver.title}), tugas boleh langsung berjalan dengan catatan wajib, lalu Manajerial IRGA Up harus mengakui (<i>acknowledge</i>) dalam {rules.emergencyAckWindowHours} jam.
                  </p>
                  <div>
                    <label className="block font-bold text-red-950 mb-1">
                      Catatan Wajib Jalur Darurat *
                    </label>
                    <input
                      type="text"
                      value={emergencyNote}
                      onChange={(e) => setEmergencyNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-red-300 bg-white font-semibold text-[#0F1B33]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= LANGKAH 2: TRIP ================= */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-extrabold text-[#0A2457] text-sm block">
                    Langkah 2 — Pilih Trip yang Sedang Berjalan atau Kendaraan Lain
                  </span>
                  <span className="text-[11px] text-[#5B6B85]">
                    Order awal ("Tugas Utama") terlindungi: urutan, rute, dan jadwal utamanya tidak diubah.
                  </span>
                </div>
                <div className="flex items-center bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
                  <button
                    type="button"
                    onClick={() => setTripSelectionMode('active_trip')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      tripSelectionMode === 'active_trip'
                        ? 'bg-[#013684] text-white'
                        : 'text-[#5B6B85]'
                    }`}
                  >
                    Trip Sedang Berjalan ({activeTrips.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTripSelectionMode('other_vehicle')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      tripSelectionMode === 'other_vehicle'
                        ? 'bg-[#013684] text-white'
                        : 'text-[#5B6B85]'
                    }`}
                  >
                    Pilih Kendaraan Lain
                  </button>
                </div>
              </div>

              {tripSelectionMode === 'active_trip' ? (
                <div className="space-y-2.5">
                  {activeTrips.map((ord) => {
                    const isSelected = selectedOrder?.id === ord.id;
                    const veh =
                      vehicles.find(
                        (v) => v.id === ord.assignedVehicleId || v.nopol === ord.assignedVehicleNopol
                      ) || vehicles[0];
                    const maxKg =
                      ord.assignedVehicleNopol?.includes('8391')
                        ? 3000
                        : veh?.group === 'Truk'
                        ? 4000
                        : 450;
                    const usedKg =
                      ord.orderNumber === 'ORD-2610-0044'
                        ? 2400
                        : ord.cargoType === 'barang'
                        ? 350
                        : 45;
                    const remKg = Math.max(0, maxKg - usedKg);

                    return (
                      <div
                        key={ord.id}
                        onClick={() => setSelectedOrderId(ord.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6EEFB]/70 border-[#013684] ring-2 ring-[#013684]/20'
                            : 'bg-white border-[#E3E8F0] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E3E8F0]">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold">
                              Tugas Utama: {ord.orderNumber}
                            </span>
                            <span className="font-mono font-extrabold text-sm text-[#013684]">
                              {ord.assignedVehicleNopol || 'L 1394 IJ'}
                            </span>
                            <span className="font-bold text-[#0F1B33]">
                              · {ord.assignedVehicleModel || 'Toyota Innova 2.0 G'}
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                            Driver: {ord.assignedDriverName || 'Agus Setiawan'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5 text-[11px]">
                          <div>
                            <span className="text-[#5B6B85] block">Posisi Terakhir:</span>
                            <strong className="text-[#0F1B33]">
                              {ord.orderNumber === 'ORD-2610-0051'
                                ? 'Sudah tiba di Gresik - Plant Casting'
                                : `Koridor menuju ${ord.destination}`}
                            </strong>
                          </div>
                          <div>
                            <span className="text-[#5B6B85] block">Tujuan Berikutnya (Terkunci):</span>
                            <strong className="text-[#013684]">
                              {ord.destination} ➔ {ord.origin}
                            </strong>
                          </div>
                          <div>
                            <span className="text-[#5B6B85] block">Sisa Kapasitas Muatan:</span>
                            <strong className="text-emerald-700">
                              Sisa {remKg.toLocaleString('id-ID')} kg (Terpakai {usedKg.toLocaleString('id-ID')} / {maxKg.toLocaleString('id-ID')} kg)
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {vehicles.slice(0, 8).map((v) => {
                    const isSelected = selectedOtherVehicleId === v.id;
                    return (
                      <div
                        key={v.id}
                        onClick={() => setSelectedOtherVehicleId(v.id)}
                        className={`p-3.5 rounded-2xl border cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#E6EEFB] border-[#013684] ring-2 ring-[#013684]/20'
                            : 'bg-white border-[#E3E8F0] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div>
                          <span className="font-mono font-extrabold text-xs text-[#013684] block">
                            {v.nopol} · {v.model}
                          </span>
                          <span className="text-[11px] text-[#5B6B85] block">
                            Pool: {v.poolLocation} · Kapasitas {v.capacity} kursi
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          {v.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= LANGKAH 3: DETAIL TUGAS ================= */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block font-bold text-[#0F1B33] mb-1.5">
                  Jenis Tugas Tak Terduga *
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Ambil barang', 'Antar barang', 'Jemput orang'] as UnexpectedTaskType[]).map(
                    (t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTaskType(t)}
                        className={`p-3 rounded-xl border font-extrabold flex items-center justify-center gap-2 cursor-pointer ${
                          taskType === t
                            ? 'bg-[#013684] text-white border-[#013684]'
                            : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:bg-[#F4F6FA]'
                        }`}
                      >
                        {t === 'Jemput orang' ? (
                          <Users className="w-4 h-4" />
                        ) : (
                          <Package className="w-4 h-4" />
                        )}
                        <span>{t}</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Dari & Ke memakai format "Kota - Lokasi" + opsi Lainnya */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2.5">
                  <label className="block font-bold text-[#013684]">
                    Dari Lokasi ("Kota - Lokasi") *
                  </label>
                  <select
                    value={fromLocationChoice}
                    onChange={(e) => setFromLocationChoice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
                  >
                    {CITY_LOCATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {fromLocationChoice === 'LAINNYA' && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <select
                        value={fromCustomCity}
                        onChange={(e) => setFromCustomCity(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold"
                      >
                        {EAST_JAVA_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Ketik nama lokasi pasti..."
                        value={fromCustomDetail}
                        onChange={(e) => setFromCustomDetail(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                      />
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2.5">
                  <label className="block font-bold text-[#EE020E]">
                    Ke Lokasi ("Kota - Lokasi") *
                  </label>
                  <select
                    value={toLocationChoice}
                    onChange={(e) => setToLocationChoice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
                  >
                    {CITY_LOCATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {toLocationChoice === 'LAINNYA' && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <select
                        value={toCustomCity}
                        onChange={(e) => setToCustomCity(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold"
                      >
                        {EAST_JAVA_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Ketik nama lokasi pasti..."
                        value={toCustomDetail}
                        onChange={(e) => setToCustomDetail(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Jenis & Berat Barang atau Jumlah Penumpang */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    {taskType === 'Jemput orang'
                      ? 'Nama / Deskripsi Penumpang *'
                      : 'Jenis & Rincian Barang *'}
                  </label>
                  <input
                    type="text"
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Contoh: 3 dus sampel kampas rem dari Gresik ke Surabaya"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-semibold text-[#0F1B33]"
                  />
                </div>

                <div>
                  {taskType === 'Jemput orang' ? (
                    <>
                      <label className="block font-bold text-[#0F1B33] mb-1">
                        Jumlah Penumpang (Orang) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={passengerCount}
                        onChange={(e) => setPassengerCount(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-mono font-extrabold text-[#013684]"
                      />
                    </>
                  ) : (
                    <>
                      <label className="block font-bold text-[#0F1B33] mb-1">
                        Berat Barang (kg) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5000}
                        value={cargoWeightKg}
                        onChange={(e) => setCargoWeightKg(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-mono font-extrabold text-[#013684]"
                      />
                    </>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Kategori Alasan Permintaan Mendadak
                </label>
                <select
                  value={reasonCategory}
                  onChange={(e) => setReasonCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
                >
                  <option value="Sampel Produksi & QC Mendesak">Sampel Produksi &amp; QC Mendesak</option>
                  <option value="Kekurangan Material Lini Produksi">Kekurangan Material Lini Produksi</option>
                  <option value="Suku Cadang Mesin Mendesak">Suku Cadang Mesin Mendesak</option>
                  <option value="Tamu VIP / Prinsipal OEM Darurat">Tamu VIP / Prinsipal OEM Darurat</option>
                  <option value="Dokumen Kepabeanan & Ekspor">Dokumen Kepabeanan &amp; Ekspor</option>
                </select>
              </div>
            </div>
          )}

          {/* ================= LANGKAH 4: ANALISIS DAMPAK (OTOMATIS) ================= */}
          {step === 4 && (
            <div className="space-y-4">
              {/* Top Impact Banner */}
              <div
                className={`p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  impactColor === 'HIJAU'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                    : impactColor === 'KUNING'
                    ? 'bg-amber-50 border-amber-500 text-amber-950'
                    : 'bg-red-50 border-[#EE020E] text-red-950'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider text-white ${
                        impactColor === 'HIJAU'
                          ? 'bg-emerald-600'
                          : impactColor === 'KUNING'
                          ? 'bg-amber-500'
                          : 'bg-[#EE020E]'
                      }`}
                    >
                      DAMPAK {impactColor}
                    </span>
                    {isEmergencyLaneEligible && (
                      <span className="px-2.5 py-1 rounded-full bg-[#EE020E] text-white text-[10px] font-extrabold uppercase">
                        ⚡ JALUR DARURAT
                      </span>
                    )}
                    {isLateRecord && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-700 text-white text-[10px] font-extrabold uppercase">
                        ⏱️ SUSULAN
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold mt-1">
                    {impactColor === 'HIJAU' &&
                      `Tidak mengganggu Tugas Utama (searah rute, +${computedExtraMinutes} menit ≤ ${rules.greenMaxMinutes} mnt, +${computedExtraKm} km ≤ ${rules.greenMaxKm} km). Dapat disetujui Staf GA, Admin GA, atau Manajerial.`}
                    {impactColor === 'KUNING' &&
                      `Mengganggu sebagian (+${computedExtraMinutes} menit, menggeser tugas berikutnya). Disetujui Admin GA atau Manajerial.`}
                    {impactColor === 'MERAH' &&
                      `Mengganggu tugas utama / melebihi kapasitas / >${rules.yellowMaxMinutes} menit. Hanya Manajerial IRGA Up yang memutuskan, atau dialihkan ke kendaraan lain.`}
                  </p>
                </div>

                <div className="text-right shrink-0 bg-white/80 px-3.5 py-2 rounded-xl border border-black/10">
                  <span className="text-[10px] font-bold uppercase block text-[#5B6B85]">
                    Perhitungan Segmen Terpisah
                  </span>
                  <span className="text-sm font-extrabold text-[#013684] block">
                    +{computedExtraKm} KM · +{computedExtraMinutes} Menit
                  </span>
                  <span className="text-[11px] font-bold text-[#0F1B33]">
                    Est. Biaya: Rp {(computedExtraKm * 2800).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* 6-Metric Automatic Check Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Tambahan Jarak &amp; Waktu
                  </span>
                  <strong className="text-sm font-extrabold text-[#0F1B33] mt-0.5 block">
                    +{computedExtraKm} km / +{computedExtraMinutes} mnt
                  </strong>
                  <span className="text-[10px] text-emerald-700 font-semibold">
                    {isSameCorridor ? 'Searah koridor pulang' : 'Deviasi luar koridor'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Estimasi Tiba Baru (Notif Pemesan)
                  </span>
                  <strong className="text-sm font-extrabold text-[#013684] mt-0.5 block">
                    {impactColor === 'HIJAU' ? '14:48 WIB' : impactColor === 'KUNING' ? '15:18 WIB' : '16:25 WIB'}
                  </strong>
                  <span className="text-[10px] text-[#5B6B85]">
                    ETA Awal: 14:30 WIB ({selectedOrder?.applicantName})
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Cek Sisa Kapasitas Muatan
                  </span>
                  <strong
                    className={`text-sm font-extrabold mt-0.5 block ${
                      isCapacitySafe ? 'text-emerald-700' : 'text-[#EE020E]'
                    }`}
                  >
                    {totalProjectedLoadKg.toLocaleString('id-ID')} / {maxVehCapacityKg.toLocaleString('id-ID')} kg
                  </strong>
                  <span className="text-[10px] font-semibold">
                    {isCapacitySafe ? '✓ Kapasitas Aman' : '⚠️ OVERLOAD (Melebihi batas)'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Cek Jam Kerja Driver
                  </span>
                  <strong
                    className={`text-sm font-extrabold mt-0.5 block ${
                      isWorkingHoursSafe ? 'text-emerald-700' : 'text-[#EE020E]'
                    }`}
                  >
                    {projectedDriverHours} / {driverMaxHours} Jam
                  </strong>
                  <span className="text-[10px] font-semibold">
                    {isWorkingHoursSafe ? '✓ Jam Kerja Normal' : '⚠️ Melewati batas jam kerja'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Kuota Harian Kendaraan
                  </span>
                  <strong
                    className={`text-sm font-extrabold mt-0.5 block ${
                      !isQuotaExceeded ? 'text-[#013684]' : 'text-[#EE020E]'
                    }`}
                  >
                    Ke-{vehicleDailyCount + 1} dari Maks. {rules.maxDailyQuotaPerVehicle}/hari
                  </strong>
                  <span className="text-[10px] text-[#5B6B85]">
                    {isQuotaExceeded ? 'Wajib keputusan Manajerial' : 'Kuota kendaraan masih tersedia'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] font-bold uppercase block">
                    Tugas Berikutnya yang Tergeser
                  </span>
                  <strong className="text-xs font-extrabold text-[#0F1B33] mt-0.5 block">
                    {impactColor === 'HIJAU'
                      ? '0 Tugas Tergeser (Aman)'
                      : '1 Tugas Sore Mundur 25 Mnt'}
                  </strong>
                  <span className="text-[10px] text-[#5B6B85]">
                    Tugas Utama tetap terlindungi
                  </span>
                </div>
              </div>

              {/* Tiga Kartu Opsi */}
              <div className="space-y-2.5">
                <h4 className="font-extrabold text-[#0A2457] uppercase tracking-wider text-[11px]">
                  Pilih Opsi Eksekusi Tugas Tak Terduga (3 Kartu Opsi):
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Opsi 1: Sisipkan di trip ini */}
                  <div
                    onClick={() => setSelectedOption('sisipkan_trip_ini')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      selectedOption === 'sisipkan_trip_ini'
                        ? 'bg-[#E6EEFB]/70 border-[#013684] shadow-sm'
                        : 'bg-white border-[#E3E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-extrabold text-[#013684]">1. Sisipkan di trip ini</span>
                        {selectedOption === 'sisipkan_trip_ini' && (
                          <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#5B6B85]">
                        Disisipkan sebagai segmen terpisah setelah Tugas Utama ({selectedOrder?.orderNumber}) atau di rute pulang tanpa mengubah urutan Tugas Utama.
                      </p>
                    </div>
                    <span className="mt-2 inline-block text-[10px] font-bold text-emerald-700">
                      Notifikasi ETA baru otomatis ke pemesan utama
                    </span>
                  </div>

                  {/* Opsi 2: Kirim kendaraan lain (3 kandidat terdekat) */}
                  <div
                    onClick={() => setSelectedOption('kirim_kendaraan_lain')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      selectedOption === 'kirim_kendaraan_lain'
                        ? 'bg-[#E6EEFB]/70 border-[#013684] shadow-sm'
                        : 'bg-white border-[#E3E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-extrabold text-[#013684]">2. Kirim kendaraan lain</span>
                        {selectedOption === 'kirim_kendaraan_lain' && (
                          <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#5B6B85]">
                        Alihkan tugas mendadak ke 3 kandidat kendaraan kosong terdekat agar trip {chosenVehicle?.nopol} tidak terbebani.
                      </p>
                    </div>
                    <span className="mt-2 inline-block text-[10px] font-bold text-[#EE020E]">
                      Rekomendasi utama bila Dampak MERAH / Overload
                    </span>
                  </div>

                  {/* Opsi 3: Jadwalkan setelah tugas utama selesai */}
                  <div
                    onClick={() => setSelectedOption('jadwalkan_setelah_utama')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      selectedOption === 'jadwalkan_setelah_utama'
                        ? 'bg-[#E6EEFB]/70 border-[#013684] shadow-sm'
                        : 'bg-white border-[#E3E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-extrabold text-[#013684]">
                          3. Jadwalkan setelah tugas utama selesai
                        </span>
                        {selectedOption === 'jadwalkan_setelah_utama' && (
                          <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#5B6B85]">
                        Tunggu driver menuntaskan Tugas Utama kembali ke basis, baru jalankan sebagai trip berikutnya.
                      </p>
                    </div>
                    <span className="mt-2 inline-block text-[10px] font-bold text-[#5B6B85]">
                      0% gangguan terhadap SLA Tugas Utama
                    </span>
                  </div>
                </div>

                {/* Daftar 3 Kandidat Terdekat bila memilih "Kirim kendaraan lain" */}
                {selectedOption === 'kirim_kendaraan_lain' && (
                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#013684]/25 space-y-2">
                    <span className="text-[11px] font-extrabold text-[#013684] block">
                      3 Kandidat Kendaraan Kosong Terdekat (Berdasarkan Skor Smart Assignment):
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {alternateCandidates.map((cand, idx) => (
                        <div
                          key={cand.vehicleId}
                          onClick={() => setSelectedCandidateIdx(idx)}
                          className={`p-3 rounded-xl border cursor-pointer ${
                            selectedCandidateIdx === idx
                              ? 'bg-white border-[#013684] ring-2 ring-[#013684]/20'
                              : 'bg-white/70 border-[#E3E8F0]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-extrabold text-[#013684]">
                              {cand.nopol}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                              Skor {cand.score}%
                            </span>
                          </div>
                          <span className="font-bold text-[#0F1B33] block mt-0.5">{cand.model}</span>
                          <span className="text-[10px] text-[#5B6B85] block">
                            Driver: {cand.driverName} · Jarak {cand.distanceKm} km
                          </span>
                          <p className="text-[10px] text-slate-600 mt-1">{cand.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Input Alasan Penolakan (Jika klik Tolak) */}
              {showRejectInput && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 space-y-2">
                  <label className="block font-extrabold text-red-900">
                    Alasan Penolakan Tugas Tak Terduga (Wajib Diisi) *
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => {
                      setRejectReason(e.target.value);
                      setRejectError(null);
                    }}
                    placeholder="Contoh: Melebihi kapasitas muatan & jam kerja driver, silakan ajukan order reguler..."
                    className="w-full px-3 py-2 rounded-xl border border-red-300 bg-white font-semibold text-[#0F1B33]"
                  />
                  {rejectError && (
                    <span className="text-[11px] font-bold text-[#EE020E] block">{rejectError}</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="bg-[#F8FAFC] px-6 py-4 border-t border-[#E3E8F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
                className="px-4 py-2 rounded-xl border border-[#E3E8F0] bg-white hover:bg-[#F4F6FA] text-xs font-bold text-[#0F1B33] cursor-pointer"
              >
                ← Langkah Sebelumnya
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((step + 1) as 1 | 2 | 3 | 4)}
                className="px-5 py-2.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>Lanjut ke Langkah {step + 1}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleFinalize('reject')}
                  className="px-4 py-2.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold cursor-pointer"
                >
                  {showRejectInput ? 'Konfirmasi Tolak Tugas' : 'Tolak (Alasan Wajib)'}
                </button>

                <button
                  type="button"
                  onClick={() => handleFinalize('escalate')}
                  className="px-4 py-2.5 rounded-xl border border-[#013684] bg-[#E6EEFB] hover:bg-blue-100 text-[#013684] text-xs font-extrabold cursor-pointer"
                >
                  Ajukan ke Manajerial IRGA Up
                </button>

                <button
                  type="button"
                  disabled={!canDirectApprove()}
                  onClick={() => handleFinalize('approve')}
                  title={
                    !canDirectApprove()
                      ? 'Dampak MERAH hanya dapat disetujui oleh Manajerial IRGA Up atau dialihkan ke kendaraan lain'
                      : undefined
                  }
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {selectedOption === 'kirim_kendaraan_lain'
                      ? 'Setujui & Alihkan ke Kendaraan Lain'
                      : 'Setujui & Kirim ke Driver'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN PAGE VIEW: HALAMAN "TUGAS TAK TERDUGA"
// ============================================================================
interface UnexpectedTasksViewProps {
  tasks: UnexpectedTask[];
  rules: UnexpectedTaskRules;
  orders: OrderItem[];
  vehicles: Vehicle[];
  drivers: Driver[];
  currentRole: UserRole;
  onOpenRecordModal: (orderId?: string, vehicleId?: string) => void;
  onApproveTask: (taskId: string, optionChoice?: UnexpectedTaskOptionChoice, altNopol?: string, altDriver?: string) => void;
  onEscalateTask: (taskId: string) => void;
  onRejectTask: (taskId: string, reason: string) => void;
  onAcknowledgeEmergency: (taskId: string) => void;
  onUpdateTaskStatus: (taskId: string, newStatus: UnexpectedTask['status']) => void;
  onOpenParentOrder?: (orderNumber: string) => void;
}

export const UnexpectedTasksView: React.FC<UnexpectedTasksViewProps> = ({
  tasks,
  rules,
  currentRole,
  onOpenRecordModal,
  onApproveTask,
  onEscalateTask,
  onRejectTask,
  onAcknowledgeEmergency,
  onUpdateTaskStatus,
  onOpenParentOrder,
}) => {
  const [activeTab, setActiveTab] = useState<'masuk' | 'berjalan' | 'riwayat' | 'aturan'>('masuk');
  const [searchQuery, setSearchQuery] = useState('');
  const [impactFilter, setImpactFilter] = useState<'SEMUA' | ImpactColor>('SEMUA');
  const [rejectingTaskId, setRejectingTaskId] = useState<string | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>('');
  const [selectedOptionByTask, setSelectedOptionByTask] = useState<Record<string, UnexpectedTaskOptionChoice>>({});

  const incomingTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === 'Dicatat' ||
          t.status === 'Dianalisis' ||
          t.status === 'Menunggu Keputusan'
      ),
    [tasks]
  );

  const runningTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === 'Disetujui' ||
          t.status === 'Dikirim ke Driver' ||
          t.status === 'Berjalan'
      ),
    [tasks]
  );

  const historyTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === 'Selesai' ||
          t.status === 'Ditolak' ||
          t.status === 'Dialihkan' ||
          t.status === 'Dijadwalkan Ulang'
      ),
    [tasks]
  );

  const unacknowledgedEmergencyCount = useMemo(
    () =>
      tasks.filter((t) => t.isEmergencyLane && !t.emergencyAcknowledgedBy).length,
    [tasks]
  );

  const renderImpactBadge = (impact: ImpactColor) => {
    if (impact === 'HIJAU') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
          HIJAU · Aman Searah
        </span>
      );
    }
    if (impact === 'KUNING') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
          KUNING · Mengganggu Sebagian
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-[#EE020E] border border-red-300">
        MERAH · Kritis / Overload
      </span>
    );
  };

  const canRoleApproveTask = (t: UnexpectedTask, chosenOpt: UnexpectedTaskOptionChoice): boolean => {
    if (chosenOpt === 'kirim_kendaraan_lain') {
      return (
        currentRole === 'STAF_GA' ||
        currentRole === 'ADMIN_GA' ||
        currentRole === 'MANAJERIAL_IRGA_UP'
      );
    }
    if (t.impactColor === 'HIJAU') {
      return (
        currentRole === 'STAF_GA' ||
        currentRole === 'ADMIN_GA' ||
        currentRole === 'MANAJERIAL_IRGA_UP'
      );
    }
    if (t.impactColor === 'KUNING') {
      return (
        currentRole === 'ADMIN_GA' ||
        currentRole === 'MANAJERIAL_IRGA_UP' ||
        currentRole === 'STAF_GA'
      );
    }
    return currentRole === 'MANAJERIAL_IRGA_UP';
  };

  return (
    <div className="space-y-5">
      {/* ================= PAGE HEADER ================= */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <Zap className="w-4 h-4 text-[#EE020E]" />
            <span>Proteksi Order Awal (Tugas Utama) &amp; Manajemen Sisipan Lapangan</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Tugas Tak Terduga (Ad-Hoc In-Trip Dispatch)
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Menampung instruksi tugas tambahan mendadak saat kendaraan sedang berjalan sebagai segmen terpisah tanpa mengubah urutan, rute, atau jadwal Tugas Utama.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenRecordModal()}
            className="px-4 py-2.5 rounded-xl bg-[#EE020E] hover:bg-[#c8020c] text-white text-xs font-extrabold flex items-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Tugas Tak Terduga</span>
          </button>
        </div>
      </div>

      {/* ================= KPI SUMMARY CARDS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setActiveTab('masuk')}
          className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs cursor-pointer hover:border-[#013684]"
        >
          <span className="text-[11px] font-bold text-[#5B6B85] uppercase">
            Permintaan Masuk (Menunggu)
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-[#013684]">{incomingTasks.length}</span>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              Butuh Keputusan GA / Mgmt
            </span>
          </div>
          <p className="text-[11px] text-[#5B6B85] mt-1">
            Driver menunggu persetujuan sebelum bertindak
          </p>
        </div>

        <div
          onClick={() => setActiveTab('berjalan')}
          className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs cursor-pointer hover:border-[#013684]"
        >
          <span className="text-[11px] font-bold text-[#5B6B85] uppercase">
            Segmen Tambahan Berjalan
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-emerald-700">{runningTasks.length}</span>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full">
              Aktif di Tampilan Driver
            </span>
          </div>
          <p className="text-[11px] text-[#5B6B85] mt-1">
            Termasuk ORD-2610-0051 (Innova L 1394 IJ)
          </p>
        </div>

        <div
          onClick={() => setActiveTab('berjalan')}
          className="bg-white p-4 rounded-2xl border border-red-200 bg-red-50/30 shadow-xs cursor-pointer hover:border-[#EE020E]"
        >
          <span className="text-[11px] font-bold text-red-900 uppercase">
            Jalur Darurat (Menunggu Acknowledge)
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-[#EE020E]">
              {unacknowledgedEmergencyCount}
            </span>
            <span className="text-[11px] font-extrabold text-white bg-[#EE020E] px-2 py-0.5 rounded-full">
              Wajib &lt; 24 Jam
            </span>
          </div>
          <p className="text-[11px] text-red-900 mt-1">
            Jaecoo J5 EV L 1902 UUI (Darurat Manager)
          </p>
        </div>

        <div
          onClick={() => setActiveTab('riwayat')}
          className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs cursor-pointer hover:border-[#013684]"
        >
          <span className="text-[11px] font-bold text-[#5B6B85] uppercase">
            Riwayat 30 Hari Terakhir
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-extrabold text-[#0F1B33]">{historyTasks.length}</span>
            <span className="text-[11px] font-bold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded-full">
              KM &amp; Biaya Terpisah
            </span>
          </div>
          <p className="text-[11px] text-[#5B6B85] mt-1">
            Tercatat terpisah dari Tugas Utama di Analitik
          </p>
        </div>
      </div>

      {/* ================= TABS NAVIGATION ================= */}
      <div className="bg-white p-1.5 rounded-2xl border border-[#E3E8F0] shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'masuk', label: 'Permintaan Masuk', count: incomingTasks.length, icon: AlertTriangle },
            { id: 'berjalan', label: 'Berjalan', count: runningTasks.length, icon: Navigation },
            { id: 'riwayat', label: 'Riwayat (30 Hari)', count: historyTasks.length, icon: History },
            { id: 'aturan', label: 'Aturan Main (Hanya Baca)', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#013684] text-white shadow-xs'
                    : 'text-[#5B6B85] hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      active ? 'bg-white/20 text-white' : 'bg-[#E3E8F0] text-[#0F1B33]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab !== 'aturan' && (
          <div className="flex items-center gap-2 px-2">
            <select
              value={impactFilter}
              onChange={(e) => setImpactFilter(e.target.value as any)}
              className="text-xs px-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
            >
              <option value="SEMUA">Semua Warna Dampak</option>
              <option value="HIJAU">Dampak HIJAU</option>
              <option value="KUNING">Dampak KUNING</option>
              <option value="MERAH">Dampak MERAH</option>
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, nopol, pemberi tugas..."
                className="text-xs pl-8 pr-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC]"
              />
            </div>
          </div>
        )}
      </div>

      {/* ================= TAB 1: PERMINTAAN MASUK ================= */}
      {activeTab === 'masuk' && (
        <div className="space-y-4">
          {incomingTasks
            .filter((t) => impactFilter === 'SEMUA' || t.impactColor === impactFilter)
            .filter(
              (t) =>
                !searchQuery.trim() ||
                t.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.vehicleNopol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.giverName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.itemDescription.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .map((t) => {
              const currentChosenOption = selectedOptionByTask[t.id] || t.selectedOption;
              const allowedApprove = canRoleApproveTask(t, currentChosenOption);

              return (
                <div
                  key={t.id}
                  className={`bg-white rounded-2xl p-5 border-2 shadow-xs space-y-4 ${
                    t.impactColor === 'MERAH'
                      ? 'border-[#EE020E]'
                      : t.impactColor === 'KUNING'
                      ? 'border-amber-400'
                      : 'border-[#E3E8F0]'
                  }`}
                >
                  {/* Top Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E3E8F0]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-[#013684]">
                          {t.code}
                        </span>
                        {renderImpactBadge(t.impactColor)}
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-800 border border-slate-300">
                          Status: {t.status}
                        </span>
                        {t.isLateFollowUp && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-600 text-white">
                            Susulan ({t.recordingDelayMinutes} mnt)
                          </span>
                        )}
                        {t.isEmergencyLane && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EE020E] text-white">
                            ⚡ Jalur Darurat
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#0F1B33]">
                        Pemberi Tugas: <span className="text-[#013684]">{t.giverName}</span> ({t.giverTitle} · {t.giverDepartment}) via <b>{t.channel}</b> · Urgensi: <b className="text-[#EE020E]">{t.urgency}</b>
                      </p>
                    </div>

                    <div className="text-right text-xs">
                      <span className="font-mono font-extrabold text-[#0A2457] block">
                        {t.vehicleNopol} · {t.vehicleModel}
                      </span>
                      <span className="text-[11px] text-[#5B6B85]">
                        Driver: <b>{t.driverName}</b> · Kuota Hari Ini: {t.dailyUnexpectedQuotaUsed}/{rules.maxDailyQuotaPerVehicle}
                      </span>
                    </div>
                  </div>

                  {/* Protected Main Order vs Unexpected Segment Comparison */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Tugas Utama Terlindungi */}
                    <div className="lg:col-span-5 p-3.5 rounded-xl bg-[#F8FAFC] border-l-4 border-[#EE020E] border border-[#E3E8F0] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#EE020E] flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Tugas Utama Terlindungi
                        </span>
                        {onOpenParentOrder && (
                          <button
                            type="button"
                            onClick={() => onOpenParentOrder(t.parentOrderNumber)}
                            className="font-mono font-bold text-[#013684] hover:underline cursor-pointer"
                          >
                            {t.parentOrderNumber} →
                          </button>
                        )}
                      </div>
                      <p className="font-bold text-[#0F1B33]">
                        {t.parentOrigin} ➔ {t.parentDestination}
                      </p>
                      <p className="text-[11px] text-[#5B6B85]">
                        Pemesan Utama: <b>{t.parentApplicantName}</b> ({t.parentDepartment}) · ETA Awal: {t.parentOriginalEta}
                      </p>
                      <p className="text-[11px] text-[#013684] font-semibold">
                        Posisi Saat Ini: {t.currentPosition}
                      </p>
                    </div>

                    {/* Segmen Tugas Tak Terduga & Analisis Dampak */}
                    <div className="lg:col-span-7 p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-extrabold uppercase">
                          Segmen Tambahan: {t.taskType}
                        </span>
                        <span className="font-mono font-extrabold text-[#013684]">
                          +{t.extraDistanceKm} km · +{t.extraDurationMinutes} menit · Rp {t.estimatedCostRp.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <p className="font-extrabold text-[#0F1B33] text-sm">
                        {t.fromLocation} ➔ {t.toLocation}
                      </p>
                      <p className="text-xs font-semibold text-[#0F1B33]">
                        Muatan / Detail: <span className="text-[#013684]">{t.itemDescription}</span>
                      </p>
                      <p className="text-[11px] text-slate-700 leading-relaxed">
                        {t.impactSummary}
                      </p>

                      {t.capacityWarning && (
                        <div className="p-2.5 rounded-lg bg-red-100 border border-red-300 text-red-900 font-bold text-[11px] flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-[#EE020E] shrink-0" />
                          <span>{t.capacityWarning}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3 Kartu Opsi Keputusan */}
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#013684] block">
                      Pilih Opsi Penanganan:
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                      {[
                        {
                          id: 'sisipkan_trip_ini' as UnexpectedTaskOptionChoice,
                          title: '1. Sisipkan di trip ini',
                          desc: `Disisipkan setelah Tugas Utama selesai (ETA Baru: ${t.newEta})`,
                        },
                        {
                          id: 'kirim_kendaraan_lain' as UnexpectedTaskOptionChoice,
                          title: '2. Kirim kendaraan lain (3 Kandidat)',
                          desc: t.alternateCandidates?.[0]
                            ? `Rekomendasi #1: ${t.alternateCandidates[0].nopol} (${t.alternateCandidates[0].model}) — Skor ${t.alternateCandidates[0].score}%`
                            : 'Alihkan ke unit standby terdekat yang kosong',
                        },
                        {
                          id: 'jadwalkan_setelah_utama' as UnexpectedTaskOptionChoice,
                          title: '3. Jadwalkan setelah tugas utama selesai',
                          desc: 'Jalankan sebagai trip terpisah setelah unit kembali ke pool basis',
                        },
                      ].map((opt) => (
                        <div
                          key={opt.id}
                          onClick={() =>
                            setSelectedOptionByTask((prev) => ({ ...prev, [t.id]: opt.id }))
                          }
                          className={`p-3 rounded-xl border cursor-pointer transition-all ${
                            currentChosenOption === opt.id
                              ? 'bg-[#E6EEFB] border-[#013684] ring-1 ring-[#013684]'
                              : 'bg-[#F8FAFC] border-[#E3E8F0] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between font-extrabold text-[#0F1B33]">
                            <span>{opt.title}</span>
                            {currentChosenOption === opt.id && (
                              <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#5B6B85] mt-1">{opt.desc}</p>
                        </div>
                      ))}
                    </div>

                    {/* Tampilkan 3 Kandidat bila opsi Kirim Kendaraan Lain aktif atau ada alternateCandidates */}
                    {currentChosenOption === 'kirim_kendaraan_lain' && t.alternateCandidates && (
                      <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-[#013684] block">
                          3 Kandidat Terdekat yang Kosong dengan Skor Smart Assignment:
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          {t.alternateCandidates.map((cand, idx) => (
                            <div
                              key={cand.vehicleId}
                              className="p-2.5 rounded-lg bg-white border border-blue-200 text-[11px]"
                            >
                              <div className="flex items-center justify-between font-bold">
                                <span className="text-[#013684]">
                                  #{idx + 1} {cand.nopol}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">
                                  Skor {cand.score}%
                                </span>
                              </div>
                              <div className="font-semibold text-[#0F1B33] mt-0.5">{cand.model}</div>
                              <div className="text-[10px] text-[#5B6B85]">
                                Driver: {cand.driverName} · Pool: {cand.poolLocation}
                              </div>
                              <div className="text-[10px] text-emerald-800 mt-1">{cand.reason}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Bar */}
                  <div className="pt-3 border-t border-[#E3E8F0] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-[#5B6B85]">
                      Status Tampilan Driver Saat Ini:{' '}
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                        Menunggu persetujuan GA (Tombol Terkunci)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {rejectingTaskId === t.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Ketik alasan wajib penolakan..."
                            value={rejectReasonInput}
                            onChange={(e) => setRejectReasonInput(e.target.value)}
                            className="px-3 py-1.5 rounded-xl border border-red-300 text-xs w-64"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!rejectReasonInput.trim()) return;
                              onRejectTask(t.id, rejectReasonInput);
                              setRejectingTaskId(null);
                              setRejectReasonInput('');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#EE020E] text-white text-xs font-bold cursor-pointer"
                          >
                            Kirim Penolakan
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingTaskId(null)}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setRejectingTaskId(t.id)}
                            className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer"
                          >
                            Tolak (Alasan Wajib)
                          </button>

                          <button
                            type="button"
                            onClick={() => onEscalateTask(t.id)}
                            className="px-3.5 py-2 rounded-xl border border-[#013684] bg-[#E6EEFB] hover:bg-blue-100 text-[#013684] text-xs font-bold cursor-pointer"
                          >
                            Ajukan ke Manajerial IRGA Up
                          </button>

                          <button
                            type="button"
                            disabled={!allowedApprove}
                            onClick={() =>
                              onApproveTask(
                                t.id,
                                currentChosenOption,
                                t.alternateCandidates?.[0]?.nopol,
                                t.alternateCandidates?.[0]?.driverName
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {currentChosenOption === 'kirim_kendaraan_lain'
                                ? `Setujui & Kirim ${t.alternateCandidates?.[0]?.nopol || 'Kendaraan Lain'}`
                                : 'Setujui & Kirim ke Driver'}
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

          {incomingTasks.length === 0 && (
            <div className="bg-white rounded-2xl p-10 text-center border border-[#E3E8F0] text-xs text-[#5B6B85]">
              Tidak ada permintaan Tugas Tak Terduga yang sedang menunggu keputusan.
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: BERJALAN ================= */}
      {activeTab === 'berjalan' && (
        <div className="space-y-4">
          {runningTasks
            .filter((t) => impactFilter === 'SEMUA' || t.impactColor === impactFilter)
            .map((t) => (
              <div
                key={t.id}
                className={`bg-white rounded-2xl p-5 border-2 shadow-xs space-y-4 ${
                  t.isEmergencyLane ? 'border-[#EE020E]' : 'border-emerald-500/40'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E3E8F0]">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-[#013684]">
                        {t.code}
                      </span>
                      {renderImpactBadge(t.impactColor)}
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                        Status: {t.status}
                      </span>
                      {t.isEmergencyLane && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EE020E] text-white animate-pulse">
                          ⚡ JALUR DARURAT
                        </span>
                      )}
                      {t.isLateFollowUp && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-600 text-white">
                          Susulan
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#0F1B33]">
                      Tugas Utama Terlindungi:{' '}
                      <span className="font-mono text-[#013684]">{t.parentOrderNumber}</span> ({t.parentOrigin} ➔ {t.parentDestination}) · Unit:{' '}
                      <b>{t.vehicleNopol}</b> ({t.vehicleModel}) · Driver: <b>{t.driverName}</b>
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <span className="font-extrabold text-[#013684] block">
                      Segmen Terpisah: +{t.extraDistanceKm} km · +{t.extraDurationMinutes} menit
                    </span>
                    <span className="text-[11px] text-emerald-700 font-bold">
                      Notifikasi ETA Baru ({t.newEta}) terkirim ke {t.parentApplicantName}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                    <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                      Rute Segmen Tambahan ({t.taskType})
                    </span>
                    <strong className="text-[#0F1B33] block mt-0.5">
                      {t.fromLocation} ➔ {t.toLocation}
                    </strong>
                    <span className="text-[11px] text-[#013684] font-semibold">
                      {t.itemDescription}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                    <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                      Pemberi Tugas &amp; Otorisasi
                    </span>
                    <strong className="text-[#0F1B33] block mt-0.5">
                      {t.giverName} ({t.giverTitle})
                    </strong>
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      Disetujui: {t.approvedBy} ({t.approvedAt})
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                    <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                      Jam Mulai Terhitung &amp; Biaya Terpisah
                    </span>
                    <strong className="text-[#013684] block mt-0.5">
                      Mulai {t.scheduledStartTime} - {t.scheduledEndTime} WIB
                    </strong>
                    <span className="text-[11px] text-[#0F1B33] font-semibold">
                      Biaya Segmen: Rp {t.estimatedCostRp.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                {/* Jalur Darurat Acknowledge Banner */}
                {t.isEmergencyLane && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-extrabold text-[#EE020E] uppercase block">
                        ⚡ Jalur Darurat — Catatan Wajib: "{t.emergencyMandatoryNote}"
                      </span>
                      <span className="text-[11px] text-red-900">
                        {t.emergencyAcknowledgedBy
                          ? `Telah diakui (Acknowledged) oleh ${t.emergencyAcknowledgedBy} pada ${t.emergencyAcknowledgedAt}`
                          : `Menunggu pengakuan (Acknowledge) Manajerial IRGA Up dalam 24 jam (Batas: ${t.emergencyAckDeadline})`}
                      </span>
                    </div>
                    {!t.emergencyAcknowledgedBy && (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeEmergency(t.id)}
                        className="px-4 py-2 rounded-xl bg-[#EE020E] hover:bg-[#c8020c] text-white text-xs font-extrabold shrink-0 cursor-pointer shadow-xs"
                      >
                        Akui Jalur Darurat (Acknowledge Manajerial)
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#E3E8F0]">
                  <span className="text-[11px] text-[#5B6B85]">
                    Tampil aktif di halaman <b>Tugas Saya (Driver)</b> dan <b>Peta Jadwal Per Jam</b>
                  </span>
                  <div className="flex items-center gap-2">
                    {t.status === 'Disetujui' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(t.id, 'Berjalan')}
                        className="px-3.5 py-1.5 rounded-xl bg-[#013684] text-white text-xs font-bold cursor-pointer"
                      >
                        Mulai Segmen Tambahan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateTaskStatus(t.id, 'Selesai')}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Tandai Selesai
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* ================= TAB 3: RIWAYAT (12 DATA 30 HARI TERAKHIR) ================= */}
      {activeTab === 'riwayat' && (
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F1B33]">
                Riwayat Tugas Tak Terduga (30 Hari Terakhir — {historyTasks.length} Rekaman)
              </h3>
              <p className="text-[11px] text-[#5B6B85]">
                Seluruh segmen tambahan dihitung terpisah (KM, jam, biaya) dari Tugas Utama
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F4F6FA] border-b border-[#E3E8F0] text-[#5B6B85]">
                  <th className="py-3 px-4 font-bold">Kode &amp; Waktu</th>
                  <th className="py-3 px-4 font-bold">Order Utama &amp; Armada</th>
                  <th className="py-3 px-4 font-bold">Pemberi Tugas &amp; Saluran</th>
                  <th className="py-3 px-4 font-bold">Segmen Rute &amp; Muatan</th>
                  <th className="py-3 px-4 font-bold">KM, Waktu &amp; Biaya Terpisah</th>
                  <th className="py-3 px-4 font-bold">Dampak</th>
                  <th className="py-3 px-4 font-bold">Status Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {historyTasks
                  .filter((t) => impactFilter === 'SEMUA' || t.impactColor === impactFilter)
                  .map((t) => (
                    <tr key={t.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-[#013684] block">{t.code}</span>
                        <span className="text-[11px] text-[#5B6B85]">{t.requestedAt}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {t.isEmergencyLane && (
                            <span className="px-1.5 py-0.2 rounded bg-[#EE020E] text-white text-[9px] font-bold">
                              Jalur Darurat
                            </span>
                          )}
                          {t.isLateFollowUp && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-600 text-white text-[9px] font-bold">
                              Susulan
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-[#0F1B33] block">
                          {t.parentOrderNumber}
                        </span>
                        <span className="text-[11px] text-[#013684] font-semibold block">
                          {t.vehicleNopol} ({t.driverName})
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#0F1B33] block">{t.giverName}</span>
                        <span className="text-[11px] text-[#5B6B85] block">
                          {t.giverTitle} · {t.channel}
                        </span>
                        <span className="text-[10px] font-bold text-[#013684]">
                          Urgensi: {t.urgency}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#0F1B33] block">
                          {t.fromLocation} ➔ {t.toLocation}
                        </span>
                        <span className="text-[11px] text-[#5B6B85]">{t.itemDescription}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className="font-bold text-[#0F1B33] block">
                          +{t.extraDistanceKm} km · +{t.extraDurationMinutes} mnt
                        </span>
                        <span className="text-[11px] text-emerald-700 font-bold">
                          Rp {t.estimatedCostRp.toLocaleString('id-ID')}
                        </span>
                      </td>
                      <td className="py-3 px-4">{renderImpactBadge(t.impactColor)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            t.status === 'Selesai'
                              ? 'bg-emerald-100 text-emerald-800'
                              : t.status === 'Ditolak'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-[#013684]'
                          }`}
                        >
                          {t.status}
                        </span>
                        {t.assignedAlternateVehicleNopol && (
                          <span className="block text-[10px] text-[#013684] font-bold mt-1">
                            Unit: {t.assignedAlternateVehicleNopol}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 4: ATURAN MAIN (HANYA BACA) ================= */}
      {activeTab === 'aturan' && (
        <div className="bg-white rounded-2xl p-6 border border-[#E3E8F0] shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E3E8F0]">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#013684] block">
                Pedoman Tata Kelola Operasional (Mode Hanya Baca)
              </span>
              <h2 className="text-lg font-extrabold text-[#0F1B33]">
                Aturan Main Tugas Tak Terduga — PT Indoprima Gemilang
              </h2>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#F4F6FA] border border-[#E3E8F0] text-xs font-bold text-[#5B6B85] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#013684]" />
              <span>Hanya Baca (Diatur di menu Aturan Sistem oleh Manajerial IRGA Up)</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border-2 border-emerald-500 space-y-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold">
                DAMPAK HIJAU (Tidak Mengganggu)
              </span>
              <p className="text-xs text-emerald-950 font-medium leading-relaxed">
                Searah rute perjalanan, tambahan waktu <b>{rules.greenMaxMinutes} menit atau kurang</b>, tambahan jarak <b>{rules.greenMaxKm} km atau kurang</b>, serta kapasitas muatan dan jam kerja driver aman.
              </p>
              <div className="pt-2 border-t border-emerald-200 text-[11px] font-bold text-emerald-900">
                Wewenang Persetujuan: {rules.greenApprovers}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 border-2 border-amber-500 space-y-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-xs font-extrabold">
                DAMPAK KUNING (Mengganggu Sebagian)
              </span>
              <p className="text-xs text-amber-950 font-medium leading-relaxed">
                Tambahan waktu <b>{rules.yellowMinMinutes} sampai {rules.yellowMaxMinutes} menit</b> atau menggeser jadwal tugas berikutnya pada kendaraan tersebut.
              </p>
              <div className="pt-2 border-t border-amber-200 text-[11px] font-bold text-amber-900">
                Wewenang Persetujuan: {rules.yellowApprovers}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-red-50/70 border-2 border-[#EE020E] space-y-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EE020E] text-white text-xs font-extrabold">
                DAMPAK MERAH (Kritis / Overload)
              </span>
              <p className="text-xs text-red-950 font-medium leading-relaxed">
                Mengganggu Tugas Utama, melebihi kapasitas muatan, melewati batas jam kerja/lembur driver, atau tambahan waktu <b>lebih dari {rules.yellowMaxMinutes} menit</b>.
              </p>
              <div className="pt-2 border-t border-red-200 text-[11px] font-bold text-red-900">
                Wewenang Persetujuan: {rules.redApprovers}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2">
              <h4 className="font-extrabold text-[#013684] uppercase">
                1. Prinsip Order Awal Terlindungi &amp; Notifikasi Otomatis
              </h4>
              <ul className="list-disc pl-4 space-y-1 text-[#0F1B33]">
                <li>Order awal disebut <b>"Tugas Utama"</b>. Urutan, rute, dan jadwalnya tidak bisa diubah oleh tugas tambahan.</li>
                <li>Tugas mendadak dicatat sebagai segmen terpisah yang disisipkan setelah tugas utama atau di rute pulang.</li>
                <li>Begitu tugas disetujui, sistem mengirim <b>notifikasi otomatis ke pemesan order utama</b> dengan estimasi tiba baru.</li>
                <li>Segmen Tugas Tak Terduga dihitung terpisah (KM, jam, biaya) dalam trip yang sama.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2">
              <h4 className="font-extrabold text-[#013684] uppercase">
                2. Kuota Harian, Batas Pencatatan &amp; Jalur Darurat
              </h4>
              <ul className="list-disc pl-4 space-y-1 text-[#0F1B33]">
                <li><b>Kuota Harian:</b> Maksimal <b>{rules.maxDailyQuotaPerVehicle} Tugas Tak Terduga</b> per kendaraan per hari. Yang ketiga wajib keputusan Manajerial.</li>
                <li><b>Batas Pencatatan:</b> Wajib dicatat paling lambat <b>{rules.maxRecordDelayMinutes} menit</b> setelah permintaan diterima. Catatan lewat batas diberi penanda <b>"Susulan"</b>.</li>
                <li><b>Jalur Darurat:</b> Jika urgensi <b>Darurat</b> dan pemberi tugas level <b>Manager ke atas</b>, tugas boleh langsung berjalan dengan catatan wajib, lalu Manajerial IRGA Up wajib mengakui (<i>acknowledge</i>) dalam <b>{rules.emergencyAckWindowHours} jam</b>.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
