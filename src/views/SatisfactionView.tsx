import React, { useState, useMemo } from 'react';
import {
  MessageSquare,
  Star,
  AlertTriangle,
  CheckCircle2,
  Repeat,
  Wrench,
  UserCheck,
  Search,
  Filter,
  ArrowRight,
  Clock,
  Car,
  X,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ExportButton } from '../components/common/ExportButton';

interface ComplaintItem {
  id: string;
  complaintCode: string;
  orderNumber: string;
  date: string;
  reporterName: string;
  department: string;
  nopol: string;
  vehicleModel: string;
  driverName: string;
  aspect:
    | 'Ketepatan Waktu Jemput'
    | 'Kebersihan & Kerapian Kabin'
    | 'Sikap & Keramahan Driver'
    | 'Keselamatan Berkendara'
    | 'Kondisi Teknis & AC';
  rating: number;
  complaintText: string;
  isRecurring: boolean;
  status: 'Perlu Tindak Lanjut' | 'Dalam Proses' | 'Selesai Ditindaklanjuti';
  followUpNote?: string;
}

interface RecurringCaseItem {
  id: string;
  caseCode: string;
  title: string;
  aspect: string;
  occurrences: number;
  targetEntity: string; // Vehicle or Driver
  entityType: 'Kendaraan' | 'Driver / Rute';
  lastReported: string;
  affectedDepartments: string[];
  rootCauseSummary: string;
  recommendedAction: string;
  status: 'Belum Ditindaklanjuti' | 'Dalam Tindak Lanjut' | 'Selesai';
  actionTaken?: string;
}

const FIVE_ASPECTS = [
  {
    id: 'asp-1',
    label: 'Ketepatan Waktu Jemput',
    shortLabel: 'Ketepatan Jemput',
    score: 4.88,
    target: 4.75,
    angleDeg: -90,
  },
  {
    id: 'asp-2',
    label: 'Kebersihan & Kerapian Kabin',
    shortLabel: 'Kebersihan Kabin',
    score: 4.82,
    target: 4.7,
    angleDeg: -18,
  },
  {
    id: 'asp-3',
    label: 'Sikap & Keramahan Driver',
    shortLabel: 'Sikap Driver',
    score: 4.95,
    target: 4.8,
    angleDeg: 54,
  },
  {
    id: 'asp-4',
    label: 'Keselamatan Berkendara',
    shortLabel: 'Keselamatan',
    score: 4.92,
    target: 4.85,
    angleDeg: 126,
  },
  {
    id: 'asp-5',
    label: 'Kondisi Teknis & AC',
    shortLabel: 'Teknis & AC',
    score: 4.58,
    target: 4.75,
    angleDeg: 198,
  },
];

const INITIAL_RECURRING_CASES: RecurringCaseItem[] = [
  {
    id: 'rec-1',
    caseCode: 'REC-2026-01',
    title: 'AC Kabin Baris Belakang Kurang Dingin Saat Siang Hari',
    aspect: 'Kondisi Teknis & AC',
    occurrences: 3,
    targetEntity: 'L 9201 IG • Toyota HiAce Commuter',
    entityType: 'Kendaraan',
    lastReported: '20 Okt 2026',
    affectedDepartments: ['Produksi Plant 1', 'Human Capital & GA', 'Engineering'],
    rootCauseSummary:
      'Tekanan freon evaporator belakang menurun dan magnetic clutch kompresor melemah saat macet siang hari.',
    recommendedAction: 'Terbitkan Work Order servis AC ke bengkel resmi Denso Rungkut.',
    status: 'Belum Ditindaklanjuti',
  },
  {
    id: 'rec-2',
    caseCode: 'REC-2026-02',
    title: 'Keterlambatan Jemput 10–15 Menit pada Rute Pagi Menuju Gresik',
    aspect: 'Ketepatan Waktu Jemput',
    occurrences: 2,
    targetEntity: 'Joko Susilo (Driver) • Koridor Surabaya–Gresik',
    entityType: 'Driver / Rute',
    lastReported: '19 Okt 2026',
    affectedDepartments: ['Procurement', 'Quality Assurance'],
    rootCauseSummary:
      'Antrean truk kontainer di pintu masuk Tol Romokalisari pada jam 07:15–07:45 WIB.',
    recommendedAction:
      'Coaching driver & majukan buffer keberangkatan 20 menit lebih awal untuk rute Gresik.',
    status: 'Belum Ditindaklanjuti',
  },
  {
    id: 'rec-3',
    caseCode: 'REC-2026-03',
    title: 'Sapuan Karet Wiper Depan Bergaris & Aroma Kabin Kurang Segar',
    aspect: 'Kebersihan & Kerapian Kabin',
    occurrences: 2,
    targetEntity: 'L 1953 PG • Toyota Avanza 1.5 G',
    entityType: 'Kendaraan',
    lastReported: '18 Okt 2026',
    affectedDepartments: ['Sales Aftermarket', 'Finance & Accounting'],
    rootCauseSummary:
      'Bilah karet wiper depan mulai getas terkena panas dan filter kabin AC belum diganti.',
    recommendedAction: 'Ganti wiper blade depan & lakukan sanitasi fogging kabin di pool GA.',
    status: 'Dalam Tindak Lanjut',
    actionTaken: 'Filter kabin & wiper blade baru telah dipasang oleh tim pool GA (19 Okt).',
  },
];

