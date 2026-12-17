import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Printer,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Car,
  UserCheck,
  MapPin,
  Clock,
  Fuel,
  Sparkles,
  QrCode,
} from 'lucide-react';
import { OrderItem, Vehicle, Driver } from '../../types';
import { generateSpjPdfDocument } from '../../utils/spjPdfGenerator';

interface SpjPdfModalProps {
  order: OrderItem | null;
  vehicles: Vehicle[];
  drivers: Driver[];
  isOpen: boolean;
  onClose: () => void;
  onAssignIfUnassigned?: (orderId: string, vehicleId: string, driverId: string) => void;
  onShowToast?: (msg: string) => void;
}

export const SpjPdfModal: React.FC<SpjPdfModalProps> = ({
  order,
  vehicles,
  drivers,
  isOpen,
  onClose,
  onAssignIfUnassigned,
  onShowToast,
}) => {
  if (!isOpen || !order) return null;

  // Find assigned or default recommended vehicle & driver
  const defaultVehicle =
    vehicles.find((v) => v.id === order.assignedVehicleId || v.nopol === order.assignedVehicleNopol) ||
    vehicles.find((v) => v.status === 'tersedia') ||
    vehicles[0];

  const defaultDriver =
    drivers.find((d) => d.id === order.assignedDriverId || d.name === order.assignedDriverName) ||
    drivers.find((d) => d.status === 'tersedia') ||
    drivers[0];

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(defaultVehicle?.id || '');
  const [selectedDriverId, setSelectedDriverId] = useState<string>(defaultDriver?.id || '');
  const [spjNumber, setSpjNumber] = useState<string>(
    `SPJ/IPG-GA/${order.orderNumber.replace('ORD/', '')}`
  );
  const [startOdometer, setStartOdometer] = useState<string>(
    defaultVehicle ? `${defaultVehicle.odometerKm.toLocaleString('id-ID')} KM` : '34.520 KM'
  );
  const [fuelVoucherCode, setFuelVoucherCode] = useState<string>(
    order.fuelVoucherNumber || `VCH-BBM-${order.orderNumber.slice(-4)}`
  );
  const [etollCardNumber, setEtollCardNumber] = useState<string>('MANDIRI-ETOLL-8829-1029');
  const [etollBalance, setEtollBalance] = useState<string>('Rp 250.000');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  useEffect(() => {
    const v =
      vehicles.find((veh) => veh.id === order.assignedVehicleId || veh.nopol === order.assignedVehicleNopol) ||
      vehicles.find((veh) => veh.status === 'tersedia') ||
      vehicles[0];
    const d =
      drivers.find((drv) => drv.id === order.assignedDriverId || drv.name === order.assignedDriverName) ||
      drivers.find((drv) => drv.status === 'tersedia') ||
      drivers[0];
    if (v) {
      setSelectedVehicleId(v.id);
      setStartOdometer(`${v.odometerKm.toLocaleString('id-ID')} KM`);
    }
    if (d) {
      setSelectedDriverId(d.id);
    }
    setSpjNumber(`SPJ/IPG-GA/${order.orderNumber.replace('ORD/', '')}`);
    setFuelVoucherCode(order.fuelVoucherNumber || `VCH-BBM-${order.orderNumber.slice(-4)}`);
  }, [order, vehicles, drivers]);

  const activeVehicle = vehicles.find((v) => v.id === selectedVehicleId) || defaultVehicle;
  const activeDriver = drivers.find((d) => d.id === selectedDriverId) || defaultDriver;

  const handleDownloadPdf = () => {
    setIsDownloading(true);

    // If order wasn't assigned yet, auto-assign it with the selected vehicle & driver so its status becomes 'dijadwalkan' (Ditugaskan)
    if (
      (!order.assignedVehicleId || !order.assignedDriverId) &&
      onAssignIfUnassigned &&
      activeVehicle &&
      activeDriver
    ) {
      onAssignIfUnassigned(order.id, activeVehicle.id, activeDriver.id);
    }

    const enrichedOrder: OrderItem = {
      ...order,
      assignedVehicleId: activeVehicle?.id,
      assignedVehicleNopol: activeVehicle?.nopol,
      assignedVehicleModel: activeVehicle ? `${activeVehicle.brand} ${activeVehicle.model}` : order.assignedVehicleModel,
      assignedDriverId: activeDriver?.id,
      assignedDriverName: activeDriver?.name,
      fuelVoucherNumber: fuelVoucherCode,
    };

    setTimeout(() => {
      const fileName = generateSpjPdfDocument(enrichedOrder, activeVehicle, activeDriver, {
        spjNumber,
        startOdometer,
        fuelVoucherCode,
        etollCardNumber,
        etollBalance,
      });
      setIsDownloading(false);
      if (onShowToast) {
        onShowToast(`File PDF "${fileName}" berhasil dibuat dan diunduh!`);
      }
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#F4F6FA] rounded-3xl w-full max-w-5xl shadow-2xl border border-[#E3E8F0] overflow-hidden flex flex-col max-h-[94vh] animate-in zoom-in-95 duration-200">
        {/* ================= TOP BAR CONTROLS ================= */}
        <div className="px-6 py-4 bg-[#0A2457] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
              <FileText className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded bg-[#EE020E] text-white">
                  GENERATOR DOKUMEN SPJ RESMI
                </span>
                <span className="text-xs text-[#A6C4F4] font-mono">{spjNumber}</span>
              </div>
              <h2 className="text-base font-bold text-white mt-0.5">
                Pratinjau &amp; Unduh PDF Surat Perintah Jalan (SPJ) — PT Indoprima Gemilang
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#A6C4F4]" />
              <span>Cetak (Print)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="px-4 py-2 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-extrabold shadow-lg flex items-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloading ? 'Membuat PDF...' : 'Unduh File PDF (.pdf)'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= MAIN BODY: LEFT CONFIG + RIGHT A4 PREVIEW ================= */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT PANEL (4 Cols): Quick Parameter Customization before PDF Export */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-[#E3E8F0] shadow-xs space-y-3.5">
              <div className="flex items-center gap-2 border-b border-[#E3E8F0] pb-2.5">
                <Sparkles className="w-4 h-4 text-[#013684]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F1B33]">
                  Parameter Penerbitan SPJ
                </h3>
              </div>

              {!order.assignedVehicleId && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                  Order ini belum memiliki armada tetap. Pilih armada &amp; driver di bawah ini; saat klik{' '}
                  <b>Unduh File PDF</b>, sistem otomatis menetapkan penugasan SPJ ini.
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                  Nomor Dokumen SPJ
                </label>
                <input
                  type="text"
                  value={spjNumber}
                  onChange={(e) => setSpjNumber(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#013684] bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                  Armada Kendaraan Operasional
                </label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => {
                    setSelectedVehicleId(e.target.value);
                    const v = vehicles.find((veh) => veh.id === e.target.value);
                    if (v) setStartOdometer(`${v.odometerKm.toLocaleString('id-ID')} KM`);
                  }}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nopol} — {v.brand} {v.model} ({v.poolLocation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                  Pengemudi (Driver GA) Bertugas
                </label>
                <select
                  value={selectedDriverId}
                  onChange={(e) => setSelectedDriverId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold text-[#0F1B33]"
                >
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.licenseType} · ★ {d.rating})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                    Odometer Awal
                  </label>
                  <input
                    type="text"
                    value={startOdometer}
                    onChange={(e) => setStartOdometer(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] font-semibold text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                    Kode Voucher BBM
                  </label>
                  <input
                    type="text"
                    value={fuelVoucherCode}
                    onChange={(e) => setFuelVoucherCode(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#013684]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                    No. Kartu E-Toll
                  </label>
                  <input
                    type="text"
                    value={etollCardNumber}
                    onChange={(e) => setEtollCardNumber(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
                    Saldo E-Toll
                  </label>
                  <input
                    type="text"
                    value={etollBalance}
                    onChange={(e) => setEtollBalance(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] font-bold text-emerald-700"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#013684] to-[#EE020E] hover:opacity-95 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {!order.assignedVehicleId
                    ? 'Tetapkan Armada & Unduh PDF SPJ'
                    : 'Unduh Dokumen SPJ (.PDF)'}
                </span>
              </button>
            </div>

            {/* Security Gate Verification Info */}
            <div className="bg-[#0A2457] text-white rounded-2xl p-4 space-y-2 border border-[#013684]">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <span>Terintegrasi Pos Sekuriti Gerbang Plant</span>
              </div>
              <p className="text-[11px] text-[#A6C4F4] leading-relaxed">
                File PDF yang diunduh memuat Kop Resmi <b>PT Indoprima Gemilang</b>, tanda tangan digital
                Staf GA &amp; IRGA Mgmt, serta kolom pencatatan Odometer Gerbang Plant.
              </p>
            </div>
          </div>

          {/* RIGHT PANEL (8 Cols): REALISTIC A4 PAPER DOCUMENT PREVIEW */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl shadow-xl border border-[#CBD5E1] overflow-hidden text-[#0F1B33]">
              {/* KOP SURAT PT INDOPRIMA GEMILANG */}
              <div className="bg-[#0A2457] text-white p-5 border-b-4 border-[#EE020E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="bg-white px-2.5 py-1.5 rounded-xl shadow-sm shrink-0">
                    <img
                      src="/assets/aistudio/logo_indoprima.png"
                      alt="Logo PT Indoprima Gemilang"
                      className="h-10 w-auto object-contain"
                    />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold tracking-wide text-white">
                      PT INDOPRIMA GEMILANG
                    </h3>
                    <p className="text-[10px] text-[#A6C4F4] font-semibold">
                      HEADQUARTER SURABAYA · PLANT 1 NGANJUK · PLANT 2 SURABAYA · PLANT 5 GRESIK
                    </p>
                    <p className="text-[10px] text-white/80">
                      Automotive Brake Lining, Rubber &amp; Components Manufacturing · Jawa Timur
                    </p>
                  </div>
                </div>

                <div className="bg-[#013684] border border-white/25 rounded-xl px-3.5 py-2 text-right shrink-0">
                  <span className="text-[9px] uppercase tracking-widest text-[#A6C4F4] font-bold block">
                    SURAT PERINTAH JALAN
                  </span>
                  <span className="text-xs font-mono font-extrabold text-white block mt-0.5">
                    {spjNumber}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-300">
                    ● SAH &amp; TERVERIFIKASI
                  </span>
                </div>
              </div>

              {/* DOCUMENT BODY */}
              <div className="p-6 space-y-5 text-xs">
                {/* Title */}
                <div className="text-center border-b border-[#E3E8F0] pb-3">
                  <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#0F1B33]">
                    SURAT PERINTAH JALAN (SPJ) KENDARAAN OPERASIONAL
                  </h4>
                  <p className="text-[11px] text-[#5B6B85] mt-0.5">
                    Nomor Order: <b>{order.orderNumber}</b> &nbsp;|&nbsp; Tanggal Pengajuan:{' '}
                    <b>{order.createdAt}</b> &nbsp;|&nbsp; Beban Biaya:{' '}
                    <b>{order.costCenter || 'CC-4100-OPS'}</b>
                  </p>
                </div>

                {/* Section I: Pemohon & Rute */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#013684] block">
                      I. Informasi Pemohon &amp; Muatan
                    </span>
                    <div className="grid grid-cols-3 gap-1 text-[11px]">
                      <span className="text-[#5B6B85]">Pemohon:</span>
                      <span className="col-span-2 font-bold text-[#0F1B33]">
                        {order.applicantName} ({order.applicantNik})
                      </span>
                      <span className="text-[#5B6B85]">Departemen:</span>
                      <span className="col-span-2 font-semibold text-[#0F1B33]">
                        {order.department}
                      </span>
                      <span className="text-[#5B6B85]">Muatan:</span>
                      <span className="col-span-2 font-bold text-[#013684]">
                        {order.cargoDetail || `${order.passengerCount} Penumpang`}
                      </span>
                      <span className="text-[#5B6B85]">Keperluan:</span>
                      <span className="col-span-2 font-medium text-[#0F1B33] leading-snug">
                        {order.purpose}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#013684] block">
                      II. Rute &amp; Jadwal Perjalanan Dinas
                    </span>
                    <div className="grid grid-cols-3 gap-1 text-[11px]">
                      <span className="text-[#5B6B85]">Asal Pool:</span>
                      <span className="col-span-2 font-bold text-[#0F1B33]">{order.origin}</span>
                      {order.stopover && (
                        <>
                          <span className="text-[#5B6B85]">Via / Singgah:</span>
                          <span className="col-span-2 font-semibold text-amber-700">
                            {order.stopover}
                          </span>
                        </>
                      )}
                      <span className="text-[#5B6B85]">Tujuan:</span>
                      <span className="col-span-2 font-bold text-[#EE020E]">
                        {order.destination}
                      </span>
                      <span className="text-[#5B6B85]">Berangkat:</span>
                      <span className="col-span-2 font-semibold text-[#0F1B33]">
                        {order.departureTime} WIB
                      </span>
                      <span className="text-[#5B6B85]">Kembali:</span>
                      <span className="col-span-2 font-semibold text-[#0F1B33]">
                        {order.returnTime} WIB ({order.estimatedKm || 38} KM)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section III: Vehicle & Driver Pairing */}
                <div className="p-4 rounded-xl bg-[#E6EEFB]/50 border border-[#013684]/25">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#013684] block mb-2.5">
                    III. Penugasan Armada, Pengemudi &amp; Fasilitas Jalan
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-3 rounded-xl border border-[#E3E8F0] flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#013684] text-white flex items-center justify-center shrink-0">
                        <Car className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                          Kendaraan Operasional
                        </span>
                        <span className="text-sm font-mono font-extrabold text-[#013684]">
                          {activeVehicle?.nopol || 'L 1024 IG'}
                        </span>
                        <span className="text-xs font-bold text-[#0F1B33] block">
                          {activeVehicle
                            ? `${activeVehicle.brand} ${activeVehicle.model}`
                            : 'Toyota Innova Zenix'}
                        </span>
                        <span className="text-[10px] text-[#5B6B85]">
                          Odometer Awal: <b>{startOdometer}</b> · Voucher: <b>{fuelVoucherCode}</b>
                        </span>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-[#E3E8F0] flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">
                          Pengemudi Bertugas
                        </span>
                        <span className="text-sm font-extrabold text-[#0F1B33]">
                          {activeDriver?.name || 'Joko Susilo'}
                        </span>
                        <span className="text-xs font-semibold text-emerald-800 block">
                          {activeDriver?.licenseType || 'SIM A Umum'} · NIK:{' '}
                          {activeDriver?.nik || 'IPG-DRV-019'}
                        </span>
                        <span className="text-[10px] text-[#5B6B85]">
                          E-Toll: <b>{etollCardNumber}</b> ({etollBalance})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section IV: Pre-trip Checksheet & Gate Log */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                  <div className="md:col-span-2 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#013684] block">
                      IV. Kepatuhan Pre-Trip Checksheet &amp; Pos Sekuriti
                    </span>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {[
                        'Rem & Ban: LULUS',
                        'Lampu & Sein: LULUS',
                        'Mesin & Oli: LULUS',
                        'STNK/KIR & P3K: LENGKAP',
                      ].map((item) => (
                        <span
                          key={item}
                          className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {item}
                        </span>
                      ))}
                    </div>
                    <p className="text-[10px] text-[#5B6B85] pt-1">
                      Pos Sekuriti Gate Plant: Wajib catat Jam Keluar, Jam Kembali, serta Odometer Akhir saat armada kembali ke Pool Indoprima.
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2.5 border-t md:border-t-0 md:border-l border-[#E3E8F0] pt-2 md:pt-0 md:pl-3">
                    <QrCode className="w-11 h-11 text-[#0A2457] shrink-0" />
                    <div className="text-[10px]">
                      <span className="font-extrabold text-[#013684] block">QR GATE PASS</span>
                      <span className="font-mono text-[#5B6B85] block">
                        IPG-{order.id.toUpperCase()}
                      </span>
                      <span className="text-emerald-700 font-bold">Valid 24 Jam</span>
                    </div>
                  </div>
                </div>

                {/* Section V: Digital Signatures */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {[
                    {
                      title: 'Pemohon Dinas',
                      name: order.applicantName,
                      sub: order.department,
                      badge: 'SIGNED',
                      color: 'text-[#013684] border-[#013684]/30 bg-[#E6EEFB]/50',
                    },
                    {
                      title: 'Pengemudi GA',
                      name: activeDriver?.name || 'Joko Susilo',
                      sub: activeDriver?.licenseType || 'SIM A',
                      badge: 'CONFIRMED',
                      color: 'text-[#013684] border-[#013684]/30 bg-[#E6EEFB]/50',
                    },
                    {
                      title: 'Approval Tkt 1 (Staf GA)',
                      name: order.approval1By || 'Eko Prasetyo',
                      sub: order.approval1At || 'Terverifikasi GA',
                      badge: 'VERIFIED GA',
                      color: 'text-emerald-800 border-emerald-300 bg-emerald-50',
                    },
                    {
                      title: 'Approval Tkt 2 (IRGA Mgmt)',
                      name: order.approval2By || 'Budi Santoso, S.T.',
                      sub: order.approval2At || 'Disetujui Manajemen',
                      badge: 'APPROVED IRGA',
                      color: 'text-[#EE020E] border-red-300 bg-red-50',
                    },
                  ].map((sig) => (
                    <div
                      key={sig.title}
                      className="p-2.5 rounded-xl border border-[#E3E8F0] text-center flex flex-col justify-between bg-white"
                    >
                      <span className="text-[10px] font-bold text-[#5B6B85]">{sig.title}</span>
                      <div
                        className={`my-2 py-1 px-2 rounded-lg border text-[9px] font-extrabold tracking-wider ${sig.color}`}
                      >
                        ✓ {sig.badge}
                      </div>
                      <div>
                        <span className="text-[11px] font-extrabold text-[#0F1B33] block truncate">
                          {sig.name}
                        </span>
                        <span className="text-[9px] text-[#5B6B85] block truncate">{sig.sub}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
