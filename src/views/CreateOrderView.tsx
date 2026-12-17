import React, { useState, useEffect } from 'react';
import {
  Users,
  Package,
  MapPin,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  Save,
  Send,
  Zap,
  Building2,
} from 'lucide-react';
import { OrderItem, Vehicle, Driver, UserRole, UserProfile, VehicleCategory } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { TaskTimeTracker, TimeLockSnapshot, formatDurationHhMmSs } from '../components/common/TaskTimeTracker';
import { getSyncedNowMs, getSyncedWibParts } from '../hooks/useNow';
import {
  OFFICIAL_PLANTS,
  PLANT_1_NAME,
  PLANT_2_NAME,
  PLANT_5_NAME,
  EAST_JAVA_CITIES,
  INDONESIA_PROVINCES,
  getPlantByName,
} from '../data/masterLocations';

interface CreateOrderViewProps {
  vehicles: Vehicle[];
  drivers: Driver[];
  currentRole: UserRole;
  userProfile?: UserProfile;
  onSubmitOrder: (
    newOrder: Omit<OrderItem, 'id' | 'orderNumber' | 'createdAt' | 'status'>,
    directApprove?: boolean
  ) => void;
  onSaveDraft?: (draftOrder: any) => void;
  onCancel?: () => void;
}

interface RoutePoint {
  id: string;
  type: 'asal' | 'tujuan';
  preset: string; // PLANT_1_NAME | PLANT_2_NAME | PLANT_5_NAME | 'Lokasi Lainnya'
  subPointId?: string;
  subPointName?: string;
  city: string;
  province: string;
  locationName: string;
  address: string;
  lat?: number;
  lng?: number;
}

