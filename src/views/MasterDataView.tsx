import React, { useState } from 'react';
import {
  Database,
  Car,
  Users,
  Building2,
  MapPin,
  ClipboardCheck,
  Plus,
  Search,
  CheckCircle2,
  Edit3,
  ArrowRight,
  Route,
  ShieldCheck,
  X,
} from 'lucide-react';
import { UserRole } from '../types';
import { INITIAL_VEHICLES, INITIAL_DRIVERS } from '../data/mockData';
import { ExportButton } from '../components/common/ExportButton';
import {
  OFFICIAL_PLANTS,
  PLANT_1_NAME,
  PLANT_2_NAME,
  PLANT_5_NAME,
  EXTERNAL_REFERENCE_LOCATIONS,
} from '../data/masterLocations';

interface MasterDataViewProps {
  currentRole: UserRole;
}

type MasterSubTab = 'kendaraan' | 'driver' | 'user_dept' | 'lokasi' | 'checksheet';

interface StandardLocationItem {
  id: string;
  city: string;
  locationName: string;
  fullLabel: string;
  address: string;
  category: 'Plant Utama' | 'Kantor Pusat' | 'Gudang' | 'Titik Eksternal';
  poolCapacity: number;
}

interface StandardDistanceItem {
  id: string;
  origin: string;
  destination: string;
  distanceKm: number;
  standardDurationMin: number;
  tollFeeRp: number;
  corridorNote: string;
}

interface DepartmentMasterItem {
  id: string;
  code: string;
  departmentName: string;
  costCenter: string;
  headOfDept: string;
  registeredUsers: number;
  monthlyBudgetRp: number;
  baseLocation: string;
}

