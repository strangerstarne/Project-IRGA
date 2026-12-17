import React, { useState, useMemo } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Car,
  Filter,
  Plus,
  Calendar,
  Search,
  Users,
  Package,
  AlertTriangle,
  MapPin,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Fuel,
  Gauge,
  Sparkles,
  ArrowRight,
  AlertCircle,
  X,
  Info,
  CalendarDays,
  Check,
} from 'lucide-react';
import { Vehicle, Driver, OrderItem } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

interface AvailabilityViewProps {
  vehicles: Vehicle[];
  orders?: OrderItem[];
  drivers: Driver[];
  onOpenVehicle: (vehicle: Vehicle) => void;
  onOpenDriver?: (driver: Driver) => void;
  onOpenOrder?: (order: OrderItem) => void;
  onOpenCreateOrder: () => void;
}

export const AvailabilityView: React.FC<AvailabilityViewProps> = ({
  vehicles,
  orders = [],
  drivers,
  onOpenVehicle,
  onOpenDriver,
  onOpenOrder,
  onOpenCreateOrder,
}) => {
  // Top Form Filters (Cek Kesediaan)
  const [filterDate, setFilterDate] = useState<string>('2026-10-21');
  const [startTime, setStartTime] = useState<string>('08:30');
  const [endTime, setEndTime] = useState<string>('16:00');
  const [cargoType, setCargoType] = useState<'orang' | 'barang'>('orang');
  const [passengerCount, setPassengerCount] = useState<number>(4);
  const [cargoWeightKg, setCargoWeightKg] = useState<number>(350);
  const [selectedPool, setSelectedPool] = useState<string>('semua');

  // Search query triggered feedback
  const [hasSearched, setHasSearched] = useState<boolean>(true);
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);

  // Calendar View Filter: 'armada' or 'driver'
  const [calendarMode, setCalendarMode] = useState<'armada' | 'driver'>('armada');
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<number>(21); // 21 Oct default

  // Convert time to numeric float hour
  const startHourFloat = useMemo(() => {
    const [h, m] = startTime.split(':').map(Number);
    return (h || 8) + (m || 0) / 60;
  }, [startTime]);

  const endHourFloat = useMemo(() => {
    const [h, m] = endTime.split(':').map(Number);
    return (h || 16) + (m || 0) / 60;
  }, [endTime]);

  // Execute Cek
  const handleRunCheck = () => {
    setHasSearched(true);
    setSearchFeedback(`Ketersediaan diperbarui untuk slot ${startTime} - ${endTime} WIB (${cargoType === 'orang' ? `${passengerCount} Penumpang` : `${cargoWeightKg} kg Barang`})`);
    setTimeout(() => setSearchFeedback(null), 4000);
  };

  // Filter available vehicles based on capacity & maintenance status
  const availableVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      // Must not be in service or broken
      if (v.status === 'perawatan' || v.status === 'nonaktif') return false;

      // Filter by pool if selected
      if (selectedPool !== 'semua' && !v.poolLocation.includes(selectedPool)) return false;

      // Filter by capacity
      if (cargoType === 'orang') {
        if (v.capacity < passengerCount) return false;
      } else {
        // Barang
        const isCommercial =
          v.category === 'Blind Van Logistik' ||
          v.category === 'Pick Up / Utility' ||
          v.model.toLowerCase().includes('traga') ||
          v.model.toLowerCase().includes('hilux') ||
          v.model.toLowerCase().includes('gran max');
        if (!isCommercial && cargoWeightKg > 400) return false;
      }

      return true;
    });
  }, [vehicles, cargoType, passengerCount, cargoWeightKg, selectedPool]);

  const blockedVehicles = useMemo(() => {
    return vehicles.filter((v) => v.status === 'diblokir');
  }, [vehicles]);

  // Filter available drivers (status not on leave, valid license)
  const availableDrivers = useMemo(() => {
    return drivers.filter((d) => {
      if (d.status === 'cuti') return false;
      if (selectedPool !== 'semua' && !d.basePool.includes(selectedPool)) return false;

      // If heavy cargo, check SIM B1
      if (cargoType === 'barang' && cargoWeightKg > 1500) {
        return d.licenseType.includes('B1');
      }

      return true;
    });
  }, [drivers, selectedPool, cargoType, cargoWeightKg]);

  // Calendar monthly data (October 2026: 31 days)
  // Day 1 = Thursday (index 3 in Monday-based week: Mon=0, Tue=1, Wed=2, Thu=3)
  const calendarDays = useMemo(() => {
    const days = [];
    // 3 empty pads for Thursday start
    for (let p = 0; p < 3; p++) {
      days.push({ pad: true, dayNumber: 0 });
    }

    for (let d = 1; d <= 31; d++) {
      // Calculate realistic status for each day
      let status: 'tersedia' | 'sibuk' | 'penuh' | 'libur' = 'tersedia';
      const isWeekend = (d + 2) % 7 === 5 || (d + 2) % 7 === 6; // Sat / Sun

      if (isWeekend) {
        status = 'libur';
      } else if (d === 21) {
        // Today: partially busy
        status = 'sibuk';
      } else if (d === 22 || d === 26 || d === 29) {
        // High peak corporate days
        status = 'penuh';
      } else if (d === 23 || d === 27) {
        status = 'sibuk';
      } else {
        status = 'tersedia';
      }

      days.push({
        pad: false,
        dayNumber: d,
        status,
        availableFleetCount: status === 'tersedia' ? 10 : status === 'sibuk' ? 5 : status === 'penuh' ? 1 : 2,
        availableDriverCount: status === 'tersedia' ? 6 : status === 'sibuk' ? 4 : status === 'penuh' ? 1 : 1,
      });
    }

    return days;
  }, []);

  // Schedule conflict warnings list (Daftar Peringatan Bentrok Jadwal)
  const conflictAlerts = [
    {
      id: 'conf-1',
      severity: 'kritis',
      title: 'Bentrok Jadwal Penggunaan Unit L 1953 PG (Avanza)',
      time: 'Hari Ini, 13:00 - 15:30 WIB',
      description: 'Permohonan ke Gresik tumpang tindih dengan order ORD-2610-0041 (Meeting Disnaker Surabaya). Selisih waktu steril kurang dari 15 menit.',
      solution: 'Disarankan mengalihkan tugas ke L 1024 IG (Innova Zenix) yang standby di Pool Plant 1.',
      actionOrderNumber: 'ORD-2610-0041',
    },
    {
      id: 'conf-2',
      severity: 'peringatan',
      title: 'Batas Maksimum Jam Kerja Harian (K3) Pengemudi',
      time: 'Hari Ini, Estimasi 16:30 WIB',
      description: 'Driver Hendra Saputra telah mencatatkan 6.5 jam berkendara hari ini. Penugasan trip luar kota (Malang/Pasuruan) akan melanggar batas regulasi keselamatan K3 (maks. 8 jam).',
      solution: 'Tugaskan Driver Slamet Riyadi atau Agus Setiawan yang memiliki jam istirahat cukup.',
      actionOrderNumber: 'DRV-003',
    },
    {
      id: 'conf-3',
      severity: 'kritis',
      title: 'Unit Hilux Single Cabin (L 8832 AG) Dalam Masa Servis Berkala',
      time: '20 Okt - 23 Okt 2026',
      description: 'Armada sedang berada di bengkel resmi Auto2000 Kenjeran untuk penggantian shock absorber dan kalibrasi rem (SPK-2026/10/0091).',
      solution: 'Gunakan Isuzu Traga Box (L 8110 PG) untuk kebutuhan pengiriman barang utilitas.',
      actionOrderNumber: 'WO-2026-0091',
    },
    {
      id: 'conf-4',
      severity: 'info',
      title: 'Uji Berkala KIR Dishub Truk Box Logistik Mendekati Jatuh Tempo',
      time: 'Jatuh Tempo: 02 Nov 2026 (12 Hari Lagi)',
      description: 'Gran Max Blind Van (L 8045 IG) wajib dijadwalkan uji emisi KIR Dishub Tandes sebelum akhir bulan.',
      solution: 'Hindari penjadwalan trip jarak jauh multi-hari pada akhir bulan.',
      actionOrderNumber: 'KIR-IPG-2026',
    },
  ];

  return (
    <div className="space-y-6">
      {/* ================= HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4.5 rounded-2xl border border-[#E3E8F0] shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <CalendarCheck2 className="w-4 h-4 text-[#12A150]" />
            <span>Ketersediaan Real-Time &amp; Matriks Penugasan</span>
            <span>·</span>
            <span>PT Indoprima Gemilang</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Cek Kesediaan Kendaraan &amp; Driver
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Pilih rentang jam dan kebutuhan muatan untuk mengecek unit dan pengemudi yang siap jalan tanpa risiko bentrok jadwal.
          </p>
        </div>

        <button
          onClick={onOpenCreateOrder}
          className="px-4 py-2.5 rounded-xl bg-[#EE020E] text-white hover:bg-[#D0020C] text-xs font-bold transition-all shadow-xs flex items-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ Buat Order Baru</span>
        </button>
      </div>

      {/* ================= BAGIAN ATAS: FORM PENGECEKAN ================= */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#013684]" />
            <h2 className="text-sm font-bold text-[#0F1B33]">Parameter Pengecekan Kesediaan</h2>
          </div>
          <span className="text-[11px] text-[#5B6B85]">Simulasi slot operasional terpadu</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          {/* 1. Tanggal */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Pilih Tanggal:</label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-semibold text-[#0F1B33] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#013684]/20"
            />
          </div>

          {/* 2. Jam Mulai */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Jam Mulai:</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#013684] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#013684]/20"
            />
          </div>

          {/* 3. Jam Selesai */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Jam Selesai:</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#013684] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#013684]/20"
            />
          </div>

          {/* 4. Jenis Muatan */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Jenis Muatan:</label>
            <div className="grid grid-cols-2 gap-1 bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
              <button
                type="button"
                onClick={() => setCargoType('orang')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                  cargoType === 'orang'
                    ? 'bg-[#013684] text-white shadow-2xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Orang</span>
              </button>
              <button
                type="button"
                onClick={() => setCargoType('barang')}
                className={`py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 ${
                  cargoType === 'barang'
                    ? 'bg-[#013684] text-white shadow-2xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Barang</span>
              </button>
            </div>
          </div>

          {/* 5. Jumlah Penumpang atau Berat */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">
              {cargoType === 'orang' ? 'Jumlah Penumpang:' : 'Total Berat (kg):'}
            </label>
            {cargoType === 'orang' ? (
              <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E3E8F0] rounded-xl px-2 py-1">
                <button
                  type="button"
                  onClick={() => setPassengerCount(Math.max(1, passengerCount - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-[#E3E8F0] text-xs font-bold hover:bg-[#E6EEFB]"
                >
                  -
                </button>
                <span className="flex-1 text-center font-bold text-xs text-[#013684]">
                  {passengerCount} Pax
                </span>
                <button
                  type="button"
                  onClick={() => setPassengerCount(passengerCount + 1)}
                  className="w-7 h-7 rounded-lg bg-white border border-[#E3E8F0] text-xs font-bold hover:bg-[#E6EEFB]"
                >
                  +
                </button>
              </div>
            ) : (
              <input
                type="number"
                min={10}
                step={50}
                value={cargoWeightKg}
                onChange={(e) => setCargoWeightKg(parseInt(e.target.value, 10) || 50)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#013684]"
              />
            )}
          </div>

          {/* 6. Tombol Cek */}
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleRunCheck}
              className="w-full py-2.5 px-4 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4 text-emerald-400" />
              <span>Cek Kesediaan</span>
            </button>
          </div>
        </div>

        {/* Search Feedback Notification */}
        {searchFeedback && (
          <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{searchFeedback}</span>
          </div>
        )}
      </div>

      {/* ================= HASIL DUA KOLOM: KENDARAAN & DRIVER TERSEDIA ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* ================= KOLOM KIRI: KENDARAAN TERSEDIA ================= */}
        <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">Kendaraan Tersedia</h3>
                <span className="text-[11px] text-[#5B6B85]">
                  Memenuhi kapasitas ({cargoType === 'orang' ? `${passengerCount} orang` : `${cargoWeightKg} kg`})
                </span>
              </div>
            </div>

            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              {availableVehicles.length} Unit Siap
            </span>
          </div>

          {/* Cards List: Kendaraan */}
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {availableVehicles.map((veh) => (
              <div
                key={veh.id}
                onClick={() => onOpenVehicle(veh)}
                className="p-3.5 bg-white rounded-xl border border-[#E3E8F0] hover:border-[#013684] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={veh.image}
                      alt={veh.model}
                      className="w-12 h-12 rounded-xl object-cover border border-[#E3E8F0] shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#013684] group-hover:underline">
                          {veh.nopol}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F4F6FA] text-[#5B6B85] font-semibold">
                          {veh.category}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-[#0F1B33] mt-0.5">{veh.model}</h4>
                      <span className="text-[11px] text-[#5B6B85] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#013684]" />
                        <span>Pool {veh.poolLocation}</span>
                      </span>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                    Siap Jalan
                  </span>
                </div>

                {/* Specs snapshot */}
                <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] p-2 rounded-lg text-center text-xs border border-[#E3E8F0]/70">
                  <div>
                    <span className="text-[10px] text-[#5B6B85] block">Kapasitas</span>
                    <span className="font-bold text-[#0F1B33]">
                      {veh.category === 'Sepeda Motor Dinas' ? '1 Org' : `${veh.capacity} Kursi`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5B6B85] block">BBM Unit</span>
                    <span className="font-bold text-[#013684]">{veh.fuelPercent}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5B6B85] block">Odometer</span>
                    <span className="font-bold text-[#0F1B33]">
                      {(veh.odometerKm / 1000).toFixed(0)}k km
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-[#E3E8F0]/80">
                  <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Slot {startTime} - {endTime} WIB Bebas Jadwal</span>
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCreateOrder();
                    }}
                    className="px-3 py-1 bg-[#013684] hover:bg-[#0A2457] text-white text-[11px] font-bold rounded-lg transition-colors shadow-2xs"
                  >
                    Pesan Unit Ini
                  </button>
                </div>
              </div>
            ))}

            {availableVehicles.length === 0 && (
              <div className="text-center py-10 px-4 text-xs text-[#5B6B85] bg-[#F8FAFC] rounded-xl border border-dashed border-[#E3E8F0]">
                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <span className="font-bold block text-[#0F1B33]">Tidak Ada Armada Tersedia</span>
                <span>Tidak ada unit yang memenuhi kapasitas {passengerCount} orang pada jam ini.</span>
              </div>
            )}
          </div>

          {/* Validasi Tidak Diblokir Defect: Daftar Kendaraan Diblokir yang Dikecualikan dari Kandidat */}
          {blockedVehicles.length > 0 && (
            <div className="p-3.5 rounded-xl bg-red-50/80 border border-red-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#EE020E] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Validasi "Tidak Diblokir Defect" — {blockedVehicles.length} Unit Dikecualikan dari Kandidat</span>
                </span>
              </div>
              <div className="space-y-1.5">
                {blockedVehicles.map((bv) => (
                  <div
                    key={bv.id}
                    onClick={() => onOpenVehicle(bv)}
                    className="p-2 rounded-lg bg-white border border-red-200 flex items-start justify-between gap-2 text-[11px] cursor-pointer hover:bg-red-50 transition-colors"
                  >
                    <div>
                      <span className="font-bold text-[#0F1B33]">
                        {bv.brand} {bv.model} ({bv.nopol})
                      </span>
                      <p className="text-red-700 font-medium mt-0.5 leading-snug">
                        Alasan Diblokir: {bv.blockedReason || 'Temuan item kritis NG pada Checksheet Pre-Trip'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold shrink-0">
                      Diblokir NG
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ================= KOLOM KANAN: DRIVER TERSEDIA ================= */}
        <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#013684] flex items-center justify-center">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F1B33]">Driver Tersedia</h3>
                <span className="text-[11px] text-[#5B6B85]">
                  Kualifikasi SIM &amp; jam kerja aman di bawah batas lembur K3
                </span>
              </div>
            </div>

            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#013684] text-xs font-bold">
              {availableDrivers.length} Driver Standby
            </span>
          </div>

          {/* Cards List: Driver */}
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {availableDrivers.map((drv) => {
              // Simulated remaining hours: 8 hours limit minus today's workload
              const usedHours = drv.totalTrips > 40 ? 2.5 : 1.0;
              const remainingHours = (8.0 - usedHours).toFixed(1);

              return (
                <div
                  key={drv.id}
                  onClick={() => onOpenDriver && onOpenDriver(drv)}
                  className="p-3.5 bg-white rounded-xl border border-[#E3E8F0] hover:border-[#013684] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={drv.avatar}
                        alt={drv.name}
                        className="w-12 h-12 rounded-full object-cover border border-[#E3E8F0] shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#0F1B33] group-hover:text-[#013684]">
                            {drv.name}
                          </span>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#E6EEFB] text-[#013684]">
                            {drv.licenseType}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#5B6B85] block mt-0.5">
                          NIK: {drv.nik} · Base Pool: {drv.basePool}
                        </span>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#5B6B85] mt-0.5">
                          <span className="text-amber-500 font-bold">★ {drv.rating}</span>
                          <span>·</span>
                          <span>{drv.totalTrips} Total Trip</span>
                        </div>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                      Standby
                    </span>
                  </div>

                  {/* Work hours remaining snapshot */}
                  <div className="p-2.5 bg-[#F8FAFC] rounded-lg border border-[#E3E8F0]/70 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-[#5B6B85] block font-semibold">
                        Sisa Jam Kerja Hari Ini:
                      </span>
                      <span className="font-bold text-emerald-700">
                        {remainingHours} Jam (Batas Maks. 8 Jam)
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-[#5B6B85] block">Pengalaman:</span>
                      <span className="font-bold text-[#0F1B33]">{drv.experienceYears} Tahun</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[#E3E8F0]/80">
                    <span className="text-[10px] text-[#5B6B85]">
                      Masa Berlaku SIM: s/d {drv.licenseExpiry}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCreateOrder();
                      }}
                      className="px-3 py-1 bg-[#E6EEFB] hover:bg-[#d5e4fb] text-[#013684] text-[11px] font-bold rounded-lg transition-colors border border-[#013684]/20"
                    >
                      Pilih Driver
                    </button>
                  </div>
                </div>
              );
            })}

            {availableDrivers.length === 0 && (
              <div className="text-center py-10 px-4 text-xs text-[#5B6B85] bg-[#F8FAFC] rounded-xl border border-dashed border-[#E3E8F0]">
                <UserCheck className="w-8 h-8 text-[#5B6B85]/40 mx-auto mb-2" />
                <span className="font-bold block text-[#0F1B33]">Tidak Ada Driver Standby</span>
                <span>Semua driver sedang bertugas atau cuti resmi.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= DI BAWAHNYA: KALENDER BULANAN KENDARAAN & DRIVER ================= */}
      <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E3E8F0] pb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#013684]" />
            <div>
              <h3 className="text-sm font-bold text-[#0F1B33]">
                Kalender Ketersediaan Bulanan — Oktober 2026
              </h3>
              <span className="text-[11px] text-[#5B6B85]">
                Peta kepadatan jadwal armada dan pengemudi operasional
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle Armada vs Driver */}
            <div className="flex items-center bg-[#F4F6FA] p-1 rounded-xl border border-[#E3E8F0]">
              <button
                type="button"
                onClick={() => setCalendarMode('armada')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                  calendarMode === 'armada'
                    ? 'bg-[#013684] text-white shadow-2xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                Kalender Armada
              </button>
              <button
                type="button"
                onClick={() => setCalendarMode('driver')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                  calendarMode === 'driver'
                    ? 'bg-[#013684] text-white shadow-2xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                Kalender Driver
              </button>
            </div>
          </div>
        </div>

        {/* Legend Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F8FAFC] p-3 rounded-xl border border-[#E3E8F0]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold text-[#0F1B33] text-[11px]">Keterangan Status Hari:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-[#5B6B85]">Tersedia Banyak (&gt;8 unit/driver)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-[#5B6B85]">Tersedia Sebagian / Sibuk (3-5 unit)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-600" />
              <span className="text-[#5B6B85]">Penuh / Peak (&lt;2 unit)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-slate-400" />
              <span className="text-[#5B6B85]">Libur Akhir Pekan</span>
            </div>
          </div>

          <span className="text-[11px] text-[#013684] font-semibold">
            Hari Terpilih: <b>{selectedCalendarDay} Oktober 2026</b>
          </span>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {/* Day of Week Headers */}
          {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((d) => (
            <div key={d} className="text-center font-bold text-xs text-[#5B6B85] py-1.5 bg-[#F8FAFC] rounded-lg">
              {d}
            </div>
          ))}

          {/* Days */}
          {calendarDays.map((cell, idx) => {
            if (cell.pad) {
              return <div key={`pad-${idx}`} className="h-20 rounded-xl bg-transparent" />;
            }

            const isSelected = selectedCalendarDay === cell.dayNumber;
            const isToday = cell.dayNumber === 21;

            let dotColor = 'bg-emerald-500';
            let label = `${cell.availableFleetCount} Unit Ready`;
            if (calendarMode === 'driver') label = `${cell.availableDriverCount} Driver Standby`;

            if (cell.status === 'sibuk') dotColor = 'bg-amber-500';
            if (cell.status === 'penuh') dotColor = 'bg-red-600';
            if (cell.status === 'libur') {
              dotColor = 'bg-slate-400';
              label = 'Libur Akhir Pekan';
            }

            return (
              <div
                key={`day-${cell.dayNumber}`}
                onClick={() => setSelectedCalendarDay(cell.dayNumber)}
                className={`h-20 p-2 rounded-xl border text-xs cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#013684] bg-[#E6EEFB] shadow-xs ring-1 ring-[#013684]'
                    : isToday
                    ? 'border-blue-400 bg-blue-50/50'
                    : 'border-[#E3E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`font-bold text-xs ${isToday ? 'text-[#013684]' : 'text-[#0F1B33]'}`}>
                    {cell.dayNumber}
                  </span>
                  {isToday && (
                    <span className="text-[9px] bg-[#EE020E] text-white px-1.5 py-0.2 rounded font-bold">
                      HARI INI
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                    <span className="text-[10px] text-[#5B6B85] truncate block">{label}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= DI BAWAHNYA: DAFTAR PERINGATAN BENTROK JADWAL ================= */}
      <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#EE020E]" />
            <div>
              <h3 className="text-sm font-bold text-[#0F1B33]">
                Daftar Peringatan Bentrok Jadwal &amp; Batas Regulasi
              </h3>
              <span className="text-[11px] text-[#5B6B85]">
                Deteksi otomatis tumpang tindih waktu, servis berkala, dan ambang batas lembur K3
              </span>
            </div>
          </div>

          <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-[#EE020E] text-xs font-bold">
            {conflictAlerts.length} Peringatan Aktif
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {conflictAlerts.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-xl border text-xs space-y-2.5 ${
                item.severity === 'kritis'
                  ? 'bg-red-50/60 border-red-200 text-red-950'
                  : item.severity === 'peringatan'
                  ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                  : 'bg-blue-50/60 border-blue-200 text-blue-950'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 ${
                      item.severity === 'kritis'
                        ? 'text-[#EE020E]'
                        : item.severity === 'peringatan'
                        ? 'text-amber-600'
                        : 'text-[#013684]'
                    }`}
                  />
                  <span className="font-bold text-xs">{item.title}</span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                    item.severity === 'kritis'
                      ? 'bg-[#EE020E] text-white'
                      : item.severity === 'peringatan'
                      ? 'bg-amber-600 text-white'
                      : 'bg-[#013684] text-white'
                  }`}
                >
                  {item.severity}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[#5B6B85] font-semibold">
                <Clock className="w-3.5 h-3.5" />
                <span>{item.time}</span>
              </div>

              <p className="text-[11px] leading-relaxed text-[#0F1B33]">
                {item.description}
              </p>

              <div className="pt-2 border-t border-black/10 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#013684]">
                  Saran Solusi: {item.solution}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
