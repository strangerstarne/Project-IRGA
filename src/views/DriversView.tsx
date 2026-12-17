import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Phone,
  Star,
  ShieldCheck,
  Award,
  ChevronRight,
  Plus,
  AlertTriangle,
  Clock,
  MapPin,
  Car,
  Truck,
  Bike,
  Crown,
  CheckCircle2,
  XCircle,
  Calendar,
  FileCheck,
  LayoutGrid,
  List,
  Columns,
  ArrowLeft,
  Route,
  ClipboardCheck,
  X,
  Edit3,
  Save,
  TrendingUp,
} from 'lucide-react';
import { Driver, DriverStatus, OrderItem, MorningChecksheetItem, UserRole } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ExportButton } from '../components/common/ExportButton';
import { OFFICIAL_PLANTS, PLANT_2_NAME } from '../data/masterLocations';

interface DriversViewProps {
  drivers: Driver[];
  orders?: OrderItem[];
  currentRole?: UserRole;
  onOpenDriver: (driver: Driver) => void;
  onUpdateDriver?: (updatedDriver: Driver) => void;
  onAddDriver?: (newDriver: Driver) => void;
}

// Helper: Get initials from driver full name (e.g. "Agus Setiawan" -> "AS")
const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

// Helper: Avatar color palette based on driver id/name
const getAvatarColorClass = (id: string): string => {
  const palettes = [
    'from-[#013684] to-[#2E7BE6] text-white',
    'from-emerald-700 to-emerald-500 text-white',
    'from-indigo-700 to-indigo-500 text-white',
    'from-amber-600 to-amber-500 text-white',
    'from-sky-700 to-sky-500 text-white',
    'from-purple-700 to-purple-500 text-white',
  ];
  let sum = 0;
  for (let i = 0; i < id.length; i++) {
    sum += id.charCodeAt(i);
  }
  return palettes[sum % palettes.length];
};

// Helper: Calculate days remaining until SIM expiry relative to 2026-10-21
const getSimDaysRemaining = (expiryDateStr: string): number => {
  const now = new Date('2026-10-21T00:00:00').getTime();
  const target = new Date(`${expiryDateStr}T00:00:00`).getTime();
  if (isNaN(target)) return 365;
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
};

// Helper: Get default allowed vehicle types if not specified
const getAllowedVehicles = (d: Driver): string[] => {
  if (d.allowedVehicleTypes && d.allowedVehicleTypes.length > 0) {
    return d.allowedVehicleTypes;
  }
  if (d.licenseType.includes('B2') || d.licenseType.includes('B1')) {
    return ['Truk', 'Mobil Operasional Umum'];
  }
  if (d.licenseType.includes('C') && !d.licenseType.includes('A')) {
    return ['Sepeda Motor'];
  }
  return ['Mobil Operasional Umum', 'Mobil Operasional Tamu'];
};

// Helper: Generate realistic morning checksheet (P2H) logs for a driver
const getDriverChecksheetLogs = (driver: Driver): MorningChecksheetItem[] => {
  if (driver.morningChecksheets && driver.morningChecksheets.length > 0) {
    return driver.morningChecksheets;
  }
  const nopol = driver.assignedVehicleNopol || 'L 1024 IG';
  const allowed = getAllowedVehicles(driver);
  const defaultModel = allowed.includes('Truk')
    ? 'Isuzu Traga / Mitsubishi Canter'
    : allowed.includes('Sepeda Motor')
    ? 'Honda Vario 160 CBS'
    : 'Toyota Innova Zenix 2.0 V';

  return [
    {
      id: `chk-${driver.id}-1`,
      date: '2026-10-21',
      submitTime: '07:04 WIB',
      vehicleNopol: nopol,
      vehicleModel: defaultModel,
      engineFluidOk: true,
      brakesTiresOk: true,
      lightsElectricalOk: true,
      cabinCleanlinessOk: true,
      documentsStnkKirOk: true,
      status: 'tepat_waktu',
      notes: 'Seluruh item P2H pagi normal, tekanan ban 33 PSI, siap beroperasi.',
    },
    {
      id: `chk-${driver.id}-2`,
      date: '2026-10-20',
      submitTime: '07:11 WIB',
      vehicleNopol: nopol,
      vehicleModel: defaultModel,
      engineFluidOk: true,
      brakesTiresOk: true,
      lightsElectricalOk: true,
      cabinCleanlinessOk: true,
      documentsStnkKirOk: true,
      status: 'tepat_waktu',
      notes: 'Kondisi mesin & oli prima, APAR dan kotak P3K lengkap.',
    },
    {
      id: `chk-${driver.id}-3`,
      date: '2026-10-19',
      submitTime: '07:08 WIB',
      vehicleNopol: nopol,
      vehicleModel: defaultModel,
      engineFluidOk: true,
      brakesTiresOk: true,
      lightsElectricalOk: true,
      cabinCleanlinessOk: true,
      documentsStnkKirOk: true,
      status: 'tepat_waktu',
      notes: 'Air wiper ditambah penuh, kabin sudah disanitasi.',
    },
    {
      id: `chk-${driver.id}-4`,
      date: '2026-10-18',
      submitTime: driver.checksheetCompliancePercent && driver.checksheetCompliancePercent < 95 ? '08:05 WIB' : '07:14 WIB',
      vehicleNopol: nopol,
      vehicleModel: defaultModel,
      engineFluidOk: true,
      brakesTiresOk: true,
      lightsElectricalOk: true,
      cabinCleanlinessOk: true,
      documentsStnkKirOk: true,
      status: driver.checksheetCompliancePercent && driver.checksheetCompliancePercent < 95 ? 'terlambat' : 'tepat_waktu',
      notes:
        driver.checksheetCompliancePercent && driver.checksheetCompliancePercent < 95
          ? 'Submit terlambat 5 menit karena antrean pengisian BBM pagi.'
          : 'Inspeksi keliling 360 derajat aman, dokumen STNK & KIR tersedia di laci.',
    },
    {
      id: `chk-${driver.id}-5`,
      date: '2026-10-17',
      submitTime: '07:02 WIB',
      vehicleNopol: nopol,
      vehicleModel: defaultModel,
      engineFluidOk: true,
      brakesTiresOk: true,
      lightsElectricalOk: true,
      cabinCleanlinessOk: true,
      documentsStnkKirOk: true,
      status: 'tepat_waktu',
      notes: 'Rem utama dan rem tangan pakem, klakson dan lampu sein normal.',
    },
    {
      id: `chk-${driver.id}-6`,
      date: '2026-10-16',
      submitTime: '07:09 WIB',
      vehicleNopol: nopol,
      vehicleModel: defaultModel,
      engineFluidOk: true,
      brakesTiresOk: true,
      lightsElectricalOk: true,
      cabinCleanlinessOk: true,
      documentsStnkKirOk: true,
      status: 'tepat_waktu',
      notes: 'Tidak ada kebocoran kolong mesin, siap jalan.',
    },
  ];
};