const INITIAL_COMPLAINTS: ComplaintItem[] = [
  {
    id: 'cmp-1',
    complaintCode: 'KLP/2610/019',
    orderNumber: 'ORD-2610-0046',
    date: '20 Okt 2026',
    reporterName: 'Bagus Pratama',
    department: 'Produksi Plant 1',
    nopol: 'L 9201 IG',
    vehicleModel: 'Toyota HiAce Commuter',
    driverName: 'Agus Setiawan',
    aspect: 'Kondisi Teknis & AC',
    rating: 3,
    complaintText:
      'embusan AC di kursi baris ke-3 dan ke-4 kurang terasa dingin saat perjalanan siang dari Karangpilang, mohon dicek freonnya.',
    isRecurring: true,
    status: 'Perlu Tindak Lanjut',
  },
  {
    id: 'cmp-2',
    complaintCode: 'KLP/2610/018',
    orderNumber: 'ORD-2610-0043',
    date: '19 Okt 2026',
    reporterName: 'Siti Aminah',
    department: 'Procurement & Supply Chain',
    nopol: 'W 8921 UY',
    vehicleModel: 'Suzuki Carry Pick Up',
    driverName: 'Joko Susilo',
    aspect: 'Ketepatan Waktu Jemput',
    rating: 3,
    complaintText:
      'Armada tiba 12 menit lebih lambat dari jam booking 07:30 karena terjebak macet truk di akses Romokalisari.',
    isRecurring: true,
    status: 'Perlu Tindak Lanjut',
  },
  {
    id: 'cmp-3',
    complaintCode: 'KLP/2610/015',
    orderNumber: 'ORD-2610-0039',
    date: '18 Okt 2026',
    reporterName: 'Rian Hidayat',
    department: 'Quality Assurance',
    nopol: 'L 1953 PG',
    vehicleModel: 'Toyota Avanza 1.5 G',
    driverName: 'Bambang Wahyudi',
    aspect: 'Kebersihan & Kerapian Kabin',
    rating: 4,
    complaintText:
      'Perjalanan aman dan driver sopan, namun karet wiper depan agak berbunyi dan menyisakan garis air saat turun hujan.',
    isRecurring: true,
    status: 'Dalam Proses',
    followUpNote: 'Penggantian karet wiper blade sedang dijadwalkan di pool.',
  },
  {
    id: 'cmp-4',
    complaintCode: 'KLP/2610/012',
    orderNumber: 'ORD-2610-0034',
    date: '16 Okt 2026',
    reporterName: 'Kurnia Sandy',
    department: 'Human Capital & GA',
    nopol: 'L 9201 IG',
    vehicleModel: 'Toyota HiAce Commuter',
    driverName: 'Agus Setiawan',
    aspect: 'Kondisi Teknis & AC',
    rating: 3,
    complaintText:
      'AC kabin belakang HiAce terasa kurang maksimal ketika membawa rombongan 12 orang siang hari.',
    isRecurring: true,
    status: 'Dalam Proses',
    followUpNote: 'Sudah masuk antrean pemeriksaan Denso AC Rungkut.',
  },
  {
    id: 'cmp-5',
    complaintCode: 'KLP/2610/009',
    orderNumber: 'ORD-2610-0029',
    date: '14 Okt 2026',
    reporterName: 'Linda Kusuma',
    department: 'Direksi & Corsec',
    nopol: 'L 1026 EV',
    vehicleModel: 'Jaecoo J5 EV AWD',
    driverName: 'Dwi Kurniawan',
    aspect: 'Sikap & Keramahan Driver',
    rating: 5,
    complaintText:
      'Apresiasi sangat baik: Driver Pak Dwi sangat sigap membawakan payung untuk tamu VIP Denso dan kabin Jaecoo J5 EV sangat hening.',
    isRecurring: false,
    status: 'Selesai Ditindaklanjuti',
    followUpNote: 'Dicatat sebagai poin penghargaan driver teladan bulan Oktober.',
  },
];

