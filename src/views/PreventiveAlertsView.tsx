import React, { useState, useMemo } from 'react';
import {
  BellRing,
  Calendar,
  Clock,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Gauge,
  Activity,
  Search,
  ChevronLeft,
  ChevronRight,
  FileText,
  CreditCard,
  Award,
  Car,
  Plus,
  X,
} from 'lucide-react';
import { PreventiveAlert, PreventiveBasisType, ReminderStage, Vehicle, Driver } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ExportButton } from '../components/common/ExportButton';

interface PreventiveAlertsViewProps {
  alerts: PreventiveAlert[];
  vehicles?: Vehicle[];
  drivers?: Driver[];
  onCreateWorkOrderFromAlert?: (
    alert: PreventiveAlert,
    vendorName: string,
    estimatedCost: number,
    notes: string
  ) => void;
}

interface ExpiryCalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  day: number;
  month: number; // 0-indexed (9 = Oct, 10 = Nov, 11 = Dec)
  year: number;
  docType: 'STNK' | 'KIR' | 'Asuransi' | 'SIM';
  title: string;
  subtitle: string;
  stage: ReminderStage;
  daysLeft: number;
}

export const PreventiveAlertsView: React.FC<PreventiveAlertsViewProps> = ({
  alerts,
  vehicles = [],
  drivers = [],
  onCreateWorkOrderFromAlert,
}) => {
  const [basisFilter, setBasisFilter] = useState<'semua' | PreventiveBasisType>('semua');
  const [stageFilter, setStageFilter] = useState<'semua' | ReminderStage>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [createdWoMap, setCreatedWoMap] = useState<Record<string, string>>({});
  const [selectedAlertForModal, setSelectedAlertForModal] = useState<PreventiveAlert | null>(null);
  const [woVendor, setWoVendor] = useState('');
  const [woEstimatedCost, setWoEstimatedCost] = useState(1850000);
  const [woNotes, setWoNotes] = useState('');

  // Calendar state (Oct 2026 = month 9, Nov 2026 = month 10, Dec 2026 = month 11)
  const [calendarMonth, setCalendarMonth] = useState<number>(9); // 9 = Oktober 2026, 10 = November 2026
  const [docTypeFilter, setDocTypeFilter] = useState<'Semua' | 'STNK' | 'KIR' | 'Asuransi' | 'SIM'>('Semua');
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);

  // Normalize basisType, progress, and reminderStage for every alert
  const enrichedAlerts = useMemo(() => {
    return alerts.map((a, idx) => {
      const basisType: PreventiveBasisType =
        a.basisType ||
        (a.type.toLowerCase().includes('km')
          ? 'Berbasis KM'
          : a.type.toLowerCase().includes('kir') || a.type.toLowerCase().includes('stnk')
          ? 'Berbasis Waktu'
          : 'Berbasis Kondisi');

      const progressCurrent =
        a.progressCurrent ?? (basisType === 'Berbasis KM' ? 8700 : basisType === 'Berbasis Waktu' ? 168 : 92);
      const progressLimit =
        a.progressLimit ?? (basisType === 'Berbasis KM' ? 10000 : basisType === 'Berbasis Waktu' ? 180 : 100);
      const progressUnit =
        a.progressUnit || (basisType === 'Berbasis KM' ? 'km' : basisType === 'Berbasis Waktu' ? 'hari' : '% kondisi');

      let reminderStage: ReminderStage = a.reminderStage || 'H-14';
      if (!a.reminderStage) {
        if (a.daysRemaining <= 2) reminderStage = 'H-1';
        else if (a.daysRemaining <= 7) reminderStage = 'H-7';
        else if (a.daysRemaining <= 15) reminderStage = 'H-14';
        else reminderStage = 'H-30';
      }

      return {
        ...a,
        basisType,
        progressCurrent,
        progressLimit,
        progressUnit,
        reminderStage,
        woCode: a.workOrderCreated || createdWoMap[a.id] || (idx === 5 ? 'WO/2026/10/0094' : undefined),
      };
    });
  }, [alerts, createdWoMap]);

  const filteredAlerts = useMemo(() => {
    return enrichedAlerts.filter((a) => {
      if (basisFilter !== 'semua' && a.basisType !== basisFilter) return false;
      if (stageFilter !== 'semua' && a.reminderStage !== stageFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNopol = a.nopol.toLowerCase().includes(q);
        const matchModel = a.vehicleModel.toLowerCase().includes(q);
        const matchType = a.type.toLowerCase().includes(q);
        const matchVendor = a.recommendedVendor.toLowerCase().includes(q);
        if (!matchNopol && !matchModel && !matchType && !matchVendor) return false;
      }
      return true;
    });
  }, [enrichedAlerts, basisFilter, stageFilter, searchQuery]);

  // Build Legal Document Expiry Calendar Events (STNK, KIR, Asuransi, SIM) across Oct & Nov 2026
  const calendarEvents: ExpiryCalendarEvent[] = useMemo(() => {
    const baseEvents: ExpiryCalendarEvent[] = [
      {
        id: 'cal-1',
        date: '2026-10-22',
        day: 22,
        month: 9,
        year: 2026,
        docType: 'KIR',
        title: 'L 9804 IG • Hino Dutro 136 MDL',
        subtitle: 'Jatuh Tempo Uji Berkala KIR Dishub',
        stage: 'H-1',
        daysLeft: 1,
      },
      {
        id: 'cal-2',
        date: '2026-10-25',
        day: 25,
        month: 9,
        year: 2026,
        docType: 'SIM',
        title: 'Bambang Wahyudi • SIM A',
        subtitle: 'Perpanjangan SIM A Satpas Colombo',
        stage: 'H-7',
        daysLeft: 4,
      },
      {
        id: 'cal-3',
        date: '2026-10-28',
        day: 28,
        month: 9,
        year: 2026,
        docType: 'STNK',
        title: 'L 1024 IG • Toyota Innova Zenix',
        subtitle: 'Pajak Tahunan STNK & PKB Samsat Manyar',
        stage: 'H-7',
        daysLeft: 7,
      },
      {
        id: 'cal-4',
        date: '2026-10-30',
        day: 30,
        month: 9,
        year: 2026,
        docType: 'Asuransi',
        title: 'L 1188 IPG • Toyota Camry Hybrid',
        subtitle: 'Renewal Polis Garda Oto All Risk VIP',
        stage: 'H-14',
        daysLeft: 9,
      },
      {
        id: 'cal-5',
        date: '2026-11-04',
        day: 4,
        month: 10,
        year: 2026,
        docType: 'KIR',
        title: 'L 8045 IG • Daihatsu Gran Max Blind Van',
        subtitle: 'Uji Berkala KIR 6 Bulanan Dishub Tandes',
        stage: 'H-14',
        daysLeft: 14,
      },
      {
        id: 'cal-6',
        date: '2026-11-08',
        day: 8,
        month: 10,
        year: 2026,
        docType: 'SIM',
        title: 'Hendra Saputra • SIM B1 Umum',
        subtitle: 'Perpanjangan SIM B1 Umum Driver Logistik',
        stage: 'H-14',
        daysLeft: 18,
      },
      {
        id: 'cal-7',
        date: '2026-11-12',
        day: 12,
        month: 10,
        year: 2026,
        docType: 'STNK',
        title: 'L 8832 AG • Toyota Hilux Single Cabin',
        subtitle: 'Pengesahan STNK Tahunan & SWDKLLJ',
        stage: 'H-30',
        daysLeft: 22,
      },
      {
        id: 'cal-8',
        date: '2026-11-16',
        day: 16,
        month: 10,
        year: 2026,
        docType: 'SIM',
        title: 'Rudi Hermawan • SIM B2 Umum',
        subtitle: 'Perpanjangan SIM B2 Umum Armada Berat',
        stage: 'H-30',
        daysLeft: 26,
      },
      {
        id: 'cal-9',
        date: '2026-11-20',
        day: 20,
        month: 10,
        year: 2026,
        docType: 'Asuransi',
        title: 'L 1026 EV • Jaecoo J5 EV AWD',
        subtitle: 'Evaluasi Klausul Asuransi Baterai HV All Risk',
        stage: 'H-30',
        daysLeft: 30,
      },
      {
        id: 'cal-10',
        date: '2026-11-25',
        day: 25,
        month: 10,
        year: 2026,
        docType: 'KIR',
        title: 'L 9412 IG • Mitsubishi Canter FE 74 HD',
        subtitle: 'Uji Emisi & KIR Berkala Truk Box 6 Roda',
        stage: 'H-30',
        daysLeft: 35,
      },
    ];

    // Also include dynamic near-expiry items from vehicles/drivers if any match Oct/Nov 2026
    return baseEvents.filter((ev) => docTypeFilter === 'Semua' || ev.docType === docTypeFilter);
  }, [docTypeFilter, vehicles, drivers]);

  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  const daysInMonth = calendarMonth === 9 ? 31 : calendarMonth === 10 ? 30 : 31;
  // Oct 1, 2026 is Thursday (offset 3 for Mon-based calendar), Nov 1, 2026 is Sunday (offset 6)
  const firstDayOffset = calendarMonth === 9 ? 3 : calendarMonth === 10 ? 6 : 1;

  const currentMonthEvents = useMemo(() => {
    return calendarEvents.filter((e) => e.month === calendarMonth);
  }, [calendarEvents, calendarMonth]);

  const handleOpenWoModal = (alertItem: (typeof enrichedAlerts)[number]) => {
    setSelectedAlertForModal(alertItem);
    setWoVendor(alertItem.recommendedVendor);
    setWoEstimatedCost(
      alertItem.basisType === 'Berbasis KM'
        ? 1950000
        : alertItem.basisType === 'Berbasis Kondisi'
        ? 2850000
        : 850000
    );
    setWoNotes(
      `Tindak lanjut pengingat preventif (${alertItem.reminderStage}): ${alertItem.type} pada unit ${alertItem.nopol}.`
    );
  };

  const handleConfirmCreateWo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlertForModal) return;

    const generatedWoCode = `WO/2026/10/00${95 + Object.keys(createdWoMap).length}`;
    setCreatedWoMap((prev) => ({
      ...prev,
      [selectedAlertForModal.id]: generatedWoCode,
    }));

    if (onCreateWorkOrderFromAlert) {
      onCreateWorkOrderFromAlert(selectedAlertForModal, woVendor, woEstimatedCost, woNotes);
    }

    setSelectedAlertForModal(null);
  };

  // Render Basis Type Badge (Berbasis KM, Berbasis Waktu, Berbasis Kondisi)
  const renderBasisBadge = (basis: PreventiveBasisType) => {
    if (basis === 'Berbasis KM') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-blue-50 text-blue-800 border border-blue-200">
          <Gauge className="w-3 h-3 text-blue-600" />
          Berbasis KM
        </span>
      );
    }
    if (basis === 'Berbasis Waktu') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-purple-50 text-purple-800 border border-purple-200">
          <Clock className="w-3 h-3 text-purple-600" />
          Berbasis Waktu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-50 text-amber-900 border border-amber-200">
        <Activity className="w-3 h-3 text-amber-600" />
        Berbasis Kondisi
      </span>
    );
  };

  // Render Tahap Pengingat Badge (H-30, H-14, H-7, H-1)
  const renderStageBadge = (stage: ReminderStage) => {
    if (stage === 'H-1') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-red-600 text-white shadow-2xs animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5" />
          H-1 (Kritis Besok)
        </span>
      );
    }
    if (stage === 'H-7') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-orange-500 text-white shadow-2xs">
          <BellRing className="w-3.5 h-3.5" />
          H-7 (Mendesak)
        </span>
      );
    }
    if (stage === 'H-14') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
          <Clock className="w-3.5 h-3.5 text-amber-700" />
          H-14 (Siaga)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-sky-100 text-sky-900 border border-sky-300">
        <Calendar className="w-3.5 h-3.5 text-sky-700" />
        H-30 (Terjadwal)
      </span>
    );
  };

  // Render Doc Type Badge for Calendar
  const renderDocTypeBadge = (docType: 'STNK' | 'KIR' | 'Asuransi' | 'SIM') => {
    switch (docType) {
      case 'STNK':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'KIR':
        return 'bg-purple-100 text-purple-900 border-purple-300';
      case 'Asuransi':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'SIM':
        return 'bg-orange-100 text-orange-900 border-orange-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <BellRing className="w-4 h-4 text-[#EE020E]" />
            <span>Pemeliharaan Terjadwal &amp; Kalender Legalitas Armada</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Pengingat Preventif
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Pemantauan batas servis berbasis KM, waktu, dan kondisi komponen beserta kalender jatuh tempo STNK, KIR, Asuransi, dan SIM
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton
            filename="pengingat-preventif-indoprima"
            dataTitle="Daftar Pengingat Preventif & Jatuh Tempo Legalitas PT Indoprima Gemilang"
          />
        </div>
      </div>

      {/* Summary Stage Cards (H-1, H-7, H-14, H-30) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            stage: 'H-1' as ReminderStage,
            title: 'Tahap H-1 (Jatuh Tempo Besok)',
            desc: 'Wajib terbit Work Order hari ini',
            count: enrichedAlerts.filter((a) => a.reminderStage === 'H-1').length,
            bg: 'bg-red-50 border-red-200 text-red-900',
            badge: 'bg-red-600 text-white',
          },
          {
            stage: 'H-7' as ReminderStage,
            title: 'Tahap H-7 (Kurang 1 Minggu)',
            desc: 'Booking slot bengkel rekanan',
            count: enrichedAlerts.filter((a) => a.reminderStage === 'H-7').length,
            bg: 'bg-orange-50 border-orange-200 text-orange-900',
            badge: 'bg-orange-500 text-white',
          },
          {
            stage: 'H-14' as ReminderStage,
            title: 'Tahap H-14 (Kurang 2 Minggu)',
            desc: 'Persiapan anggaran & sparepart',
            count: enrichedAlerts.filter((a) => a.reminderStage === 'H-14').length,
            bg: 'bg-amber-50 border-amber-200 text-amber-900',
            badge: 'bg-amber-500 text-white',
          },
          {
            stage: 'H-30' as ReminderStage,
            title: 'Tahap H-30 (Notifikasi Awal)',
            desc: 'Masuk radar perencanaan bulanan',
            count: enrichedAlerts.filter((a) => a.reminderStage === 'H-30').length,
            bg: 'bg-sky-50 border-sky-200 text-sky-900',
            badge: 'bg-sky-600 text-white',
          },
        ].map((card) => (
          <button
            key={card.stage}
            onClick={() => setStageFilter(stageFilter === card.stage ? 'semua' : card.stage)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${card.bg} ${
              stageFilter === card.stage ? 'ring-2 ring-[#013684] shadow-sm' : 'hover:shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${card.badge}`}>
                {card.stage}
              </span>
              <span className="text-2xl font-extrabold font-mono">{card.count}</span>
            </div>
            <p className="text-xs font-bold mt-2">{card.title}</p>
            <p className="text-[11px] opacity-80 mt-0.5">{card.desc}</p>
          </button>
        ))}
      </div>

      {/* =======================================================================
          SECTION 1: TABEL PENGINGAT PREVENTIF (KM, WAKTU, KONDISI)
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-[#E3E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F8FAFC]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['semua', 'Berbasis KM', 'Berbasis Waktu', 'Berbasis Kondisi'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setBasisFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  basisFilter === tab
                    ? 'bg-[#013684] text-white shadow-2xs'
                    : 'bg-white text-[#5B6B85] border border-[#E3E8F0] hover:text-[#0F1B33]'
                }`}
              >
                {tab === 'semua' ? 'Semua Jenis Preventif' : tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'semua' | ReminderStage)}
              className="text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-semibold"
            >
              <option value="semua">Semua Tahap (H-30 s/d H-1)</option>
              <option value="H-1">Tahap H-1 (Kritis)</option>
              <option value="H-7">Tahap H-7 (Mendesak)</option>
              <option value="H-14">Tahap H-14 (Siaga)</option>
              <option value="H-30">Tahap H-30 (Terjadwal)</option>
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari plat, kendaraan, atau servis..."
                className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33]"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                <th className="py-3.5 px-4 font-semibold">Kendaraan</th>
                <th className="py-3.5 px-4 font-semibold">Jenis &amp; Item Preventif</th>
                <th className="py-3.5 px-4 font-semibold min-w-[230px]">
                  Progres Menuju Batas
                </th>
                <th className="py-3.5 px-4 font-semibold">Tanggal Jatuh Tempo</th>
                <th className="py-3.5 px-4 font-semibold">Tahap Pengingat</th>
                <th className="py-3.5 px-4 font-semibold text-right">Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {filteredAlerts.map((item) => {
                const ratio = Math.min(
                  100,
                  Math.round((item.progressCurrent / item.progressLimit) * 100)
                );
                const barColor =
                  ratio >= 90 || item.reminderStage === 'H-1'
                    ? 'bg-[#EE020E]'
                    : ratio >= 80 || item.reminderStage === 'H-7'
                    ? 'bg-orange-500'
                    : ratio >= 70 || item.reminderStage === 'H-14'
                    ? 'bg-amber-500'
                    : 'bg-[#013684]';

                return (
                  <tr key={item.id} className="hover:bg-[#F4F6FA] transition-colors">
                    {/* Kendaraan */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center shrink-0">
                          <Car className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-mono font-extrabold text-sm text-[#0F1B33] block">
                            {item.nopol}
                          </span>
                          <span className="text-[11px] text-[#5B6B85] font-medium block">
                            {item.vehicleModel}
                          </span>
                          <span className="text-[10px] text-[#013684] font-mono font-semibold">
                            Odo: {item.currentKm.toLocaleString('id-ID')} km
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Jenis (Berbasis KM, waktu, kondisi) */}
                    <td className="py-4 px-4 max-w-xs">
                      <div className="mb-1">{renderBasisBadge(item.basisType)}</div>
                      <span className="font-bold text-[#0F1B33] block leading-snug">
                        {item.type}
                      </span>
                      <span className="text-[11px] text-[#5B6B85] block mt-0.5">
                        Rekanan: <strong className="text-[#0F1B33]">{item.recommendedVendor}</strong>
                      </span>
                    </td>

                    {/* Progres Bar Menuju Batas (contoh 8.700 / 10.000 km) */}
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-extrabold text-[#0F1B33]">
                            {item.progressCurrent.toLocaleString('id-ID')} /{' '}
                            {item.progressLimit.toLocaleString('id-ID')} {item.progressUnit}
                          </span>
                          <span
                            className={`font-extrabold ${
                              ratio >= 90
                                ? 'text-red-600'
                                : ratio >= 80
                                ? 'text-orange-600'
                                : 'text-[#013684]'
                            }`}
                          >
                            {ratio}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200/80">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[#5B6B85] block">
                          Sisa kuota:{' '}
                          <strong>
                            {(item.progressLimit - item.progressCurrent).toLocaleString('id-ID')}{' '}
                            {item.progressUnit}
                          </strong>{' '}
                          sebelum batas servis
                        </span>
                      </div>
                    </td>

                    {/* Tanggal Jatuh Tempo */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-bold text-[#0F1B33]">
                        <Calendar className="w-3.5 h-3.5 text-[#013684]" />
                        <span>{item.dueDate}</span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold mt-0.5 block ${
                          item.daysRemaining <= 7 ? 'text-red-600 font-bold' : 'text-[#5B6B85]'
                        }`}
                      >
                        {item.daysRemaining} hari lagi
                      </span>
                    </td>

                    {/* Tahap Pengingat (H-30, H-14, H-7, H-1) */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      {renderStageBadge(item.reminderStage)}
                    </td>

                    {/* Tombol Buat Work Order */}
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      {item.woCode ? (
                        <div className="inline-flex flex-col items-end">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            WO Terbit: {item.woCode}
                          </span>
                          <span className="text-[10px] text-[#5B6B85] mt-0.5">
                            Terdaftar di Work Order
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleOpenWoModal(item)}
                          className="px-3.5 py-2 bg-[#013684] hover:bg-[#0A2457] text-white rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5 text-amber-300" />
                          <span>Buat Work Order</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* =======================================================================
          SECTION 2: KALENDER JATUH TEMPO STNK, KIR, ASURANSI, SIM
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E3E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
              <Calendar className="w-4 h-4 text-[#EE020E]" />
              <span>Kalender Kepatuhan Dokumen Armada &amp; Personel</span>
            </div>
            <h2 className="text-base md:text-lg font-bold text-[#0F1B33] mt-0.5">
              Kalender Jatuh Tempo STNK, KIR, Asuransi &amp; SIM Driver
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Jenis Dokumen */}
            <div className="inline-flex rounded-xl bg-[#F4F6FA] p-1 border border-[#E3E8F0]">
              {(['Semua', 'STNK', 'KIR', 'Asuransi', 'SIM'] as const).map((doc) => (
                <button
                  key={doc}
                  onClick={() => setDocTypeFilter(doc)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    docTypeFilter === doc
                      ? 'bg-[#013684] text-white shadow-2xs'
                      : 'text-[#5B6B85] hover:text-[#0F1B33]'
                  }`}
                >
                  {doc}
                </button>
              ))}
            </div>

            {/* Month Selector */}
            <div className="inline-flex items-center gap-1 bg-[#F4F6FA] px-2 py-1 rounded-xl border border-[#E3E8F0]">
              <button
                onClick={() => setCalendarMonth((m) => Math.max(9, m - 1))}
                disabled={calendarMonth <= 9}
                className="p-1 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-[#0F1B33]" />
              </button>
              <span className="text-xs font-extrabold text-[#0F1B33] px-2 min-w-[115px] text-center">
                {monthNames[calendarMonth]} 2026
              </span>
              <button
                onClick={() => setCalendarMonth((m) => Math.min(10, m + 1))}
                disabled={calendarMonth >= 10}
                className="p-1 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-[#0F1B33]" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E3E8F0]">
          {/* Left 8 Cols: Monthly Calendar Grid */}
          <div className="lg:col-span-8 p-4">
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 mb-3 text-[11px]">
              <span className="font-bold text-[#5B6B85]">Keterangan Dokumen:</span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold">
                <FileText className="w-3 h-3" /> STNK Tahunan / 5 Thn
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-purple-100 text-purple-900 font-bold">
                <ShieldCheck className="w-3 h-3" /> Uji Berkala KIR Dishub
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">
                <CreditCard className="w-3 h-3" /> Polis Asuransi
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-orange-100 text-orange-900 font-bold">
                <Award className="w-3 h-3" /> SIM Pengemudi
              </span>
            </div>

            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#5B6B85] mb-1.5">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                <div key={d} className="py-1.5 bg-[#F8FAFC] rounded-lg border border-[#E3E8F0]">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar Cells */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOffset }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="h-24 rounded-xl bg-slate-50/60 border border-dashed border-slate-200"
                />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = `2026-${String(calendarMonth + 1).padStart(2, '0')}-${String(
                  dayNum
                ).padStart(2, '0')}`;
                const dayEvents = currentMonthEvents.filter((e) => e.day === dayNum);
                const isToday = calendarMonth === 9 && dayNum === 21;
                const isSelected = selectedDateStr === dateStr;

                return (
                  <div
                    key={dateStr}
                    onClick={() => setSelectedDateStr(isSelected ? null : dateStr)}
                    className={`h-24 rounded-xl border p-1.5 flex flex-col justify-between transition-all cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'border-[#013684] ring-2 ring-[#013684]/20 bg-blue-50/30'
                        : isToday
                        ? 'border-[#EE020E] bg-red-50/20'
                        : dayEvents.length > 0
                        ? 'border-slate-300 bg-white hover:border-[#013684]'
                        : 'border-[#E3E8F0] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-extrabold w-6 h-6 rounded-lg flex items-center justify-center ${
                          isToday
                            ? 'bg-[#EE020E] text-white'
                            : dayEvents.length > 0
                            ? 'bg-[#E6EEFB] text-[#013684]'
                            : 'text-[#5B6B85]'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-extrabold text-[#EE020E] uppercase">
                          Hari Ini
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 overflow-y-auto">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border truncate ${renderDocTypeBadge(
                            ev.docType
                          )}`}
                          title={`${ev.docType}: ${ev.title} (${ev.subtitle})`}
                        >
                          {ev.docType} • {ev.title.split('•')[0]}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 4 Cols: Agenda Jatuh Tempo Dokumen */}
          <div className="lg:col-span-4 p-4 bg-[#F8FAFC] flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#0F1B33] uppercase tracking-wider">
                  {selectedDateStr
                    ? `Jadwal Tanggal ${selectedDateStr}`
                    : `Daftar Jatuh Tempo ${monthNames[calendarMonth]} 2026`}
                </h3>
                {selectedDateStr && (
                  <button
                    onClick={() => setSelectedDateStr(null)}
                    className="text-[11px] font-bold text-[#013684] hover:underline cursor-pointer"
                  >
                    Tampilkan Semua
                  </button>
                )}
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {(selectedDateStr
                  ? currentMonthEvents.filter((e) => e.date === selectedDateStr)
                  : currentMonthEvents
                ).map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-white p-3 rounded-xl border border-[#E3E8F0] shadow-2xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${renderDocTypeBadge(
                          ev.docType
                        )}`}
                      >
                        {ev.docType}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#013684]">
                        {ev.date} ({ev.stage})
                      </span>
                    </div>
                    <p className="text-xs font-extrabold text-[#0F1B33]">{ev.title}</p>
                    <p className="text-[11px] text-[#5B6B85]">{ev.subtitle}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-[#E6EEFB] border border-blue-200 text-[11px] text-[#013684]">
              <strong>Otomasi Pengingat Legalitas:</strong> Sistem mengirimkan notifikasi otomatis pada{' '}
              <strong>H-30, H-14, H-7, dan H-1</strong> kepada Staf GA dan Driver terkait sebelum masa berlaku STNK, KIR, Asuransi, dan SIM habis.
            </div>
          </div>
        </div>
      </div>

      {/* =======================================================================
          MODAL KONFIRMASI "BUAT WORK ORDER" DARI PENGINGAT PREVENTIF
         ======================================================================= */}
      {selectedAlertForModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedAlertForModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">
                  Terbitkan Work Order (SPK) dari Pengingat Preventif
                </h3>
              </div>
              <button
                onClick={() => setSelectedAlertForModal(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreateWo} className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F4F6FA] border border-[#E3E8F0] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-extrabold text-sm text-[#013684]">
                    {selectedAlertForModal.nopol}
                  </span>
                  <span className="font-bold text-[#0F1B33]">
                    {selectedAlertForModal.vehicleModel}
                  </span>
                </div>
                <p className="font-bold text-[#0F1B33]">{selectedAlertForModal.type}</p>
                <p className="text-[11px] text-[#5B6B85]">
                  Jatuh Tempo: <strong>{selectedAlertForModal.dueDate}</strong> • Odo Saat Ini:{' '}
                  <strong>{selectedAlertForModal.currentKm.toLocaleString('id-ID')} km</strong>
                </p>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Vendor Bengkel / Instansi Tujuan
                </label>
                <input
                  type="text"
                  required
                  value={woVendor}
                  onChange={(e) => setWoVendor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Estimasi Biaya Servis Preventif (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={100000}
                  step={50000}
                  value={woEstimatedCost}
                  onChange={(e) => setWoEstimatedCost(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Catatan Instruksi Kerja (SPK)
                </label>
                <textarea
                  rows={3}
                  value={woNotes}
                  onChange={(e) => setWoNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33]"
                />
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAlertForModal(null)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Terbitkan Work Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
