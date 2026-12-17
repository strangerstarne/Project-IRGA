import {
  OrderItem,
  OrderStatus,
  Vehicle,
  VehicleCategory,
  VehicleGroup,
  Driver,
  VehicleChecksheet,
  DefectTicket,
  AuditLogItem,
} from '../types';
import { INITIAL_VEHICLES, INITIAL_DRIVERS } from './mockData';
import { buildPreTripItems } from './checksheetData';
import {
  hashDate,
  mulberry32,
  randInt,
  randFloat,
  randChoice,
  shuffle,
  getWibParts,
  formatMinutesToHHMM,
  addDaysYYYYMMDD,
} from '../utils/prng';

import {
  PLANT_1_NAME,
  PLANT_2_NAME,
  PLANT_5_NAME,
} from './masterLocations';

export interface LocationNode {
  city: string;
  location: string;
  fullLabel: string;
  address: string;
  lat: number;
  lng: number;
}

export const EAST_JAVA_LOCATIONS: LocationNode[] = [
  {
    city: 'Surabaya',
    location: PLANT_2_NAME,
    fullLabel: PLANT_2_NAME,
    address: 'Jl. Margomulyo Indah, Tandes, Kota Surabaya, Jawa Timur',
    lat: -7.2484,
    lng: 112.6719,
  },
  {
    city: 'Nganjuk',
    location: PLANT_1_NAME,
    fullLabel: PLANT_1_NAME,
    address: 'Kawasan Industri Nganjuk, Kab. Nganjuk, Jawa Timur',
    lat: -7.5994,
    lng: 111.9044,
  },
  {
    city: 'Gresik',
    location: PLANT_5_NAME,
    fullLabel: PLANT_5_NAME,
    address: 'Kawasan Industri Gresik, Kab. Gresik, Jawa Timur',
    lat: -7.1654,
    lng: 112.6512,
  },
  {
    city: 'Sidoarjo',
    location: 'Bandara Internasional Juanda',
    fullLabel: 'Sidoarjo - Bandara Internasional Juanda',
    address: 'Jl. Ir. H. Juanda, Betro, Kec. Sedati, Kab. Sidoarjo',
    lat: -7.3798,
    lng: 112.7868,
  },
  {
    city: 'Surabaya',
    location: 'Pelabuhan Tanjung Perak',
    fullLabel: 'Surabaya - Pelabuhan Tanjung Perak',
    address: 'Jl. Perak Timur, Kec. Pabean Cantian, Kota Surabaya',
    lat: -7.2096,
    lng: 112.7341,
  },
  {
    city: 'Surabaya',
    location: 'Kawasan Industri SIER Rungkut',
    fullLabel: 'Surabaya - Kawasan Industri SIER Rungkut',
    address: 'Jl. Rungkut Industri Raya, Kota Surabaya',
    lat: -7.3264,
    lng: 112.7536,
  },
  {
    city: 'Mojokerto',
    location: 'Kawasan Industri Ngoro (NIP)',
    fullLabel: 'Mojokerto - Kawasan Industri Ngoro (NIP)',
    address: 'Jl. Raya Ngoro, Kec. Ngoro, Kab. Mojokerto',
    lat: -7.5489,
    lng: 112.6214,
  },
  {
    city: 'Pasuruan',
    location: 'Kawasan Industri PIER Rembang',
    fullLabel: 'Pasuruan - Kawasan Industri PIER Rembang',
    address: 'Jl. Kraton Industri Raya, Kec. Rembang, Kab. Pasuruan',
    lat: -7.6145,
    lng: 112.8391,
  },
];

// Realistic East Java city-pair distance (km) & duration (minutes) lookup
const CITY_DISTANCE_KM: Record<string, number> = {
  'Surabaya|Surabaya': 14,
  'Surabaya|Gresik': 24,
  'Surabaya|Sidoarjo': 22,
  'Surabaya|Mojokerto': 48,
  'Surabaya|Pasuruan': 62,
  'Surabaya|Malang': 94,
  'Surabaya|Nganjuk': 118,
  'Surabaya|Kediri': 124,
  'Gresik|Gresik': 12,
  'Gresik|Sidoarjo': 38,
  'Gresik|Mojokerto': 54,
  'Gresik|Pasuruan': 78,
  'Gresik|Malang': 108,
  'Gresik|Nganjuk': 116,
  'Gresik|Kediri': 126,
  'Sidoarjo|Sidoarjo': 15,
  'Sidoarjo|Mojokerto': 38,
  'Sidoarjo|Pasuruan': 44,
  'Sidoarjo|Malang': 74,
  'Sidoarjo|Nganjuk': 112,
  'Sidoarjo|Kediri': 115,
  'Mojokerto|Mojokerto': 14,
  'Mojokerto|Pasuruan': 56,
  'Mojokerto|Malang': 78,
  'Mojokerto|Nganjuk': 74,
  'Mojokerto|Kediri': 78,
  'Pasuruan|Pasuruan': 14,
  'Pasuruan|Malang': 52,
  'Pasuruan|Nganjuk': 138,
  'Pasuruan|Kediri': 134,
  'Malang|Malang': 16,
  'Malang|Nganjuk': 132,
  'Malang|Kediri': 104,
  'Nganjuk|Nganjuk': 15,
  'Nganjuk|Kediri': 36,
  'Kediri|Kediri': 14,
};

export function getRouteMetrics(origin: LocationNode, dest: LocationNode, rng: () => number) {
  const key1 = `${origin.city}|${dest.city}`;
  const key2 = `${dest.city}|${origin.city}`;
  const baseKm = CITY_DISTANCE_KM[key1] ?? CITY_DISTANCE_KM[key2] ?? 45;
  const jitterKm = randInt(rng, -2, 4);
  const distanceKm = Math.max(8, baseKm + jitterKm);
  const durationMinutes = Math.max(25, Math.round((distanceKm / 46) * 60) + randInt(rng, 5, 18));
  return { distanceKm, durationMinutes };
}

const DIVISIONS = [
  'Marketing & Sales',
  'PPIC & Warehouse',
  'Purchasing & Procurement',
  'Project & Engineering',
  'Quality Assurance (QA/QC)',
  'HR & General Affairs',
  'Finance & Accounting',
  'Production Casting',
  'Production Breaklining',
];

const REQUESTERS_BY_DIV: Record<string, { name: string; nik: string; phone: string }[]> = {
  'Marketing & Sales': [
    { name: 'Dimas Pratama, S.T.', nik: 'IPG-3829', phone: '0812-3400-1101' },
    { name: 'Rina Kartika', nik: 'IPG-3104', phone: '0812-3400-1102' },
    { name: 'Fajar Nugroho', nik: 'IPG-3219', phone: '0812-3400-1103' },
  ],
  'PPIC & Warehouse': [
    { name: 'Hendra Wijaya', nik: 'IPG-2810', phone: '0812-3400-1201' },
    { name: 'Wahyu Setiawan', nik: 'IPG-2944', phone: '0812-3400-1202' },
  ],
  'Purchasing & Procurement': [
    { name: 'Siti Aminah', nik: 'IPG-2451', phone: '0812-3400-1301' },
    { name: 'Dewi Lestari', nik: 'IPG-2590', phone: '0812-3400-1302' },
  ],
  'Project & Engineering': [
    { name: 'Dimas Pratama, S.T.', nik: 'IPG-3829', phone: '0812-3400-1401' },
    { name: 'Budi Hartono', nik: 'IPG-2110', phone: '0812-3400-1402' },
    { name: 'Arif Rahman', nik: 'IPG-2295', phone: '0812-3400-1403' },
  ],
  'Quality Assurance (QA/QC)': [
    { name: 'Andi Pratama', nik: 'IPG-3411', phone: '0812-3400-1501' },
    { name: 'Nadia Putri', nik: 'IPG-3519', phone: '0812-3400-1502' },
  ],
  'HR & General Affairs': [
    { name: 'Maya Sari', nik: 'IPG-1904', phone: '0812-3400-1601' },
    { name: 'Taufik Hidayat', nik: 'IPG-1988', phone: '0812-3400-1602' },
  ],
  'Finance & Accounting': [
    { name: 'Lina Marlina', nik: 'IPG-2701', phone: '0812-3400-1701' },
    { name: 'Dian Kusuma', nik: 'IPG-2788', phone: '0812-3400-1702' },
  ],
  'Production Casting': [
    { name: 'Agung Prabowo', nik: 'IPG-1650', phone: '0812-3400-1801' },
    { name: 'Bambang Irawan', nik: 'IPG-1722', phone: '0812-3400-1802' },
  ],
  'Production Breaklining': [
    { name: 'Surya Dharma', nik: 'IPG-1812', phone: '0812-3400-1901' },
    { name: 'Eko Prasetyo', nik: 'IPG-1895', phone: '0812-3400-1902' },
  ],
};