export const SatisfactionView: React.FC = () => {
  const [recurringCases, setRecurringCases] = useState<RecurringCaseItem[]>(
    INITIAL_RECURRING_CASES
  );
  const [complaints, setComplaints] = useState<ComplaintItem[]>(INITIAL_COMPLAINTS);

  const [statusFilter, setStatusFilter] = useState<string>('Semua');
  const [aspectFilter, setAspectFilter] = useState<string>('Semua Aspek');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state for Tindak Lanjut
  const [selectedCaseModal, setSelectedCaseModal] = useState<RecurringCaseItem | null>(null);
  const [selectedComplaintModal, setSelectedComplaintModal] = useState<ComplaintItem | null>(null);
  const [actionType, setActionType] = useState(
    'Terbitkan Work Order (SPK) Perbaikan ke Bengkel'
  );
  const [picAssignee, setPicAssignee] = useState('Eko Prasetyo (Staf GA Fleet)');
  const [actionNotes, setActionNotes] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Helper to compute SVG coordinates on pentagon radar chart (center 150,145, maxRadius 95)
  const getRadarPoint = (angleDeg: number, valueOutOf5: number) => {
    const cx = 150;
    const cy = 145;
    const maxR = 95;
    const r = (valueOutOf5 / 5) * maxR;
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const actualPolygonPoints = FIVE_ASPECTS.map((a) => {
    const pt = getRadarPoint(a.angleDeg, a.score);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const targetPolygonPoints = FIVE_ASPECTS.map((a) => {
    const pt = getRadarPoint(a.angleDeg, a.target);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'Semua' && c.status !== statusFilter) return false;
      if (aspectFilter !== 'Semua Aspek' && c.aspect !== aspectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchText = c.complaintText.toLowerCase().includes(q);
        const matchNopol = c.nopol.toLowerCase().includes(q);
        const matchDriver = c.driverName.toLowerCase().includes(q);
        const matchUser = c.reporterName.toLowerCase().includes(q);
        if (!matchText && !matchNopol && !matchDriver && !matchUser) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, aspectFilter, searchQuery]);

  const handleOpenRecurringFollowUp = (item: RecurringCaseItem) => {
    setSelectedCaseModal(item);
    setActionType(
      item.entityType === 'Kendaraan'
        ? 'Terbitkan Work Order (SPK) Perbaikan ke Bengkel'
        : 'Coaching Pengemudi & Penyesuaian Buffer Jadwal'
    );
    setActionNotes(item.recommendedAction);
  };

  const handleSubmitRecurringFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCaseModal) return;

    setRecurringCases((prev) =>
      prev.map((rc) =>
        rc.id === selectedCaseModal.id
          ? {
              ...rc,
              status: 'Selesai',
              actionTaken: `${actionType} — PIC: ${picAssignee}. Catatan: ${actionNotes}`,
            }
          : rc
      )
    );
    showToast(
      `Kasus berulang ${selectedCaseModal.caseCode} (${selectedCaseModal.targetEntity}) berhasil ditindaklanjuti!`
    );
    setSelectedCaseModal(null);
  };

  const handleSubmitSingleComplaintFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaintModal) return;

    setComplaints((prev) =>
      prev.map((c) =>
        c.id === selectedComplaintModal.id
          ? {
              ...c,
              status: 'Selesai Ditindaklanjuti',
              followUpNote: `${actionType}: ${actionNotes}`,
            }
          : c
      )
    );
    showToast(
      `Keluhan ${selectedComplaintModal.complaintCode} berhasil diselesaikan dan dicatat!`
    );
    setSelectedComplaintModal(null);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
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
            <MessageSquare className="w-4 h-4 text-[#EE020E]" />
            <span>Evaluasi Layanan Pengguna &amp; Resolusi Keluhan</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Kepuasan &amp; Keluhan
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Pemantauan rata-rata rating 5 aspek layanan (Radar Chart), daftar keluhan penumpang, serta tindak lanjut kasus keluhan berulang
          </p>
        </div>

        <ExportButton
          filename="kepuasan-dan-keluhan-indoprima"
          dataTitle="Laporan Kepuasan 5 Aspek & Resolusi Keluhan PT Indoprima Gemilang"
        />
      </div>

      {/* =======================================================================
          SECTION 1: RATA-RATA RATING 5 ASPEK (RADAR CHART + BREAKDOWN)
         ======================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 5 Cols: Interactive SVG Pentagon Radar Chart */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#013684] uppercase tracking-wider block">
                Radar Chart Kepuasan 5 Dimensi
              </span>
              <h2 className="text-base font-extrabold text-[#0F1B33] mt-0.5">
                Rata-rata Rating 5 Aspek Layanan
              </h2>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold text-[#013684] font-mono">4.83</span>
              <span className="text-xs text-[#5B6B85] font-bold"> / 5.00</span>
            </div>
          </div>

          {/* Pentagon Radar Chart SVG */}
          <div className="my-2 flex items-center justify-center">
            <svg viewBox="0 0 300 285" className="w-full max-w-[320px] h-auto overflow-visible">
              {/* Concentric Pentagon Rings (1.0 to 5.0) */}
              {[1, 2, 3, 4, 5].map((level) => {
                const ringPoints = FIVE_ASPECTS.map((a) => {
                  const pt = getRadarPoint(a.angleDeg, level);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                }).join(' ');
                return (
                  <polygon
                    key={level}
                    points={ringPoints}
                    fill={level === 5 ? '#F8FAFC' : 'none'}
                    stroke="#E3E8F0"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Axis Spokes from Center */}
              {FIVE_ASPECTS.map((a) => {
                const outer = getRadarPoint(a.angleDeg, 5);
                return (
                  <line
                    key={a.id}
                    x1="150"
                    y1="145"
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#CBD5E1"
                    strokeDasharray="2 2"
                  />
                );
              })}

              {/* Target Polygon (Dashed Red/Amber) */}
              <polygon
                points={targetPolygonPoints}
                fill="rgba(245, 165, 36, 0.08)"
                stroke="#F5A524"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />

              {/* Actual Score Polygon (Solid Navy Blue) */}
              <polygon
                points={actualPolygonPoints}
                fill="rgba(1, 54, 132, 0.22)"
                stroke="#013684"
                strokeWidth="2.5"
              />

              {/* Data Points & Labels */}
              {FIVE_ASPECTS.map((a) => {
                const pt = getRadarPoint(a.angleDeg, a.score);
                const labelPt = getRadarPoint(a.angleDeg, 6.05);
                return (
                  <g key={a.id}>
                    <circle cx={pt.x} cy={pt.y} r="4.5" fill="#013684" stroke="#fff" strokeWidth="1.5" />
                    <text
                      x={labelPt.x}
                      y={labelPt.y}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="bold"
                      fill="#0F1B33"
                    >
                      {a.shortLabel}
                    </text>
                    <text
                      x={labelPt.x}
                      y={labelPt.y + 11}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="extrabold"
                      fill="#013684"
                    >
                      ({a.score})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#013684]">
              <span className="w-3 h-3 rounded-xs bg-[#013684]/30 border border-[#013684]" />
              Skor Aktual Oktober 2026
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-700">
              <span className="w-3 h-0.5 border-b-2 border-dashed border-amber-500" />
              Target Standar SLA (4.75)
            </span>
          </div>
        </div>

        {/* Right 7 Cols: Detailed 5 Aspect Cards */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[11px] font-bold text-[#013684] uppercase tracking-wider block">
              Rincian Indeks Per Dimensi
            </span>
            <h2 className="text-base font-extrabold text-[#0F1B33] mt-0.5">
              Evaluasi Detail 5 Aspek Penilaian Penumpang &amp; Pemesan
            </h2>

            <div className="mt-4 space-y-3">
              {FIVE_ASPECTS.map((aspect) => {
                const belowTarget = aspect.score < aspect.target;
                const pct = (aspect.score / 5) * 100;

                return (
                  <div
                    key={aspect.id}
                    className={`p-3.5 rounded-xl border ${
                      belowTarget
                        ? 'bg-red-50/40 border-red-200'
                        : 'bg-[#F8FAFC] border-[#E3E8F0]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#0F1B33]">
                          {aspect.label}
                        </span>
                        {belowTarget ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-300">
                            Di Bawah Target ({aspect.target}) — Perlu Perhatian AC
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                            Melampaui Target ({aspect.target})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="font-mono text-sm font-extrabold text-[#0F1B33]">
                          {aspect.score.toFixed(2)}
                        </span>
                        <span className="text-[11px] text-[#5B6B85]">/ 5.00</span>
                      </div>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          belowTarget ? 'bg-[#EE020E]' : 'bg-[#013684]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#E6EEFB] border border-blue-200 text-xs text-[#013684] flex items-center justify-between">
            <span>
              <strong>Temuan Utama Radar Chart:</strong> Aspek <b>Kondisi Teknis &amp; AC (4.58)</b> memiliki skor terendah akibat 3 keluhan berulang pada AC kabin HiAce.
            </span>
          </div>
        </div>
      </div>

      {/* =======================================================================
          SECTION 2: DAFTAR KASUS KELUHAN BERULANG DENGAN TOMBOL TINDAK LANJUT
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-red-50/40">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#EE020E] uppercase tracking-wider">
              <Repeat className="w-4 h-4" />
              <span>Deteksi Pola Masalah Berulang (Recurring Issues)</span>
            </div>
            <h2 className="text-base md:text-lg font-extrabold text-[#0F1B33] mt-0.5">
              Daftar Kasus Keluhan Berulang &amp; Aksi Tindak Lanjut
            </h2>
            <p className="text-xs text-[#5B6B85]">
              Kasus keluhan yang muncul ≥2 kali pada unit kendaraan atau rute yang sama dan memerlukan tindakan korektif permanen
            </p>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-extrabold self-start sm:self-center">
            {recurringCases.filter((c) => c.status !== 'Selesai').length} Kasus Aktif Berulang
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {recurringCases.map((rc) => {
            const isResolved = rc.status === 'Selesai';
            return (
              <div
                key={rc.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 transition-all ${
                  isResolved
                    ? 'bg-emerald-50/30 border-emerald-200'
                    : 'bg-white border-red-200 shadow-xs hover:border-[#013684]'
                }`}
              >
                <div className="space-y-2.5">
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-600 text-white flex items-center gap-1">
                      <Repeat className="w-3 h-3" />
                      Berulang {rc.occurrences}x
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        rc.status === 'Selesai'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : rc.status === 'Dalam Tindak Lanjut'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}
                    >
                      {rc.status}
                    </span>
                  </div>

                  {/* Title & Entity */}
                  <div>
                    <span className="font-mono text-xs font-extrabold text-[#013684] block">
                      {rc.targetEntity}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#0F1B33] mt-0.5 leading-snug">
                      {rc.title}
                    </h3>
                  </div>

                  {/* Root Cause & Recommendation */}
                  <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] text-xs space-y-1.5">
                    <p className="text-[11px] text-[#5B6B85]">
                      <strong className="text-[#0F1B33]">Akar Masalah:</strong> {rc.rootCauseSummary}
                    </p>
                    <p className="text-[11px] text-[#013684] font-semibold">
                      <strong>Rekomendasi Sistem:</strong> {rc.recommendedAction}
                    </p>
                  </div>

                  {rc.actionTaken && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                      <strong>Tindak Lanjut Dicatat:</strong> {rc.actionTaken}
                    </div>
                  )}
                </div>

                {/* Footer & Tombol Tindak Lanjut */}
                <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#5B6B85]">
                    Terakhir: <b>{rc.lastReported}</b>
                  </span>

                  <button
                    onClick={() => handleOpenRecurringFollowUp(rc)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      isResolved
                        ? 'bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                        : 'bg-[#013684] hover:bg-[#0A2457] text-white shadow-2xs'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{isResolved ? 'Update Tindak Lanjut' : 'Tindak Lanjut'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =======================================================================
          SECTION 3: DAFTAR KELUHAN & UMPAN BALIK PENGGUNA
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        {/* Filter Header */}
        <div className="p-4 border-b border-[#E3E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#F8FAFC]">
          <div>
            <h2 className="text-base font-extrabold text-[#0F1B33]">
              Daftar Keluhan &amp; Masukan Penumpang
            </h2>
            <p className="text-xs text-[#5B6B85]">
              Seluruh tiket keluhan pasca-perjalanan beserta status tindak lanjut tim GA
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            {(['Semua', 'Perlu Tindak Lanjut', 'Dalam Proses', 'Selesai Ditindaklanjuti'] as const).map(
              (st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#013684] text-white'
                      : 'bg-white border border-[#E3E8F0] text-[#5B6B85] hover:text-[#0F1B33]'
                  }`}
                >
                  {st}
                </button>
              )
            )}

            <select
              value={aspectFilter}
              onChange={(e) => setAspectFilter(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
            >
              <option value="Semua Aspek">Semua Aspek (5 Dimensi)</option>
              {FIVE_ASPECTS.map((a) => (
                <option key={a.id} value={a.label}>
                  {a.label}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari plat, driver, keluhan..."
                className="w-full text-xs pl-8 pr-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-white"
              />
            </div>
          </div>
        </div>

        {/* Table of Complaints */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                <th className="py-3.5 px-4 font-semibold">Kode &amp; Order</th>
                <th className="py-3.5 px-4 font-semibold">Pelapor &amp; Departemen</th>
                <th className="py-3.5 px-4 font-semibold">Kendaraan &amp; Driver</th>
                <th className="py-3.5 px-4 font-semibold">Aspek &amp; Rating</th>
                <th className="py-3.5 px-4 font-semibold">Deskripsi Keluhan / Umpan Balik</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {filteredComplaints.map((item) => (
                <tr key={item.id} className="hover:bg-[#F4F6FA] transition-colors">
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span className="font-mono font-extrabold text-[#013684] block">
                      {item.complaintCode}
                    </span>
                    <span className="font-mono text-[11px] text-[#5B6B85] block">
                      {item.orderNumber}
                    </span>
                    <span className="text-[10px] text-[#5B6B85]">{item.date}</span>
                  </td>

                  <td className="py-4 px-4">
                    <span className="font-bold text-[#0F1B33] block">{item.reporterName}</span>
                    <span className="text-[11px] text-[#5B6B85]">{item.department}</span>
                  </td>

                  <td className="py-4 px-4">
                    <span className="font-mono font-bold text-[#0F1B33] block">
                      {item.nopol} • {item.vehicleModel}
                    </span>
                    <span className="text-[11px] text-[#013684] font-semibold">
                      Driver: {item.driverName}
                    </span>
                  </td>

                  <td className="py-4 px-4">
                    <span className="px-2 py-0.5 rounded bg-[#E6EEFB] text-[#013684] text-[10px] font-extrabold block w-fit mb-1">
                      {item.aspect}
                    </span>
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      <span>{'★'.repeat(item.rating)}</span>
                      <span className="text-slate-300">{'★'.repeat(5 - item.rating)}</span>
                      <span className="text-[11px] text-[#0F1B33] ml-1">({item.rating}/5)</span>
                    </div>
                  </td>

                  <td className="py-4 px-4 max-w-sm">
                    <div className="flex items-center gap-1.5 mb-1">
                      {item.isRecurring && (
                        <span className="px-2 py-0.2 rounded-full text-[9px] font-extrabold bg-red-100 text-red-800 border border-red-200">
                          Kasus Berulang
                        </span>
                      )}
                    </div>
                    <p className="text-[#0F1B33] leading-relaxed">{item.complaintText}</p>
                    {item.followUpNote && (
                      <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                        ✓ Tindak Lanjut: {item.followUpNote}
                      </p>
                    )}
                  </td>

                  <td className="py-4 px-4 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                        item.status === 'Selesai Ditindaklanjuti'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : item.status === 'Dalam Proses'
                          ? 'bg-amber-50 text-amber-900 border border-amber-300'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => {
                        setSelectedComplaintModal(item);
                        setActionNotes(item.followUpNote || '');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Tindak Lanjut</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =======================================================================
          MODAL TINDAK LANJUT KASUS KELUHAN BERULANG / TIKET KELUHAN
         ======================================================================= */}
      {(selectedCaseModal || selectedComplaintModal) && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setSelectedCaseModal(null);
            setSelectedComplaintModal(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">
                  {selectedCaseModal
                    ? `Tindak Lanjut Kasus Berulang (${selectedCaseModal.caseCode})`
                    : `Tindak Lanjut Keluhan (${selectedComplaintModal?.complaintCode})`}
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedCaseModal(null);
                  setSelectedComplaintModal(null);
                }}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={
                selectedCaseModal
                  ? handleSubmitRecurringFollowUp
                  : handleSubmitSingleComplaintFollowUp
              }
              className="p-5 space-y-4 text-xs"
            >
              <div className="p-3.5 rounded-xl bg-[#F4F6FA] border border-[#E3E8F0] space-y-1">
                <span className="font-mono font-extrabold text-[#013684] block">
                  {selectedCaseModal
                    ? selectedCaseModal.targetEntity
                    : `${selectedComplaintModal?.nopol} • Driver: ${selectedComplaintModal?.driverName}`}
                </span>
                <p className="font-bold text-[#0F1B33]">
                  {selectedCaseModal
                    ? selectedCaseModal.title
                    : selectedComplaintModal?.complaintText}
                </p>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Jenis Tindakan Korektif
                </label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33] font-bold"
                >
                  <option value="Terbitkan Work Order (SPK) Perbaikan ke Bengkel">
                    Terbitkan Work Order (SPK) Perbaikan ke Bengkel
                  </option>
                  <option value="Coaching Pengemudi & Penyesuaian Buffer Jadwal">
                    Coaching Pengemudi &amp; Penyesuaian Buffer Jadwal
                  </option>
                  <option value="Inspeksi & Sanitasi Kabin di Pool GA">
                    Inspeksi &amp; Sanitasi Kabin di Pool GA
                  </option>
                  <option value="Rotasi Unit / Penggantian Armada Sementara">
                    Rotasi Unit / Penggantian Armada Sementara
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Penanggung Jawab (PIC Tindak Lanjut)
                </label>
                <input
                  type="text"
                  required
                  value={picAssignee}
                  onChange={(e) => setPicAssignee(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Rincian Keputusan &amp; Target Penyelesaian
                </label>
                <textarea
                  rows={3}
                  required
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="Tuliskan instruksi tindak lanjut untuk menyelesaikan keluhan ini..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCaseModal(null);
                    setSelectedComplaintModal(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan &amp; Tandai Selesai</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
