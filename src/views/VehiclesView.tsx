import React, { useState, useMemo } from 'react';
import {
  Car,
  Truck,
  Bike,
  Crown,
  Search,
  Filter,
  Plus,
  Gauge,
  Fuel,
  BatteryCharging,
  Zap,
  Calendar,
  MapPin,
  ChevronRight,
  ArrowLeft,
  Users,
  Weight,
  Wrench,
  FileText,
  ShieldCheck,
  TrendingUp,
  LayoutGrid,
  List,
  Edit3,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Download,
  ExternalLink,
  X,
  Save,
  Route,
  DollarSign,
  Info,
  ClipboardCheck,
  XCircle,
} from 'lucide-react';
import { Vehicle, VehicleGroup, OrderItem, WorkOrder, UserRole, VehicleChecksheet } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ExportButton } from '../components/common/ExportButton';
import { OFFICIAL_PLANTS, PLANT_2_NAME } from '../data/masterLocations';

interface VehiclesViewProps {
  vehicles: Vehicle[];
  orders?: OrderItem[];
  workOrders?: WorkOrder[];
  checksheets?: VehicleChecksheet[];
  currentRole?: UserRole;
  onOpenVehicle: (vehicle: Vehicle) => void;
  onUpdateVehicle?: (updatedVehicle: Vehicle) => void;
  onAddVehicle?: (newVehicle: Vehicle) => void;
  onOpenChecksheet?: (cs: VehicleChecksheet) => void;
  onNavigateChecksheet?: (checksheetId?: string) => void;
  initialGroupFilter?: string;
  initialStatusFilter?: string;
}

type DetailTab =
  | 'ringkasan'
  | 'spesifikasi'
  | 'riwayat_trip'
  | 'riwayat_checksheet'
  | 'riwayat_servis'
  | 'dokumen'
  | 'biaya_bbm';

// Helper to determine the 4 operational group of any vehicle
const getVehicleGroup = (v: Vehicle): VehicleGroup => {
  if (v.group) return v.group;
  const modelLower = `${v.brand} ${v.model}`.toLowerCase();
  if (
    modelLower.includes('jaecoo') ||
    modelLower.includes('voxy') ||
    modelLower.includes('xl-7') ||
    modelLower.includes('xl7') ||
    modelLower.includes('camry') ||
    v.category === 'Sedan Direksi'
  ) {
    return 'Mobil Operasional Tamu';
  }
  if (
    v.category === 'Blind Van Logistik' ||
    v.category === 'Pick Up / Utility' ||
    modelLower.includes('traga') ||
    modelLower.includes('canter') ||
    modelLower.includes('elf') ||
    modelLower.includes('dutro') ||
    modelLower.includes('hilux') ||
    modelLower.includes('l300') ||
    modelLower.includes('gran max')
  ) {
    return 'Truk';
  }
  if (v.category === 'Sepeda Motor Dinas') {
    return 'Sepeda Motor';
  }
  return 'Mobil Operasional Umum';
};

// Default max load if not explicitly provided
const getVehicleMaxLoadKg = (v: Vehicle, group: VehicleGroup): number => {
  if (v.maxLoadKg) return v.maxLoadKg;
  if (group === 'Truk') return 2500;
  if (group === 'Sepeda Motor') return 130;
  if (group === 'Mobil Operasional Tamu') return 500;
  return 600;
};

// Check if vehicle is EV
const isElectricVehicle = (v: Vehicle): boolean => {
  return Boolean(
    v.isEV ||
      v.fuelType.toLowerCase().includes('listrik') ||
      v.fuelType.toLowerCase().includes('ev') ||
      v.model.toLowerCase().includes('ev')
  );
};

// Check if date is expiring within 45 days or already expired
const getExpiryStatus = (dateStr: string): 'aman' | 'mendekati' | 'lewat' => {
  if (!dateStr || dateStr === '-') return 'aman';
  const target = new Date(dateStr).getTime();
  const now = new Date('2026-10-21').getTime();
  const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'lewat';
  if (diffDays <= 45) return 'mendekati';
  return 'aman';
};