const PASSENGER_PURPOSES = [
  'Kunjungan Audit Vendor & Klien',
  'Koordinasi Teknis Antar Plant',
  'Penjemputan Tamu Direksi / Auditor',
  'Inspeksi Lapangan & Quality Check',
  'Meeting Proyek & Sinkronisasi Produksi',
  'Supervisi K3 & Audit Lingkungan Plant',
];

const CARGO_PURPOSES = [
  'Pengiriman Komponen Casting & Dies',
  'Distribusi Kampas Breaklining & Sparepart',
  'Mobilisasi Material Wearingharness Rubber',
  'Pengambilan Sampel Material & Dokumen',
  'Transfer Palet Produk Jadi Antar Gudang',
  'Pengiriman Alat Ukur Kalibrasi & Jig',
];

const CARGO_DESCRIPTIONS = [
  'Box Komponen Casting & Jig',
  'Palet Breaklining Heavy Duty',
  'Karton Wiring Harness Rubber',
  'Sparepart Mesin & Oli Industri',
  'Dokumen Kontrak & Sampel Lab QA',
  'Cetakan Molding & Tooling Kit',
];

const UNEXPECTED_REASONS = [
  {
    type: 'JALUR_DARURAT' as const,
    impact: 'MERAH' as const,
    reason: 'Pengiriman darurat sparepart pengganti line produksi yang berhenti mendadak',
    contactedBy: null,
  },
  {
    type: 'DIHUBUNGI_PIHAK_LAIN' as const,
    impact: 'KUNING' as const,
    reason: 'Instruksi mendadak penjemputan auditor eksternal di Bandara Juanda',
    contactedBy: 'GM Manufacturing (Bp. Haryanto)',
  },
  {
    type: 'TAMBAHAN_TUGAS' as const,
    impact: 'HIJAU' as const,
    reason: 'Titipan dokumen & sampel inspeksi searah rute perjalanan',
    contactedBy: 'Kepala Gudang PPIC',
  },
  {
    type: 'PERUBAHAN_RUTE' as const,
    impact: 'KUNING' as const,
    reason: 'Singgah tambahan ke Plant Casting Gresik untuk drop komponen urgent',
    contactedBy: 'Supervisor Engineering',
  },
];

// Day of week multiplier: Minggu=0.1, Senin=1.2, Selasa=1.0, Rabu=1.0, Kamis=1.0, Jumat=0.9, Sabtu=0.4
const DAY_MULTIPLIERS = [0.1, 1.2, 1.0, 1.0, 1.0, 0.9, 0.4];

export interface SimulatedOrderMeta {
  order: OrderItem;
  createdAtMinutes: number;
  depMinutes: number;
  arrMinutes: number;
  returnBufferEndMinutes: number;
  isHMinus1: boolean;
  isUnexpected: boolean;
  unexpectedImpact?: 'HIJAU' | 'KUNING' | 'MERAH';
  unexpectedType?: 'JALUR_DARURAT' | 'DIHUBUNGI_PIHAK_LAIN' | 'TAMBAHAN_TUGAS' | 'PERUBAHAN_RUTE';
  unexpectedReason?: string;
  contactedBy?: string | null;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  distanceKm: number;
  durationMinutes: number;
  waitingDepartureFlag?: boolean;
}

export interface LiveActivityItem {
  id: string;
  time: string;
  minutes: number;
  text: string;
  category: 'order' | 'trip' | 'checksheet' | 'defect' | 'completed';
  badgeColor: string;
}

export interface DailySimulationResult {
  dateStr: string;
  allGeneratedMeta: SimulatedOrderMeta[];
  orderMetas: SimulatedOrderMeta[];
  visibleOrders: OrderItem[];
  orders: OrderItem[];
  checksheets: VehicleChecksheet[];
  vehicles: Vehicle[];
  drivers: Driver[];
  defectTickets: DefectTicket[];
  defects: DefectTicket[];
  auditLogs: AuditLogItem[];
  recentActivities: LiveActivityItem[];
  summaryStats: {
    totalGeneratedToday: number;
    unexpectedCount: number;
    unexpectedRed: number;
    unexpectedYellow: number;
    unexpectedGreen: number;
    waitingDepartureCount: number;
    activeTripsCount: number;
    completedTripsCount: number;
    pendingApprovalCount: number;
  };
  unexpectedSummary: {
    totalGeneratedToday: number;
    unexpectedCount: number;
    unexpectedRed: number;
    unexpectedYellow: number;
    unexpectedGreen: number;
    waitingDepartureCount: number;
    activeTripsCount: number;
    completedTripsCount: number;
    pendingApprovalCount: number;
  };
}

/**
 * Core deterministic generator for a single date (YYYY-MM-DD), evaluated at current `now` time.
 * Never uses Math.random() or Date.now() internally.
 */