const STATUS_TABS: { id: 'semua' | DriverStatus; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'tersedia', label: 'Tersedia' },
  { id: 'bertugas', label: 'Bertugas' },
  { id: 'lembur_penuh', label: 'Lembur Penuh' },
  { id: 'cuti', label: 'Cuti' },
  { id: 'izin', label: 'Izin' },
  { id: 'sakit', label: 'Sakit' },
  { id: 'libur', label: 'Libur' },
];

export const DriversView: React.FC<DriversViewProps> = ({
  drivers,
  orders = [],
  currentRole = 'MANAJERIAL_IRGA_UP',
  onOpenDriver,
  onUpdateDriver,
  onAddDriver,
}) => {
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | DriverStatus>('semua');
  const [poolFilter, setPoolFilter] = useState('semua');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('semua');

  // View toggle: 'both' (Kartu & Tabel), 'cards' (Kartu), 'table' (Tabel)
  const [viewMode, setViewMode] = useState<'both' | 'cards' | 'table'>('both');

  // Selected driver for Full Detail View (Riwayat Trip & Kepatuhan Checksheet Pagi)
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'checksheet' | 'riwayat_trip'>('checksheet');

  // Add Driver Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDriverForm, setNewDriverForm] = useState({
    name: '',
    nik: '',
    phone: '',
    licenseType: 'SIM A',
    licenseExpiry: '2028-05-20',
    basePool: PLANT_2_NAME,
    status: 'tersedia' as DriverStatus,
    allowedVehicleTypes: ['Mobil Operasional Umum', 'Mobil Operasional Tamu'] as string[],
  });

  // Status counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      semua: drivers.length,
      tersedia: 0,
      bertugas: 0,
      lembur_penuh: 0,
      cuti: 0,
      izin: 0,
      sakit: 0,
      libur: 0,
    };
    drivers.forEach((d) => {
      counts[d.status] = (counts[d.status] || 0) + 1;
    });
    return counts;
  }, [drivers]);

  // Count how many drivers have SIM expiring in < 30 days
  const expiringSimDrivers = useMemo(
    () => drivers.filter((d) => getSimDaysRemaining(d.licenseExpiry) < 30),
    [drivers]
  );

  // Filtered drivers
  const filteredDrivers = useMemo(() => {
    return drivers.filter((d) => {
      if (statusFilter !== 'semua' && d.status !== statusFilter) return false;
      if (poolFilter !== 'semua' && !d.basePool.toLowerCase().includes(poolFilter.toLowerCase())) {
        return false;
      }
      if (vehicleTypeFilter !== 'semua') {
        const allowed = getAllowedVehicles(d);
        if (!allowed.includes(vehicleTypeFilter)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = d.name.toLowerCase().includes(q);
        const matchNik = d.nik.toLowerCase().includes(q);
        const matchPool = d.basePool.toLowerCase().includes(q);
        const matchSim = d.licenseType.toLowerCase().includes(q);
        if (!matchName && !matchNik && !matchPool && !matchSim) return false;
      }
      return true;
    });
  }, [drivers, statusFilter, poolFilter, vehicleTypeFilter, searchQuery]);

  const selectedDriver = useMemo(
    () => drivers.find((d) => d.id === selectedDriverId) || null,
    [drivers, selectedDriverId]
  );

  const handleToggleAllowedType = (type: string) => {
    setNewDriverForm((prev) => {
      const exists = prev.allowedVehicleTypes.includes(type);
      if (exists && prev.allowedVehicleTypes.length > 1) {
        return {
          ...prev,
          allowedVehicleTypes: prev.allowedVehicleTypes.filter((t) => t !== type),
        };
      }
      if (!exists) {
        return {
          ...prev,
          allowedVehicleTypes: [...prev.allowedVehicleTypes, type],
        };
      }
      return prev;
    });
  };

  const handleCreateDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverForm.name.trim()) return;
    const created: Driver = {
      id: `drv-${Date.now()}`,
      nik: newDriverForm.nik.trim() || `DRV-${Math.floor(1100 + Math.random() * 899)}`,
      name: newDriverForm.name.trim(),
      phone: newDriverForm.phone.trim() || '0812-8899-0011',
      licenseType: newDriverForm.licenseType,
      licenseExpiry: newDriverForm.licenseExpiry,
      status: newDriverForm.status,
      rating: 4.9,
      totalTrips: 45,
      monthlyTrips: 14,
      weeklyHours: 20,
      maxWeeklyHours: 48,
      allowedVehicleTypes: newDriverForm.allowedVehicleTypes,
      checksheetCompliancePercent: 100,
      avatar:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      basePool: newDriverForm.basePool,
      experienceYears: 4,
    };
    if (onAddDriver) {
      onAddDriver(created);
    }
    setIsAddModalOpen(false);
    setSelectedDriverId(created.id);
  };

  // Helper to render vehicle type badge
  const renderVehicleTypeBadge = (type: string) => {
    let icon = <Car className="w-3 h-3 text-[#013684]" />;
    let colorClass = 'bg-blue-50 text-[#013684] border-blue-200';
    if (type.includes('Tamu')) {
      icon = <Crown className="w-3 h-3 text-amber-600" />;
      colorClass = 'bg-amber-50 text-amber-900 border-amber-200';
    } else if (type.includes('Truk')) {
      icon = <Truck className="w-3 h-3 text-indigo-700" />;
      colorClass = 'bg-indigo-50 text-indigo-900 border-indigo-200';
    } else if (type.includes('Motor')) {
      icon = <Bike className="w-3 h-3 text-emerald-700" />;
      colorClass = 'bg-emerald-50 text-emerald-900 border-emerald-200';
    }

    return (
      <span
        key={type}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${colorClass}`}
      >
        {icon}
        <span>{type}</span>
      </span>
    );
  };

  // ============================================================================
  // DETAIL DRIVER VIEW (RIWAYAT TRIP & KEPATUHAN CHECKSHEET PAGI)
  // ============================================================================
  if (selectedDriver) {
    const simDaysLeft = getSimDaysRemaining(selectedDriver.licenseExpiry);
    const isSimExpiring = simDaysLeft < 30;
    const allowedVehicles = getAllowedVehicles(selectedDriver);
    const weeklyHours = selectedDriver.weeklyHours ?? 34;
    const maxWeeklyHours = selectedDriver.maxWeeklyHours ?? 48;
    const hoursPct = Math.min(100, Math.round((weeklyHours / maxWeeklyHours) * 100));
    const monthlyTrips = selectedDriver.monthlyTrips ?? 28;
    const compliancePct = selectedDriver.checksheetCompliancePercent ?? 96;
    const checksheetLogs = getDriverChecksheetLogs(selectedDriver);

    // Driver trip history
    const driverTrips = [
      ...orders
        .filter(
          (o) =>
            o.assignedDriverId === selectedDriver.id ||
            o.assignedDriverName?.toLowerCase() === selectedDriver.name.toLowerCase()
        )
        .map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          date: o.departureTime,
          requester: `${o.applicantName} (${o.department})`,
          vehicle: `${o.assignedVehicleModel || 'Toyota Innova Zenix'} (${o.assignedVehicleNopol || selectedDriver.assignedVehicleNopol || 'L 1024 IG'})`,
          route: `${o.origin}${o.stopover ? ` ➔ ${o.stopover}` : ''} ➔ ${o.destination}`,
          distanceKm: o.estimatedKm || 42,
          duration: o.estimatedDuration || '1j 30m',
          rating: 5.0,
          status: o.status,
        })),
      {
        id: 'drv-trp-1',
        orderNumber: 'ORD-2610-0039',
        date: '2026-10-20 08:00',
        requester: 'Ir. Bambang Sudibyo (Engineering)',
        vehicle: `Unit Operasional (${selectedDriver.assignedVehicleNopol || 'L 1024 IG'})`,
        route: `${selectedDriver.basePool} ➔ Gresik - Plant Casting ➔ ${selectedDriver.basePool}`,
        distanceKm: 54,
        duration: '2j 10m',
        rating: 5.0,
        status: 'selesai',
      },
      {
        id: 'drv-trp-2',
        orderNumber: 'ORD-2610-0031',
        date: '2026-10-18 09:15',
        requester: 'Anita Wijaya (Finance & Accounting)',
        vehicle: `Unit Operasional (${selectedDriver.assignedVehicleNopol || 'L 1024 IG'})`,
        route: `${selectedDriver.basePool} ➔ Surabaya - Headquarter ➔ Bandara Juanda T1`,
        distanceKm: 46,
        duration: '1j 45m',
        rating: 4.9,
        status: 'selesai',
      },
      {
        id: 'drv-trp-3',
        orderNumber: 'ORD-2610-0022',
        date: '2026-10-15 07:30',
        requester: 'Dedy Kurniawan (PPIC & Logistik)',
        vehicle: `Unit Operasional (${selectedDriver.assignedVehicleNopol || 'L 1024 IG'})`,
        route: `${selectedDriver.basePool} ➔ Nganjuk - Plant Wearingharness Rubber`,
        distanceKm: 118,
        duration: '2j 50m',
        rating: 4.8,
        status: 'selesai',
      },
      {
        id: 'drv-trp-4',
        orderNumber: 'ORD-2610-0011',
        date: '2026-10-11 13:00',
        requester: 'Hendra Gunawan (Procurement)',
        vehicle: `Unit Operasional (${selectedDriver.assignedVehicleNopol || 'L 1024 IG'})`,
        route: `${selectedDriver.basePool} ➔ Kawasan Industri SIER Rungkut`,
        distanceKm: 32,
        duration: '1j 15m',
        rating: 5.0,
        status: 'selesai',
      },
    ];

    return (
      <div className="space-y-5">
        {/* Top Back Navigation Bar */}
        <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedDriverId(null)}
              className="px-3.5 py-2 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-[#0F1B33] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#013684]" />
              <span>Kembali ke Data Driver</span>
            </button>
            <div className="h-6 w-px bg-[#E3E8F0] hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded-md">
                  {selectedDriver.nik}
                </span>
                <span className="text-xs text-[#5B6B85] font-medium">
                  Pengalaman {selectedDriver.experienceYears} Tahun
                </span>
              </div>
              <h1 className="text-lg md:text-xl font-extrabold text-[#0F1B33] mt-0.5">
                Detail Profil &amp; Kepatuhan Driver — {selectedDriver.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs text-[#5B6B85] font-semibold">Ubah Status:</span>
            <select
              value={selectedDriver.status}
              onChange={(e) => {
                if (onUpdateDriver) {
                  onUpdateDriver({
                    ...selectedDriver,
                    status: e.target.value as DriverStatus,
                  });
                }
              }}
              className="text-xs px-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] text-[#0F1B33] font-bold cursor-pointer"
            >
              <option value="tersedia">Tersedia</option>
              <option value="bertugas">Bertugas</option>
              <option value="lembur_penuh">Lembur Penuh</option>
              <option value="cuti">Cuti</option>
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
              <option value="libur">Libur</option>
            </select>
            <StatusBadge status={selectedDriver.status} size="md" />
          </div>
        </div>

        {/* Driver Profile Summary Card */}
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left Identity */}
          <div className="lg:col-span-5 flex items-start gap-4">
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getAvatarColorClass(
                selectedDriver.id
              )} flex items-center justify-center font-extrabold text-xl shadow-sm shrink-0 relative`}
            >
              <span>{getInitials(selectedDriver.name)}</span>
              <span
                className={`w-3.5 h-3.5 rounded-full border-2 border-white absolute -bottom-1 -right-1 ${
                  selectedDriver.status === 'tersedia'
                    ? 'bg-emerald-500'
                    : selectedDriver.status === 'bertugas'
                    ? 'bg-blue-500'
                    : selectedDriver.status === 'lembur_penuh'
                    ? 'bg-red-500'
                    : 'bg-amber-500'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-extrabold text-[#0F1B33]">{selectedDriver.name}</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-extrabold">
                  ★ {selectedDriver.rating.toFixed(1)}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-[#5B6B85] flex-wrap">
                <span className="flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#013684]" />
                  {selectedDriver.basePool}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-medium">
                  <Phone className="w-3.5 h-3.5 text-[#013684]" />
                  {selectedDriver.phone}
                </span>
              </div>

              <div className="pt-1 flex flex-wrap gap-1.5">
                {allowedVehicles.map((t) => renderVehicleTypeBadge(t))}
              </div>
            </div>
          </div>

          {/* Right KPI Metrics */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* SIM & Expiry Alert */}
            <div
              className={`p-3.5 rounded-xl border ${
                isSimExpiring
                  ? 'bg-red-50/90 border-red-300'
                  : 'bg-[#F8FAFC] border-[#E3E8F0]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#5B6B85]">Lisensi SIM</span>
                {isSimExpiring ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold animate-pulse">
                    <AlertTriangle className="w-3 h-3" />
                    Sisa {simDaysLeft} Hari!
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Aktif
                  </span>
                )}
              </div>
              <p className="text-sm font-extrabold text-[#0F1B33] mt-1">
                {selectedDriver.licenseType}
              </p>
              <p
                className={`text-[11px] font-bold mt-0.5 ${
                  isSimExpiring ? 'text-red-700' : 'text-[#5B6B85]'
                }`}
              >
                Berlaku s/d: {selectedDriver.licenseExpiry}
              </p>
            </div>

            {/* Weekly Working Hours with Progress Bar */}
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#5B6B85]">Jam Kerja Minggu Ini</span>
                <span
                  className={`font-extrabold ${
                    weeklyHours >= 45
                      ? 'text-red-600'
                      : weeklyHours >= 36
                      ? 'text-amber-600'
                      : 'text-[#013684]'
                  }`}
                >
                  {weeklyHours} / {maxWeeklyHours} Jam
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full rounded-full transition-all ${
                    weeklyHours >= 45
                      ? 'bg-red-600'
                      : weeklyHours >= 36
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${hoursPct}%` }}
                />
              </div>
              <p className="text-[10px] text-[#5B6B85] mt-1.5">
                {weeklyHours >= maxWeeklyHours
                  ? 'Batas lembur mingguan K3 telah penuh'
                  : `Sisa kuota aman: ${maxWeeklyHours - weeklyHours} jam`}
              </p>
            </div>

            {/* Monthly Trips & Checksheet Compliance */}
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#5B6B85]">Trip Bulan Ini</span>
                <span className="text-[10px] font-bold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded-full">
                  Total {selectedDriver.totalTrips} Trip
                </span>
              </div>
              <p className="text-base font-extrabold text-[#0F1B33] mt-1">
                {monthlyTrips} Perjalanan
              </p>
              <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                Checksheet Pagi: {compliancePct}% Patuh
              </p>
            </div>
          </div>
        </div>

        {/* Sub-Tabs for Detail Driver: Kepatuhan Checksheet Pagi | Riwayat Trip */}
        <div className="flex items-center justify-between flex-wrap gap-3 bg-white p-3 rounded-2xl border border-[#E3E8F0] shadow-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDetailTab('checksheet')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                detailTab === 'checksheet'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Kepatuhan Checksheet Pagi (P2H) — {compliancePct}%</span>
            </button>
            <button
              onClick={() => setDetailTab('riwayat_trip')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                detailTab === 'riwayat_trip'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
              }`}
            >
              <Route className="w-4 h-4" />
              <span>Riwayat Trip Driver ({driverTrips.length})</span>
            </button>
          </div>

          <ExportButton
            filename={`detail-driver-${selectedDriver.nik}`}
            dataTitle={`Laporan Riwayat Trip & Checksheet Pagi - ${selectedDriver.name}`}
          />
        </div>

        {/* DETAIL TAB 1: KEPATUHAN CHECKSHEET PAGI (P2H) */}
        {detailTab === 'checksheet' && (
          <div className="space-y-4">
            {/* Summary Checksheet KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Skor Kepatuhan Checksheet Pagi</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-extrabold text-emerald-700">{compliancePct}%</span>
                  <span className="text-[11px] font-bold text-emerald-600">Sangat Disiplin</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${compliancePct}%` }}
                  />
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Rata-Rata Jam Submit Pagi</span>
                <p className="text-xl font-extrabold text-[#0F1B33] mt-1">07:08 WIB</p>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  Batas wajib sebelum 07:30 WIB
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Kehadiran Inspeksi Bulan Ini</span>
                <p className="text-xl font-extrabold text-[#013684] mt-1">24 / 25 Hari Kerja</p>
                <span className="text-[11px] text-[#5B6B85]">
                  Seluruh parameter K3 tercatat digital
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Temuan Defect Dilaporkan</span>
                <p className="text-xl font-extrabold text-[#0F1B33] mt-1">0 Kritis</p>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  Unit pangkalan selalu siap jalan
                </span>
              </div>
            </div>

            {/* Checksheet Morning Log Table */}
            <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0F1B33]">
                    Log Harian Checksheet Pagi (Pre-Trip Inspection P2H)
                  </h3>
                  <p className="text-xs text-[#5B6B85]">
                    Rekam jejak pemeriksaan kesiapan armada setiap pagi sebelum keberangkatan trip pertama
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                  Terverifikasi Sistem GA Indoprima
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                      <th className="py-3 px-4 font-semibold">Tanggal &amp; Jam Isi</th>
                      <th className="py-3 px-4 font-semibold">Unit Kendaraan</th>
                      <th className="py-3 px-4 font-semibold text-center">Oli &amp; Radiator</th>
                      <th className="py-3 px-4 font-semibold text-center">Rem &amp; Ban</th>
                      <th className="py-3 px-4 font-semibold text-center">Lampu &amp; Sein</th>
                      <th className="py-3 px-4 font-semibold text-center">Kabin &amp; APAR</th>
                      <th className="py-3 px-4 font-semibold text-center">STNK &amp; KIR</th>
                      <th className="py-3 px-4 font-semibold">Keterangan / Catatan</th>
                      <th className="py-3 px-4 font-semibold">Status Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8F0]">
                    {checksheetLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F4F6FA]">
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#0F1B33] block">{log.date}</span>
                          <span className="text-[11px] text-[#013684] font-semibold">
                            {log.submitTime}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#013684] block">
                            {log.vehicleNopol}
                          </span>
                          <span className="text-[11px] text-[#5B6B85]">{log.vehicleModel}</span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                        </td>
                        <td className="py-3.5 px-4 text-[#5B6B85] max-w-xs">{log.notes}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={log.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* DETAIL TAB 2: RIWAYAT TRIP DRIVER */}
        {detailTab === 'riwayat_trip' && (
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">
                  Riwayat Perjalanan (Trip History) — {selectedDriver.name}
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Daftar penugasan perjalanan yang diselesaikan maupun sedang berjalan bulan ini ({monthlyTrips} trip bulan ini)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3.5 px-4 font-semibold">Kode Order</th>
                    <th className="py-3.5 px-4 font-semibold">Jadwal Berangkat</th>
                    <th className="py-3.5 px-4 font-semibold">Pemesan &amp; Departemen</th>
                    <th className="py-3.5 px-4 font-semibold">Armada yang Dibawa</th>
                    <th className="py-3.5 px-4 font-semibold">Rute Asal ➔ Tujuan</th>
                    <th className="py-3.5 px-4 font-semibold">Jarak &amp; Durasi</th>
                    <th className="py-3.5 px-4 font-semibold">Rating Trip</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {driverTrips.map((trp) => (
                    <tr key={trp.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#013684]">
                        {trp.orderNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#0F1B33] font-medium">{trp.date}</td>
                      <td className="py-3.5 px-4 text-[#0F1B33] font-semibold">{trp.requester}</td>
                      <td className="py-3.5 px-4 text-[#5B6B85]">{trp.vehicle}</td>
                      <td className="py-3.5 px-4 text-[#0F1B33]">{trp.route}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#0F1B33] block">{trp.distanceKm} km</span>
                        <span className="text-[10px] text-[#5B6B85]">{trp.duration}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                          ★ {trp.rating.toFixed(1)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={trp.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // MAIN DATA DRIVER VIEW (CARDS & TABLE)
  // ============================================================================
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33]">Data Driver</h1>
          <p className="text-xs text-[#5B6B85] mt-0.5">
            Manajemen personel pengemudi operasional, masa berlaku SIM, jam kerja mingguan, dan kepatuhan checksheet pagi PT Indoprima Gemilang
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Toggle Tampilan: Kartu & Tabel | Kartu | Tabel */}
          <div className="inline-flex rounded-xl bg-white p-1 border border-[#E3E8F0] shadow-2xs">
            <button
              onClick={() => setViewMode('both')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'both'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Kartu &amp; Tabel</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kartu</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Tabel</span>
            </button>
          </div>

          <ExportButton
            filename="data-driver-indoprima"
            dataTitle="Data Master Driver Operasional PT Indoprima Gemilang"
          />

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Tambah Driver</span>
          </button>
        </div>
      </div>

      {/* Red Alert Banner if any driver SIM expires in < 30 days */}
      {expiringSimDrivers.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-red-900">
                Peringatan Masa Berlaku SIM Kurang dari 30 Hari ({expiringSimDrivers.length} Driver)
              </h3>
              <p className="text-[11px] text-red-700 mt-0.5">
                Segera jadwalkan perpanjangan SIM Kolektif Satpas sebelum tanggal jatuh tempo:{' '}
                {expiringSimDrivers.map((d) => (
                  <strong key={d.id} className="underline mr-2">
                    {d.name} ({d.licenseType} - Sisa {getSimDaysRemaining(d.licenseExpiry)} hari)
                  </strong>
                ))}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold shrink-0 self-start sm:self-center">
            Wajib Perpanjang &lt; 30 Hari
          </span>
        </div>
      )}

      {/* Status Filter Tabs (Tersedia, Bertugas, Lembur Penuh, Cuti, Izin, Sakit, Libur) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          const count = statusCounts[tab.id] || 0;
          return (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap border transition-all cursor-pointer ${
                active
                  ? 'bg-[#013684] text-white border-[#013684] shadow-xs'
                  : 'bg-white text-[#5B6B85] border-[#E3E8F0] hover:border-[#013684]/40 hover:text-[#0F1B33]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F4F6FA] text-[#0F1B33]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama driver, NIK, jenis SIM (SIM A, SIM B1 Umum, SIM C), lokasi..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33]"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={poolFilter}
            onChange={(e) => setPoolFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33]"
          >
            <option value="semua">Semua Lokasi Basis</option>
            {OFFICIAL_PLANTS.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={vehicleTypeFilter}
            onChange={(e) => setVehicleTypeFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33]"
          >
            <option value="semua">Semua Jenis Kendaraan</option>
            <option value="Mobil Operasional Umum">Mobil Operasional Umum</option>
            <option value="Mobil Operasional Tamu">Mobil Operasional Tamu</option>
            <option value="Truk">Truk</option>
            <option value="Sepeda Motor">Sepeda Motor</option>
          </select>
        </div>

        <div className="md:col-span-2 text-right text-xs text-[#5B6B85]">
          Menampilkan <strong className="text-[#0F1B33]">{filteredDrivers.length}</strong> dari{' '}
          <strong>{drivers.length}</strong> driver
        </div>
      </div>

      {/* =====================================================================
          SECTION 1: KARTU DRIVER (GRID)
         ===================================================================== */}
      {(viewMode === 'both' || viewMode === 'cards') && (
        <div className="space-y-3">
          {viewMode === 'both' && (
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#013684]" />
                <span>Kartu Profil Driver ({filteredDrivers.length})</span>
              </h2>
              <span className="text-xs text-[#5B6B85]">
                Klik kartu untuk membuka Detail Riwayat Trip &amp; Kepatuhan Checksheet Pagi
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDrivers.map((driver) => {
              const initials = getInitials(driver.name);
              const simDaysLeft = getSimDaysRemaining(driver.licenseExpiry);
              const isSimExpiring = simDaysLeft < 30;
              const allowedVehicles = getAllowedVehicles(driver);
              const weeklyHours = driver.weeklyHours ?? 32;
              const maxWeeklyHours = driver.maxWeeklyHours ?? 48;
              const hoursPct = Math.min(100, Math.round((weeklyHours / maxWeeklyHours) * 100));
              const monthlyTrips = driver.monthlyTrips ?? 26;
              const compliancePct = driver.checksheetCompliancePercent ?? 96;

              return (
                <div
                  key={driver.id}
                  onClick={() => setSelectedDriverId(driver.id)}
                  className={`bg-white rounded-2xl p-4.5 border transition-all cursor-pointer flex flex-col justify-between group shadow-xs hover:shadow-md ${
                    isSimExpiring
                      ? 'border-red-300 hover:border-red-500'
                      : 'border-[#E3E8F0] hover:border-[#013684]'
                  }`}
                >
                  <div className="space-y-3.5">
                    {/* Top Row: Photo Initials + Name + Location + Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        {/* Foto Inisial */}
                        <div
                          className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${getAvatarColorClass(
                            driver.id
                          )} flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0 relative group-hover:scale-105 transition-transform`}
                        >
                          <span>{initials}</span>
                          <span
                            className={`w-3 h-3 rounded-full border-2 border-white absolute -bottom-0.5 -right-0.5 ${
                              driver.status === 'tersedia'
                                ? 'bg-emerald-500'
                                : driver.status === 'bertugas'
                                ? 'bg-blue-500'
                                : driver.status === 'lembur_penuh'
                                ? 'bg-red-500'
                                : 'bg-amber-500'
                            }`}
                          />
                        </div>

                        <div>
                          <h3 className="font-extrabold text-sm text-[#0F1B33] group-hover:text-[#013684] transition-colors">
                            {driver.name}
                          </h3>
                          <span className="text-[11px] text-[#5B6B85] font-mono block">
                            {driver.nik} • {driver.phone}
                          </span>
                          <span className="text-[11px] text-[#013684] font-bold flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {driver.basePool}
                          </span>
                        </div>
                      </div>

                      <StatusBadge status={driver.status} />
                    </div>

                    {/* SIM & Expiry Date Box (Red indicator if < 30 days) */}
                    <div
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                        isSimExpiring
                          ? 'bg-red-50 border-red-300 text-red-900'
                          : 'bg-[#F8FAFC] border-[#E3E8F0] text-[#0F1B33]'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] text-[#5B6B85] block">
                          Jenis SIM &amp; Masa Berlaku
                        </span>
                        <span className="font-extrabold">
                          {driver.licenseType} •{' '}
                          <span className={isSimExpiring ? 'text-red-700 underline' : ''}>
                            {driver.licenseExpiry}
                          </span>
                        </span>
                      </div>

                      {isSimExpiring ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-extrabold shadow-2xs">
                          <AlertTriangle className="w-3 h-3" />
                          <span>&lt; 30 Hari ({simDaysLeft} hr)</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          SIM Aktif
                        </span>
                      )}
                    </div>

                    {/* Allowed Vehicle Types */}
                    <div>
                      <span className="text-[10px] font-semibold text-[#5B6B85] block mb-1">
                        Jenis Kendaraan yang Boleh Dibawa:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {allowedVehicles.map((t) => renderVehicleTypeBadge(t))}
                      </div>
                    </div>

                    {/* Weekly Working Hours with Progress Bar */}
                    <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#5B6B85] font-medium flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#013684]" />
                          Jam Kerja Minggu Ini:
                        </span>
                        <span
                          className={`font-extrabold ${
                            weeklyHours >= 45
                              ? 'text-red-600'
                              : weeklyHours >= 36
                              ? 'text-amber-600'
                              : 'text-[#0F1B33]'
                          }`}
                        >
                          {weeklyHours} / {maxWeeklyHours} Jam ({hoursPct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            weeklyHours >= 45
                              ? 'bg-red-600'
                              : weeklyHours >= 36
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${hoursPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Rating Rata-rata, Trip Bulan Ini & Checksheet Pagi */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs bg-[#F8FAFC] p-2.5 rounded-xl border border-[#E3E8F0]">
                      <div>
                        <span className="text-[10px] text-[#5B6B85] block">Rating Rata-rata</span>
                        <span className="font-extrabold text-amber-600 flex items-center justify-center gap-0.5 mt-0.5">
                          ★ {driver.rating.toFixed(1)}
                        </span>
                      </div>
                      <div className="border-x border-[#E3E8F0]">
                        <span className="text-[10px] text-[#5B6B85] block">Trip Bulan Ini</span>
                        <span className="font-extrabold text-[#013684] block mt-0.5">
                          {monthlyTrips} Trip
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#5B6B85] block">Checksheet Pagi</span>
                        <span className="font-extrabold text-emerald-700 block mt-0.5">
                          {compliancePct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-3.5 pt-3 border-t border-[#E3E8F0] flex items-center justify-between text-xs">
                    <span className="text-[11px] font-bold text-[#013684] group-hover:underline flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Detail Riwayat Trip &amp; Checksheet Pagi
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#013684] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 2: TABEL DRIVER LENGKAP
         ===================================================================== */}
      {(viewMode === 'both' || viewMode === 'table') && (
        <div className="space-y-3">
          {viewMode === 'both' && (
            <div className="flex items-center justify-between pt-2">
              <h2 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
                <List className="w-4 h-4 text-[#013684]" />
                <span>Tabel Rekapitulasi Driver ({filteredDrivers.length})</span>
              </h2>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3.5 px-4 font-semibold">Driver (Foto Inisial)</th>
                    <th className="py-3.5 px-4 font-semibold">SIM &amp; Masa Berlaku</th>
                    <th className="py-3.5 px-4 font-semibold">Jenis Kendaraan Diizinkan</th>
                    <th className="py-3.5 px-4 font-semibold">Lokasi Basis</th>
                    <th className="py-3.5 px-4 font-semibold">Jam Kerja Minggu Ini</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Rating</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Trip Bulan Ini</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Kepatuhan Checksheet Pagi</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {filteredDrivers.map((driver, idx) => {
                    const initials = getInitials(driver.name);
                    const simDaysLeft = getSimDaysRemaining(driver.licenseExpiry);
                    const isSimExpiring = simDaysLeft < 30;
                    const allowedVehicles = getAllowedVehicles(driver);
                    const weeklyHours = driver.weeklyHours ?? 32;
                    const maxWeeklyHours = driver.maxWeeklyHours ?? 48;
                    const hoursPct = Math.min(100, Math.round((weeklyHours / maxWeeklyHours) * 100));
                    const monthlyTrips = driver.monthlyTrips ?? 26;
                    const checksheetPct =
                      driver.checksheetCompliancePercent ??
                      (driver.name.includes('Eko')
                        ? 75
                        : driver.name.includes('Hendra')
                        ? 86
                        : 100 - (idx % 3) * 4);

                    return (
                      <tr
                        key={driver.id}
                        onClick={() => setSelectedDriverId(driver.id)}
                        className="hover:bg-[#F4F6FA] cursor-pointer transition-colors group"
                      >
                        {/* Foto Inisial & Nama */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl bg-gradient-to-br ${getAvatarColorClass(
                                driver.id
                              )} flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs`}
                            >
                              {initials}
                            </div>
                            <div>
                              <span className="font-bold text-xs text-[#0F1B33] group-hover:text-[#013684] block">
                                {driver.name}
                              </span>
                              <span className="text-[11px] text-[#5B6B85] font-mono">
                                {driver.nik} • {driver.phone}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* SIM & Masa Berlaku (< 30 hari merah) */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#0F1B33] block">{driver.licenseType}</span>
                          {isSimExpiring ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-700 border border-red-300 text-[10px] font-extrabold mt-0.5">
                              <AlertTriangle className="w-3 h-3" />
                              {driver.licenseExpiry} ({simDaysLeft} hr)
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#5B6B85]">
                              s/d {driver.licenseExpiry}
                            </span>
                          )}
                        </td>

                        {/* Jenis Kendaraan yang Boleh Dibawa */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[230px]">
                            {allowedVehicles.map((t) => renderVehicleTypeBadge(t))}
                          </div>
                        </td>

                        {/* Lokasi Basis */}
                        <td className="py-3.5 px-4 font-semibold text-[#0F1B33]">
                          {driver.basePool}
                        </td>

                        {/* Jam Kerja Minggu Ini dengan Bar */}
                        <td className="py-3.5 px-4 min-w-[160px]">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-bold text-[#0F1B33]">
                              {weeklyHours} / {maxWeeklyHours} jam
                            </span>
                            <span
                              className={`text-[10px] font-extrabold ${
                                weeklyHours >= 45
                                  ? 'text-red-600'
                                  : weeklyHours >= 36
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {hoursPct}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                weeklyHours >= 45
                                  ? 'bg-red-600'
                                  : weeklyHours >= 36
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${hoursPct}%` }}
                            />
                          </div>
                        </td>

                        {/* Rating Rata-rata */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-extrabold">
                            ★ {driver.rating.toFixed(1)}
                          </span>
                        </td>

                        {/* Jumlah Trip Bulan Ini */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-extrabold text-[#013684] block">
                            {monthlyTrips} Trip
                          </span>
                          <span className="text-[10px] text-[#5B6B85]">
                            Total: {driver.totalTrips}
                          </span>
                        </td>

                        {/* Kepatuhan Checksheet Pagi (%) */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-extrabold text-xs ${
                              checksheetPct >= 95
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : checksheetPct >= 85
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-red-100 text-[#EE020E] border border-red-200'
                            }`}
                          >
                            {checksheetPct}% Pagi
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={driver.status} />
                        </td>

                        {/* Detail Action */}
                        <td className="py-3.5 px-4 text-right">
                          <button className="px-2.5 py-1.5 rounded-lg text-[#013684] bg-[#E6EEFB] hover:bg-[#013684] hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer">
                            <span>Detail</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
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

      {/* MODAL TAMBAH DRIVER BARU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-xl w-full overflow-hidden">
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                <h3 className="text-sm font-bold">Tambah Personel Driver Baru</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDriver} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Nama Lengkap Driver *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Rahmat Hidayat"
                    value={newDriverForm.name}
                    onChange={(e) => setNewDriverForm({ ...newDriverForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">NIK Driver</label>
                  <input
                    type="text"
                    placeholder="Contoh: DRV-1120"
                    value={newDriverForm.nik}
                    onChange={(e) => setNewDriverForm({ ...newDriverForm, nik: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Nomor Telepon / WA</label>
                  <input
                    type="text"
                    placeholder="0812-xxxx-xxxx"
                    value={newDriverForm.phone}
                    onChange={(e) => setNewDriverForm({ ...newDriverForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Lokasi Basis</label>
                  <select
                    value={newDriverForm.basePool}
                    onChange={(e) =>
                      setNewDriverForm({ ...newDriverForm, basePool: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                  >
                    {OFFICIAL_PLANTS.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Jenis SIM</label>
                  <select
                    value={newDriverForm.licenseType}
                    onChange={(e) =>
                      setNewDriverForm({ ...newDriverForm, licenseType: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                  >
                    <option value="SIM A">SIM A</option>
                    <option value="SIM B1 Umum">SIM B1 Umum</option>
                    <option value="SIM B2 Umum">SIM B2 Umum</option>
                    <option value="SIM A & SIM C">SIM A &amp; SIM C</option>
                    <option value="SIM C">SIM C</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Masa Berlaku SIM</label>
                  <input
                    type="date"
                    value={newDriverForm.licenseExpiry}
                    onChange={(e) =>
                      setNewDriverForm({ ...newDriverForm, licenseExpiry: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-[#0F1B33] block mb-1.5">
                    Jenis Kendaraan yang Boleh Dibawa
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Mobil Operasional Umum',
                      'Mobil Operasional Tamu',
                      'Truk',
                      'Sepeda Motor',
                    ].map((type) => {
                      const checked = newDriverForm.allowedVehicleTypes.includes(type);
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleToggleAllowedType(type)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            checked
                              ? 'bg-[#013684] text-white border-[#013684]'
                              : 'bg-[#F8FAFC] text-[#5B6B85] border-[#E3E8F0]'
                          }`}
                        >
                          {checked ? '✓ ' : '+ '}
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Driver</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
