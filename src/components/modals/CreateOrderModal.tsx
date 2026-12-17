import React, { useState, useEffect } from 'react';
import { X, Car, MapPin, Sparkles, Building2 } from 'lucide-react';
import { OrderItem, UserProfile, VehicleCategory } from '../../types';
import { TaskTimeTracker, TimeLockSnapshot, formatDurationHhMmSs } from '../common/TaskTimeTracker';
import { getSyncedNowMs, getSyncedWibParts } from '../../hooks/useNow';
import {
  OFFICIAL_PLANTS,
  PLANT_2_NAME,
  PLANT_5_NAME,
  EAST_JAVA_CITIES,
  INDONESIA_PROVINCES,
  getPlantByName,
} from '../../data/masterLocations';

interface CreateOrderModalProps {
  isOpen: boolean;
  userProfile?: UserProfile;
  onClose: () => void;
  onSubmit: (
    newOrder: Omit<OrderItem, 'id' | 'orderNumber' | 'createdAt' | 'status'>
  ) => void;
}

export const CreateOrderModal: React.FC<CreateOrderModalProps> = ({
  isOpen,
  userProfile,
  onClose,
  onSubmit,
}) => {
  // Time Lock state: freezes exact WIB start timestamp when modal opens
  const [orderStartLock] = useState<{ ms: number; wib: string }>(() => {
    const ms = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(ms));
    return { ms, wib: `${parts.dateStr} ${parts.timeStr} WIB` };
  });
  const [latestTimeSnapshot, setLatestTimeSnapshot] = useState<TimeLockSnapshot | null>(null);

  const [applicantName, setApplicantName] = useState(
    userProfile?.name || 'Budi Santoso, S.T.'
  );
  const [applicantNik, setApplicantNik] = useState(
    userProfile?.nik || 'IPG-0452'
  );
  const [department, setDepartment] = useState(
    userProfile?.department || 'IRGA - General Affairs (Admin GA)'
  );
  const [passengerCount, setPassengerCount] = useState<number>(3);
  const [passengerNamesStr, setPassengerNamesStr] = useState(
    `${userProfile?.name || 'Budi Santoso, S.T.'}, Rudi, Dewi`
  );
  const [vehicleCategory, setVehicleCategory] =
    useState<VehicleCategory>('MPV Operasional');

  useEffect(() => {
    if (userProfile) {
      setApplicantName(userProfile.name);
      setApplicantNik(userProfile.nik);
      setDepartment(userProfile.department);
      setPassengerNamesStr(`${userProfile.name}, Rudi, Dewi`);
    }
  }, [userProfile?.nik, userProfile?.name, userProfile?.department]);

  if (!isOpen) return null;

  // Origin state
  const [originPreset, setOriginPreset] = useState<string>(PLANT_2_NAME);
  const [originSubPointId, setOriginSubPointId] = useState<string>('P2-HQ-LOBBY');
  const [originExactLocation, setOriginExactLocation] = useState('');
  const [originAddress, setOriginAddress] = useState('');
  const [originCity, setOriginCity] = useState('Surabaya');
  const [originProvince, setOriginProvince] = useState('Jawa Timur');

  // Destination state
  const [destPreset, setDestPreset] = useState<string>(PLANT_5_NAME);
  const [destSubPointId, setDestSubPointId] = useState<string>('P5-OFFICE');
  const [destination, setDestination] = useState('Kawasan Industri SIER Rungkut');
  const [destinationAddress, setDestinationAddress] = useState(
    'Jl. Rungkut Industri Raya No. 10, Surabaya'
  );
  const [destCity, setDestCity] = useState('Surabaya');
  const [destProvince, setDestProvince] = useState('Jawa Timur');

  const [departureDate, setDepartureDate] = useState('2026-10-22');
  const [departureTime, setDepartureTime] = useState('09:00');
  const [returnDate, setReturnDate] = useState('2026-10-22');
  const [returnTime, setReturnTime] = useState('16:00');
  const [purpose, setPurpose] = useState(
    'Pengiriman sample uji laboratorium komponen kopling & koordinasi antar plant'
  );
  const [isUrgent, setIsUrgent] = useState(false);
  const [notes, setNotes] = useState(
    'Harap siapkan e-toll card terisi saldo Rp 100.000'
  );

  const originPlant =
    originPreset !== 'Lokasi Lainnya' ? getPlantByName(originPreset) : undefined;
  const destPlant =
    destPreset !== 'Lokasi Lainnya' ? getPlantByName(destPreset) : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Freeze completion timestamp immediately upon submission
    const endMs = getSyncedNowMs();
    const endParts = getSyncedWibParts(new Date(endMs));
    const frozenCompletionWib = `${endParts.dateStr} ${endParts.timeStr} WIB`;
    const elapsedSecs = Math.max(1, Math.floor((endMs - orderStartLock.ms) / 1000));
    const elapsedFormatted = latestTimeSnapshot?.elapsedFormatted || formatDurationHhMmSs(elapsedSecs);

    const passengerNames = passengerNamesStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const isCargoBarang =
      vehicleCategory === 'Blind Van Logistik' ||
      vehicleCategory === 'Pick Up / Utility';

    const originSubPoint = originPlant?.subPoints.find(
      (s) => s.id === originSubPointId
    );
    const destSubPoint = destPlant?.subPoints.find(
      (s) => s.id === destSubPointId
    );

    const finalOrigin =
      originPreset === 'Lokasi Lainnya'
        ? `${originExactLocation} — ${originCity}, ${originProvince}`
        : originSubPoint
        ? `${originPreset} (${originSubPoint.name})`
        : originPreset;

    const finalDest =
      destPreset === 'Lokasi Lainnya'
        ? `${destination} — ${destCity}, ${destProvince}`
        : destSubPoint
        ? `${destPreset} (${destSubPoint.name})`
        : destPreset;

    const finalDestAddress =
      destPreset === 'Lokasi Lainnya'
        ? `${destinationAddress}, ${destCity}, ${destProvince}`
        : `${destSubPoint ? `${destSubPoint.name} · ` : ''}${
            destPlant?.address || ''
          }`;

    onSubmit({
      applicantName,
      applicantNik,
      applicantPhone: '0812-3456-7890',
      department,
      cargoType: isCargoBarang ? 'barang' : 'orang',
      cargoDetail: isCargoBarang
        ? 'Barang: Logistik Operasional Pabrik'
        : `Orang: ${passengerCount} Penumpang`,
      passengerCount: Math.max(1, passengerCount),
      passengerNames: passengerNames.length > 0 ? passengerNames : [applicantName],
      vehicleCategoryRequested: vehicleCategory,
      recommendedCategory: vehicleCategory,
      origin: finalOrigin,
      destination: finalDest,
      destinationAddress: finalDestAddress,
      departureTime: `${departureDate} ${departureTime}`,
      returnTime: `${returnDate} ${returnTime}`,
      purpose,
      isUrgent,
      costCenter: 'CC-4100-OPS',
      attachmentName: 'Surat_Izin_Tugas_Internal.pdf',
      slaRemainingMinutes: 120,
      slaStatus: 'aman',
      notes,
      estimatedKm: 35,
      estimatedDuration: '1j 15m',
      initiationWib: orderStartLock.wib,
      completionWib: frozenCompletionWib,
      durationElapsedStr: elapsedFormatted,
      durationElapsedSeconds: elapsedSecs,
      proportionalRealtimePct: 100,
      isTimeLocked: true,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-[#DBEAFE] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0284C7] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center border border-white/25">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Formulir Pemesanan Kendaraan Operasional (MyIPG)
              </h2>
              <p className="text-xs text-sky-100">
                PT Indoprima Gemilang · Auto-Detect &amp; Time Lock WIB Aktif
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
        >
          <TaskTimeTracker
            taskTitle="Pembuatan Pesanan Kendaraan Operasional"
            taskCode="DRAFT-ORDER-LIVE"
            taskType="ORDER_PEMESANAN"
            actorName={applicantName}
            actorRole={department}
            initialStartTimeWib={orderStartLock.wib}
            initialStartMs={orderStartLock.ms}
            onTimeLockChange={setLatestTimeSnapshot}
            compact
            variant="glass-blue"
          />

          <div className="p-3 bg-[#EFF6FF] rounded-xl border border-[#BFDBFE] text-[#1E3A8A] text-xs flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>
              Waktu mulai pembuatan pesanan telah <b>ter-freeze otomatis ({orderStartLock.wib})</b> dan akan berhenti otomatis saat pesanan diajukan.
            </span>
          </div>

          {/* Pemohon Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Nama Pemohon
              </label>
              <input
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                NIK Pemohon
              </label>
              <input
                type="text"
                required
                value={applicantNik}
                onChange={(e) => setApplicantNik(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Departemen / Divisi
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none bg-white"
              >
                <option value="Quality Assurance (QA/QC)">
                  Quality Assurance (QA/QC)
                </option>
                <option value="Produksi Plant 1">
                  Produksi PLANT 1 WEARINGHARNESS &amp; RUBBER NGANJUK
                </option>
                <option value="Produksi Plant 2">
                  Produksi PLANT 2 BRIKELINING / HEADQUARTER SURABAYA
                </option>
                <option value="Produksi Plant 5">
                  Produksi PLANT 5 CASTING GRESIK
                </option>
                <option value="Procurement & Supply Chain">
                  Procurement &amp; Supply Chain
                </option>
                <option value="Sales & Marketing Aftermarket">
                  Sales &amp; Marketing Aftermarket
                </option>
                <option value="Engineering & R&D">Engineering &amp; R&amp;D</option>
                <option value="General Affairs - Fleet Dispatcher">
                  General Affairs - Fleet Dispatcher
                </option>
                <option value="Human Capital & GA">Human Capital &amp; GA</option>
                <option value="Direksi & Corporate Secretary">
                  Direksi &amp; Corporate Secretary
                </option>
              </select>
            </div>
          </div>

          {/* Passenger & Vehicle Category */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Kategori Armada
              </label>
              <select
                value={vehicleCategory}
                onChange={(e) =>
                  setVehicleCategory(e.target.value as VehicleCategory)
                }
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none bg-white font-medium"
              >
                <option value="MPV Operasional">
                  MPV Operasional (Avanza, Innova)
                </option>
                <option value="Sedan Direksi">
                  Sedan Direksi (Camry Hybrid, Voxy, J5 EV)
                </option>
                <option value="Minibus / HiAce">
                  Minibus / HiAce (10-15 Orang)
                </option>
                <option value="Blind Van Logistik">
                  Blind Van Logistik (Gran Max)
                </option>
                <option value="Pick Up / Utility">
                  Pick Up / Utility (Hilux, Traga, Canter)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Jumlah Penumpang
              </label>
              <input
                type="number"
                min={1}
                max={15}
                required
                value={passengerCount}
                onChange={(e) =>
                  setPassengerCount(parseInt(e.target.value) || 1)
                }
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Daftar Nama Penumpang
              </label>
              <input
                type="text"
                placeholder="Pisahkan dengan koma"
                value={passengerNamesStr}
                onChange={(e) => setPassengerNamesStr(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
          </div>

          {/* Origin & Destination with Official 3 Plants + Verified SubPoints + Lokasi Lainnya */}
          <div className="space-y-3 pt-2 border-t border-[#E3E8F0]">
            {/* ORIGIN */}
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F1B33] mb-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#013684]" /> Titik Keberangkatan (Asal)
                  </label>
                  <select
                    value={originPreset}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOriginPreset(val);
                      const pl = getPlantByName(val);
                      if (pl && pl.subPoints[0]) {
                        setOriginSubPointId(pl.subPoints[0].id);
                      }
                    }}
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

                {originPlant && (
                  <div>
                    <label className="block text-xs font-bold text-[#013684] mb-1 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#013684]" /> Titik Spesifik Plant
                    </label>
                    <select
                      value={originSubPointId}
                      onChange={(e) => setOriginSubPointId(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#013684]/30 bg-[#E6EEFB]/50 font-bold text-[#013684]"
                    >
                      {originPlant.subPoints.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name} ({sp.category})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {originPreset === 'Lokasi Lainnya' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                      Nama Lokasi Asal
                    </label>
                    <input
                      type="text"
                      required
                      value={originExactLocation}
                      onChange={(e) => setOriginExactLocation(e.target.value)}
                      placeholder="Masukkan nama lokasi..."
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                      Alamat Asal
                    </label>
                    <input
                      type="text"
                      required
                      value={originAddress}
                      onChange={(e) => setOriginAddress(e.target.value)}
                      placeholder="Jl. Raya..."
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#013684] mb-1">
                      Kota / Kabupaten
                    </label>
                    <select
                      value={originCity}
                      onChange={(e) => setOriginCity(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                    >
                      {EAST_JAVA_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                      Provinsi
                    </label>
                    <select
                      value={originProvince}
                      onChange={(e) => setOriginProvince(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                    >
                      {INDONESIA_PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* DESTINATION */}
            <div className="p-3.5 rounded-xl bg-[#F0F5FF]/60 border border-[#013684]/20 space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F1B33] mb-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#EE020E]" /> Tujuan Perjalanan Dinas
                  </label>
                  <select
                    value={destPreset}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDestPreset(val);
                      const pl = getPlantByName(val);
                      if (pl && pl.subPoints[0]) {
                        setDestSubPointId(pl.subPoints[0].id);
                      }
                    }}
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

                {destPlant && (
                  <div>
                    <label className="block text-xs font-bold text-[#013684] mb-1 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#013684]" /> Titik Spesifik Plant Tujuan
                    </label>
                    <select
                      value={destSubPointId}
                      onChange={(e) => setDestSubPointId(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#013684]/30 bg-white font-bold text-[#013684]"
                    >
                      {destPlant.subPoints.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name} ({sp.category})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {destPreset === 'Lokasi Lainnya' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                      Nama Lokasi Tujuan
                    </label>
                    <input
                      type="text"
                      required
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="Contoh: Kawasan SIER / Bandara Juanda"
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                      Alamat Lengkap Tujuan
                    </label>
                    <input
                      type="text"
                      required
                      value={destinationAddress}
                      onChange={(e) => setDestinationAddress(e.target.value)}
                      placeholder="Jl. Rungkut Industri..."
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#013684] mb-1">
                      Kota / Kabupaten
                    </label>
                    <select
                      value={destCity}
                      onChange={(e) => setDestCity(e.target.value)}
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
                    <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                      Provinsi
                    </label>
                    <select
                      value={destProvince}
                      onChange={(e) => setDestProvince(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                    >
                      {INDONESIA_PROVINCES.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-[#E3E8F0]">
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Tgl Berangkat
              </label>
              <input
                type="date"
                required
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Jam Berangkat
              </label>
              <input
                type="time"
                required
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Tgl Rencana Kembali
              </label>
              <input
                type="date"
                required
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Jam Rencana Kembali
              </label>
              <input
                type="time"
                required
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
                className="w-full text-xs px-2.5 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
          </div>

          {/* Purpose & Notes */}
          <div className="space-y-3 pt-2 border-t border-[#E3E8F0]">
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Keperluan Lengkap
              </label>
              <textarea
                required
                rows={2}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F1B33] mb-1">
                Catatan Tambahan (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: muatan berat, butuh bagasi lapang, minta driver senior"
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
              />
            </div>
          </div>

          {/* Urgent Checkbox */}
          <div className="p-3 bg-red-50/70 border border-red-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isUrgent"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-4 h-4 text-[#EE020E] rounded-md focus:ring-red-500 border-gray-300 cursor-pointer"
              />
              <label
                htmlFor="isUrgent"
                className="text-xs font-bold text-red-900 cursor-pointer"
              >
                Tandai sebagai Order Mendesak / Prioritas VIP
              </label>
            </div>
            <span className="text-[10px] text-red-700">
              Notifikasi langsung dikirim ke Staf GA
            </span>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33] transition-colors"
            >
              Batalkan
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#EE020E] text-white hover:bg-[#D0020C] text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <span>Kirim Pengajuan Order</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