interface ChecksheetTemplateItem {
  id: string;
  code: string;
  vehicleGroup: 'Mobil Operasional' | 'Truk & Pick Up' | 'Unit Listrik (EV)' | 'Sepeda Motor';
  section: string;
  parameterName: string;
  standardPassCriteria: string;
  isCriticalStop: boolean;
  requirePhotoOnNg: boolean;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({ currentRole }) => {
  const isMgmt = currentRole === 'MANAJERIAL_IRGA_UP';
  const [activeTab, setActiveTab] = useState<MasterSubTab>('lokasi');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Master Locations & Standard Distances State sourced from masterLocations.ts
  const [locations, setLocations] = useState<StandardLocationItem[]>([
    ...OFFICIAL_PLANTS.map((p, idx) => ({
      id: p.id,
      city: p.city,
      locationName: p.name,
      fullLabel: p.name,
      address: p.address,
      category: (idx === 1 ? 'Kantor Pusat' : 'Plant Utama') as StandardLocationItem['category'],
      poolCapacity: idx === 1 ? 12 : idx === 0 ? 7 : 5,
    })),
    ...EXTERNAL_REFERENCE_LOCATIONS.slice(0, 3).map((ext) => ({
      id: ext.id,
      city: ext.city,
      locationName: ext.name,
      fullLabel: `${ext.city} - ${ext.name}`,
      address: ext.address,
      category: 'Titik Eksternal' as const,
      poolCapacity: 0,
    })),
  ]);

  const [standardDistances, setStandardDistances] = useState<StandardDistanceItem[]>([
    {
      id: 'dist-1',
      origin: PLANT_2_NAME,
      destination: PLANT_5_NAME,
      distanceKm: 20,
      standardDurationMin: 35,
      tollFeeRp: 22500,
      corridorNote: 'Via Tol Surabaya–Gresik (Tandes – Kebomas)',
    },
    {
      id: 'dist-2',
      origin: PLANT_2_NAME,
      destination: PLANT_1_NAME,
      distanceKm: 112,
      standardDurationMin: 95,
      tollFeeRp: 112000,
      corridorNote: 'Via Tol Trans Jawa (Surabaya–Mojokerto–Kertosono–Nganjuk)',
    },
    {
      id: 'dist-3',
      origin: PLANT_5_NAME,
      destination: PLANT_1_NAME,
      distanceKm: 116,
      standardDurationMin: 105,
      tollFeeRp: 126500,
      corridorNote: 'Via Tol KLBM – Sumo – Kertosono – Nganjuk',
    },
    {
      id: 'dist-4',
      origin: PLANT_2_NAME,
      destination: 'Sidoarjo - Bandara Internasional Juanda',
      distanceKm: 26,
      standardDurationMin: 38,
      tollFeeRp: 19000,
      corridorNote: 'Via Tol Dupak – Waru – Juanda',
    },
    {
      id: 'dist-5',
      origin: PLANT_2_NAME,
      destination: 'Surabaya - Pelabuhan Tanjung Perak',
      distanceKm: 14,
      standardDurationMin: 28,
      tollFeeRp: 14500,
      corridorNote: 'Via Tol Dupak – Tanjung Perak',
    },
  ]);

  const [departments] = useState<DepartmentMasterItem[]>([
    {
      id: 'dep-1',
      code: 'DEPT-PROD-01',
      departmentName: 'Produksi Brikelining & Headquarter',
      costCenter: 'CC-4011-PROD',
      headOfDept: 'Ir. Bagus Pratama',
      registeredUsers: 28,
      monthlyBudgetRp: 15000000,
      baseLocation: PLANT_2_NAME,
    },
    {
      id: 'dep-2',
      code: 'DEPT-LOG-02',
      departmentName: 'Gudang & Logistik',
      costCenter: 'CC-4500-LOG',
      headOfDept: 'Hendra Wijaya, S.Log.',
      registeredUsers: 19,
      monthlyBudgetRp: 22000000,
      baseLocation: PLANT_2_NAME,
    },
    {
      id: 'dep-3',
      code: 'DEPT-QA-03',
      departmentName: 'Produksi & QA Casting Gresik',
      costCenter: 'CC-3201-QA',
      headOfDept: 'Dimas Wicaksono, S.T.',
      registeredUsers: 14,
      monthlyBudgetRp: 9500000,
      baseLocation: PLANT_5_NAME,
    },
    {
      id: 'dep-4',
      code: 'DEPT-PROC-04',
      departmentName: 'Procurement & Supply Chain',
      costCenter: 'CC-2104-PROC',
      headOfDept: 'Siti Aminah, S.E.',
      registeredUsers: 12,
      monthlyBudgetRp: 11000000,
      baseLocation: PLANT_2_NAME,
    },
    {
      id: 'dep-5',
      code: 'DEPT-VIP-05',
      departmentName: 'Direksi & Corporate Secretary',
      costCenter: 'CC-1001-BOD',
      headOfDept: 'Linda Kusuma, M.B.A.',
      registeredUsers: 8,
      monthlyBudgetRp: 18000000,
      baseLocation: PLANT_2_NAME,
    },
    {
      id: 'dep-6',
      code: 'DEPT-NGJ-06',
      departmentName: 'Produksi Wearingharness & Rubber',
      costCenter: 'CC-4800-NGJ',
      headOfDept: 'Taufiq Hidayat, S.T.',
      registeredUsers: 16,
      monthlyBudgetRp: 12500000,
      baseLocation: PLANT_1_NAME,
    },
  ]);

  const [checksheetTemplates, setChecksheetTemplates] = useState<ChecksheetTemplateItem[]>([
    {
      id: 'chk-1',
      code: 'P2H-REM-01',
      vehicleGroup: 'Truk & Pick Up',
      section: 'Sistem Pengereman & Hidrolik',
      parameterName: 'Tekanan minyak rem, pakem pedal & tidak ada rembesan selang',
      standardPassCriteria: 'Level minyak rem di batas MAX, tekanan vakum normal',
      isCriticalStop: true,
      requirePhotoOnNg: true,
    },
    {
      id: 'chk-2',
      code: 'P2H-BAN-02',
      vehicleGroup: 'Mobil Operasional',
      section: 'Roda & Ban',
      parameterName: 'Ketebalan alur ban (TWI), tekanan angin & kondisi dinding ban',
      standardPassCriteria: 'Alur > 2 mm, tekanan 33–36 PSI, bebas benjol/retak',
      isCriticalStop: true,
      requirePhotoOnNg: true,
    },
    {
      id: 'chk-3',
      code: 'P2H-EV-03',
      vehicleGroup: 'Unit Listrik (EV)',
      section: 'Baterai HV & Sistem Pengisian',
      parameterName: 'State of Charge (SoC) pagi, indikator BMS & kabel portable charger',
      standardPassCriteria: 'SoC pagi ≥ 80%, tidak ada indikator fault HV di layar MID',
      isCriticalStop: true,
      requirePhotoOnNg: true,
    },
    {
      id: 'chk-4',
      code: 'P2H-MSN-04',
      vehicleGroup: 'Mobil Operasional',
      section: 'Kompartemen Mesin',
      parameterName: 'Level oli mesin, air radiator coolant & tegangan aki starter',
      standardPassCriteria: 'Oli & coolant antara MIN-MAX, tegangan aki ≥ 12,4V',
      isCriticalStop: false,
      requirePhotoOnNg: true,
    },
    {
      id: 'chk-5',
      code: 'P2H-KBN-05',
      vehicleGroup: 'Mobil Operasional',
      section: 'Kabin, AC & Keselamatan',
      parameterName: 'Kesejukan AC semua baris, sabuk pengaman, segitiga pengaman & APAR',
      standardPassCriteria: 'AC dingin merata, APAR aktif belum kedaluwarsa, kabin bersih',
      isCriticalStop: false,
      requirePhotoOnNg: false,
    },
    {
      id: 'chk-6',
      code: 'P2H-MTR-06',
      vehicleGroup: 'Sepeda Motor',
      section: 'Kelengkapan Berkendara Kurir',
      parameterName: 'Rem cakram depan/belakang, lampu sein, rantai/CVT & 2 helm SNI',
      standardPassCriteria: 'Rem pakem, lampu menyala lengkap, helm SNI bersih',
      isCriticalStop: true,
      requirePhotoOnNg: false,
    },
  ]);

  // Modal Form state for adding new Location / Distance / Checksheet
  const [newCity, setNewCity] = useState('Sidoarjo');
  const [newLocName, setNewLocName] = useState('');
  const [newDistOrigin, setNewDistOrigin] = useState(PLANT_2_NAME);
  const [newDistDest, setNewDistDest] = useState('');
  const [newDistKm, setNewDistKm] = useState(32);
  const [newDistMin, setNewDistMin] = useState(45);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAddLocationAndRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim()) return;
    const fullLabel = `${newCity} - ${newLocName.trim()}`;
    setLocations((prev) => [
      ...prev,
      {
        id: `loc-${Date.now()}`,
        city: newCity,
        locationName: newLocName.trim(),
        fullLabel,
        address: `Kawasan Industri ${newLocName.trim()}, ${newCity}`,
        category: 'Titik Eksternal',
        poolCapacity: 0,
      },
    ]);
    setStandardDistances((prev) => [
      {
        id: `dist-${Date.now()}`,
        origin: newDistOrigin,
        destination: newDistDest || fullLabel,
        distanceKm: newDistKm,
        standardDurationMin: newDistMin,
        tollFeeRp: 25000,
        corridorNote: 'Rute Standar Jawa Timur',
      },
      ...prev,
    ]);
    setIsAddModalOpen(false);
    setNewLocName('');
    showToast(`Master Lokasi "${fullLabel}" beserta jarak standar (${newDistKm} km) berhasil disimpan!`);
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1B33] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <Database className="w-4 h-4 text-[#EE020E]" />
            <span>Konfigurasi Master Data Terpusat</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Master Data
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Pengelolaan referensi Kendaraan, Driver, User &amp; Departemen, Lokasi (Kota - Lokasi &amp; Jarak Standar), serta Template Checksheet
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton
            filename="master-data-indoprima"
            dataTitle="Master Data Sistem Manajemen Kendaraan PT Indoprima Gemilang"
          />
          <button
            disabled={!isMgmt}
            onClick={() => setIsAddModalOpen(true)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              isMgmt
                ? 'bg-[#013684] hover:bg-[#0A2457] text-white shadow-xs cursor-pointer'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>+ Tambah Master Data</span>
          </button>
        </div>
      </div>

      {/* 5 Sub-Tabs Navigation */}
      <div className="bg-white p-1.5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-wrap items-center gap-1.5">
        {[
          { id: 'kendaraan' as MasterSubTab, label: 'Kendaraan (24)', icon: Car },
          { id: 'driver' as MasterSubTab, label: 'Driver (12)', icon: Users },
          { id: 'user_dept' as MasterSubTab, label: 'User & Departemen', icon: Building2 },
          {
            id: 'lokasi' as MasterSubTab,
            label: 'Lokasi (Kota - Lokasi & Jarak Standar)',
            icon: MapPin,
          },
          { id: 'checksheet' as MasterSubTab, label: 'Template Checksheet', icon: ClipboardCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                active
                  ? 'bg-[#013684] text-white shadow-2xs'
                  : 'text-[#5B6B85] hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =======================================================================
          SUB-TAB 1: KENDARAAN
         ======================================================================= */}
      {activeTab === 'kendaraan' && (
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F1B33]">
                Master Data Armada Kendaraan ({INITIAL_VEHICLES.length} Unit)
              </h2>
              <p className="text-[11px] text-[#5B6B85]">
                Parameter standar kapasitas kursi, daya angkut maksimum (kg), konsumsi BBM/EV, dan alokasi pool basis
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari plat atau model kendaraan..."
                className="w-full text-xs pl-8 pr-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                  <th className="py-3 px-4 font-semibold">Plat Nomor</th>
                  <th className="py-3 px-4 font-semibold">Merek &amp; Model</th>
                  <th className="py-3 px-4 font-semibold">Kelompok Master</th>
                  <th className="py-3 px-4 font-semibold">Kapasitas Standar</th>
                  <th className="py-3 px-4 font-semibold">Jenis Energi</th>
                  <th className="py-3 px-4 font-semibold">Lokasi Basis</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {INITIAL_VEHICLES.slice(0, 12)
                  .filter(
                    (v) =>
                      !searchQuery ||
                      v.nopol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      v.model.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((v) => (
                    <tr key={v.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3 px-4 font-mono font-extrabold text-[#013684]">
                        {v.nopol}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#0F1B33]">
                        {v.brand} {v.model} ({v.year})
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-[#E6EEFB] text-[#013684] text-[10px] font-extrabold">
                          {v.group || v.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#0F1B33]">
                        {v.capacity} Kursi • {(v.maxLoadKg || 450).toLocaleString('id-ID')} kg
                      </td>
                      <td className="py-3 px-4 text-[#5B6B85]">{v.fuelType}</td>
                      <td className="py-3 px-4 text-[#5B6B85]">{v.poolLocation}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() =>
                            showToast(`Membuka editor master spesifikasi ${v.nopol}`)
                          }
                          className="text-xs font-bold text-[#013684] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =======================================================================
          SUB-TAB 2: DRIVER
         ======================================================================= */}
      {activeTab === 'driver' && (
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC]">
            <h2 className="text-sm font-extrabold text-[#0F1B33]">
              Master Data Pengemudi &amp; Kualifikasi SIM ({INITIAL_DRIVERS.length} Personel)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                  <th className="py-3 px-4 font-semibold">NIK &amp; Nama Driver</th>
                  <th className="py-3 px-4 font-semibold">Lisensi SIM &amp; Berlaku</th>
                  <th className="py-3 px-4 font-semibold">Kompetensi Kendaraan</th>
                  <th className="py-3 px-4 font-semibold">Lokasi Basis</th>
                  <th className="py-3 px-4 font-semibold">Batas Jam Kerja/Mgg</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {INITIAL_DRIVERS.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F4F6FA]">
                    <td className="py-3 px-4">
                      <span className="font-bold text-[#0F1B33] block">{d.name}</span>
                      <span className="font-mono text-[11px] text-[#5B6B85]">{d.nik}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-[#013684] block">{d.licenseType}</span>
                      <span className="font-mono text-[11px] text-[#5B6B85]">
                        s/d {d.licenseExpiry}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {(d.allowedVehicleTypes || ['Mobil Operasional Umum']).map((vt) => (
                          <span
                            key={vt}
                            className="px-2 py-0.5 rounded bg-slate-100 text-[#0F1B33] text-[10px] font-bold"
                          >
                            {vt}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#5B6B85]">{d.basePool}</td>
                    <td className="py-3 px-4 font-mono font-bold text-[#0F1B33]">
                      Maks. {d.maxWeeklyHours || 40} Jam
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => showToast(`Membuka editor master driver ${d.name}`)}
                        className="text-xs font-bold text-[#013684] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =======================================================================
          SUB-TAB 3: USER & DEPARTEMEN
         ======================================================================= */}
      {activeTab === 'user_dept' && (
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC]">
            <h2 className="text-sm font-extrabold text-[#0F1B33]">
              Master Departemen, Cost Center &amp; Kuota Anggaran Operasional
            </h2>
            <p className="text-[11px] text-[#5B6B85]">
              Digunakan untuk pengisian otomatis Departemen &amp; Cost Center saat pemesan membuat order baru
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                  <th className="py-3 px-4 font-semibold">Kode &amp; Nama Departemen</th>
                  <th className="py-3 px-4 font-semibold">Kode Cost Center</th>
                  <th className="py-3 px-4 font-semibold">Kepala Departemen (Approver)</th>
                  <th className="py-3 px-4 font-semibold">Lokasi Plant Utama</th>
                  <th className="py-3 px-4 font-semibold">User Terdaftar</th>
                  <th className="py-3 px-4 font-semibold">Pagu BBM &amp; Tol / Bulan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {departments.map((dep) => (
                  <tr key={dep.id} className="hover:bg-[#F4F6FA]">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-[#0F1B33] block">{dep.departmentName}</span>
                      <span className="font-mono text-[10px] text-[#5B6B85]">{dep.code}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-[#E6EEFB] text-[#013684] font-mono font-extrabold">
                        {dep.costCenter}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0F1B33]">{dep.headOfDept}</td>
                    <td className="py-3.5 px-4 text-[#5B6B85]">{dep.baseLocation}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0F1B33]">
                      {dep.registeredUsers} Karyawan
                    </td>
                    <td className="py-3.5 px-4 font-mono font-extrabold text-emerald-700">
                      Rp {dep.monthlyBudgetRp.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =======================================================================
          SUB-TAB 4: LOKASI (DAFTAR KOTA - LOKASI BESERTA JARAK STANDAR ANTAR TITIK)
         ======================================================================= */}
      {activeTab === 'lokasi' && (
        <div className="space-y-5">
          {/* Daftar Kota - Lokasi */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex items-center justify-between bg-[#F8FAFC]">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F1B33]">
                  1. Daftar Titik Lokasi Resmi (Format Dua Tingkat: Kota - Lokasi)
                </h2>
                <p className="text-[11px] text-[#5B6B85]">
                  Pilihan cepat yang tampil pada Langkah 2 Rute di form Buat Order Baru
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#E6EEFB] text-[#013684] text-xs font-extrabold">
                {locations.length} Titik Terdaftar
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">Format Kota - Lokasi</th>
                    <th className="py-3 px-4 font-semibold">Kota / Kabupaten</th>
                    <th className="py-3 px-4 font-semibold">Nama Lokasi Pasti</th>
                    <th className="py-3 px-4 font-semibold">Alamat Lengkap</th>
                    <th className="py-3 px-4 font-semibold">Kategori</th>
                    <th className="py-3 px-4 font-semibold">Kapasitas Pool</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {locations.map((loc) => (
                    <tr key={loc.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#013684]">
                        {loc.fullLabel}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{loc.city}</td>
                      <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{loc.locationName}</td>
                      <td className="py-3.5 px-4 text-[#5B6B85]">{loc.address}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0F1B33] text-[10px] font-bold">
                          {loc.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0F1B33]">
                        {loc.poolCapacity > 0 ? `${loc.poolCapacity} Unit` : 'Non-Pool'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Matriks Jarak Standar Antar Titik */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex items-center justify-between bg-[#F8FAFC]">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
                  <Route className="w-4 h-4 text-[#EE020E]" />
                  <span>2. Tabel Jarak Standar &amp; Estimasi Durasi Antar Titik Lokasi</span>
                </h2>
                <p className="text-[11px] text-[#5B6B85]">
                  Menjadi acuan kalkulasi otomatis jarak (km), durasi tempuh, dan kupon BBM/e-Toll tanpa input manual
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">Titik Asal (Kota - Lokasi)</th>
                    <th className="py-3 px-4 font-semibold">Titik Tujuan (Kota - Lokasi)</th>
                    <th className="py-3 px-4 font-semibold">Jarak Standar (Sekali Jalan)</th>
                    <th className="py-3 px-4 font-semibold">Estimasi Durasi</th>
                    <th className="py-3 px-4 font-semibold">Tarif Tol Standar</th>
                    <th className="py-3 px-4 font-semibold">Koridor Rute Utama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {standardDistances.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{item.origin}</td>
                      <td className="py-3.5 px-4 font-bold text-[#013684]">
                        <span className="inline-flex items-center gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5 text-[#EE020E]" />
                          {item.destination}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#0F1B33]">
                        {item.distanceKm} km (PP: {item.distanceKm * 2} km)
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                        {item.standardDurationMin} menit
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#0F1B33]">
                        Rp {item.tollFeeRp.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 text-[#5B6B85]">{item.corridorNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          SUB-TAB 5: TEMPLATE CHECKSHEET
         ======================================================================= */}
      {activeTab === 'checksheet' && (
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F1B33]">
                Master Template Checksheet Pagi (Inspeksi P2H Harian Pengemudi)
              </h2>
              <p className="text-[11px] text-[#5B6B85]">
                Parameter yang wajib diperiksa driver setiap pagi sebelum armada diizinkan berangkat
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                  <th className="py-3 px-4 font-semibold">Kode Item</th>
                  <th className="py-3 px-4 font-semibold">Kelompok Kendaraan</th>
                  <th className="py-3 px-4 font-semibold">Bagian &amp; Parameter Pemeriksaan</th>
                  <th className="py-3 px-4 font-semibold">Standar Lulus (OK)</th>
                  <th className="py-3 px-4 font-semibold">Blokir Jika NG?</th>
                  <th className="py-3 px-4 font-semibold">Wajib Foto Bukti?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {checksheetTemplates.map((chk) => (
                  <tr key={chk.id} className="hover:bg-[#F4F6FA]">
                    <td className="py-3.5 px-4 font-mono font-extrabold text-[#013684]">
                      {chk.code}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-[#E6EEFB] text-[#013684] text-[10px] font-extrabold">
                        {chk.vehicleGroup}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-[#0F1B33] block">{chk.section}</span>
                      <span className="text-[11px] text-[#5B6B85]">{chk.parameterName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#0F1B33]">{chk.standardPassCriteria}</td>
                    <td className="py-3.5 px-4">
                      {chk.isCriticalStop ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-300">
                          Ya — Stop Operasi (Kritis)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          Tidak (Boleh Jalan Bersyarat)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#013684]">
                      {chk.requirePhotoOnNg ? 'Wajib Foto Kamera' : 'Opsional'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH MASTER LOKASI & JARAK STANDAR */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">
                Tambah Master Lokasi (Kota - Lokasi) &amp; Jarak Standar
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLocationAndRoute} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    Kota / Kabupaten (Jawa Timur)
                  </label>
                  <select
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-bold text-[#0F1B33]"
                  >
                    {[
                      'Surabaya',
                      'Sidoarjo',
                      'Gresik',
                      'Mojokerto',
                      'Pasuruan',
                      'Malang',
                      'Kediri',
                      'Nganjuk',
                      'Jombang',
                      'Madiun',
                      'Lamongan',
                      'Tuban',
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Nama Lokasi Pasti</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Gudang Pier Pasuruan"
                    value={newLocName}
                    onChange={(e) => setNewLocName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    Jarak Standar dari {newDistOrigin} (KM)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newDistKm}
                    onChange={(e) => setNewDistKm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    Estimasi Durasi Standar (Menit)
                  </label>
                  <input
                    type="number"
                    required
                    min={5}
                    value={newDistMin}
                    onChange={(e) => setNewDistMin(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#0F1B33]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] text-white font-bold cursor-pointer"
                >
                  Simpan Lokasi &amp; Jarak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