export function generateDailySimulation(
  dateStr: string,
  now: Date,
  operationalStartHour = 7,
  operationalEndHour = 17
): DailySimulationResult {
  const seed = hashDate(`IMOVE-SIM-V2-${dateStr}`);
  const rng = mulberry32(seed);

  const [yearNum, monthNum, dayNum] = dateStr.split('-').map(Number);
  const dateUtcNoon = new Date(Date.UTC(yearNum, monthNum - 1, dayNum, 5, 0, 0));
  const dayWib = getWibParts(dateUtcNoon);
  const nowWib = getWibParts(now);

  let currentMinutesWib = nowWib.hour * 60 + nowWib.minute + nowWib.second / 60;
  if (nowWib.dateStr > dateStr) {
    currentMinutesWib = 23 * 60 + 59;
  } else if (nowWib.dateStr < dateStr) {
    currentMinutesWib = 0;
  }

  const multiplier = DAY_MULTIPLIERS[dayWib.dayOfWeekIndex] ?? 1.0;
  const baseOrderCount = randInt(rng, 18, 26);
  const targetOrderCount = Math.max(3, Math.round(baseOrderCount * multiplier));

  const yyStr = String(yearNum).slice(-2);
  const mmStr = String(monthNum).padStart(2, '0');
  const ddStr = String(dayNum).padStart(2, '0');

  // Pick 1 vehicle for scheduled maintenance ('perawatan') and 1 vehicle blocked ('diblokir')
  const availableVehiclePool = [...INITIAL_VEHICLES];
  const maintIdx = randInt(rng, 4, availableVehiclePool.length - 1);
  const maintVehicleId = availableVehiclePool[maintIdx].id;
  let blockedIdx = randInt(rng, 5, availableVehiclePool.length - 1);
  if (blockedIdx === maintIdx) blockedIdx = (blockedIdx + 1) % availableVehiclePool.length;
  const blockedVehicleId = availableVehiclePool[blockedIdx].id;

  // Track schedule availability for conflict-free assignment (including 20m return buffer)
  const vehicleBusyIntervals: Record<string, Array<{ start: number; end: number; orderId: string }>> = {};
  const driverBusyIntervals: Record<string, Array<{ start: number; end: number; orderId: string }>> = {};

  INITIAL_VEHICLES.forEach((v) => {
    vehicleBusyIntervals[v.id] = [];
  });
  INITIAL_DRIVERS.forEach((d) => {
    driverBusyIntervals[d.id] = [];
  });

  const opStartMin = operationalStartHour * 60; // 420 (07:00)
  const opEndMin = operationalEndHour * 60; // 1020 (17:00)

  const allGeneratedMeta: SimulatedOrderMeta[] = [];

  for (let i = 0; i < targetOrderCount; i++) {
    const seqNum = i + 1;
    const orderCode = `ORD-${yyStr}${mmStr}-${ddStr}${String(seqNum).padStart(2, '0')}`;

    const isPassenger = rng() < 0.6; // 60% orang, 40% barang
    const cargoType: 'orang' | 'barang' = isPassenger ? 'orang' : 'barang';
    const division = i === 0 || i === 3 ? 'Project & Engineering' : randChoice(rng, DIVISIONS);
    const requesterList = REQUESTERS_BY_DIV[division] || REQUESTERS_BY_DIV['Project & Engineering'];
    // Ensure Dimas Pratama (IPG-3829) gets orders so Pemesan role always sees orders in "Order Saya"
    const requester =
      i === 0 || i === 3
        ? requesterList[0]
        : randChoice(rng, requesterList);

    const originNode =
      rng() < 0.55
        ? EAST_JAVA_LOCATIONS[0] // Surabaya - Headquarter
        : randChoice(rng, EAST_JAVA_LOCATIONS.slice(0, 5));
    let destNode = randChoice(rng, EAST_JAVA_LOCATIONS);
    if (destNode.fullLabel === originNode.fullLabel) {
      destNode =
        EAST_JAVA_LOCATIONS[
          (EAST_JAVA_LOCATIONS.indexOf(originNode) + randInt(rng, 1, EAST_JAVA_LOCATIONS.length - 1)) %
            EAST_JAVA_LOCATIONS.length
        ];
    }

    const { distanceKm, durationMinutes } = getRouteMetrics(originNode, destNode, rng);

    let depMinutes: number;
    if (i === 0) {
      depMinutes = opStartMin + 30; // 07:30
    } else if (i === 1) {
      depMinutes = opStartMin + 60; // 08:00
    } else if (i === 2) {
      depMinutes = opStartMin + 105; // 08:45
    } else {
      const slotSpan = Math.max(120, opEndMin - 45 - (opStartMin + 15));
      const rawDep =
        opStartMin +
        15 +
        Math.floor(((i - 2) / Math.max(1, targetOrderCount - 2)) * slotSpan) +
        randInt(rng, -15, 20);
      depMinutes = Math.max(opStartMin + 15, Math.min(opEndMin - 30, Math.round(rawDep / 5) * 5));
    }

    const arrMinutes = Math.min(opEndMin + 90, depMinutes + durationMinutes);
    const returnBufferEndMinutes = arrMinutes + 20; // 20-minute buffer "Kembali ke Lokasi Basis"

    const isHMinus1 = depMinutes < opStartMin + 90 || rng() < 0.28;
    const isUnexpected = !isHMinus1 && rng() < 0.14;
    const unexpectedInfo = isUnexpected ? randChoice(rng, UNEXPECTED_REASONS) : null;

    const leadMinutes = isUnexpected ? randInt(rng, 15, 35) : randInt(rng, 45, 130);
    const createdAtMinutes = isHMinus1
      ? -randInt(rng, 120, 480)
      : Math.max(opStartMin - 30, depMinutes - leadMinutes);

    const passengerCount = isPassenger ? randInt(rng, 2, 7) : randInt(rng, 1, 2);
    const loadWeightKg = !isPassenger ? randInt(rng, 150, 1400) : 0;
    const cargoDesc = !isPassenger ? randChoice(rng, CARGO_DESCRIPTIONS) : '';

    const cargoDetail = isPassenger
      ? `${passengerCount} Penumpang`
      : `${loadWeightKg} kg — ${cargoDesc}`;

    const vehicleCategoryRequested: VehicleCategory = isPassenger
      ? passengerCount > 6
        ? 'Minibus / HiAce'
        : 'MPV Operasional'
      : loadWeightKg > 800
      ? 'Pick Up / Utility'
      : 'Blind Van Logistik';

    // Select compatible non-conflicting vehicle & driver
    const candidateVehicles = shuffle(
      rng,
      INITIAL_VEHICLES.filter((v) => {
        if (v.id === maintVehicleId || v.id === blockedVehicleId || v.status === 'nonaktif')
          return false;
        if (cargoType === 'barang') {
          return (
            v.category === 'Blind Van Logistik' ||
            v.category === 'Pick Up / Utility' ||
            v.category === 'MPV Operasional'
          );
        }
        return v.capacity >= passengerCount && v.category !== 'Pick Up / Utility';
      })
    );

    let assignedVehicle: Vehicle | undefined;
    for (const v of candidateVehicles) {
      const intervals = vehicleBusyIntervals[v.id] || [];
      const hasConflict = intervals.some(
        (iv) => !(returnBufferEndMinutes <= iv.start || depMinutes >= iv.end)
      );
      if (!hasConflict) {
        assignedVehicle = v;
        break;
      }
    }

    const candidateDrivers = shuffle(
      rng,
      INITIAL_DRIVERS.filter(
        (d) => d.status !== 'cuti' && d.status !== 'sakit' && d.status !== 'libur'
      )
    );

    let assignedDriver: Driver | undefined;
    // Ensure drv-1 (Agus Setiawan) gets trips so Driver role demo is always populated
    if (i === 1 || i === 4 || i === 7) {
      const agus = INITIAL_DRIVERS.find((d) => d.id === 'drv-1');
      if (agus) {
        const intervals = driverBusyIntervals[agus.id] || [];
        const hasConflict = intervals.some(
          (iv) => !(returnBufferEndMinutes <= iv.start || depMinutes >= iv.end)
        );
        if (!hasConflict) assignedDriver = agus;
      }
    }

    if (!assignedDriver) {
      for (const d of candidateDrivers) {
        const intervals = driverBusyIntervals[d.id] || [];
        const hasConflict = intervals.some(
          (iv) => !(returnBufferEndMinutes <= iv.start || depMinutes >= iv.end)
        );
        if (!hasConflict) {
          assignedDriver = d;
          break;
        }
      }
    }

    if (assignedVehicle) {
      vehicleBusyIntervals[assignedVehicle.id].push({
        start: depMinutes,
        end: returnBufferEndMinutes,
        orderId: orderCode,
      });
    }
    if (assignedDriver) {
      driverBusyIntervals[assignedDriver.id].push({
        start: depMinutes,
        end: returnBufferEndMinutes,
        orderId: orderCode,
      });
    }

    // Evaluate dynamic status based on `currentMinutesWib`
    let dynamicStatus: OrderStatus = 'dijadwalkan';
    let waitingDepartureFlag = false;

    const ageMinutes = currentMinutesWib - createdAtMinutes;
    if (!isHMinus1 && ageMinutes < 10 && currentMinutesWib < depMinutes - 15) {
      dynamicStatus = ageMinutes < 4 ? 'diajukan' : 'direview';
    } else if (!isHMinus1 && ageMinutes < 24 && currentMinutesWib < depMinutes - 10) {
      dynamicStatus = distanceKm > 60 || isUnexpected ? 'menunggu_approval_2' : 'menunggu_approval_1';
    } else if (!assignedVehicle || !assignedDriver) {
      dynamicStatus = 'siap_penugasan';
    } else if (currentMinutesWib < depMinutes) {
      dynamicStatus = 'dijadwalkan';
      if (depMinutes - currentMinutesWib <= 30) {
        waitingDepartureFlag = true;
      }
    } else if (currentMinutesWib >= depMinutes && currentMinutesWib < arrMinutes) {
      dynamicStatus = 'dalam_perjalanan';
    } else {
      dynamicStatus = 'selesai';
    }

    const basePurpose = isPassenger
      ? randChoice(rng, PASSENGER_PURPOSES)
      : randChoice(rng, CARGO_PURPOSES);

    const purposeText = isUnexpected
      ? `[TUGAS MENDADAK - ${unexpectedInfo?.impact}] ${unexpectedInfo?.reason}`
      : waitingDepartureFlag
      ? `${basePurpose} (Menunggu berangkat)`
      : basePurpose;

    const depTimeStr = formatMinutesToHHMM(depMinutes);
    const arrTimeStr = formatMinutesToHHMM(arrMinutes);
    const createdTimeStr = isHMinus1
      ? `${addDaysYYYYMMDD(dateStr, -1)} ${formatMinutesToHHMM(14 * 60 + randInt(rng, 0, 150))}`
      : `${dateStr} ${formatMinutesToHHMM(createdAtMinutes)}`;

    const showAssignment =
      dynamicStatus === 'dijadwalkan' ||
      dynamicStatus === 'dalam_perjalanan' ||
      dynamicStatus === 'selesai';

    const durH = Math.floor(durationMinutes / 60);
    const durM = durationMinutes % 60;
    const estDurationStr = durH > 0 ? `${durH} jam ${durM} mnt` : `${durM} mnt`;

    const orderItem: OrderItem = {
      id: orderCode,
      orderNumber: orderCode,
      applicantName: requester.name,
      applicantNik: requester.nik,
      applicantPhone: requester.phone,
      department: division,
      cargoType,
      cargoDetail,
      passengerCount,
      passengerNames: isPassenger ? [requester.name, 'Tim Operasional IPG'] : [requester.name],
      vehicleCategoryRequested,
      recommendedCategory: assignedVehicle?.category || vehicleCategoryRequested,
      origin: originNode.fullLabel,
      destination: destNode.fullLabel,
      destinationAddress: destNode.address,
      departureTime: `${dateStr} ${depTimeStr}`,
      returnTime: `${dateStr} ${arrTimeStr}`,
      estimatedKm: distanceKm,
      estimatedDuration: estDurationStr,
      purpose: purposeText,
      isUrgent: isUnexpected || distanceKm >= 85,
      status: dynamicStatus,
      createdAt: createdTimeStr,
      costCenter: `CC-${division.slice(0, 3).toUpperCase()}-2026`,
      slaRemainingMinutes:
        dynamicStatus === 'dalam_perjalanan' || dynamicStatus === 'selesai'
          ? 60
          : Math.max(8, Math.round(depMinutes - currentMinutesWib)),
      slaStatus:
        depMinutes - currentMinutesWib < 20 && dynamicStatus !== 'selesai'
          ? 'mendekati'
          : 'aman',
      systemRecommendations:
        assignedVehicle && assignedDriver
          ? [
              {
                vehicleId: assignedVehicle.id,
                nopol: assignedVehicle.nopol,
                model: assignedVehicle.model,
                driverId: assignedDriver.id,
                driverName: assignedDriver.name,
                scorePercent: randInt(rng, 91, 99),
                reason: `Kapasitas sesuai (${assignedVehicle.capacity} kursi), berlokasi di ${assignedVehicle.poolLocation}, bebas bentrok jadwal (+20m buffer).`,
              },
            ]
          : undefined,
      assignedVehicleId: showAssignment ? assignedVehicle?.id : undefined,
      assignedVehicleNopol: showAssignment ? assignedVehicle?.nopol : undefined,
      assignedVehicleModel: showAssignment ? assignedVehicle?.model : undefined,
      assignedDriverId: showAssignment ? assignedDriver?.id : undefined,
      assignedDriverName: showAssignment ? assignedDriver?.name : undefined,
      approval1By:
        dynamicStatus !== 'diajukan' &&
        dynamicStatus !== 'direview' &&
        dynamicStatus !== 'menunggu_approval_1'
          ? 'Rudi Hermawan (Staf GA)'
          : undefined,
      approval1At:
        dynamicStatus !== 'diajukan' &&
        dynamicStatus !== 'direview' &&
        dynamicStatus !== 'menunggu_approval_1'
          ? `${dateStr} ${formatMinutesToHHMM(Math.max(opStartMin - 15, createdAtMinutes + 6))}`
          : undefined,
      approval2By:
        dynamicStatus === 'dijadwalkan' ||
        dynamicStatus === 'dalam_perjalanan' ||
        dynamicStatus === 'selesai'
          ? 'Hendra Wijaya, S.T., M.M.'
          : undefined,
      approval2At:
        dynamicStatus === 'dijadwalkan' ||
        dynamicStatus === 'dalam_perjalanan' ||
        dynamicStatus === 'selesai'
          ? `${dateStr} ${formatMinutesToHHMM(Math.max(opStartMin - 5, createdAtMinutes + 14))}`
          : undefined,
      notes: isUnexpected
        ? `Dampak: ${unexpectedInfo?.impact} · ${
            unexpectedInfo?.contactedBy
              ? `Dihubungi Pihak Lain: ${unexpectedInfo.contactedBy}`
              : 'Jalur Darurat Operasional'
          } · Buffer Kembali ke Lokasi Basis pkl ${formatMinutesToHHMM(returnBufferEndMinutes)} WIB`
        : `Estimasi jarak ${distanceKm} km (${estDurationStr}) · Kembali ke Lokasi Basis pkl ${formatMinutesToHHMM(
            returnBufferEndMinutes
          )} WIB`,
      isNew: !isHMinus1 && currentMinutesWib - createdAtMinutes <= 15,
    };

    allGeneratedMeta.push({
      order: orderItem,
      createdAtMinutes,
      depMinutes,
      arrMinutes,
      returnBufferEndMinutes,
      isHMinus1,
      isUnexpected,
      unexpectedImpact: unexpectedInfo?.impact,
      unexpectedType: unexpectedInfo?.type,
      unexpectedReason: unexpectedInfo?.reason,
      contactedBy: unexpectedInfo?.contactedBy,
      originLat: originNode.lat,
      originLng: originNode.lng,
      destLat: destNode.lat,
      destLng: destNode.lng,
      distanceKm,
      durationMinutes,
      waitingDepartureFlag,
    });
  }

  // Filter visible orders: only those where H-1 or createdAtMinutes <= currentMinutesWib
  const visibleMeta = allGeneratedMeta.filter(
    (m) => m.isHMinus1 || m.createdAtMinutes <= currentMinutesWib
  );

  const pinnedUnexpectedParentOrders: OrderItem[] = [
    {
      id: 'ord-ut-0051',
      orderNumber: 'ORD-2610-0051',
      applicantName: 'Dimas Wicaksono, S.T.',
      applicantNik: 'IPG-3829',
      applicantPhone: '0812-3400-1101',
      department: 'Quality Assurance (QA/QC)',
      cargoType: 'orang',
      cargoDetail: '2 Penumpang (Tim Audit QA/QC)',
      passengerCount: 2,
      passengerNames: ['Dimas Wicaksono, S.T.', 'Rizal Fahmi'],
      vehicleCategoryRequested: 'MPV Operasional',
      recommendedCategory: 'Mobil Operasional Umum',
      origin: 'Surabaya - Headquarter',
      destination: 'Gresik - Plant Casting',
      destinationAddress: 'Kawasan Industri Gresik, Kab. Gresik, Jawa Timur',
      departureTime: `${dateStr} 09:30`,
      returnTime: `${dateStr} 14:30`,
      estimatedKm: 24,
      estimatedDuration: '45 mnt',
      purpose: 'Inspeksi kualitas blok mesin & uji kekerasan casting di Plant 5 Gresik (Sudah tiba di Gresik)',
      isUrgent: false,
      status: 'dalam_perjalanan',
      createdAt: `${dateStr} 07:45`,
      costCenter: 'CC-4105-QA',
      assignedVehicleId: 'veh-1',
      assignedVehicleNopol: 'L 1394 IJ',
      assignedVehicleModel: 'Toyota Innova 2.0 G',
      assignedDriverId: 'drv-1',
      assignedDriverName: 'Agus Setiawan',
      approval1By: 'Eko Prasetyo, A.Md.',
      approval1At: `${dateStr} 08:00`,
      approval2By: 'Eko Prasetyo, A.Md.',
      approval2At: `${dateStr} 08:05`,
    },
    {
      id: 'ord-ut-0044',
      orderNumber: 'ORD-2610-0044',
      applicantName: 'Bagus Pratama',
      applicantNik: 'IPG-2810',
      applicantPhone: '0812-3400-1201',
      department: 'Logistik & Gudang',
      cargoType: 'barang',
      cargoDetail: '2.400 kg Komponen Brake Lining & Palet Baja',
      passengerCount: 2,
      passengerNames: ['Bagus Pratama'],
      vehicleCategoryRequested: 'Pick Up / Utility',
      recommendedCategory: 'Truk',
      origin: 'Surabaya - Plant Breaklining',
      destination: 'Gresik - Plant Casting',
      destinationAddress: 'Kawasan Industri Gresik, Kab. Gresik, Jawa Timur',
      departureTime: `${dateStr} 11:00`,
      returnTime: `${dateStr} 15:10`,
      estimatedKm: 26,
      estimatedDuration: '55 mnt',
      purpose: 'Pengiriman 2.400 kg komponen kampas rem & palet ke Plant Casting Gresik',
      isUrgent: false,
      status: 'dalam_perjalanan',
      createdAt: `${dateStr} 08:30`,
      costCenter: 'CC-4201-LOG',
      assignedVehicleId: 'veh-9',
      assignedVehicleNopol: 'L 8391 AK',
      assignedVehicleModel: 'Colt DS FE71 Box Logistik',
      assignedDriverId: 'drv-4',
      assignedDriverName: 'Hendra Saputra',
      approval1By: 'Eko Prasetyo, A.Md.',
      approval1At: `${dateStr} 08:45`,
      approval2By: 'Eko Prasetyo, A.Md.',
      approval2At: `${dateStr} 08:50`,
    },
    {
      id: 'ord-ut-0046',
      orderNumber: 'ORD-2610-0046',
      applicantName: 'Ir. Hendro Wibowo, M.M.',
      applicantNik: 'IPG-1002',
      applicantPhone: '0811-3100-001',
      department: 'Direksi & Tamu VIP',
      cargoType: 'orang',
      cargoDetail: '2 Penumpang VIP',
      passengerCount: 2,
      passengerNames: ['Delegasi Prinsipal OEM'],
      vehicleCategoryRequested: 'Sedan Direksi',
      recommendedCategory: 'Mobil Operasional Tamu',
      origin: 'Surabaya - Headquarter',
      destination: 'Surabaya - Kawasan Industri SIER Rungkut',
      destinationAddress: 'Jl. Rungkut Industri Raya, Kota Surabaya',
      departureTime: `${dateStr} 10:30`,
      returnTime: `${dateStr} 14:15`,
      estimatedKm: 18,
      estimatedDuration: '35 mnt',
      purpose: 'Kunjungan eksekutif & audit vendor prinsipal di Kawasan SIER Rungkut',
      isUrgent: true,
      status: 'dalam_perjalanan',
      createdAt: `${dateStr} 08:15`,
      costCenter: 'CC-1000-VIP',
      assignedVehicleId: 'veh-3',
      assignedVehicleNopol: 'L 1902 UUI',
      assignedVehicleModel: 'Jaecoo J5 EV Executive',
      assignedDriverId: 'drv-2',
      assignedDriverName: 'Bambang Wahyudi',
      approval1By: 'Eko Prasetyo, A.Md.',
      approval1At: `${dateStr} 08:20`,
      approval2By: 'Ir. Hendro Wibowo, M.M.',
      approval2At: `${dateStr} 08:25`,
    },
  ];

  const visibleOrders = [
    ...pinnedUnexpectedParentOrders,
    ...visibleMeta
      .slice()
      .sort((a, b) => b.depMinutes - a.depMinutes)
      .map((m) => m.order),
  ];

  // Generate Checksheets synchronized with visible assigned trips
  const checksheets: VehicleChecksheet[] = [];
  const defectTickets: DefectTicket[] = [];
  let cksSeq = 1;

  // 1. Critical NG checksheet on the blocked vehicle at 06:55 WIB
  const blockedVeh =
    INITIAL_VEHICLES.find((v) => v.id === blockedVehicleId) || INITIAL_VEHICLES[5];
  const blockedDrv = INITIAL_DRIVERS[4] || INITIAL_DRIVERS[0];
  if (currentMinutesWib >= 6 * 60 + 55) {
    const ngCksCode = `CHK-${yyStr}${mmStr}-${ddStr}${String(cksSeq++).padStart(2, '0')}`;
    const tktNum = `DEF/${yearNum}/${mmStr}/${ddStr}01`;
    const ngItems = buildPreTripItems(
      {
        minyak_rem: {
          status: 'NG',
          note: 'Level minyak rem di bawah garis batas minimum & pedal rem terasa dalam',
        },
        tekanan_ban: {
          status: 'Perlu perhatian',
          note: 'Tekanan ban belakang kiri 27 psi (perlu tambah angin)',
        },
      },
      blockedVeh.isEV
    );

    checksheets.push({
      id: ngCksCode,
      code: ngCksCode,
      tripCode: `ORD-${yyStr}${mmStr}-${ddStr}00`,
      type: 'Pre-Trip',
      vehicleId: blockedVeh.id,
      vehicleName: `${blockedVeh.brand} ${blockedVeh.model}`,
      vehicleNopol: blockedVeh.nopol,
      vehicleGroup: (blockedVeh.group || 'Mobil Operasional Umum') as VehicleGroup,
      isEV: blockedVeh.isEV,
      driverId: blockedDrv.id,
      driverName: blockedDrv.name,
      date: dateStr,
      submitTime: '06:55',
      kmValue: blockedVeh.odometerKm,
      startKm: blockedVeh.odometerKm,
      fuelPercent: blockedVeh.fuelPercent,
      okCount: 25,
      attentionCount: 1,
      ngCount: 1,
      unhandledNgCount: 1,
      status: 'Lengkap',
      hasCriticalNg: true,
      criticalNgSummary:
        'Minyak rem di bawah garis MIN & tekanan pedal rem dalam (Blokir Otomatis)',
      preTripItems: ngItems,
      defectTicketNumber: tktNum,
    });

    defectTickets.push({
      id: `def-${ngCksCode}`,
      ticketNumber: tktNum,
      vehicleId: blockedVeh.id,
      nopol: blockedVeh.nopol,
      vehicleModel: `${blockedVeh.brand} ${blockedVeh.model}`,
      reportedBy: blockedDrv.name,
      reporterRole: 'Driver',
      title: 'Temuan Kritis Pre-Trip: Minyak Rem & Tekanan Pedal Rem',
      description: `Temuan Pre-Trip (${ngCksCode}): Level minyak rem di bawah batas MIN pada unit ${blockedVeh.nopol}. Unit otomatis diblokir sistem.`,
      priority: 'kritis',
      status: 'terbuka',
      reportedAt: `${dateStr} 06:55`,
      category: 'Rem & Ban',
      slaTargetMinutes: 60,
      slaRemainingMinutes: 35,
      estimatedCost: 950000,
      sourceChecksheetId: ngCksCode,
    });
  }

  // 2. Generate Pre-Trip and Post-Trip checksheets for assigned trips
  for (const meta of visibleMeta) {
    const { order, depMinutes, arrMinutes, distanceKm } = meta;
    if (!order.assignedVehicleId || !order.assignedDriverId) continue;

    const veh = INITIAL_VEHICLES.find((v) => v.id === order.assignedVehicleId);
    const drv = INITIAL_DRIVERS.find((d) => d.id === order.assignedDriverId);
    if (!veh || !drv) continue;

    const vehGroup = (veh.group || 'Mobil Operasional Umum') as VehicleGroup;

    // Pre-Trip window starts 35 minutes before departure
    if (currentMinutesWib >= depMinutes - 35) {
      const preCode = `CHK-${yyStr}${mmStr}-${ddStr}${String(cksSeq++).padStart(2, '0')}`;
      const isAgusDriver = drv.id === 'drv-1';
      const roll = rng();

      const shouldBeUnfilled =
        (isAgusDriver && order.status === 'dijadwalkan') ||
        (order.status === 'dijadwalkan' && currentMinutesWib < depMinutes - 5 && roll < 0.35);

      if (shouldBeUnfilled) {
        checksheets.push({
          id: preCode,
          code: preCode,
          tripCode: order.orderNumber,
          orderId: order.id,
          type: 'Pre-Trip',
          vehicleId: veh.id,
          vehicleName: `${veh.brand} ${veh.model}`,
          vehicleNopol: veh.nopol,
          vehicleGroup: vehGroup,
          isEV: veh.isEV,
          driverId: drv.id,
          driverName: drv.name,
          date: dateStr,
          submitTime: '-',
          kmValue: veh.odometerKm,
          startKm: veh.odometerKm,
          estimatedKm: distanceKm,
          fuelPercent: veh.fuelPercent,
          okCount: 0,
          attentionCount: 0,
          ngCount: 0,
          unhandledNgCount: 0,
          status: 'Belum diisi',
          hasCriticalNg: false,
          preTripItems: buildPreTripItems({}, veh.isEV),
        });
      } else {
        const isAttention = roll < 0.09; // ~8-9% Perlu perhatian
        const isLate = roll > 0.86;
        const submitMin = isLate
          ? depMinutes - randInt(rng, 1, 4)
          : depMinutes - randInt(rng, 12, 28);

        checksheets.push({
          id: preCode,
          code: preCode,
          tripCode: order.orderNumber,
          orderId: order.id,
          type: 'Pre-Trip',
          vehicleId: veh.id,
          vehicleName: `${veh.brand} ${veh.model}`,
          vehicleNopol: veh.nopol,
          vehicleGroup: vehGroup,
          isEV: veh.isEV,
          driverId: drv.id,
          driverName: drv.name,
          date: dateStr,
          submitTime: formatMinutesToHHMM(submitMin),
          kmValue: veh.odometerKm,
          startKm: veh.odometerKm,
          estimatedKm: distanceKm,
          fuelPercent: veh.fuelPercent,
          okCount: isAttention ? 26 : 27,
          attentionCount: isAttention ? 1 : 0,
          ngCount: 0,
          unhandledNgCount: 0,
          status: isLate ? 'Terlambat' : 'Lengkap',
          hasCriticalNg: false,
          preTripItems: isAttention
            ? buildPreTripItems(
                {
                  wiper: {
                    status: 'Perlu perhatian',
                    note: 'Sapuan karet wiper depan mulai kurang bersih saat gerimis',
                  },
                },
                veh.isEV
              )
            : buildPreTripItems({}, veh.isEV),
        });
      }
    }

    // Post-Trip checksheet after arrival (`order.status === 'selesai'`)
    if (order.status === 'selesai') {
      const postCode = `CHK-${yyStr}${mmStr}-${ddStr}${String(cksSeq++).padStart(2, '0')}`;
      const isAgusUnfilledPost = drv.id === 'drv-1' && currentMinutesWib - arrMinutes < 90;
      const postSubmitMin = arrMinutes + randInt(rng, 5, 18);
      const startKm = veh.odometerKm;
      const endKm = startKm + distanceKm;
      const endFuel = Math.max(25, veh.fuelPercent - Math.round(distanceKm * 0.25));

      checksheets.push({
        id: postCode,
        code: postCode,
        tripCode: order.orderNumber,
        orderId: order.id,
        type: 'Post-Trip',
        vehicleId: veh.id,
        vehicleName: `${veh.brand} ${veh.model}`,
        vehicleNopol: veh.nopol,
        vehicleGroup: vehGroup,
        isEV: veh.isEV,
        driverId: drv.id,
        driverName: drv.name,
        date: dateStr,
        submitTime: isAgusUnfilledPost ? '-' : formatMinutesToHHMM(postSubmitMin),
        kmValue: endKm,
        startKm,
        endKm,
        estimatedKm: distanceKm,
        fuelPercent: endFuel,
        okCount: isAgusUnfilledPost ? 0 : 27,
        attentionCount: 0,
        ngCount: 0,
        unhandledNgCount: 0,
        status: isAgusUnfilledPost ? 'Belum diisi' : 'Lengkap',
        hasCriticalNg: false,
        postTripDetail: {
          startKm,
          endKm,
          estimatedKm: distanceKm,
          odometerPhotoUrl:
            'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80',
          endFuelPercent: endFuel,
          parkingLocation: veh.poolLocation,
          cleanlinessStatus: 'OK',
          cleanlinessNote: 'Kabin dan eksterior bersih setelah perjalanan.',
          newFindingsStatus: 'OK',
          newFindingsNote: 'Tidak ada goresan atau bunyi abnormal selama perjalanan.',
          completenessStatus: 'OK',
          completenessNote: 'STNK, kartu e-Toll, dan perlengkapan lengkap.',
          leftBehindItems: 'Tidak ada barang tertinggal',
          hasLeftBehindItems: false,
          keyHandoverConfirmed: !isAgusUnfilledPost,
          keyHandoverReceiver: 'Petugas Pos GA Shift 1',
          keyHandoverTime: isAgusUnfilledPost ? '-' : formatMinutesToHHMM(postSubmitMin),
        },
      });
    }
  }

  // Guarantee that drv-1 (Agus Setiawan) ALWAYS has at least 1 'Belum diisi' Pre-Trip and 1 'Belum diisi' Post-Trip checksheet today so Driver role menu is always demonstrable!
  const hasAgusPendingPre = checksheets.some(
    (c) => c.driverId === 'drv-1' && c.status === 'Belum diisi' && c.type === 'Pre-Trip'
  );
  if (!hasAgusPendingPre) {
    const agusVeh = INITIAL_VEHICLES[0];
    const agusDrv = INITIAL_DRIVERS[0];
    const targetOrd =
      visibleOrders.find((o) => o.assignedDriverId === 'drv-1') || visibleOrders[0];
    checksheets.unshift({
      id: `CHK-${yyStr}${mmStr}-${ddStr}98`,
      code: `CHK-${yyStr}${mmStr}-${ddStr}98`,
      tripCode: targetOrd?.orderNumber || `ORD-${yyStr}${mmStr}-${ddStr}02`,
      orderId: targetOrd?.id,
      type: 'Pre-Trip',
      vehicleId: agusVeh.id,
      vehicleName: `${agusVeh.brand} ${agusVeh.model}`,
      vehicleNopol: agusVeh.nopol,
      vehicleGroup: (agusVeh.group || 'Mobil Operasional Umum') as VehicleGroup,
      isEV: agusVeh.isEV,
      driverId: 'drv-1',
      driverName: agusDrv.name,
      date: dateStr,
      submitTime: '-',
      kmValue: agusVeh.odometerKm,
      startKm: agusVeh.odometerKm,
      estimatedKm: targetOrd?.estimatedKm || 38,
      fuelPercent: agusVeh.fuelPercent,
      okCount: 0,
      attentionCount: 0,
      ngCount: 0,
      unhandledNgCount: 0,
      status: 'Belum diisi',
      hasCriticalNg: false,
      preTripItems: buildPreTripItems({}, agusVeh.isEV),
    });
  }

  // Update Vehicles state & live interpolated coordinates based on `currentMinutesWib`
  const vehicles: Vehicle[] = INITIAL_VEHICLES.map((v) => {
    if (v.id === maintVehicleId) {
      return {
        ...v,
        status: 'perawatan',
        speedKmH: 0,
      };
    }
    if (v.id === blockedVehicleId) {
      return {
        ...v,
        status: 'diblokir',
        speedKmH: 0,
        blockedReason: 'Temuan Kritis Pre-Trip: Minyak rem di bawah garis MIN & pedal rem dalam',
        blockedChecksheetId: `CHK-${yyStr}${mmStr}-${ddStr}01`,
      };
    }

    const activeMeta = visibleMeta.find(
      (m) =>
        m.order.assignedVehicleId === v.id && m.order.status === 'dalam_perjalanan'
    );

    if (activeMeta) {
      const progress = Math.max(
        0.05,
        Math.min(
          0.95,
          (currentMinutesWib - activeMeta.depMinutes) /
            Math.max(1, activeMeta.arrMinutes - activeMeta.depMinutes)
        )
      );
      const interpLat =
        activeMeta.originLat + (activeMeta.destLat - activeMeta.originLat) * progress;
      const interpLng =
        activeMeta.originLng + (activeMeta.destLng - activeMeta.originLng) * progress;
      const liveSpeed = 48 + Math.round(Math.sin(progress * Math.PI) * 26);

      return {
        ...v,
        status: 'dipakai',
        currentDriverId: activeMeta.order.assignedDriverId,
        lat: Number(interpLat.toFixed(5)),
        lng: Number(interpLng.toFixed(5)),
        speedKmH: liveSpeed,
      };
    }

    const completedKmToday = visibleMeta
      .filter((m) => m.order.assignedVehicleId === v.id && m.order.status === 'selesai')
      .reduce((sum, m) => sum + m.distanceKm, 0);

    return {
      ...v,
      status: v.status === 'nonaktif' ? 'nonaktif' : 'tersedia',
      speedKmH: 0,
      odometerKm: v.odometerKm + completedKmToday,
    };
  });

  // Update Drivers state based on `currentMinutesWib`
  const drivers: Driver[] = INITIAL_DRIVERS.map((d) => {
    if (d.status === 'cuti' || d.status === 'sakit' || d.status === 'libur') {
      return d;
    }
    const activeMeta = visibleMeta.find(
      (m) =>
        m.order.assignedDriverId === d.id && m.order.status === 'dalam_perjalanan'
    );
    const completedTripsToday = visibleMeta.filter(
      (m) => m.order.assignedDriverId === d.id && m.order.status === 'selesai'
    ).length;

    if (activeMeta) {
      return {
        ...d,
        status: 'bertugas',
        currentTripId: activeMeta.order.orderNumber,
        assignedVehicleNopol: activeMeta.order.assignedVehicleNopol,
        totalTrips: d.totalTrips + completedTripsToday,
        monthlyTrips: (d.monthlyTrips || 24) + completedTripsToday,
      };
    }

    return {
      ...d,
      status: 'tersedia',
      totalTrips: d.totalTrips + completedTripsToday,
      monthlyTrips: (d.monthlyTrips || 24) + completedTripsToday,
    };
  });

  // Build live "Aktivitas Terbaru" feed (up to 10 most recent events that have already occurred by `now`)
  const activities: LiveActivityItem[] = [];

  for (const m of visibleMeta) {
    const veh = vehicles.find((v) => v.id === m.order.assignedVehicleId);
    const drv = drivers.find((d) => d.id === m.order.assignedDriverId);

    if (!m.isHMinus1 && m.createdAtMinutes <= currentMinutesWib) {
      activities.push({
        id: `act-create-${m.order.id}`,
        time: formatMinutesToHHMM(m.createdAtMinutes),
        minutes: m.createdAtMinutes,
        text: `${m.order.orderNumber} diajukan oleh ${m.order.applicantName} (${m.order.department}) ke ${m.order.destination}`,
        category: 'order',
        badgeColor: m.isUnexpected ? 'bg-amber-500' : 'bg-blue-500',
      });
    }

    if (currentMinutesWib >= m.depMinutes && veh && drv) {
      activities.push({
        id: `act-dep-${m.order.id}`,
        time: formatMinutesToHHMM(m.depMinutes),
        minutes: m.depMinutes,
        text: `${veh.nopol} (${drv.name}) berangkat menuju ${m.order.destination}`,
        category: 'trip',
        badgeColor: 'bg-indigo-500',
      });
    }

    if (currentMinutesWib >= m.arrMinutes && veh) {
      activities.push({
        id: `act-arr-${m.order.id}`,
        time: formatMinutesToHHMM(m.arrMinutes),
        minutes: m.arrMinutes,
        text: `${m.order.orderNumber} tiba di ${m.order.destination} (${m.distanceKm} km selesai)`,
        category: 'completed',
        badgeColor: 'bg-emerald-500',
      });
    }
  }

  for (const cks of checksheets) {
    if (cks.submitTime && cks.submitTime !== '-') {
      const [h, min] = cks.submitTime.split(':').map(Number);
      const cksMin = (h || 0) * 60 + (min || 0);
      activities.push({
        id: `act-cks-${cks.id}`,
        time: cks.submitTime,
        minutes: cksMin,
        text: `${cks.type} ${cks.vehicleNopol} oleh ${cks.driverName}: ${
          cks.hasCriticalNg ? 'NG Kritis (Diblokir)' : cks.attentionCount > 0 ? 'Perlu Perhatian' : 'Laik Jalan'
        }`,
        category: cks.hasCriticalNg ? 'defect' : 'checksheet',
        badgeColor: cks.hasCriticalNg ? 'bg-rose-500' : 'bg-teal-500',
      });
    }
  }

  const recentActivities = activities
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 10);

  // Build Audit Logs synchronized with today's events
  const auditLogs: AuditLogItem[] = recentActivities.slice(0, 8).map((act, idx) => ({
    id: `AUD-${yyStr}${mmStr}-${ddStr}${String(idx + 1).padStart(2, '0')}`,
    timestamp: `${dateStr} ${act.time}:00`,
    userName: act.category === 'checksheet' ? 'Agus Setiawan' : 'Rudi Hermawan',
    userRole: act.category === 'checksheet' ? 'Driver' : 'Staf GA',
    action:
      act.category === 'order'
        ? 'CREATE_ORDER'
        : act.category === 'trip'
        ? 'DISPATCH_ARMADA'
        : act.category === 'completed'
        ? 'COMPLETE_TRIP'
        : 'SUBMIT_CHECKSHEET',
    module: act.category === 'checksheet' ? 'Checksheet Kendaraan' : 'Order Masuk',
    details: act.text,
    ipAddress: '192.168.10.42',
  }));

  const unexpectedList = visibleMeta.filter((m) => m.isUnexpected);

  const summaryStats = {
    totalGeneratedToday: visibleOrders.length,
    unexpectedCount: unexpectedList.length,
    unexpectedRed: unexpectedList.filter((m) => m.unexpectedImpact === 'MERAH').length,
    unexpectedYellow: unexpectedList.filter((m) => m.unexpectedImpact === 'KUNING').length,
    unexpectedGreen: unexpectedList.filter((m) => m.unexpectedImpact === 'HIJAU').length,
    waitingDepartureCount: visibleMeta.filter((m) => m.waitingDepartureFlag).length,
    activeTripsCount: visibleOrders.filter((o) => o.status === 'dalam_perjalanan').length,
    completedTripsCount: visibleOrders.filter((o) => o.status === 'selesai').length,
    pendingApprovalCount: visibleOrders.filter((o) =>
      [
        'diajukan',
        'direview',
        'menunggu_approval_1',
        'menunggu_approval_2',
        'siap_penugasan',
      ].includes(o.status)
    ).length,
  };

  return {
    dateStr,
    allGeneratedMeta,
    orderMetas: allGeneratedMeta,
    visibleOrders,
    orders: visibleOrders,
    checksheets,
    vehicles,
    drivers,
    defectTickets,
    defects: defectTickets,
    auditLogs,
    recentActivities,
    summaryStats,
    unexpectedSummary: summaryStats,
  };
}