export const VehiclesView: React.FC<VehiclesViewProps> = ({
  vehicles,
  orders = [],
  workOrders = [],
  checksheets = [],
  currentRole = 'MANAJERIAL_IRGA_UP',
  onOpenVehicle,
  onUpdateVehicle,
  onAddVehicle,
  onOpenChecksheet,
  onNavigateChecksheet,
  initialGroupFilter,
  initialStatusFilter,
}) => {
  const canEditVehicle = currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';
  // Top group tab state
  const [activeGroupTab, setActiveGroupTab] = useState<'Semua' | VehicleGroup>(
    (initialGroupFilter as any) || 'Semua'
  );
  // View mode toggle: 'gallery' (Galeri Kartu) | 'table' (Tabel)
  const [viewMode, setViewMode] = useState<'gallery' | 'table'>('gallery');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'semua');
  const [poolFilter, setPoolFilter] = useState('semua');

  // Selected vehicle for Full Detail Page
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialGroupFilter) {
      setActiveGroupTab(initialGroupFilter as any);
      setSelectedVehicleId(null);
    }
  }, [initialGroupFilter]);

  React.useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
      setSelectedVehicleId(null);
    }
  }, [initialStatusFilter]);
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTab>('ringkasan');

  // Edit Vehicle Modal (Only active for IRGA Mgmt)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState<Vehicle | null>(null);

  // Add Vehicle Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newVehicleForm, setNewVehicleForm] = useState({
    nopol: '',
    brand: 'Toyota',
    model: '',
    group: 'Mobil Operasional Umum' as VehicleGroup,
    year: 2026,
    capacity: 7,
    maxLoadKg: 600,
    fuelType: 'Pertamax (Bensin)',
    isEV: false,
    evRangeKm: 420,
    poolLocation: PLANT_2_NAME,
    odometerKm: 150,
    nextServiceKm: 10000,
    taxExpiryDate: '2027-10-20',
    kirExpiryDate: '2027-10-20',
  });

  // Group counts
  const groupCounts = useMemo(() => {
    const counts = {
      Semua: vehicles.length,
      'Mobil Operasional Umum': 0,
      'Mobil Operasional Tamu': 0,
      Truk: 0,
      'Sepeda Motor': 0,
    };
    vehicles.forEach((v) => {
      const grp = getVehicleGroup(v);
      counts[grp] = (counts[grp] || 0) + 1;
    });
    return counts;
  }, [vehicles]);

  // Filtered vehicles list
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const grp = getVehicleGroup(v);
      if (activeGroupTab !== 'Semua' && grp !== activeGroupTab) return false;
      if (statusFilter !== 'semua' && v.status !== statusFilter) return false;
      if (poolFilter !== 'semua' && !v.poolLocation.toLowerCase().includes(poolFilter.toLowerCase())) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNopol = v.nopol.toLowerCase().includes(q);
        const matchModel = v.model.toLowerCase().includes(q);
        const matchBrand = v.brand.toLowerCase().includes(q);
        const matchPool = v.poolLocation.toLowerCase().includes(q);
        if (!matchNopol && !matchModel && !matchBrand && !matchPool) return false;
      }
      return true;
    });
  }, [vehicles, activeGroupTab, statusFilter, poolFilter, searchQuery]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  // Open detail page when card or row is clicked
  const handleSelectVehicle = (veh: Vehicle) => {
    setSelectedVehicleId(veh.id);
    setActiveDetailTab('ringkasan');
  };

  // Open edit modal (Manajerial IRGA Up & Staf GA only)
  const handleOpenEditModal = (veh: Vehicle) => {
    if (!canEditVehicle) return;
    setEditFormData({ ...veh });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFormData) return;
    if (onUpdateVehicle) {
      onUpdateVehicle(editFormData);
    }
    setIsEditModalOpen(false);
  };

  const handleCreateNewVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehicleForm.nopol || !newVehicleForm.model) return;
    const created: Vehicle = {
      id: `veh-${Date.now()}`,
      nopol: newVehicleForm.nopol.toUpperCase(),
      brand: newVehicleForm.brand,
      model: newVehicleForm.model,
      category:
        newVehicleForm.group === 'Mobil Operasional Tamu'
          ? 'Sedan Direksi'
          : newVehicleForm.group === 'Truk'
          ? 'Pick Up / Utility'
          : newVehicleForm.group === 'Sepeda Motor'
          ? 'Sepeda Motor Dinas'
          : 'MPV Operasional',
      group: newVehicleForm.group,
      year: Number(newVehicleForm.year),
      capacity: Number(newVehicleForm.capacity),
      maxLoadKg: Number(newVehicleForm.maxLoadKg),
      fuelType: newVehicleForm.isEV ? 'Listrik (EV)' : newVehicleForm.fuelType,
      fuelPercent: 100,
      isEV: newVehicleForm.isEV,
      evRangeKm: newVehicleForm.isEV ? Number(newVehicleForm.evRangeKm) : undefined,
      batteryKwh: newVehicleForm.isEV ? 68.5 : undefined,
      odometerKm: Number(newVehicleForm.odometerKm),
      poolLocation: newVehicleForm.poolLocation,
      status: 'tersedia',
      image:
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
      lastServiceDate: '2026-10-20',
      nextServiceKm: Number(newVehicleForm.nextServiceKm),
      nextServiceDate: '2027-04-20',
      taxExpiryDate: newVehicleForm.taxExpiryDate,
      kirExpiryDate: newVehicleForm.kirExpiryDate,
      insuranceProvider: 'Garda Oto Corporate All-Risk',
      insurancePolicyNumber: `POL-IPG-2026-${Math.floor(10000 + Math.random() * 89999)}`,
      insuranceExpiryDate: newVehicleForm.taxExpiryDate,
      vinNumber: `MHFIPG2026${Math.floor(100000 + Math.random() * 899999)}`,
      engineNumber: `ENG-${Math.floor(100000 + Math.random() * 899999)}`,
      color: 'Platinum White Pearl',
      transmission: newVehicleForm.isEV ? 'Single-Speed Direct EV' : 'Automatic CVT',
      avgKmPerLiter: newVehicleForm.isEV ? 6.5 : 13.5,
    };
    if (onAddVehicle) {
      onAddVehicle(created);
    }
    setIsAddModalOpen(false);
    setSelectedVehicleId(created.id);
  };

  // Helper icon per group
  const renderGroupIcon = (group: VehicleGroup, className = 'w-4 h-4') => {
    switch (group) {
      case 'Mobil Operasional Tamu':
        return <Crown className={className} />;
      case 'Truk':
        return <Truck className={className} />;
      case 'Sepeda Motor':
        return <Bike className={className} />;
      default:
        return <Car className={className} />;
    }
  };

  // ============================================================================
  // DETAIL PAGE VIEW WHEN A VEHICLE CARD / ROW IS CLICKED
  // ============================================================================
  if (selectedVehicle) {
    const grp = getVehicleGroup(selectedVehicle);
    const maxLoad = getVehicleMaxLoadKg(selectedVehicle, grp);
    const isEV = isElectricVehicle(selectedVehicle);
    const isNew2026 = selectedVehicle.year === 2026;
    const isJaecooEV =
      selectedVehicle.brand.toLowerCase().includes('jaecoo') ||
      selectedVehicle.model.toLowerCase().includes('j5 ev') ||
      isEV;

    const baseEfficiency = selectedVehicle.avgKmPerLiter || (isEV ? 6.4 : grp === 'Truk' ? 8.5 : grp === 'Sepeda Motor' ? 45.0 : 13.2);
    const efficiencyUnit = isEV ? 'km/kWh' : 'km/L';

    // Monthly fuel/energy consumption data for chart (Jan - Okt 2026)
    const monthlyFuelChartData = [
      { bulan: 'Jan', realisasi: Number((baseEfficiency * 0.96).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 6.8 : grp === 'Sepeda Motor' ? 0.45 : isEV ? 1.1 : 3.4, jarakKm: 1850 },
      { bulan: 'Feb', realisasi: Number((baseEfficiency * 0.98).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 6.4 : grp === 'Sepeda Motor' ? 0.42 : isEV ? 1.0 : 3.2, jarakKm: 1720 },
      { bulan: 'Mar', realisasi: Number((baseEfficiency * 1.02).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 7.1 : grp === 'Sepeda Motor' ? 0.48 : isEV ? 1.2 : 3.6, jarakKm: 2040 },
      { bulan: 'Apr', realisasi: Number((baseEfficiency * 0.95).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 6.9 : grp === 'Sepeda Motor' ? 0.46 : isEV ? 1.15 : 3.5, jarakKm: 1890 },
      { bulan: 'Mei', realisasi: Number((baseEfficiency * 1.01).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 7.4 : grp === 'Sepeda Motor' ? 0.51 : isEV ? 1.25 : 3.8, jarakKm: 2180 },
      { bulan: 'Jun', realisasi: Number((baseEfficiency * 1.04).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 6.6 : grp === 'Sepeda Motor' ? 0.44 : isEV ? 1.08 : 3.3, jarakKm: 1950 },
      { bulan: 'Jul', realisasi: Number((baseEfficiency * 0.99).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 7.2 : grp === 'Sepeda Motor' ? 0.49 : isEV ? 1.18 : 3.7, jarakKm: 2090 },
      { bulan: 'Agu', realisasi: Number((baseEfficiency * 1.03).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 7.0 : grp === 'Sepeda Motor' ? 0.47 : isEV ? 1.12 : 3.5, jarakKm: 2010 },
      { bulan: 'Sep', realisasi: Number((baseEfficiency * 1.05).toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 6.5 : grp === 'Sepeda Motor' ? 0.43 : isEV ? 1.05 : 3.25, jarakKm: 1920 },
      { bulan: 'Okt', realisasi: Number(baseEfficiency.toFixed(1)), target: baseEfficiency, biayaJuta: grp === 'Truk' ? 5.9 : grp === 'Sepeda Motor' ? 0.39 : isEV ? 0.95 : 2.95, jarakKm: 1680 },
    ];

    // Trip history for this vehicle
    const vehicleTrips = [
      ...orders
        .filter((o) => o.assignedVehicleId === selectedVehicle.id || o.assignedVehicleNopol === selectedVehicle.nopol)
        .map((o) => ({
          id: o.id,
          code: o.orderNumber,
          date: o.departureTime,
          requester: `${o.applicantName} (${o.department})`,
          driver: o.assignedDriverName || 'Agus Setiawan',
          route: `${o.origin} ➔ ${o.destination}`,
          distanceKm: o.estimatedKm || 42,
          fuelUsed: isEV ? '7.2 kWh' : '3.8 Liter',
          status: o.status,
        })),
      {
        id: 'trp-hist-1',
        code: 'ORD-2610-0038',
        date: '2026-10-19 08:30',
        requester: 'Hendro Wibowo (Procurement)',
        driver: 'Bambang Wahyudi',
        route: `${selectedVehicle.poolLocation} ➔ Gresik - Plant Casting ➔ ${selectedVehicle.poolLocation}`,
        distanceKm: 56,
        fuelUsed: isEV ? '8.8 kWh' : '4.3 Liter',
        status: 'selesai',
      },
      {
        id: 'trp-hist-2',
        code: 'ORD-2610-0029',
        date: '2026-10-16 09:00',
        requester: 'Rina Kartika (Marketing & Export)',
        driver: 'Dwi Kurniawan',
        route: `${selectedVehicle.poolLocation} ➔ Bandara Juanda T2 ➔ Surabaya - Headquarter`,
        distanceKm: 48,
        fuelUsed: isEV ? '7.5 kWh' : '3.7 Liter',
        status: 'selesai',
      },
      {
        id: 'trp-hist-3',
        code: 'ORD-2610-0014',
        date: '2026-10-12 07:30',
        requester: 'Ir. Lukman Hakim (Quality Assurance)',
        driver: 'Agus Setiawan',
        route: `${selectedVehicle.poolLocation} ➔ Nganjuk - Plant Wearingharness Rubber`,
        distanceKm: 118,
        fuelUsed: isEV ? '18.4 kWh' : '9.1 Liter',
        status: 'selesai',
      },
    ];

    // Service history for this vehicle
    const vehicleServices = [
      ...workOrders
        .filter((wo) => wo.vehicleId === selectedVehicle.id || wo.nopol === selectedVehicle.nopol)
        .map((wo) => ({
          id: wo.id,
          woNumber: wo.woNumber,
          date: wo.createdAt,
          type: wo.serviceType,
          odometer: selectedVehicle.odometerKm - 450,
          vendor: wo.vendorName,
          cost: wo.actualCost || wo.estimatedCost,
          status: wo.status,
          notes: wo.notes,
        })),
      {
        id: 'srv-hist-1',
        woNumber: 'WO/2026/09/084',
        date: selectedVehicle.lastServiceDate,
        type: isEV
          ? 'Inspeksi Sistem Baterai HV, Kalibrasi BMS & Rotasi Ban'
          : 'Servis Berkala 10.000 KM, Ganti Oli Sintetis & Filter Udara',
        odometer: Math.max(1000, selectedVehicle.odometerKm - 2450),
        vendor: isEV ? 'Jaecoo Authorized EV Center Surabaya' : 'Auto2000 HR Muhammad / Bengkel Resmi',
        cost: isEV ? 1250000 : 2450000,
        status: 'selesai',
        notes: 'Seluruh parameter pengereman, kaki-kaki, dan kelistrikan lulus inspeksi standar K3 Indoprima.',
      },
      {
        id: 'srv-hist-2',
        woNumber: 'WO/2026/05/039',
        date: '2026-05-14',
        type: 'Spooring, Balancing 4 Roda & Pengecekan AC Kabin',
        odometer: Math.max(500, selectedVehicle.odometerKm - 11200),
        vendor: 'Bridgestone Tire Center Margomulyo',
        cost: 850000,
        status: 'selesai',
        notes: 'Tekanan nitrogen disesuaikan standar muatan penuh.',
      },
    ];

    const stnkAlert = getExpiryStatus(selectedVehicle.taxExpiryDate);
    const kirAlert = getExpiryStatus(selectedVehicle.kirExpiryDate);
    const kmToService = selectedVehicle.nextServiceKm - selectedVehicle.odometerKm;

    // Filter checksheets for this vehicle
    const vehicleChecksheets = checksheets.filter(
      (cs) => cs.vehicleId === selectedVehicle.id || cs.nopol === selectedVehicle.nopol
    );

    return (
      <div className="space-y-5">
        {/* Blocked Vehicle Banner if status === 'diblokir' */}
        {selectedVehicle.status === 'diblokir' && (
          <div className="p-4 rounded-2xl bg-red-50 border-2 border-[#EE020E] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EE020E] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold uppercase tracking-wider">
                    Kendaraan Diblokir (Item Kritis NG)
                  </span>
                  <span className="text-xs font-bold text-red-900">
                    Tombol Mulai Trip driver nonaktif sampai ditangani
                  </span>
                </div>
                <p className="text-xs text-red-950 font-semibold mt-1">
                  Penyebab Blokir:{' '}
                  <span className="font-bold">
                    {selectedVehicle.blockedReason || 'Temuan item kritis NG pada pemeriksaan Pre-Trip Checksheet'}
                  </span>
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                const linked = checksheets.find((c) => c.id === selectedVehicle.blockedChecksheetId) || vehicleChecksheets[0];
                if (linked && onOpenChecksheet) {
                  onOpenChecksheet(linked);
                } else if (onNavigateChecksheet) {
                  onNavigateChecksheet(selectedVehicle.blockedChecksheetId);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Buka Checksheet Terkait</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {/* Top Navigation & Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedVehicleId(null)}
              className="px-3 py-2 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-[#0F1B33] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#013684]" />
              <span>Kembali ke Data Kendaraan</span>
            </button>
            <div className="h-6 w-px bg-[#E3E8F0] hidden sm:block" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[#5B6B85]">{grp}</span>
                <span className="text-slate-300">•</span>
                <span className="font-mono text-xs font-extrabold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded-md">
                  {selectedVehicle.nopol}
                </span>
                {isJaecooEV && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Zap className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                    EV
                  </span>
                )}
                {isNew2026 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-[#013684] border border-blue-300">
                    <Sparkles className="w-3 h-3 text-[#013684]" />
                    Baru 2026
                  </span>
                )}
              </div>
              <h1 className="text-lg md:text-xl font-extrabold text-[#0F1B33] mt-0.5">
                {selectedVehicle.brand} {selectedVehicle.model} ({selectedVehicle.year})
              </h1>
            </div>
          </div>

          {/* Right Action Buttons: Edit hidden for Admin GA */}
          <div className="flex items-center gap-2.5">
            <StatusBadge status={selectedVehicle.status} size="md" />

            {canEditVehicle && (
              <button
                onClick={() => handleOpenEditModal(selectedVehicle)}
                className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all bg-[#013684] hover:bg-[#0A2457] text-white shadow-xs cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Kendaraan</span>
              </button>
            )}
          </div>
        </div>

        {/* Hero Summary Banner */}
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 relative min-h-[210px] bg-slate-900">
            <img
              src={selectedVehicle.image}
              alt={selectedVehicle.model}
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A2457]/90 via-transparent to-black/30" />
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <span className="px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-xs text-white text-[11px] font-bold flex items-center gap-1.5">
                {renderGroupIcon(grp, 'w-3.5 h-3.5 text-sky-300')}
                {grp}
              </span>
              {isJaecooEV && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm">
                  <Zap className="w-3.5 h-3.5 fill-white" />
                  EV Zero Emission
                </span>
              )}
              {isNew2026 && (
                <span className="px-2.5 py-1 rounded-lg bg-[#013684] text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm">
                  <Sparkles className="w-3.5 h-3.5" />
                  Baru 2026
                </span>
              )}
            </div>
            <div className="absolute bottom-3 left-3 right-3 text-white flex items-end justify-between">
              <div>
                <p className="text-[11px] text-sky-200 font-medium">Lokasi Basis Pool</p>
                <p className="text-sm font-bold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-sky-300" />
                  {selectedVehicle.poolLocation}
                </p>
              </div>
              <span className="font-mono text-xs font-extrabold bg-white text-[#0F1B33] px-2.5 py-1 rounded-lg shadow-xs">
                {selectedVehicle.nopol}
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 p-5 flex flex-col justify-between space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Odometer */}
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                <div className="flex items-center gap-1.5 text-[#5B6B85] text-[11px] font-medium">
                  <Gauge className="w-3.5 h-3.5 text-[#013684]" />
                  <span>KM Terakhir</span>
                </div>
                <p className="text-base font-extrabold text-[#0F1B33] mt-1">
                  {selectedVehicle.odometerKm.toLocaleString('id-ID')} km
                </p>
                <p className="text-[10px] text-[#5B6B85] mt-0.5">
                  Servis: {selectedVehicle.nextServiceKm.toLocaleString('id-ID')} km
                </p>
              </div>

              {/* Kapasitas Penumpang & Muatan */}
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                <div className="flex items-center gap-1.5 text-[#5B6B85] text-[11px] font-medium">
                  <Users className="w-3.5 h-3.5 text-[#013684]" />
                  <span>Kapasitas &amp; Muatan</span>
                </div>
                <p className="text-base font-extrabold text-[#0F1B33] mt-1">
                  {selectedVehicle.capacity} Kursi
                </p>
                <p className="text-[10px] font-semibold text-[#013684] mt-0.5">
                  Maks. {maxLoad.toLocaleString('id-ID')} kg
                </p>
              </div>

              {/* Energi / BBM / Baterai EV */}
              <div
                className={`p-3 rounded-xl border ${
                  isEV
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-[#F8FAFC] border-[#E3E8F0]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[#5B6B85] text-[11px] font-medium">
                  {isEV ? (
                    <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Fuel className="w-3.5 h-3.5 text-[#013684]" />
                  )}
                  <span>{isEV ? 'Baterai & Jangkauan EV' : 'Jenis BBM & Tangki'}</span>
                </div>
                <p
                  className={`text-base font-extrabold mt-1 ${
                    isEV ? 'text-emerald-800' : 'text-[#0F1B33]'
                  }`}
                >
                  {isEV
                    ? `${selectedVehicle.fuelPercent}% • ${selectedVehicle.evRangeKm || 420} km`
                    : `${selectedVehicle.fuelPercent}%`}
                </p>
                <p className="text-[10px] text-[#5B6B85] mt-0.5 truncate">
                  {selectedVehicle.fuelType}
                </p>
              </div>

              {/* Jatuh Tempo STNK & KIR */}
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                <div className="flex items-center gap-1.5 text-[#5B6B85] text-[11px] font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[#013684]" />
                  <span>STNK &amp; Servis</span>
                </div>
                <p
                  className={`text-xs font-extrabold mt-1 ${
                    stnkAlert === 'lewat'
                      ? 'text-red-600'
                      : stnkAlert === 'mendekati'
                      ? 'text-amber-600'
                      : 'text-[#0F1B33]'
                  }`}
                >
                  STNK: {selectedVehicle.taxExpiryDate}
                </p>
                <p className="text-[10px] text-[#5B6B85] mt-0.5">
                  KIR: {selectedVehicle.kirExpiryDate}
                </p>
              </div>
            </div>

            {/* 7 Detail Tabs Navigation */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[#E3E8F0]">
              {[
                { id: 'ringkasan', label: 'Ringkasan', icon: Info },
                { id: 'spesifikasi', label: 'Spesifikasi', icon: Car },
                { id: 'riwayat_checksheet', label: `Riwayat Checksheet (${vehicleChecksheets.length || 2})`, icon: ClipboardCheck },
                { id: 'riwayat_trip', label: `Riwayat Trip (${vehicleTrips.length})`, icon: Route },
                { id: 'riwayat_servis', label: `Riwayat Servis (${vehicleServices.length})`, icon: Wrench },
                { id: 'dokumen', label: 'Dokumen (STNK, KIR, Asuransi)', icon: FileText },
                { id: 'biaya_bbm', label: 'Biaya & Konsumsi BBM', icon: TrendingUp },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeDetailTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveDetailTab(t.id as DetailTab)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-[#013684] text-white shadow-xs'
                        : 'text-[#5B6B85] hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* TAB 1: RINGKASAN */}
        {activeDetailTab === 'ringkasan' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-[#0F1B33] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#013684]" />
                <span>Ringkasan Kesiapan &amp; Kesehatan Armada</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC]">
                  <span className="text-[11px] text-[#5B6B85] block">Indeks Kelaikan Jalan</span>
                  <span className="text-lg font-extrabold text-emerald-700 mt-0.5 block">
                    {selectedVehicle.status === 'diblokir' ? '68% (Diblokir)' : '96% (Prima)'}
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">Inspeksi harian P2H terpenuhi</span>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC]">
                  <span className="text-[11px] text-[#5B6B85] block">Sisa Jarak ke Servis Berkala</span>
                  <span
                    className={`text-lg font-extrabold mt-0.5 block ${
                      kmToService <= 1000 ? 'text-red-600' : 'text-[#0F1B33]'
                    }`}
                  >
                    {kmToService.toLocaleString('id-ID')} km
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">
                    Target KM: {selectedVehicle.nextServiceKm.toLocaleString('id-ID')} km
                  </span>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC]">
                  <span className="text-[11px] text-[#5B6B85] block">Rata-Rata Efisiensi Bulan Ini</span>
                  <span className="text-lg font-extrabold text-[#013684] mt-0.5 block">
                    {baseEfficiency} {efficiencyUnit}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-semibold">
                    Sesuai standar pabrikan
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F4F6FA] border border-[#E3E8F0] space-y-2">
                <h4 className="text-xs font-bold text-[#0F1B33]">Catatan Operasional Unit</h4>
                <p className="text-xs text-[#5B6B85] leading-relaxed">
                  Unit <strong>{selectedVehicle.brand} {selectedVehicle.model}</strong> ({selectedVehicle.nopol}) berada dalam kelompok{' '}
                  <strong>{grp}</strong> dengan pangkalan utama di <strong>{selectedVehicle.poolLocation}</strong>. Memiliki kapasitas angkut{' '}
                  <strong>{selectedVehicle.capacity} penumpang (kursi)</strong> dan beban muatan maksimum{' '}
                  <strong>{maxLoad.toLocaleString('id-ID')} kg</strong>.
                  {isEV && (
                    <span className="text-emerald-700 font-semibold">
                      {' '}Unit kendaraan listrik murni (Battery Electric Vehicle) dengan kapasitas baterai {selectedVehicle.batteryKwh || 68.5} kWh dan daya jelajah hingga {selectedVehicle.evRangeKm || 420} km sekali pengisian penuh.
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#0F1B33] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#013684]" />
                <span>Jadwal Pemeliharaan &amp; Legalitas</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl border border-[#E3E8F0] flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#0F1B33]">Jatuh Tempo STNK</p>
                    <p className="text-[11px] text-[#5B6B85]">Pajak Tahunan Samsat Jatim</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      stnkAlert === 'lewat'
                        ? 'bg-red-100 text-red-700'
                        : stnkAlert === 'mendekati'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {selectedVehicle.taxExpiryDate}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-[#E3E8F0] flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#0F1B33]">Jatuh Tempo Uji KIR</p>
                    <p className="text-[11px] text-[#5B6B85]">Dishub berkala 6 bulanan</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      kirAlert === 'lewat'
                        ? 'bg-red-100 text-red-700'
                        : kirAlert === 'mendekati'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-[#0F1B33]'
                    }`}
                  >
                    {selectedVehicle.kirExpiryDate}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-[#E3E8F0] flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#0F1B33]">Servis Berkala Berikutnya</p>
                    <p className="text-[11px] text-[#5B6B85]">
                      Terakhir: {selectedVehicle.lastServiceDate}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-[#013684] block">
                      {selectedVehicle.nextServiceKm.toLocaleString('id-ID')} KM
                    </span>
                    <span className="text-[10px] text-[#5B6B85]">
                      {selectedVehicle.nextServiceDate || '2027-01-15'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SPESIFIKASI */}
        {activeDetailTab === 'spesifikasi' && (
          <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F1B33]">
                Spesifikasi Teknis &amp; Kapasitas Kendaraan
              </h3>
              <span className="text-xs text-[#5B6B85]">
                VIN: <strong className="font-mono text-[#0F1B33]">{selectedVehicle.vinNumber || 'MHFIPG2026001928'}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                { label: 'Kelompok Kendaraan', value: grp },
                { label: 'Merek & Model', value: `${selectedVehicle.brand} ${selectedVehicle.model}` },
                { label: 'Nomor Polisi (Plat)', value: selectedVehicle.nopol },
                { label: 'Tahun Perakitan', value: `${selectedVehicle.year}${selectedVehicle.year === 2026 ? ' (Unit Baru 2026)' : ''}` },
                { label: 'Kapasitas Penumpang (Kursi)', value: `${selectedVehicle.capacity} Kursi Penumpang` },
                { label: 'Muatan Maksimum (Kg)', value: `${maxLoad.toLocaleString('id-ID')} kg` },
                {
                  label: isEV ? 'Sistem Penggerak & Baterai' : 'Jenis Bahan Bakar (BBM)',
                  value: isEV
                    ? `${selectedVehicle.fuelType} • Baterai ${selectedVehicle.batteryKwh || 68.5} kWh (Jangkauan ${selectedVehicle.evRangeKm || 420} km)`
                    : selectedVehicle.fuelType,
                },
                { label: 'Transmisi', value: selectedVehicle.transmission || 'Automatic CVT' },
                { label: 'Warna Bodi', value: selectedVehicle.color || 'Putih Metalik' },
                { label: 'Nomor Rangka (VIN)', value: selectedVehicle.vinNumber || 'MHFIPG2026008192' },
                { label: 'Nomor Mesin', value: selectedVehicle.engineNumber || '2GD-FTV-882910' },
                { label: 'Lokasi Pool Pangkalan', value: selectedVehicle.poolLocation },
              ].map((spec, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <span className="text-[11px] text-[#5B6B85] block">{spec.label}</span>
                  <span className="text-xs font-bold text-[#0F1B33] mt-1 block">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: RIWAYAT TRIP */}
        {activeDetailTab === 'riwayat_trip' && (
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">Riwayat Perjalanan (Trip Log)</h3>
                <p className="text-xs text-[#5B6B85]">
                  Daftar penugasan operasional dan perjalanan unit {selectedVehicle.nopol}
                </p>
              </div>
              <ExportButton
                filename={`riwayat-trip-${selectedVehicle.nopol}`}
                dataTitle={`Riwayat Trip ${selectedVehicle.nopol}`}
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3 px-4 font-semibold">Kode Order</th>
                    <th className="py-3 px-4 font-semibold">Tanggal &amp; Jam</th>
                    <th className="py-3 px-4 font-semibold">Pemesan &amp; Dept</th>
                    <th className="py-3 px-4 font-semibold">Driver</th>
                    <th className="py-3 px-4 font-semibold">Rute Perjalanan</th>
                    <th className="py-3 px-4 font-semibold">Jarak &amp; Energi</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {vehicleTrips.map((trp) => (
                    <tr key={trp.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3 px-4 font-mono font-bold text-[#013684]">{trp.code}</td>
                      <td className="py-3 px-4 text-[#0F1B33]">{trp.date}</td>
                      <td className="py-3 px-4 font-medium text-[#0F1B33]">{trp.requester}</td>
                      <td className="py-3 px-4 text-[#5B6B85]">{trp.driver}</td>
                      <td className="py-3 px-4 text-[#0F1B33]">{trp.route}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#0F1B33] block">{trp.distanceKm} km</span>
                        <span className="text-[10px] text-[#5B6B85]">{trp.fuelUsed}</span>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={trp.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: RIWAYAT SERVIS */}
        {activeDetailTab === 'riwayat_servis' && (
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">
                  Riwayat Pemeliharaan Berkala &amp; Perbaikan (Work Order)
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Catatan servis resmi, penggantian suku cadang, dan pemeliharaan preventif
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3 px-4 font-semibold">No. Work Order</th>
                    <th className="py-3 px-4 font-semibold">Tanggal</th>
                    <th className="py-3 px-4 font-semibold">Jenis Pekerjaan Servis</th>
                    <th className="py-3 px-4 font-semibold">KM Odometer</th>
                    <th className="py-3 px-4 font-semibold">Bengkel / Vendor</th>
                    <th className="py-3 px-4 font-semibold">Biaya (Rp)</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {vehicleServices.map((srv) => (
                    <tr key={srv.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3 px-4 font-mono font-bold text-[#013684]">{srv.woNumber}</td>
                      <td className="py-3 px-4 text-[#0F1B33]">{srv.date}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#0F1B33] block">{srv.type}</span>
                        <span className="text-[11px] text-[#5B6B85]">{srv.notes}</span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F1B33]">
                        {srv.odometer.toLocaleString('id-ID')} km
                      </td>
                      <td className="py-3 px-4 text-[#5B6B85]">{srv.vendor}</td>
                      <td className="py-3 px-4 font-bold text-[#0F1B33]">
                        Rp {srv.cost.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={srv.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: DOKUMEN (STNK, KIR, ASURANSI) */}
        {activeDetailTab === 'dokumen' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* STNK */}
            <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#013684] text-xs font-bold">
                    STNK &amp; PKB
                  </span>
                  <StatusBadge status={stnkAlert} label={stnkAlert === 'aman' ? 'Aktif & Sah' : stnkAlert === 'mendekati' ? 'Segera Habis' : 'Terlambat'} />
                </div>
                <h4 className="text-sm font-bold text-[#0F1B33]">
                  Surat Tanda Nomor Kendaraan
                </h4>
                <div className="space-y-1 text-xs text-[#5B6B85] pt-2 border-t border-[#E3E8F0]">
                  <p className="flex justify-between">
                    <span>Atas Nama:</span>
                    <strong className="text-[#0F1B33]">PT Indoprima Gemilang</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Nomor Polisi:</span>
                    <strong className="font-mono text-[#0F1B33]">{selectedVehicle.nopol}</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Jatuh Tempo Pajak:</span>
                    <strong className="text-[#0F1B33]">{selectedVehicle.taxExpiryDate}</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Samsat Terdaftar:</span>
                    <strong className="text-[#0F1B33]">Polda Jatim - Surabaya Barat</strong>
                  </p>
                </div>
              </div>
              <button className="w-full py-2 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-xs font-bold text-[#013684] flex items-center justify-center gap-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Salinan Digital STNK (PDF)</span>
              </button>
            </div>

            {/* KIR */}
            <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold">
                    Uji Berkala KIR
                  </span>
                  <StatusBadge
                    status={selectedVehicle.kirExpiryDate === '-' ? 'nonaktif' : kirAlert}
                    label={
                      selectedVehicle.kirExpiryDate === '-'
                        ? 'Tidak Wajib KIR'
                        : kirAlert === 'aman'
                        ? 'Lulus Uji Berkala'
                        : 'Perlu Perpanjangan'
                    }
                  />
                </div>
                <h4 className="text-sm font-bold text-[#0F1B33]">
                  Kartu Uji Berkala Kendaraan (Dishub)
                </h4>
                <div className="space-y-1 text-xs text-[#5B6B85] pt-2 border-t border-[#E3E8F0]">
                  <p className="flex justify-between">
                    <span>Nomor Buku KIR:</span>
                    <strong className="font-mono text-[#0F1B33]">
                      {selectedVehicle.kirExpiryDate === '-' ? '-' : `SB-2026-${selectedVehicle.id.toUpperCase()}`}
                    </strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Masa Berlaku KIR:</span>
                    <strong className="text-[#0F1B33]">{selectedVehicle.kirExpiryDate}</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Daya Angkut Muatan:</span>
                    <strong className="text-[#0F1B33]">{maxLoad.toLocaleString('id-ID')} kg</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>UPTD Pengujian:</span>
                    <strong className="text-[#0F1B33]">Dishub Tandes Surabaya</strong>
                  </p>
                </div>
              </div>
              <button className="w-full py-2 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-xs font-bold text-[#013684] flex items-center justify-center gap-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Sertifikat Uji KIR (PDF)</span>
              </button>
            </div>

            {/* ASURANSI */}
            <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 text-xs font-bold">
                    Polis Asuransi
                  </span>
                  <StatusBadge status="aman" label="Proteksi Aktif" />
                </div>
                <h4 className="text-sm font-bold text-[#0F1B33]">
                  {selectedVehicle.insuranceProvider || 'Garda Oto Corporate All-Risk'}
                </h4>
                <div className="space-y-1 text-xs text-[#5B6B85] pt-2 border-t border-[#E3E8F0]">
                  <p className="flex justify-between">
                    <span>Nomor Polis:</span>
                    <strong className="font-mono text-[#0F1B33]">
                      {selectedVehicle.insurancePolicyNumber || 'POL-CORP-2026-88120'}
                    </strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Berlaku Sampai:</span>
                    <strong className="text-[#0F1B33]">
                      {selectedVehicle.insuranceExpiryDate || selectedVehicle.taxExpiryDate}
                    </strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Cakupan Pertanggungan:</span>
                    <strong className="text-[#0F1B33]">Comprehensive + TJH Pihak Ke-3</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Hotline Darurat 24 Jam:</span>
                    <strong className="text-[#013684]">1500-112 (ERA Garda Siaga)</strong>
                  </p>
                </div>
              </div>
              <button className="w-full py-2 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-xs font-bold text-[#013684] flex items-center justify-center gap-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Unduh E-Policy Asuransi (PDF)</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 6: BIAYA DAN KONSUMSI BBM + GRAFIK KONSUMSI KM/L PER BULAN */}
        {activeDetailTab === 'biaya_bbm' && (
          <div className="space-y-5">
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Rata-Rata Konsumsi Bulan Ini</span>
                <p className="text-xl font-extrabold text-[#013684] mt-1">
                  {baseEfficiency} {efficiencyUnit}
                </p>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  +2.4% lebih hemat vs bulan lalu
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">
                  {isEV ? 'Total Biaya Charging (Okt 2026)' : 'Total Biaya BBM (Okt 2026)'}
                </span>
                <p className="text-xl font-extrabold text-[#0F1B33] mt-1">
                  Rp {(monthlyFuelChartData[9].biayaJuta * 1000000).toLocaleString('id-ID')}
                </p>
                <span className="text-[11px] text-[#5B6B85]">
                  Jarak tempuh: {monthlyFuelChartData[9].jarakKm.toLocaleString('id-ID')} km
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Biaya Energi per KM</span>
                <p className="text-xl font-extrabold text-[#0F1B33] mt-1">
                  Rp {isEV ? '410' : grp === 'Truk' ? '1.850' : grp === 'Sepeda Motor' ? '240' : '980'} / km
                </p>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  Di bawah plafon cost center GA
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                <span className="text-xs text-[#5B6B85]">Total Biaya Pemeliharaan YTD</span>
                <p className="text-xl font-extrabold text-[#0F1B33] mt-1">
                  Rp {(vehicleServices.reduce((acc, s) => acc + s.cost, 0)).toLocaleString('id-ID')}
                </p>
                <span className="text-[11px] text-[#5B6B85]">
                  {vehicleServices.length} Work Order selesai
                </span>
              </div>
            </div>

            {/* Grafik Konsumsi km/L per Bulan */}
            <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0F1B33]">
                    Grafik Konsumsi {efficiencyUnit} per Bulan (Januari – Oktober 2026)
                  </h3>
                  <p className="text-xs text-[#5B6B85]">
                    Perbandingan realisasi efisiensi bahan bakar/energi ({efficiencyUnit}) terhadap standar ideal pabrikan serta pengeluaran bulanan
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#013684]">
                    <span className="w-3 h-3 rounded-xs bg-[#013684] inline-block" />
                    Realisasi ({efficiencyUnit})
                  </span>
                  <span className="flex items-center gap-1.5 font-semibold text-amber-600">
                    <span className="w-4 h-0.5 bg-amber-500 inline-block border-t border-dashed border-amber-500" />
                    Target Ideal ({baseEfficiency} {efficiencyUnit})
                  </span>
                </div>
              </div>

              {/* Custom Interactive Bar + Target Line Chart */}
              <div className="relative pt-6 pb-2 px-2">
                <div
                  className="absolute left-4 right-4 border-t-2 border-dashed border-amber-500 z-10 pointer-events-none flex justify-end"
                  style={{ bottom: '68%' }}
                >
                  <span className="bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-md -mt-3">
                    Standar Ideal: {baseEfficiency} {efficiencyUnit}
                  </span>
                </div>

                <div className="grid grid-cols-10 gap-2 sm:gap-3 items-end h-56 pt-4 border-b border-[#E3E8F0]">
                  {monthlyFuelChartData.map((d) => {
                    const maxVal = baseEfficiency * 1.25;
                    const heightPct = Math.min(95, Math.max(25, Math.round((d.realisasi / maxVal) * 100)));
                    const isAboveTarget = d.realisasi >= d.target;

                    return (
                      <div
                        key={d.bulan}
                        className="flex flex-col items-center justify-end h-full group relative"
                      >
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-14 z-20 bg-[#0F1B33] text-white text-[10px] rounded-lg px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                          <p className="font-bold text-sky-300">{d.bulan} 2026</p>
                          <p>
                            Efisiensi: <strong>{d.realisasi} {efficiencyUnit}</strong>
                          </p>
                          <p>
                            Biaya: <strong>Rp {d.biayaJuta.toFixed(2)} Jt</strong> ({d.jarakKm} km)
                          </p>
                        </div>

                        <span className="text-[10px] font-extrabold text-[#0F1B33] mb-1">
                          {d.realisasi}
                        </span>

                        <div
                          className={`w-full max-w-[38px] rounded-t-lg transition-all duration-300 ${
                            isAboveTarget
                              ? 'bg-gradient-to-t from-[#013684] to-[#2E7BE6] group-hover:from-emerald-700 group-hover:to-emerald-500'
                              : 'bg-gradient-to-t from-[#0A2457] to-[#013684] opacity-85'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-10 gap-2 sm:gap-3 pt-2 text-center">
                  {monthlyFuelChartData.map((d) => (
                    <div key={d.bulan}>
                      <span className="text-xs font-bold text-[#0F1B33] block">{d.bulan}</span>
                      <span className="text-[10px] text-[#5B6B85] block">
                        Rp {d.biayaJuta} Jt
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: RIWAYAT CHECKSHEET */}
        {activeDetailTab === 'riwayat_checksheet' && (
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33] flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#013684]" />
                  <span>Riwayat Checksheet Pre-Trip &amp; Post-Trip — {selectedVehicle.nopol}</span>
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Klik baris untuk meninjau hasil pemeriksaan 27 titik atau navigasi ke halaman Checksheet Kendaraan
                </p>
              </div>
              {onNavigateChecksheet && (
                <button
                  onClick={() => onNavigateChecksheet(selectedVehicle.blockedChecksheetId)}
                  className="px-3.5 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Semua Checksheet Kendaraan</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3 px-4 font-semibold">Kode Trip</th>
                    <th className="py-3 px-4 font-semibold">Jenis</th>
                    <th className="py-3 px-4 font-semibold">Waktu Isi</th>
                    <th className="py-3 px-4 font-semibold">Driver Pemeriksa</th>
                    <th className="py-3 px-4 font-semibold">KM Odometer</th>
                    <th className="py-3 px-4 font-semibold">{isEV ? 'Level Baterai' : 'Level BBM'}</th>
                    <th className="py-3 px-4 font-semibold">Hasil (OK / Perhatian / NG)</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {(vehicleChecksheets.length > 0
                    ? vehicleChecksheets
                    : [
                        {
                          id: 'cs-hist-fallback-1',
                          tripCode: 'TRP/2026/10/0182',
                          orderId: 'ord-01',
                          type: 'Pre-Trip' as const,
                          vehicleId: selectedVehicle.id,
                          nopol: selectedVehicle.nopol,
                          vehicleName: `${selectedVehicle.brand} ${selectedVehicle.model}`,
                          vehicleGroup: grp,
                          isEV,
                          driverId: 'drv-01',
                          driverName: 'Agus Setiawan',
                          submittedAt: '2026-10-20 07:10',
                          date: '2026-10-20',
                          odometerKm: selectedVehicle.odometerKm - 85,
                          odometerPhoto: selectedVehicle.image,
                          fuelOrBatteryPercent: selectedVehicle.fuelPercent,
                          okCount: 27,
                          attentionCount: 0,
                          ngCount: 0,
                          submissionStatus: 'Lengkap' as const,
                          isVehicleBlocked: false,
                        },
                      ]
                  ).map((cs) => (
                    <tr
                      key={cs.id}
                      onClick={() => onOpenChecksheet && onOpenChecksheet(cs as VehicleChecksheet)}
                      className="hover:bg-[#F4F6FA] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-[#013684]">{cs.tripCode}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                            cs.type === 'Pre-Trip'
                              ? 'bg-blue-50 text-[#013684] border border-blue-200'
                              : 'bg-purple-50 text-purple-800 border border-purple-200'
                          }`}
                        >
                          {cs.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#0F1B33]">{cs.submittedAt}</td>
                      <td className="py-3 px-4 font-semibold text-[#0F1B33]">{cs.driverName}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#0F1B33]">
                        {(cs.odometerKm ?? 0) > 0
                          ? `${(cs.odometerKm ?? 0).toLocaleString('id-ID')} km`
                          : '-'}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#0F1B33]">
                        {cs.isEV
                          ? `⚡ ${cs.fuelOrBatteryPercent ?? 0}% Baterai`
                          : `⛽ ${cs.fuelOrBatteryPercent ?? 0}% BBM`}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                            {cs.okCount} OK
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold text-[11px]">
                            {cs.attentionCount} Perhatian
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                              cs.ngCount > 0 ? 'bg-[#EE020E] text-white' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {cs.ngCount} NG
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              cs.submissionStatus === 'Lengkap'
                                ? 'bg-emerald-100 text-emerald-800'
                                : cs.submissionStatus === 'Terlambat'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {cs.submissionStatus}
                          </span>
                          {cs.isVehicleBlocked && (
                            <span className="px-2 py-0.5 rounded-full bg-[#EE020E] text-white text-[10px] font-extrabold">
                              Diblokir
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenChecksheet) onOpenChecksheet(cs as VehicleChecksheet);
                            else if (onNavigateChecksheet) onNavigateChecksheet(cs.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#E6EEFB] text-[#013684] hover:bg-[#013684] hover:text-white font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL EDIT KENDARAAN (Hanya untuk IRGA Mgmt) */}
        {isEditModalOpen && editFormData && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-xl w-full overflow-hidden">
              <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-4 h-4" />
                  <h3 className="text-sm font-bold">
                    Edit Master Data Kendaraan — {editFormData.nopol}
                  </h3>
                </div>
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">Nomor Polisi (Plat)</label>
                    <input
                      type="text"
                      value={editFormData.nopol}
                      onChange={(e) => setEditFormData({ ...editFormData, nopol: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">Status Operasional</label>
                    <select
                      value={editFormData.status}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          status: e.target.value as Vehicle['status'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                    >
                      <option value="tersedia">Tersedia</option>
                      <option value="dipakai">Sedang Dipakai</option>
                      <option value="perawatan">Service / Perawatan</option>
                      <option value="diblokir">Diblokir</option>
                      <option value="nonaktif">Nonaktif</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">KM Terakhir (Odometer)</label>
                    <input
                      type="number"
                      value={editFormData.odometerKm}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, odometerKm: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">Servis Berikutnya (KM)</label>
                    <input
                      type="number"
                      value={editFormData.nextServiceKm}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, nextServiceKm: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">Jatuh Tempo STNK</label>
                    <input
                      type="date"
                      value={editFormData.taxExpiryDate}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, taxExpiryDate: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">Lokasi Basis Pool</label>
                    <select
                      value={editFormData.poolLocation}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, poolLocation: e.target.value })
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
                    <label className="font-bold text-[#0F1B33] block mb-1">Kapasitas Penumpang (Kursi)</label>
                    <input
                      type="number"
                      value={editFormData.capacity}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, capacity: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#0F1B33] block mb-1">Muatan Maksimum (kg)</label>
                    <input
                      type="number"
                      value={editFormData.maxLoadKg || maxLoad}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, maxLoadKg: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Perubahan</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // MAIN DATA KENDARAAN LIST / GALLERY VIEW
  // ============================================================================
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33]">Data Kendaraan</h1>
          <p className="text-xs text-[#5B6B85] mt-0.5">
            Inventaris terpadu {vehicles.length} unit armada operasional, unit tamu/VIP, truk logistik, dan sepeda motor PT Indoprima Gemilang
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Toggle Galeri Kartu | Tabel */}
          <div className="inline-flex rounded-xl bg-white p-1 border border-[#E3E8F0] shadow-2xs">
            <button
              onClick={() => setViewMode('gallery')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'gallery'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Galeri Kartu</span>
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
            filename="data-armada-kendaraan-indoprima"
            dataTitle="Master Data Kendaraan PT Indoprima Gemilang"
          />

          {canEditVehicle && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Tambah Kendaraan</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Tab Kelompok + Tab Semua (24) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-stretch">
        {/* Tab Semua */}
        <button
          onClick={() => setActiveGroupTab('Semua')}
          className={`h-full min-h-[88px] min-w-0 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between box-border ${
            activeGroupTab === 'Semua'
              ? 'bg-[#013684] text-white border-[#013684] shadow-sm'
              : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:border-[#013684]/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full min-w-0">
            <span className="text-xs font-bold line-clamp-1">Semua Kelompok</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-extrabold shrink-0 tabular-nums ${
                activeGroupTab === 'Semua'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#E6EEFB] text-[#013684]'
              }`}
            >
              {groupCounts.Semua}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1.5 line-clamp-2 [overflow-wrap:anywhere] ${
              activeGroupTab === 'Semua' ? 'text-sky-100' : 'text-[#5B6B85]'
            }`}
          >
            Seluruh unit armada terdaftar ({groupCounts.Semua} unit)
          </p>
        </button>

        {/* Tab 1: Mobil Operasional Umum (8) */}
        <button
          onClick={() => setActiveGroupTab('Mobil Operasional Umum')}
          className={`h-full min-h-[88px] min-w-0 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between box-border ${
            activeGroupTab === 'Mobil Operasional Umum'
              ? 'bg-[#013684] text-white border-[#013684] shadow-sm'
              : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:border-[#013684]/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Car className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold line-clamp-1">Mobil Operasional Umum</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-extrabold shrink-0 tabular-nums ${
                activeGroupTab === 'Mobil Operasional Umum'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#E6EEFB] text-[#013684]'
              }`}
            >
              {groupCounts['Mobil Operasional Umum']}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1.5 line-clamp-2 [overflow-wrap:anywhere] ${
              activeGroupTab === 'Mobil Operasional Umum' ? 'text-sky-100' : 'text-[#5B6B85]'
            }`}
          >
            Innova Zenix, Avanza, Xpander, HiAce, Rush
          </p>
        </button>

        {/* Tab 2: Mobil Operasional Tamu (4) — dengan keterangan khusus Jaecoo J5 EV, Voxy, XL-7 */}
        <button
          onClick={() => setActiveGroupTab('Mobil Operasional Tamu')}
          className={`h-full min-h-[88px] min-w-0 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between box-border ${
            activeGroupTab === 'Mobil Operasional Tamu'
              ? 'bg-[#013684] text-white border-[#013684] shadow-sm'
              : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:border-[#013684]/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Crown className="w-4 h-4 shrink-0 text-amber-400" />
              <span className="text-xs font-bold line-clamp-1">Mobil Operasional Tamu</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-extrabold shrink-0 tabular-nums ${
                activeGroupTab === 'Mobil Operasional Tamu'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {groupCounts['Mobil Operasional Tamu']}
            </span>
          </div>
          <p
            className={`text-[10px] font-semibold mt-1.5 leading-snug line-clamp-2 [overflow-wrap:anywhere] ${
              activeGroupTab === 'Mobil Operasional Tamu' ? 'text-emerald-200' : 'text-[#013684]'
            }`}
          >
            Unit baru dan unit tamu: Jaecoo J5 EV, Voxy, XL-7
          </p>
        </button>

        {/* Tab 3: Truk (7) */}
        <button
          onClick={() => setActiveGroupTab('Truk')}
          className={`h-full min-h-[88px] min-w-0 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between box-border ${
            activeGroupTab === 'Truk'
              ? 'bg-[#013684] text-white border-[#013684] shadow-sm'
              : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:border-[#013684]/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Truck className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold line-clamp-1">Truk</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-extrabold shrink-0 tabular-nums ${
                activeGroupTab === 'Truk'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#E6EEFB] text-[#013684]'
              }`}
            >
              {groupCounts.Truk}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1.5 line-clamp-2 [overflow-wrap:anywhere] ${
              activeGroupTab === 'Truk' ? 'text-sky-100' : 'text-[#5B6B85]'
            }`}
          >
            Canter Box, Elf Wingbox, Dutro, Traga, Blind Van
          </p>
        </button>

        {/* Tab 4: Sepeda Motor (5) */}
        <button
          onClick={() => setActiveGroupTab('Sepeda Motor')}
          className={`h-full min-h-[88px] min-w-0 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between box-border ${
            activeGroupTab === 'Sepeda Motor'
              ? 'bg-[#013684] text-white border-[#013684] shadow-sm'
              : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:border-[#013684]/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2 w-full min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Bike className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold line-clamp-1">Sepeda Motor</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-extrabold shrink-0 tabular-nums ${
                activeGroupTab === 'Sepeda Motor'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#E6EEFB] text-[#013684]'
              }`}
            >
              {groupCounts['Sepeda Motor']}
            </span>
          </div>
          <p
            className={`text-[11px] mt-1.5 line-clamp-2 [overflow-wrap:anywhere] ${
              activeGroupTab === 'Sepeda Motor' ? 'text-sky-100' : 'text-[#5B6B85]'
            }`}
          >
            Vario 160, PCX 160, NMAX 155, BeAT, Supra X
          </p>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari plat nomor, merek, model (Jaecoo J5 EV, Voxy, XL-7, Canter)..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33]"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={poolFilter}
            onChange={(e) => setPoolFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33]"
          >
            <option value="semua">Semua Lokasi Basis / Pool</option>
            {OFFICIAL_PLANTS.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33]"
          >
            <option value="semua">Semua Status</option>
            <option value="tersedia">Tersedia</option>
            <option value="dipakai">Dipakai</option>
            <option value="perawatan">Service / Perawatan</option>
            <option value="diblokir">Diblokir</option>
          </select>
        </div>

        <div className="md:col-span-2 text-right text-xs text-[#5B6B85]">
          Menampilkan <strong className="text-[#0F1B33]">{filteredVehicles.length}</strong> dari{' '}
          <strong>{vehicles.length}</strong> unit
        </div>
      </div>

      {/* GALLERY CARD VIEW */}
      {viewMode === 'gallery' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
          {filteredVehicles.map((veh) => {
            const grp = getVehicleGroup(veh);
            const maxLoad = getVehicleMaxLoadKg(veh, grp);
            const isEV = isElectricVehicle(veh);
            const isNew2026 = veh.year === 2026;
            const stnkStatus = getExpiryStatus(veh.taxExpiryDate);
            const kmRemaining = veh.nextServiceKm - veh.odometerKm;

            return (
              <div
                key={veh.id}
                onClick={() => handleSelectVehicle(veh)}
                className="h-full min-w-0 bg-white rounded-2xl border border-[#E3E8F0] hover:border-[#013684] shadow-xs hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col justify-between group box-border"
              >
                <div>
                  {/* Card Top Image & Badges */}
                  <div className="relative h-40 bg-slate-900 overflow-hidden">
                    <img
                      src={veh.image}
                      alt={`${veh.brand} ${veh.model}`}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F1B33]/85 via-transparent to-black/30" />

                    {/* Top Left: Vehicle Type Icon + Group */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                        {renderGroupIcon(grp, 'w-3.5 h-3.5 text-sky-300')}
                        <span>{grp}</span>
                      </span>
                    </div>

                    {/* Top Right: Status Badge */}
                    <div className="absolute top-2.5 right-2.5">
                      <StatusBadge status={veh.status} />
                    </div>

                    {/* Bottom Left: Plate & Year + Special Badges ("EV" hijau & "Baru 2026") */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold bg-white text-[#013684] px-2.5 py-1 rounded-lg shadow-xs">
                        {veh.nopol}
                      </span>

                      <div className="flex items-center gap-1">
                        {isEV && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500 text-white shadow-xs">
                            <Zap className="w-3 h-3 fill-white" />
                            EV
                          </span>
                        )}
                        {isNew2026 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#013684] text-white border border-sky-300/40 shadow-xs">
                            Baru 2026
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    {/* Brand, Model & Year */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#5B6B85]">
                        <span className="font-semibold">{veh.brand} • Tahun {veh.year}</span>
                        <span className="truncate max-w-[130px] flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-[#013684] shrink-0" />
                          {veh.poolLocation.split('-')[0].trim()}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#0F1B33] group-hover:text-[#013684] transition-colors mt-0.5 line-clamp-1">
                        {veh.brand} {veh.model}
                      </h3>
                    </div>

                    {/* Capacity Specs: Seats, Max Load (kg), Fuel/EV Range */}
                    <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#013684] shrink-0" />
                        <div>
                          <span className="text-[#5B6B85] block text-[10px]">Penumpang</span>
                          <strong className="text-[#0F1B33]">{veh.capacity} Kursi</strong>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Weight className="w-3.5 h-3.5 text-[#013684] shrink-0" />
                        <div>
                          <span className="text-[#5B6B85] block text-[10px]">Muatan Maks</span>
                          <strong className="text-[#0F1B33]">{maxLoad.toLocaleString('id-ID')} kg</strong>
                        </div>
                      </div>
                      <div className="col-span-2 pt-1.5 border-t border-[#E3E8F0] flex items-center justify-between">
                        {isEV ? (
                          <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                            <BatteryCharging className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              Listrik (EV) • Baterai {veh.fuelPercent}% (Jangkauan {veh.evRangeKm || 420} km)
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full">
                            <span className="flex items-center gap-1 text-[#0F1B33] font-semibold">
                              <Fuel className="w-3.5 h-3.5 text-[#013684]" />
                              {veh.fuelType}
                            </span>
                            <span className="text-[10px] font-bold text-[#013684] bg-[#E6EEFB] px-1.5 py-0.5 rounded">
                              BBM {veh.fuelPercent}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Odometer, STNK Expiry & Next Service */}
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#5B6B85] flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 text-[#5B6B85]" />
                          KM Terakhir:
                        </span>
                        <strong className="text-[#0F1B33] font-bold">
                          {veh.odometerKm.toLocaleString('id-ID')} km
                        </strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#5B6B85] flex items-center gap-1">
                          <Wrench className="w-3.5 h-3.5 text-[#5B6B85]" />
                          Servis Berikutnya:
                        </span>
                        <span
                          className={`font-semibold ${
                            kmRemaining <= 1000 ? 'text-red-600 font-bold' : 'text-[#0F1B33]'
                          }`}
                        >
                          {veh.nextServiceKm.toLocaleString('id-ID')} km
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#5B6B85] flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#5B6B85]" />
                          Jatuh Tempo STNK:
                        </span>
                        <span
                          className={`font-semibold ${
                            stnkStatus === 'lewat'
                              ? 'text-red-600 font-bold'
                              : stnkStatus === 'mendekati'
                              ? 'text-amber-600 font-bold'
                              : 'text-[#0F1B33]'
                          }`}
                        >
                          {veh.taxExpiryDate}
                        </span>
                      </div>
                    </div>

                    {/* Blocked Reason Alert Box on Card */}
                    {veh.status === 'diblokir' && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          const linked = checksheets.find((c) => c.id === veh.blockedChecksheetId || c.vehicleId === veh.id);
                          if (linked && onOpenChecksheet) {
                            onOpenChecksheet(linked);
                          } else if (onNavigateChecksheet) {
                            onNavigateChecksheet(veh.blockedChecksheetId);
                          }
                        }}
                        className="p-2.5 rounded-xl bg-red-50 border border-red-300 space-y-1 hover:bg-red-100/80 transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] font-extrabold text-[#EE020E]">
                          <span className="flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Diblokir (Checksheet NG)
                          </span>
                          <span className="underline flex items-center gap-0.5">
                            Buka Checksheet <ExternalLink className="w-2.5 h-2.5" />
                          </span>
                        </div>
                        <p className="text-[10px] text-red-950 font-medium line-clamp-2 leading-snug">
                          {veh.blockedReason || 'Item kritis NG pada pemeriksaan Pre-Trip'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E3E8F0] flex items-center justify-between text-xs">
                  <span className="text-[11px] font-bold text-[#013684] group-hover:underline">
                    Lihat Detail &amp; Riwayat Checksheet
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#013684] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                  <th className="py-3.5 px-4 font-semibold">Kendaraan &amp; Plat</th>
                  <th className="py-3.5 px-4 font-semibold">Kelompok &amp; Tahun</th>
                  <th className="py-3.5 px-4 font-semibold">Kapasitas (Kursi &amp; Kg)</th>
                  <th className="py-3.5 px-4 font-semibold">BBM / Listrik (EV)</th>
                  <th className="py-3.5 px-4 font-semibold">KM Terakhir &amp; Servis</th>
                  <th className="py-3.5 px-4 font-semibold">Jatuh Tempo STNK</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {filteredVehicles.map((veh) => {
                  const grp = getVehicleGroup(veh);
                  const maxLoad = getVehicleMaxLoadKg(veh, grp);
                  const isEV = isElectricVehicle(veh);
                  const isNew2026 = veh.year === 2026;

                  return (
                    <tr
                      key={veh.id}
                      onClick={() => handleSelectVehicle(veh)}
                      className="hover:bg-[#F4F6FA] cursor-pointer transition-colors group"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center shrink-0">
                            {renderGroupIcon(grp, 'w-4 h-4')}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-extrabold text-xs text-[#013684] group-hover:underline">
                                {veh.nopol}
                              </span>
                              {isEV && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  EV
                                </span>
                              )}
                              {isNew2026 && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 text-[#013684] border border-blue-200">
                                  Baru 2026
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-[#0F1B33] font-bold block">
                              {veh.brand} {veh.model}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#0F1B33] block">{grp}</span>
                        <span className="text-[11px] text-[#5B6B85]">
                          Tahun {veh.year} • {veh.poolLocation}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#0F1B33] block">
                          {veh.capacity} Kursi Penumpang
                        </span>
                        <span className="text-[11px] text-[#013684] font-semibold">
                          Maks. {maxLoad.toLocaleString('id-ID')} kg
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {isEV ? (
                          <div className="text-emerald-800 font-bold">
                            <span className="flex items-center gap-1">
                              <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                              Listrik (EV) • {veh.fuelPercent}%
                            </span>
                            <span className="text-[10px] text-emerald-700 block">
                              Jangkauan {veh.evRangeKm || 420} km
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="font-medium text-[#0F1B33] block">{veh.fuelType}</span>
                            <span className="text-[11px] text-[#5B6B85]">Tangki: {veh.fuelPercent}%</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#0F1B33] block">
                          {veh.odometerKm.toLocaleString('id-ID')} km
                        </span>
                        <span className="text-[10px] text-[#5B6B85]">
                          Servis: {veh.nextServiceKm.toLocaleString('id-ID')} km
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-[#0F1B33] block">
                          STNK: {veh.taxExpiryDate}
                        </span>
                        <span className="text-[10px] text-[#5B6B85]">KIR: {veh.kirExpiryDate}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        <StatusBadge status={veh.status} />
                        {veh.status === 'diblokir' && (
                          <div className="mt-1 max-w-[200px]">
                            <p className="text-[10px] text-red-700 font-semibold leading-tight line-clamp-2">
                              {veh.blockedReason || 'Item kritis NG (Pre-Trip)'}
                            </p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const linked = checksheets.find((c) => c.id === veh.blockedChecksheetId || c.vehicleId === veh.id);
                                if (linked && onOpenChecksheet) onOpenChecksheet(linked);
                                else if (onNavigateChecksheet) onNavigateChecksheet(veh.blockedChecksheetId);
                              }}
                              className="text-[10px] font-bold text-[#013684] hover:underline flex items-center gap-0.5 mt-0.5 cursor-pointer"
                            >
                              <span>Lihat Checksheet Terkait</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button className="p-1.5 rounded-lg text-[#013684] hover:bg-[#E6EEFB] transition-colors">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KENDARAAN BARU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-xl w-full overflow-hidden">
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                <h3 className="text-sm font-bold">Tambah Unit Kendaraan Baru ke Inventaris</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewVehicle} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Nomor Polisi (Plat) *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: L 1099 EV"
                    value={newVehicleForm.nopol}
                    onChange={(e) => setNewVehicleForm({ ...newVehicleForm, nopol: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Kelompok Kendaraan *</label>
                  <select
                    value={newVehicleForm.group}
                    onChange={(e) =>
                      setNewVehicleForm({ ...newVehicleForm, group: e.target.value as VehicleGroup })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                  >
                    <option value="Mobil Operasional Umum">Mobil Operasional Umum</option>
                    <option value="Mobil Operasional Tamu">Mobil Operasional Tamu</option>
                    <option value="Truk">Truk</option>
                    <option value="Sepeda Motor">Sepeda Motor</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Merek *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Jaecoo / Toyota / Isuzu"
                    value={newVehicleForm.brand}
                    onChange={(e) => setNewVehicleForm({ ...newVehicleForm, brand: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Model &amp; Tipe *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: J5 EV Luxury / Voxy 2.0"
                    value={newVehicleForm.model}
                    onChange={(e) => setNewVehicleForm({ ...newVehicleForm, model: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Tahun Perakitan</label>
                  <input
                    type="number"
                    value={newVehicleForm.year}
                    onChange={(e) =>
                      setNewVehicleForm({ ...newVehicleForm, year: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Lokasi Basis Pool</label>
                  <select
                    value={newVehicleForm.poolLocation}
                    onChange={(e) =>
                      setNewVehicleForm({ ...newVehicleForm, poolLocation: e.target.value })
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
                  <label className="font-bold text-[#0F1B33] block mb-1">Kapasitas Penumpang (Kursi)</label>
                  <input
                    type="number"
                    value={newVehicleForm.capacity}
                    onChange={(e) =>
                      setNewVehicleForm({ ...newVehicleForm, capacity: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#0F1B33] block mb-1">Muatan Maksimum (kg)</label>
                  <input
                    type="number"
                    value={newVehicleForm.maxLoadKg}
                    onChange={(e) =>
                      setNewVehicleForm({ ...newVehicleForm, maxLoadKg: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <input
                    type="checkbox"
                    id="isEvCheck"
                    checked={newVehicleForm.isEV}
                    onChange={(e) =>
                      setNewVehicleForm({ ...newVehicleForm, isEV: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <label htmlFor="isEvCheck" className="font-bold text-emerald-900 cursor-pointer">
                    Kendaraan Listrik Murni (EV) — Tampilkan Badge Hijau &quot;EV&quot; &amp; Indikator Jangkauan Baterai
                  </label>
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
                  <Plus className="w-3.5 h-3.5" />
                  <span>Simpan Unit Baru</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