export const CreateOrderView: React.FC<CreateOrderViewProps> = ({
  vehicles,
  drivers,
  currentRole,
  userProfile,
  onSubmitOrder,
  onSaveDraft,
  onCancel,
}) => {
  // Staf GA, Admin GA, dan Manajerial IRGA Up memiliki wewenang operasional memasangkan driver & mobil secara langsung.
  const isGAorMgmt =
    currentRole === 'MANAJERIAL_IRGA_UP' ||
    currentRole === 'STAF_GA' ||
    currentRole === 'ADMIN_GA';

  // Stepper state (1 to 4)
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Time Lock state: freezes exact WIB start timestamp when Pemesan initiates order creation
  const [orderStartLock] = useState<{ ms: number; wib: string }>(() => {
    const ms = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(ms));
    return { ms, wib: `${parts.dateStr} ${parts.timeStr} WIB` };
  });
  const [latestTimeSnapshot, setLatestTimeSnapshot] = useState<TimeLockSnapshot | null>(null);
  const [frozenCompletionWibState, setFrozenCompletionWibState] = useState<string | null>(null);

  // ================= STEP 1: Pemesan dan Keperluan =================
  const registeredUsers = [
    {
      name: 'Budi Santoso, S.T.',
      nik: 'IPG-0452',
      dept: 'IRGA - General Affairs (Admin GA)',
      costCenter: 'CC-0452-IRGA',
      phone: '+62 812-3044-5503',
    },
    {
      name: 'Eko Prasetyo, A.Md.',
      nik: 'IPG-1890',
      dept: 'IRGA - GA Operational (Fleet Dispatcher)',
      costCenter: 'CC-1890-GA',
      phone: '+62 813-5501-9920',
    },
    {
      name: 'Indra Gunawan, S.E.',
      nik: 'IPG-2104',
      dept: 'Purchasing & Procurement (Level Staff)',
      costCenter: 'CC-3105-PROC',
      phone: '+62 815-7700-1122',
    },
    {
      name: 'Dimas Wicaksono, S.T.',
      nik: 'IPG-3829',
      dept: 'Quality Assurance (QA/QC) - Level Staff',
      costCenter: 'CC-2201-QAQC',
      phone: '+62 812-3344-5566',
    },
    {
      name: 'Rina Kusumawardhani, S.H.',
      nik: 'IPG-1420',
      dept: 'IRGA - Sub-Divisi IR-Legal',
      costCenter: 'CC-1420-LEGAL',
      phone: '+62 812-3099-4410',
    },
    {
      name: 'Ir. Hendro Wibowo, M.M.',
      nik: 'IPG-0108',
      dept: 'Divisi IRGA (Industrial Relations & GA)',
      costCenter: 'CC-0108-IRGA',
      phone: '+62 811-3100-2202',
    },
    {
      name: 'Hendra Wijaya, S.T., M.M.',
      nik: 'IPG-0214',
      dept: 'Divisi IRGA (Asisten Manajer IRGA)',
      costCenter: 'CC-0214-IRGA',
      phone: '+62 811-3100-2214',
    },
    {
      name: 'Drs. Bambang Suryanto, M.B.A.',
      nik: 'IPG-0002',
      dept: 'Executive Board (BOD)',
      costCenter: 'CC-1001-BOD',
      phone: '+62 811-3000-1101',
    },
    {
      name: 'Ir. Suryo Pranoto, M.B.A.',
      nik: 'IPG-0015',
      dept: 'Executive Board (General Manager)',
      costCenter: 'CC-1002-GM',
      phone: '+62 811-3000-1115',
    },
    {
      name: 'Bagus Pratama',
      nik: 'IPG-4512',
      dept: 'Produksi Plant 1',
      costCenter: 'CC-4011-PROD',
      phone: '0812-4455-6677',
    },
    {
      name: 'Ferry Ardiansyah',
      nik: 'IPG-5021',
      dept: 'Sales & Marketing Aftermarket',
      costCenter: 'CC-5100-SALES',
      phone: '0822-3344-9911',
    },
    {
      name: 'Andi Nugroho',
      nik: 'IPG-3112',
      dept: 'Engineering & R&D',
      costCenter: 'CC-3112-RND',
      phone: '0812-8877-6655',
    },
    {
      name: 'Doni Wahyudi',
      nik: 'IPG-4202',
      dept: 'Maintenance & Utility',
      costCenter: 'CC-4202-MAINT',
      phone: '0812-9988-7766',
    },
  ];

  const resolveApplicantFromProfile = (profile?: UserProfile) => {
    if (profile?.nik) {
      const matched = registeredUsers.find((u) => u.nik === profile.nik);
      if (matched) return matched;
      return {
        name: profile.name,
        nik: profile.nik,
        dept: profile.department,
        costCenter: `CC-${profile.nik}-IPG`,
        phone: '+62 812-3456-7890',
      };
    }
    return registeredUsers[0];
  };

  const [selectedApplicant, setSelectedApplicant] = useState(() =>
    resolveApplicantFromProfile(userProfile)
  );

  useEffect(() => {
    setSelectedApplicant(resolveApplicantFromProfile(userProfile));
  }, [userProfile?.nik, userProfile?.name, userProfile?.department, currentRole]);

  const [purposeType, setPurposeType] = useState<
    'Dinas' | 'Antar Jemput Tamu' | 'Kirim/Ambil Barang' | 'Lainnya'
  >('Dinas');
  const [purposeDetail, setPurposeDetail] = useState(
    'Kunjungan negosiasi kontrak vendor bahan baku & verifikasi pasokan komponen'
  );
  const [departureDate, setDepartureDate] = useState('2026-10-22');
  const [departureTime, setDepartureTime] = useState('08:30');
  const [returnDate, setReturnDate] = useState('2026-10-22');
  const [returnTime, setReturnTime] = useState('16:00');
  const [isUrgent, setIsUrgent] = useState(false);

  const handleSelectApplicant = (user: (typeof registeredUsers)[0]) => {
    setSelectedApplicant(user);
  };

  // ================= STEP 2: Rute (Master 3 Plant Resmi + Lokasi Lainnya) =================
  const defaultPlant2 = OFFICIAL_PLANTS[1]; // PLANT 2 BRIKELINING / HEADQUARTER SURABAYA
  const defaultPlant5 = OFFICIAL_PLANTS[2]; // PLANT 5 CASTING GRESIK

  const [originPoint, setOriginPoint] = useState<RoutePoint>({
    id: 'origin-1',
    type: 'asal',
    preset: PLANT_2_NAME,
    subPointId: defaultPlant2.subPoints[0].id,
    subPointName: defaultPlant2.subPoints[0].name,
    city: defaultPlant2.city,
    province: defaultPlant2.province,
    locationName: PLANT_2_NAME,
    address: defaultPlant2.address,
    lat: -7.2484,
    lng: 112.6719,
  });

  const [destinationPoints, setDestinationPoints] = useState<RoutePoint[]>([
    {
      id: 'dest-1',
      type: 'tujuan',
      preset: PLANT_5_NAME,
      subPointId: defaultPlant5.subPoints[1].id,
      subPointName: defaultPlant5.subPoints[1].name,
      city: defaultPlant5.city,
      province: defaultPlant5.province,
      locationName: PLANT_5_NAME,
      address: defaultPlant5.address,
      lat: -7.1654,
      lng: 112.6512,
    },
  ]);

  const [totalKm, setTotalKm] = useState<number>(24);
  const [totalDuration, setTotalDuration] = useState<string>('45m');

  useEffect(() => {
    let calculatedKm = 8;
    destinationPoints.forEach((dest) => {
      if (dest.preset === PLANT_1_NAME || dest.city === 'Nganjuk') calculatedKm += 112;
      else if (dest.preset === PLANT_5_NAME || dest.city === 'Gresik') calculatedKm += 22;
      else if (dest.preset === PLANT_2_NAME || dest.city === 'Surabaya') calculatedKm += 16;
      else if (dest.city === 'Sidoarjo') calculatedKm += 26;
      else if (dest.city === 'Mojokerto') calculatedKm += 48;
      else if (dest.city === 'Pasuruan') calculatedKm += 62;
      else if (dest.city === 'Malang') calculatedKm += 92;
      else calculatedKm += 40;
    });

    setTotalKm(calculatedKm);
    const hours = Math.floor(calculatedKm / 38);
    const minutes = Math.max(15, Math.round((calculatedKm % 38) * 1.5));
    setTotalDuration(hours > 0 ? `${hours}j ${minutes}m` : `${minutes}m`);
  }, [originPoint, destinationPoints]);

  const handleOriginPresetChange = (presetVal: string) => {
    const matchedPlant = getPlantByName(presetVal);
    if (matchedPlant && presetVal !== 'Lokasi Lainnya') {
      const firstSub = matchedPlant.subPoints[0];
      setOriginPoint({
        ...originPoint,
        preset: matchedPlant.name,
        subPointId: firstSub?.id,
        subPointName: firstSub?.name,
        city: matchedPlant.city,
        province: matchedPlant.province,
        locationName: matchedPlant.name,
        address: matchedPlant.address,
      });
    } else {
      setOriginPoint({
        ...originPoint,
        preset: 'Lokasi Lainnya',
        subPointId: undefined,
        subPointName: undefined,
        city: 'Surabaya',
        province: 'Jawa Timur',
        locationName: '',
        address: '',
      });
    }
  };

  const handleDestPresetChange = (idx: number, presetVal: string) => {
    const updated = [...destinationPoints];
    const current = updated[idx];
    const matchedPlant = getPlantByName(presetVal);
    if (matchedPlant && presetVal !== 'Lokasi Lainnya') {
      const firstSub = matchedPlant.subPoints[0];
      updated[idx] = {
        ...current,
        preset: matchedPlant.name,
        subPointId: firstSub?.id,
        subPointName: firstSub?.name,
        city: matchedPlant.city,
        province: matchedPlant.province,
        locationName: matchedPlant.name,
        address: matchedPlant.address,
      };
    } else {
      updated[idx] = {
        ...current,
        preset: 'Lokasi Lainnya',
        subPointId: undefined,
        subPointName: undefined,
        city: 'Surabaya',
        province: 'Jawa Timur',
        locationName: '',
        address: '',
      };
    }
    setDestinationPoints(updated);
  };

  const handleAddDestination = () => {
    const plant1 = OFFICIAL_PLANTS[0];
    const newDest: RoutePoint = {
      id: `dest-${Date.now()}`,
      type: 'tujuan',
      preset: 'Lokasi Lainnya',
      city: 'Sidoarjo',
      province: 'Jawa Timur',
      locationName: 'Kawasan Industri / Mitra Eksternal',
      address: 'Jl. Raya Waru Industri, Kab. Sidoarjo',
      lat: -7.3712,
      lng: 112.7245,
    };
    setDestinationPoints([...destinationPoints, newDest]);
  };

  const handleRemoveDestination = (id: string) => {
    if (destinationPoints.length <= 1) return;
    setDestinationPoints(destinationPoints.filter((d) => d.id !== id));
  };

  const handleMoveDestination = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= destinationPoints.length) return;
    const newItems = [...destinationPoints];
    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;
    setDestinationPoints(newItems);
  };

  // ================= STEP 3: Muatan =================
  const [cargoType, setCargoType] = useState<'orang' | 'barang'>('orang');
  const [passengerCount, setPassengerCount] = useState<number>(3);
  const [passengerNamesStr, setPassengerNamesStr] = useState<string>(
    'Dimas Wicaksono, Rian Hidayat, Fani'
  );
  const [itemType, setItemType] = useState<string>(
    'Komponen Kampas Rem & Shock Absorber'
  );
  const [weightKg, setWeightKg] = useState<number>(350);
  const [dimensions, setDimensions] = useState<string>('120 x 80 x 75 cm (0.72 m³)');
  const [needLoadingUnloading, setNeedLoadingUnloading] = useState<boolean>(true);
  const [specialTraits, setSpecialTraits] = useState<string[]>(['Mudah Pecah / Fragile']);

  let recommendedGroup: VehicleCategory = 'MPV Operasional';
  let capacityWarning: string | null = null;

  if (cargoType === 'orang') {
    if (passengerCount <= 7) {
      recommendedGroup = 'MPV Operasional';
    } else if (passengerCount <= 15) {
      recommendedGroup = 'Minibus / HiAce';
    } else {
      recommendedGroup = 'Minibus / HiAce';
      capacityWarning = `Jumlah ${passengerCount} penumpang melebihi kapasitas standar unit kantor (HiAce maks. 15 orang). Disarankan split menjadi 2 armada.`;
    }
    if (purposeType === 'Antar Jemput Tamu') {
      recommendedGroup = 'Sedan Direksi';
    }
  } else {
    if (weightKg <= 400) {
      recommendedGroup = 'Blind Van Logistik';
    } else if (weightKg <= 2500) {
      recommendedGroup = 'Pick Up / Utility';
    } else {
      recommendedGroup = 'Pick Up / Utility';
      capacityWarning = `Berat muatan ${weightKg.toLocaleString('id-ID')} kg melebihi kapasitas kendaraan blind van / pick up standar. Harap gunakan Truk Logistik.`;
    }
  }

  // ================= STEP 4: Penugasan (khusus GA/IRGA) =================
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    vehicles[0]?.id || ''
  );
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    drivers[0]?.id || ''
  );
  const [overrideReason, setOverrideReason] = useState<string>('');

  const handleAutoMatch = () => {
    const bestVeh =
      vehicles.find((v) => v.category === recommendedGroup && v.status === 'tersedia') ||
      vehicles.find((v) => v.status === 'tersedia') ||
      vehicles[0];
    const bestDrv =
      drivers.find((d) => d.status === 'tersedia') || drivers[0];

    if (bestVeh) setSelectedVehicleId(bestVeh.id);
    if (bestDrv) setSelectedDriverId(bestDrv.id);
    setOverrideReason('');
  };

  const chosenVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const chosenDriver = drivers.find((d) => d.id === selectedDriverId);
  const isOverriding =
    chosenVehicle && chosenVehicle.category !== recommendedGroup;

  const formatRoutePointLabel = (pt: RoutePoint) => {
    if (pt.preset !== 'Lokasi Lainnya') {
      return pt.subPointName ? `${pt.preset} (${pt.subPointName})` : pt.preset;
    }
    const namePart = pt.locationName.trim() || 'Lokasi Eksternal';
    return `${namePart} — ${pt.city}, ${pt.province}`;
  };

  const handleFinalSubmit = (directApprove: boolean = false) => {
    if (isGAorMgmt && isOverriding && !overrideReason.trim()) {
      return;
    }

    // Freeze exact WIB completion timestamp upon order submission
    const endMs = getSyncedNowMs();
    const endParts = getSyncedWibParts(new Date(endMs));
    const frozenCompletionWib = `${endParts.dateStr} ${endParts.timeStr} WIB`;
    setFrozenCompletionWibState(frozenCompletionWib);
    const elapsedSecs = Math.max(1, Math.floor((endMs - orderStartLock.ms) / 1000));
    const elapsedFormatted = latestTimeSnapshot?.elapsedFormatted || formatDurationHhMmSs(elapsedSecs);

    const passNames = passengerNamesStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const lastDest = destinationPoints[destinationPoints.length - 1];
    const originFormatted = formatRoutePointLabel(originPoint);
    const destFormatted = formatRoutePointLabel(lastDest);
    const destAddrFormatted =
      lastDest.preset !== 'Lokasi Lainnya'
        ? `${lastDest.subPointName ? `${lastDest.subPointName} · ` : ''}${lastDest.address}`
        : `${lastDest.address}, ${lastDest.city}, ${lastDest.province}`;

    const newOrderData: Omit<OrderItem, 'id' | 'orderNumber' | 'createdAt' | 'status'> = {
      applicantName: selectedApplicant.name,
      applicantNik: selectedApplicant.nik,
      applicantPhone: selectedApplicant.phone,
      department: selectedApplicant.dept,
      cargoType,
      cargoDetail:
        cargoType === 'orang'
          ? `Orang: ${passengerCount} Penumpang`
          : `Barang: ${weightKg} kg ${itemType}`,
      passengerCount: cargoType === 'orang' ? passengerCount : 1,
      passengerNames: passNames.length > 0 ? passNames : [selectedApplicant.name],
      vehicleCategoryRequested: chosenVehicle ? chosenVehicle.category : recommendedGroup,
      recommendedCategory: recommendedGroup,
      origin: originFormatted,
      stopover:
        destinationPoints.length > 1
          ? destinationPoints
              .slice(0, -1)
              .map((d) => formatRoutePointLabel(d))
              .join(' ➔ ')
          : undefined,
      destination: destFormatted,
      destinationAddress: destAddrFormatted,
      departureTime: `${departureDate} ${departureTime}`,
      returnTime: `${returnDate} ${returnTime}`,
      estimatedKm: totalKm,
      estimatedDuration: totalDuration,
      purpose: `${purposeType}: ${purposeDetail}`,
      isUrgent,
      costCenter: selectedApplicant.costCenter,
      attachmentName: `Surat_Tugas_${selectedApplicant.dept.split(' ')[0]}_${departureDate}.pdf`,
      slaRemainingMinutes: 120,
      slaStatus: 'aman',
      notes: isOverriding ? `Catatan Override: ${overrideReason}` : undefined,
      assignedVehicleId: isGAorMgmt && chosenVehicle ? chosenVehicle.id : undefined,
      assignedVehicleNopol: isGAorMgmt && chosenVehicle ? chosenVehicle.nopol : undefined,
      assignedVehicleModel: isGAorMgmt && chosenVehicle ? chosenVehicle.model : undefined,
      assignedDriverId: isGAorMgmt && chosenDriver ? chosenDriver.id : undefined,
      assignedDriverName: isGAorMgmt && chosenDriver ? chosenDriver.name : undefined,
      initiationWib: orderStartLock.wib,
      completionWib: frozenCompletionWib,
      durationElapsedStr: elapsedFormatted,
      durationElapsedSeconds: elapsedSecs,
      proportionalRealtimePct: 100,
      isTimeLocked: true,
    };

    onSubmitOrder(newOrderData, directApprove);
  };

  const originMatchedPlant =
    originPoint.preset !== 'Lokasi Lainnya'
      ? getPlantByName(originPoint.preset)
      : undefined;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8] uppercase tracking-wider">
            <span>Surat Perintah Perjalanan Dinas (SPPD)</span>
            <span>·</span>
            <span>MyIPG Time Lock &amp; Master 3 Plant</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Buat Order Pemesanan Kendaraan Operasional
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Waktu pembuatan pesanan terdeteksi &amp; ter-freeze otomatis saat mulai diisi dan berhenti otomatis saat dikirim.
          </p>
        </div>

        {onCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-[#1E3A8A] hover:text-[#1D4ED8] bg-white rounded-xl border border-[#BFDBFE] shadow-2xs cursor-pointer"
          >
            Kembali ke Daftar
          </button>
        )}
      </div>

      {/* Live TaskTimeTracker Glass-Morphism Bubble (Auto-Detect & Freeze WIB) */}
      <TaskTimeTracker
        taskTitle={`Pembuatan Pesanan SPPD — Langkah ${currentStep}/4 (${purposeType})`}
        taskCode={`DRAFT-SPPD-${selectedApplicant.nik}`}
        taskType="ORDER_PEMESANAN"
        actorName={selectedApplicant.name}
        actorRole={selectedApplicant.dept}
        initialStartTimeWib={orderStartLock.wib}
        initialStartMs={orderStartLock.ms}
        completedTimeWib={frozenCompletionWibState}
        isFrozenCompleted={Boolean(frozenCompletionWibState)}
        currentProgressPct={frozenCompletionWibState ? 100 : currentStep * 25}
        onTimeLockChange={setLatestTimeSnapshot}
        variant="glass-blue"
      />

      {/* Stepper Progress Indicator (MyIPG Theme) */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#DBEAFE] shadow-[0_8px_24px_rgba(29,78,216,0.06)]">
        <div className="grid grid-cols-4 gap-2">
          {[
            { num: 1, title: 'Pemesan & Keperluan', desc: 'Identitas & Waktu' },
            { num: 2, title: 'Rute & Master Plant', desc: 'Titik Spesifik / Eksternal' },
            { num: 3, title: 'Muatan & Kategori', desc: 'Orang / Barang' },
            {
              num: 4,
              title: isGAorMgmt ? 'Penugasan Armada' : 'Review Permohonan',
              desc: isGAorMgmt ? 'Driver & Mobil' : 'Konfirmasi Akhir',
            },
          ].map((step) => {
            const isCompleted = currentStep > step.num;
            const isCurrent = currentStep === step.num;

            return (
              <div
                key={step.num}
                onClick={() => setCurrentStep(step.num)}
                className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                  isCurrent
                    ? 'bg-gradient-to-r from-[#EFF6FF] to-[#E0F2FE] border-[#1D4ED8] shadow-xs'
                    : isCompleted
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-[#F8FAFC] border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                    isCurrent
                      ? 'bg-gradient-to-br from-[#1E3A8A] to-[#1D4ED8] text-white shadow-2xs'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#DBEAFE] text-[#1E3A8A]'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                </div>
                <div className="min-w-0 hidden sm:block">
                  <span
                    className={`text-xs font-bold block truncate ${
                      isCurrent ? 'text-[#1D4ED8]' : 'text-[#0F1B33]'
                    }`}
                  >
                    {step.title}
                  </span>
                  <span className="text-[10px] text-[#5B6B85] block truncate">
                    {step.desc}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ================= LEFT FORM STEPPER (3 Cols) ================= */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-6 border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-6">
          {/* STEP 1: Pemesan dan Keperluan */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="border-b border-[#E3E8F0] pb-3">
                <h2 className="text-sm font-bold text-[#0F1B33]">
                  Langkah 1: Pemesan dan Keperluan
                </h2>
                <p className="text-xs text-[#5B6B85]">
                  Pilih karyawan pemohon, departemen, dan jadwal penggunaan kendaraan dinas
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">
                  Nama Pemesan (Pencarian Karyawan PT IPG)
                </label>
                <select
                  value={selectedApplicant.nik}
                  onChange={(e) => {
                    const u = registeredUsers.find((user) => user.nik === e.target.value);
                    if (u) handleSelectApplicant(u);
                  }}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-semibold focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684]"
                >
                  {registeredUsers.map((u) => (
                    <option key={u.nik} value={u.nik}>
                      {u.name} — {u.dept} ({u.nik})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] uppercase font-bold block">
                    Departemen Terisi Otomatis
                  </span>
                  <span className="font-bold text-[#013684] mt-0.5 block">
                    {selectedApplicant.dept}
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">
                    NIK: {selectedApplicant.nik}
                  </span>
                </div>
                <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0]">
                  <span className="text-[10px] text-[#5B6B85] uppercase font-bold block">
                    Cost Center Pembebanan
                  </span>
                  <span className="font-mono font-bold text-sm text-[#0F1B33] mt-0.5 block">
                    {selectedApplicant.costCenter}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-semibold">
                    Anggaran OPEX Terverifikasi
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1.5">
                  Klasifikasi Keperluan
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    ['Dinas', 'Antar Jemput Tamu', 'Kirim/Ambil Barang', 'Lainnya'] as const
                  ).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPurposeType(k)}
                      className={`p-2.5 rounded-xl text-xs font-bold border transition-all text-center ${
                        purposeType === k
                          ? 'bg-[#013684] text-white border-[#013684] shadow-xs'
                          : 'border-[#E3E8F0] text-[#5B6B85] hover:bg-[#F8FAFC] hover:text-[#0F1B33]'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1B33] mb-1">
                  Rincian Keperluan / Tugas
                </label>
                <textarea
                  rows={2}
                  value={purposeDetail}
                  onChange={(e) => setPurposeDetail(e.target.value)}
                  placeholder="Jelaskan agenda pertemuan, agenda pengujian, atau kegiatan dinas..."
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E3E8F0]">
                <div>
                  <label className="block text-xs font-semibold text-[#5B6B85] mb-1">
                    Tgl Berangkat
                  </label>
                  <input
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6B85] mb-1">
                    Jam Berangkat
                  </label>
                  <input
                    type="time"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0] font-bold text-[#013684]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6B85] mb-1">
                    Tgl Estimasi Kembali
                  </label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6B85] mb-1">
                    Jam Estimasi Kembali
                  </label>
                  <input
                    type="time"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0] font-bold text-[#013684]"
                  />
                </div>
              </div>

              <div className="p-3 bg-red-50/60 rounded-xl border border-red-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="urgentOrder"
                    checked={isUrgent}
                    onChange={(e) => setIsUrgent(e.target.checked)}
                    className="w-4 h-4 text-[#EE020E] rounded-md focus:ring-red-500 cursor-pointer"
                  />
                  <label
                    htmlFor="urgentOrder"
                    className="text-xs font-bold text-red-900 cursor-pointer"
                  >
                    Prioritas Mendesak / Kebutuhan VIP Direksi
                  </label>
                </div>
                <span className="text-[10px] text-red-700">
                  Notifikasi bypass langsung ke Dispatcher
                </span>
              </div>
            </div>
          )}

          {/* STEP 2: Rute & Master Plant / Lokasi Lainnya */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="border-b border-[#E3E8F0] pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#0F1B33]">
                    Langkah 2: Rute &amp; Titik Lokasi Perjalanan
                  </h2>
                  <p className="text-xs text-[#5B6B85]">
                    Pilih dari 3 Plant Resmi PT Indoprima Gemilang beserta titik spesifik terverifikasi, atau pilih Lokasi Lainnya untuk alamat eksternal.
                  </p>
                </div>
                <span className="text-xs font-bold text-[#013684] bg-[#E6EEFB] px-2.5 py-1 rounded-lg shrink-0">
                  Est: {totalKm} km · {totalDuration}
                </span>
              </div>

              {/* Titik Jemput / Asal Keberangkatan */}
              <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#013684]">
                  <MapPin className="w-4 h-4" />
                  <span>Titik Jemput / Asal Keberangkatan</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                      Pilih Master Plant / Lokasi Asal
                    </label>
                    <select
                      value={originPoint.preset}
                      onChange={(e) => handleOriginPresetChange(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
                    >
                      {OFFICIAL_PLANTS.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                      <option value="Lokasi Lainnya">
                        Lokasi Lainnya (Alamat Eksternal)
                      </option>
                    </select>
                  </div>

                  {originMatchedPlant && (
                    <div>
                      <label className="block text-[11px] text-[#013684] mb-1 font-bold">
                        Titik Lokasi Spesifik (Master Terverifikasi)
                      </label>
                      <select
                        value={originPoint.subPointId || originMatchedPlant.subPoints[0]?.id}
                        onChange={(e) => {
                          const sp = originMatchedPlant.subPoints.find(
                            (s) => s.id === e.target.value
                          );
                          if (sp) {
                            setOriginPoint({
                              ...originPoint,
                              subPointId: sp.id,
                              subPointName: sp.name,
                            });
                          }
                        }}
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#013684]/30 bg-[#E6EEFB]/50 font-bold text-[#013684]"
                      >
                        {originMatchedPlant.subPoints.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.name} ({sp.category})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {originPoint.preset === 'Lokasi Lainnya' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                        Nama Lokasi
                      </label>
                      <input
                        type="text"
                        placeholder="Masukkan nama gedung / instansi / lokasi..."
                        value={originPoint.locationName}
                        onChange={(e) =>
                          setOriginPoint({ ...originPoint, locationName: e.target.value })
                        }
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                        Alamat Lengkap
                      </label>
                      <input
                        type="text"
                        placeholder="Jl. Raya..."
                        value={originPoint.address}
                        onChange={(e) =>
                          setOriginPoint({ ...originPoint, address: e.target.value })
                        }
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                        Kota / Kabupaten
                      </label>
                      <select
                        value={originPoint.city}
                        onChange={(e) =>
                          setOriginPoint({ ...originPoint, city: e.target.value })
                        }
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#013684]"
                      >
                        {EAST_JAVA_CITIES.map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                        Provinsi
                      </label>
                      <select
                        value={originPoint.province}
                        onChange={(e) =>
                          setOriginPoint({ ...originPoint, province: e.target.value })
                        }
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                      >
                        {INDONESIA_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-white border border-[#E3E8F0] flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-[#013684] uppercase block">
                        Titik Spesifik: {originPoint.subPointName}
                      </span>
                      <span className="text-[11px] text-[#5B6B85]">
                        {originPoint.address} ({originPoint.city}, {originPoint.province})
                      </span>
                    </div>
                    <Building2 className="w-4 h-4 text-[#013684] shrink-0" />
                  </div>
                )}
              </div>

              {/* Titik-Titik Tujuan Berurutan */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F1B33] uppercase tracking-wider">
                    Daftar Titik Tujuan ({destinationPoints.length} Destinasi)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddDestination}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E6EEFB] hover:bg-[#d5e4fb] text-[#013684] text-xs font-bold rounded-xl transition-colors border border-[#013684]/20 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Tujuan (Multi-Trip)</span>
                  </button>
                </div>

                {destinationPoints.map((dest, idx) => {
                  const destMatchedPlant =
                    dest.preset !== 'Lokasi Lainnya'
                      ? getPlantByName(dest.preset)
                      : undefined;

                  return (
                    <div
                      key={dest.id}
                      className="p-4 bg-white rounded-xl border border-[#E3E8F0] shadow-2xs space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#EE020E] text-white text-[11px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#0F1B33]">
                            {idx === destinationPoints.length - 1
                              ? 'Tujuan Akhir'
                              : `Titik ${idx + 1} (Perantara / Stopover)`}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveDestination(idx, 'up')}
                            disabled={idx === 0}
                            title="Pindahkan ke atas"
                            className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA] disabled:opacity-30"
                          >
                            <ChevronLeft className="w-4 h-4 rotate-90" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveDestination(idx, 'down')}
                            disabled={idx === destinationPoints.length - 1}
                            title="Pindahkan ke bawah"
                            className="p-1 rounded-lg text-[#5B6B85] hover:bg-[#F4F6FA] disabled:opacity-30"
                          >
                            <ChevronRight className="w-4 h-4 rotate-90" />
                          </button>
                          {destinationPoints.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveDestination(dest.id)}
                              title="Hapus tujuan ini"
                              className="p-1 rounded-lg text-red-500 hover:bg-red-50 ml-1"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                            Pilih Master Plant / Lokasi Tujuan
                          </label>
                          <select
                            value={dest.preset}
                            onChange={(e) => handleDestPresetChange(idx, e.target.value)}
                            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
                          >
                            {OFFICIAL_PLANTS.map((p) => (
                              <option key={p.id} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                            <option value="Lokasi Lainnya">
                              Lokasi Lainnya (Alamat Eksternal)
                            </option>
                          </select>
                        </div>

                        {destMatchedPlant && (
                          <div>
                            <label className="block text-[11px] text-[#013684] mb-1 font-bold">
                              Titik Lokasi Spesifik (Master Terverifikasi)
                            </label>
                            <select
                              value={dest.subPointId || destMatchedPlant.subPoints[0]?.id}
                              onChange={(e) => {
                                const sp = destMatchedPlant.subPoints.find(
                                  (s) => s.id === e.target.value
                                );
                                if (sp) {
                                  const updated = [...destinationPoints];
                                  updated[idx] = {
                                    ...dest,
                                    subPointId: sp.id,
                                    subPointName: sp.name,
                                  };
                                  setDestinationPoints(updated);
                                }
                              }}
                              className="w-full text-xs px-3 py-2 rounded-xl border border-[#013684]/30 bg-[#E6EEFB]/50 font-bold text-[#013684]"
                            >
                              {destMatchedPlant.subPoints.map((sp) => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.name} ({sp.category})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {dest.preset === 'Lokasi Lainnya' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                              Nama Lokasi
                            </label>
                            <input
                              type="text"
                              placeholder="Contoh: PT Kayaba / Bandara Juanda"
                              value={dest.locationName}
                              onChange={(e) => {
                                const updated = [...destinationPoints];
                                updated[idx] = { ...dest, locationName: e.target.value };
                                setDestinationPoints(updated);
                              }}
                              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] font-semibold text-[#0F1B33]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                              Alamat Lengkap
                            </label>
                            <input
                              type="text"
                              placeholder="Jl. Rungkut Industri..."
                              value={dest.address}
                              onChange={(e) => {
                                const updated = [...destinationPoints];
                                updated[idx] = { ...dest, address: e.target.value };
                                setDestinationPoints(updated);
                              }}
                              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                              Kota / Kabupaten
                            </label>
                            <select
                              value={dest.city}
                              onChange={(e) => {
                                const updated = [...destinationPoints];
                                updated[idx] = { ...dest, city: e.target.value };
                                setDestinationPoints(updated);
                              }}
                              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#013684]"
                            >
                              {EAST_JAVA_CITIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#5B6B85] mb-1 font-semibold">
                              Provinsi
                            </label>
                            <select
                              value={dest.province}
                              onChange={(e) => {
                                const updated = [...destinationPoints];
                                updated[idx] = { ...dest, province: e.target.value };
                                setDestinationPoints(updated);
                              }}
                              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                            >
                              {INDONESIA_PROVINCES.map((prov) => (
                                <option key={prov} value={prov}>
                                  {prov}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E3E8F0] flex items-center justify-between text-xs">
                          <div>
                            <span className="text-[10px] font-bold text-[#013684] uppercase block">
                              Titik Spesifik: {dest.subPointName}
                            </span>
                            <span className="text-[11px] text-[#5B6B85]">
                              {dest.address} ({dest.city}, {dest.province})
                            </span>
                          </div>
                          <Building2 className="w-4 h-4 text-[#013684] shrink-0" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: Muatan */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="border-b border-[#E3E8F0] pb-3">
                <h2 className="text-sm font-bold text-[#0F1B33]">
                  Langkah 3: Rincian Muatan (Orang / Barang)
                </h2>
                <p className="text-xs text-[#5B6B85]">
                  Pilih jenis muatan untuk mendapatkan rekomendasi kapasitas armada yang akurat
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCargoType('orang')}
                  className={`p-4 rounded-2xl border text-center transition-all flex flex-col items-center gap-2 ${
                    cargoType === 'orang'
                      ? 'bg-[#E6EEFB] border-[#013684] text-[#013684] shadow-xs ring-1 ring-[#013684]'
                      : 'border-[#E3E8F0] text-[#5B6B85] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Users className="w-6 h-6" />
                  <span className="text-xs font-bold">Penumpang (Orang)</span>
                  <span className="text-[10px] text-[#5B6B85]">
                    Kunjungan dinas, rapat, jemput tamu
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCargoType('barang')}
                  className={`p-4 rounded-2xl border text-center transition-all flex flex-col items-center gap-2 ${
                    cargoType === 'barang'
                      ? 'bg-amber-50 border-amber-600 text-amber-900 shadow-xs ring-1 ring-amber-600'
                      : 'border-[#E3E8F0] text-[#5B6B85] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Package className="w-6 h-6 text-amber-600" />
                  <span className="text-xs font-bold text-amber-900">
                    Muatan Logistik (Barang)
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">
                    Material produksi, sampel, part mesin
                  </span>
                </button>
              </div>

              {cargoType === 'orang' ? (
                <div className="space-y-3 p-4 bg-[#F8FAFC] rounded-2xl border border-[#E3E8F0]">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#0F1B33] block">
                        Jumlah Penumpang
                      </span>
                      <span className="text-[11px] text-[#5B6B85]">
                        Termasuk pemohon yang ikut berangkat
                      </span>
                    </div>

                    <div className="flex items-center gap-2 bg-white px-2 py-1 rounded-xl border border-[#E3E8F0]">
                      <button
                        type="button"
                        onClick={() => setPassengerCount(Math.max(1, passengerCount - 1))}
                        className="w-7 h-7 rounded-lg bg-[#F4F6FA] text-[#0F1B33] font-bold hover:bg-[#E3E8F0]"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-bold text-sm text-[#013684]">
                        {passengerCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPassengerCount(passengerCount + 1)}
                        className="w-7 h-7 rounded-lg bg-[#F4F6FA] text-[#0F1B33] font-bold hover:bg-[#E3E8F0]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                      Daftar Nama Penumpang
                    </label>
                    <input
                      type="text"
                      value={passengerNamesStr}
                      onChange={(e) => setPassengerNamesStr(e.target.value)}
                      placeholder="Pisahkan dengan koma (contoh: Dimas, Rian, Ibu Lisa)"
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-[#E3E8F0] bg-white"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 p-4 bg-[#F8FAFC] rounded-2xl border border-[#E3E8F0]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#0F1B33] mb-1">
                        Jenis / Nama Barang
                      </label>
                      <input
                        type="text"
                        value={itemType}
                        onChange={(e) => setItemType(e.target.value)}
                        placeholder="Contoh: Coil Spring, Sparepart Mesin, Dokumen Audit"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#0F1B33] mb-1">
                        Total Berat (Kg)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={weightKg}
                        onChange={(e) => setWeightKg(parseInt(e.target.value) || 0)}
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#013684]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                        Dimensi / Estimasi Volume
                      </label>
                      <input
                        type="text"
                        value={dimensions}
                        onChange={(e) => setDimensions(e.target.value)}
                        placeholder="P x L x T cm atau m³"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                        Perlu Tim Bongkar Muat?
                      </label>
                      <select
                        value={needLoadingUnloading ? 'ya' : 'tidak'}
                        onChange={(e) => setNeedLoadingUnloading(e.target.value === 'ya')}
                        className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                      >
                        <option value="ya">Ya, Memerlukan Bantuan Bongkar Muat</option>
                        <option value="tidak">Tidak, Muat Mandiri oleh Tim Pemohon</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0F1B33] mb-1.5">
                      Sifat Khusus Barang
                    </label>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {[
                        'Mudah Pecah / Fragile',
                        'Berbahaya / B3 Ringan',
                        'Sensitif Hujan / Basah',
                        'Beban Berat Presisi',
                      ].map((trait) => {
                        const active = specialTraits.includes(trait);
                        return (
                          <button
                            key={trait}
                            type="button"
                            onClick={() => {
                              if (active)
                                setSpecialTraits(specialTraits.filter((t) => t !== trait));
                              else setSpecialTraits([...specialTraits, trait]);
                            }}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                              active
                                ? 'bg-amber-100 border-amber-300 text-amber-900 font-bold'
                                : 'bg-white border-[#E3E8F0] text-[#5B6B85]'
                            }`}
                          >
                            {trait}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 bg-[#E6EEFB]/50 rounded-2xl border border-[#013684]/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#013684] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#EE020E]" />
                    Rekomendasi Kelompok Kendaraan Sistem:
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#013684] text-white text-xs font-bold">
                    {recommendedGroup}
                  </span>
                </div>
                <p className="text-[11px] text-[#5B6B85]">
                  Disesuaikan berdasarkan jumlah muatan, jenis perjalanan ({purposeType}), dan efisiensi konsumsi BBM.
                </p>

                {capacityWarning && (
                  <div className="mt-2 p-3 bg-red-100/80 rounded-xl border border-red-300 text-red-950 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#EE020E] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Peringatan Batas Muatan:</span>
                      <span>{capacityWarning}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Penugasan atau Review Akhir */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {isGAorMgmt ? (
                <>
                  <div className="border-b border-[#E3E8F0] pb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-[#0F1B33]">
                        Langkah 4: Penugasan Armada &amp; Pengemudi
                      </h2>
                      <p className="text-xs text-[#5B6B85]">
                        Pilih unit dan driver atau gunakan pemasangan otomatis sistem (Khusus Staf GA / Manajerial)
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAutoMatch}
                      className="px-3.5 py-1.5 bg-[#013684] text-white rounded-xl text-xs font-bold hover:bg-[#0A2457] flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Pasangkan Otomatis</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F1B33] mb-1.5">
                      Pilih Kendaraan Operasional
                    </label>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                      {vehicles.map((v) => {
                        const isSelected = selectedVehicleId === v.id;
                        const isRecommended = v.category === recommendedGroup;

                        return (
                          <div
                            key={v.id}
                            onClick={() => setSelectedVehicleId(v.id)}
                            className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                              isSelected
                                ? 'bg-[#E6EEFB] border-[#013684] shadow-xs ring-1 ring-[#013684]'
                                : 'border-[#E3E8F0] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-white border border-[#E3E8F0] flex items-center justify-center font-bold text-xs text-[#013684]">
                                {v.capacity}P
                              </div>
                              <div>
                                <span className="font-bold text-[#0F1B33] block">
                                  {v.nopol} · {v.model}
                                </span>
                                <span className="text-[11px] text-[#5B6B85]">
                                  {v.category} · {v.poolLocation} · BBM {v.fuelPercent}%
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {isRecommended && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Disarankan
                                </span>
                              )}
                              <StatusBadge status={v.status} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#0F1B33] mb-1.5">
                      Pilih Driver Bertugas
                    </label>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                      {drivers.map((d) => {
                        const isSelected = selectedDriverId === d.id;

                        return (
                          <div
                            key={d.id}
                            onClick={() => setSelectedDriverId(d.id)}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                              isSelected
                                ? 'bg-[#E6EEFB] border-[#013684] shadow-xs ring-1 ring-[#013684]'
                                : 'border-[#E3E8F0] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={d.avatar}
                                alt={d.name}
                                className="w-8 h-8 rounded-full object-cover border border-[#E3E8F0]"
                              />
                              <div>
                                <span className="font-bold text-[#0F1B33] block">
                                  {d.name}
                                </span>
                                <span className="text-[11px] text-[#5B6B85]">
                                  {d.licenseType} · Rating ★ {d.rating} · {d.basePool}
                                </span>
                              </div>
                            </div>

                            <StatusBadge status={d.status} />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {isOverriding && (
                    <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-300 text-xs space-y-2">
                      <div className="flex items-center gap-2 text-amber-900 font-bold">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span>Perhatian: Penugasan Armada Manual di Luar Rekomendasi</span>
                      </div>
                      <p className="text-[#5B6B85]">
                        Kendaraan terpilih ({chosenVehicle?.category}) berbeda dari kelompok rekomendasi ({recommendedGroup}). Anda wajib mengisi alasan berikut:
                      </p>
                      <input
                        type="text"
                        required
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Contoh: Unit MPV habis terpakai / Membutuhkan kapasitas cadangan khusus"
                        className="w-full text-xs px-3 py-2 rounded-xl border border-amber-300 bg-white focus:outline-none"
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div className="border-b border-[#E3E8F0] pb-3">
                    <h2 className="text-sm font-bold text-[#0F1B33]">
                      Langkah 4: Review Akhir Permohonan Order
                    </h2>
                    <p className="text-xs text-[#5B6B85]">
                      Periksa kembali rincian pemesanan Anda. Pemasangan kendaraan dan driver dilakukan oleh Staf GA setelah permohonan diajukan.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F0F5FF] border border-[#013684]/20 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[#013684]">
                      <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                      <span>Informasi Wewenang Penugasan Armada &amp; Driver</span>
                    </div>
                    <p className="text-[#0F1B33] leading-relaxed">
                      Sebagai{' '}
                      <b>{currentRole === 'PEMESAN' ? 'Pemesan' : 'Admin GA'}</b>, Anda hanya melakukan pengajuan permohonan pemesanan. Pemilihan maupun pemasangan otomatis mobil operasional dan driver merupakan wewenang keputusan{' '}
                      <b>Staf GA</b> (Dispatcher Operasional).
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2.5 text-xs">
                    <div className="font-bold text-[#0F1B33] border-b border-[#E3E8F0] pb-2">
                      Ringkasan Permohonan Siap Diajukan
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <span className="text-[#5B6B85] block text-[11px]">
                          Pemohon &amp; Divisi
                        </span>
                        <span className="font-bold text-[#0F1B33]">
                          {selectedApplicant.name} ({selectedApplicant.dept})
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5B6B85] block text-[11px]">
                          Jadwal Keberangkatan
                        </span>
                        <span className="font-bold text-[#013684]">
                          {departureDate} · {departureTime} – {returnTime} WIB
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5B6B85] block text-[11px]">
                          Rute Perjalanan
                        </span>
                        <span className="font-semibold text-[#0F1B33]">
                          {formatRoutePointLabel(originPoint)} ➔{' '}
                          {formatRoutePointLabel(
                            destinationPoints[destinationPoints.length - 1]
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5B6B85] block text-[11px]">
                          Kebutuhan Unit (Sistem)
                        </span>
                        <span className="font-semibold text-emerald-700">
                          {recommendedGroup} (
                          {cargoType === 'orang'
                            ? `${passengerCount} Penumpang`
                            : `${weightKg} kg Barang`}
                          )
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="pt-4 border-t border-[#E3E8F0] flex items-center justify-between">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
              className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33] disabled:opacity-30 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-2">
              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep + 1)}
                  className="px-5 py-2.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    Selanjutnya:{' '}
                    {currentStep === 1
                      ? 'Rute'
                      : currentStep === 2
                      ? 'Muatan'
                      : isGAorMgmt
                      ? 'Penugasan'
                      : 'Review Permohonan'}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-emerald-600 font-bold mr-2">
                    Formulir Lengkap
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ================= RIGHT LIVE ORDER SUMMARY PANEL (2 Cols) ================= */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4 sticky top-24">
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div>
                <span className="text-[10px] font-bold text-[#5B6B85] uppercase tracking-wider block">
                  Live Preview Tiket Order
                </span>
                <h3 className="text-base font-bold text-[#013684]">
                  SPPD / ORD-2610-DRAFT
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isUrgent ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                }`}
              >
                {isUrgent ? 'VIP / MENDESAK' : 'REGULER'}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Pemohon:</span>
                <span className="font-bold text-[#0F1B33]">
                  {selectedApplicant.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Divisi:</span>
                <span className="text-[#0F1B33] font-medium">
                  {selectedApplicant.dept}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Cost Center:</span>
                <span className="font-mono font-bold text-[#013684]">
                  {selectedApplicant.costCenter}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Keperluan:</span>
                <span className="font-semibold text-[#0F1B33] truncate max-w-[180px]">
                  {purposeType}
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-2 text-xs">
              <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                Urutan Rute Perjalanan:
              </span>
              <div className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-[#013684] mt-1 shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-[#0F1B33] block truncate">
                    {formatRoutePointLabel(originPoint)}
                  </span>
                  <span className="text-[10px] text-[#5B6B85] block truncate">
                    {originPoint.city}, {originPoint.province}
                  </span>
                </div>
              </div>
              {destinationPoints.map((d, i) => (
                <div
                  key={d.id}
                  className="flex items-start gap-2 pl-1 border-l-2 border-dashed border-[#013684]/30 ml-1"
                >
                  <span
                    className={`w-2 h-2 rounded-full mt-1 shrink-0 ml-[-5px] ${
                      i === destinationPoints.length - 1
                        ? 'bg-[#EE020E]'
                        : 'bg-amber-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <span className="text-[#0F1B33] font-semibold block truncate">
                      {formatRoutePointLabel(d)}
                    </span>
                    <span className="text-[10px] text-[#5B6B85] block truncate">
                      {d.city}, {d.province}
                    </span>
                  </div>
                </div>
              ))}

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-between text-[11px]">
                <span className="text-[#5B6B85]">
                  Total Jarak: <b>{totalKm} km</b>
                </span>
                <span className="text-[#013684] font-bold">
                  Est. Durasi: {totalDuration}
                </span>
              </div>
            </div>

            <div className="p-3 bg-white rounded-xl border border-[#E3E8F0] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Muatan:</span>
                <span className="font-bold text-[#013684]">
                  {cargoType === 'orang'
                    ? `👥 ${passengerCount} Penumpang`
                    : `📦 ${weightKg} kg ${itemType}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Rekomendasi Unit:</span>
                <span className="font-semibold text-[#0F1B33]">
                  {recommendedGroup}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5B6B85]">Jadwal:</span>
                <span className="font-medium text-[#0F1B33]">
                  {departureDate} ({departureTime} - {returnTime})
                </span>
              </div>
            </div>

            {isGAorMgmt && chosenVehicle && chosenDriver && (
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-1 text-emerald-950">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[11px] uppercase">
                    Penugasan Terpilih
                  </span>
                  <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-md font-bold">
                    Siap SPJ
                  </span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>
                    {chosenVehicle.nopol} ({chosenVehicle.model})
                  </span>
                  <span>Driver: {chosenDriver.name}</span>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-[#E3E8F0] space-y-2">
              {isGAorMgmt && (
                <button
                  type="button"
                  onClick={() => handleFinalSubmit(true)}
                  className="w-full py-2.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>Pasangkan &amp; Setujui (Terbitkan SPJ)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleFinalSubmit(false)}
                className="w-full py-2.5 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Ajukan Permohonan Order</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onSaveDraft)
                    onSaveDraft({ selectedApplicant, purposeType, destinationPoints });
                }}
                className="w-full py-2 rounded-xl bg-[#F4F6FA] hover:bg-[#E6EEFB] text-[#013684] text-xs font-bold transition-colors border border-[#E3E8F0] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Draft</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