export interface HistoricalDayPoint {
  dateStr: string;
  dayLabel: string;
  fullDateLabel: string;
  orang: number;
  barang: number;
  total: number;
  unexpected: number;
  cksOnTimePct: number;
  cksLatePct: number;
  cksMissingPct: number;
  cksCompliantCount: number;
  cksLateCount: number;
  cksUnfilledCount: number;
}

export interface Historical30DaysSummary {
  days30: HistoricalDayPoint[];
  days14Checksheet: HistoricalDayPoint[];
  topDrivers30d: Array<{
    id: string;
    name: string;
    nik: string;
    trips30d: number;
    distanceKm30d: number;
    rating: number;
    fuelRatioKmL: number;
    status: Driver['status'];
  }>;
  groupUtilization: Array<{
    group: string;
    label: string;
    unitCount: number;
    utilizationPct: number;
    trips30d: number;
  }>;
}

const historicalCache = new Map<string, Historical30DaysSummary>();

export function generateHistorical30Days(endDateStr: string): Historical30DaysSummary {
  const cached = historicalCache.get(endDateStr);
  if (cached) return cached;

  const days30: HistoricalDayPoint[] = [];
  const driverTripsMap: Record<string, { trips: number; km: number }> = {};
  INITIAL_DRIVERS.forEach((d) => {
    driverTripsMap[d.id] = { trips: 0, km: 0 };
  });

  const groupTripsMap = {
    Operasional: 0,
    Manajemen: 0,
    Logistik: 0,
    Motor: 0,
  };

  for (let offset = -29; offset <= 0; offset++) {
    const dStr = addDaysYYYYMMDD(endDateStr, offset);
    const daySeed = hashDate(`IMOVE-HIST-V2-${dStr}`);
    const rng = mulberry32(daySeed);

    const [y, m, d] = dStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 5, 0, 0));
    const wib = getWibParts(dt);
    const mult = DAY_MULTIPLIERS[wib.dayOfWeekIndex] ?? 1.0;

    const baseTotal = Math.max(2, Math.round(randInt(rng, 18, 26) * mult));
    const orang = Math.round(baseTotal * randFloat(rng, 0.56, 0.64, 2));
    const barang = Math.max(1, baseTotal - orang);
    const unexpected = Math.max(0, Math.round(baseTotal * randFloat(rng, 0.08, 0.15, 2)));

    const cksOnTimePct = randInt(rng, 82, 95);
    const cksLatePct = randInt(rng, 3, Math.max(4, 98 - cksOnTimePct));
    const cksMissingPct = Math.max(0, 100 - cksOnTimePct - cksLatePct);

    const cksCompliantCount = Math.round((baseTotal * cksOnTimePct) / 100);
    const cksLateCount = Math.round((baseTotal * cksLatePct) / 100);
    const cksUnfilledCount = Math.max(0, baseTotal - cksCompliantCount - cksLateCount);

    days30.push({
      dateStr: dStr,
      dayLabel: `${String(d).padStart(2, '0')} ${wib.monthShortName}`,
      fullDateLabel: `${wib.weekdayName}, ${d} ${wib.monthShortName} ${y}`,
      orang,
      barang,
      total: orang + barang,
      unexpected,
      cksOnTimePct,
      cksLatePct,
      cksMissingPct,
      cksCompliantCount,
      cksLateCount,
      cksUnfilledCount,
    });

    for (let t = 0; t < baseTotal; t++) {
      const drv = randChoice(rng, INITIAL_DRIVERS);
      const km = randInt(rng, 22, 115);
      driverTripsMap[drv.id].trips += 1;
      driverTripsMap[drv.id].km += km;

      const grpRoll = rng();
      if (grpRoll < 0.48) groupTripsMap.Operasional += 1;
      else if (grpRoll < 0.78) groupTripsMap.Logistik += 1;
      else if (grpRoll < 0.92) groupTripsMap.Manajemen += 1;
      else groupTripsMap.Motor += 1;
    }
  }

  const topDrivers30d = INITIAL_DRIVERS.map((d) => {
    const stat = driverTripsMap[d.id] || { trips: 35, km: 1420 };
    const drvSeed = hashDate(`${endDateStr}-${d.id}`);
    const drvRng = mulberry32(drvSeed);
    return {
      id: d.id,
      name: d.name,
      nik: d.nik,
      trips30d: stat.trips,
      distanceKm30d: stat.km,
      rating: d.rating,
      fuelRatioKmL: randFloat(drvRng, 10.4, 12.8, 1),
      status: d.status,
    };
  })
    .sort((a, b) => b.trips30d - a.trips30d)
    .slice(0, 5);

  const groupUtilization: Historical30DaysSummary['groupUtilization'] = [
    {
      group: 'Mobil Operasional Umum',
      label: 'Mobil Operasional Umum (MPV)',
      unitCount: 12,
      utilizationPct: Math.min(94, Math.round((groupTripsMap.Operasional / (12 * 24)) * 100)),
      trips30d: groupTripsMap.Operasional,
    },
    {
      group: 'Truk',
      label: 'Logistik & Distribusi (Blind Van/Pick Up)',
      unitCount: 6,
      utilizationPct: Math.min(92, Math.round((groupTripsMap.Logistik / (6 * 24)) * 100)),
      trips30d: groupTripsMap.Logistik,
    },
    {
      group: 'Mobil Operasional Tamu',
      label: 'Mobil Operasional Tamu & VIP',
      unitCount: 4,
      utilizationPct: Math.min(88, Math.round((groupTripsMap.Manajemen / (4 * 22)) * 100)),
      trips30d: groupTripsMap.Manajemen,
    },
    {
      group: 'Sepeda Motor',
      label: 'Sepeda Motor Dinas Kurir',
      unitCount: 2,
      utilizationPct: Math.min(85, Math.round((groupTripsMap.Motor / (2 * 22)) * 100)),
      trips30d: groupTripsMap.Motor,
    },
  ];

  const result: Historical30DaysSummary = {
    days30,
    days14Checksheet: days30.slice(-14),
    topDrivers30d,
    groupUtilization,
  };

  historicalCache.set(endDateStr, result);
  return result;
}
