import React, { useState } from 'react';
import {
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Clock,
  Repeat,
  Calendar,
  ShieldCheck,
  RotateCcw,
  Save,
  Lock,
  Zap,
} from 'lucide-react';
import { UserRole, UnexpectedTaskRules } from '../types';
import { DEFAULT_UNEXPECTED_TASK_RULES } from '../data/unexpectedTasksData';

interface SystemRulesViewProps {
  currentRole: UserRole;
  unexpectedRules?: UnexpectedTaskRules;
  onUpdateUnexpectedRules?: (rules: UnexpectedTaskRules) => void;
  onAddAuditLog?: (action: string, module: string, details: string) => void;
}

interface ApprovalMatrixItem {
  id: string;
  scenario: string;
  vehicleGroup: string;
  level1Approver: string;
  level2Approver: string;
  slaTargetMin: number;
  autoAssignAllowed: boolean;
}

export const SystemRulesView: React.FC<SystemRulesViewProps> = ({
  currentRole,
  unexpectedRules = DEFAULT_UNEXPECTED_TASK_RULES,
  onUpdateUnexpectedRules,
  onAddAuditLog,
}) => {
  const isMgmt = currentRole === 'MANAJERIAL_IRGA_UP';
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // State Aturan Tugas Tak Terduga
  const [localUnexpectedRules, setLocalUnexpectedRules] = useState<UnexpectedTaskRules>(unexpectedRules);

  // 1. Slider Bobot Smart Assignment (5 Kriteria, Total = 100%)
  const [weights, setWeights] = useState({
    capacityFit: 30, // Kesesuaian kapasitas
    locationProximity: 25, // Kedekatan lokasi
    driverWorkloadBalance: 20, // Pemerataan beban driver
    fuelEfficiency: 15, // Efisiensi BBM
    driverRating: 10, // Rating driver
  });

  // 2. Ambang Keluhan Berulang
  const [recurringThresholdCount, setRecurringThresholdCount] = useState(2);
  const [recurringWindowDays, setRecurringWindowDays] = useState(30);
  const [autoCreateTicketOnRecurring, setAutoCreateTicketOnRecurring] = useState(true);

  // 3. SLA Tiket (Defect Ticket & Order Assignment)
  const [slaCriticalMins, setSlaCriticalMins] = useState(60); // 1 jam
  const [slaHeavyMins, setSlaHeavyMins] = useState(240); // 4 jam
  const [slaMediumMins, setSlaMediumMins] = useState(480); // 8 jam
  const [slaLightMins, setSlaLightMins] = useState(720); // 12 jam
  const [slaOrderAssignmentMins, setSlaOrderAssignmentMins] = useState(20); // 20 menit

  // 4. Batas Minimal Pengajuan (H-1)
  const [minLeadTimeRule, setMinLeadTimeRule] = useState('H-1 (1 Hari Sebelum Keberangkatan)');
  const [hMinusOneCutoffHour, setHMinusOneCutoffHour] = useState('15:00');
  const [allowUrgentSameDay, setAllowUrgentSameDay] = useState(true);

  // 5. Matriks Approval
  const [approvalMatrix, setApprovalMatrix] = useState<ApprovalMatrixItem[]>([
    {
      id: 'app-1',
      scenario: 'Dinas Operasional Dalam Kota (< 50 KM)',
      vehicleGroup: 'Mobil Operasional Umum / Sepeda Motor',
      level1Approver: 'Staf GA (Dispatcher)',
      level2Approver: 'Tidak Diperlukan (Langsung Siap Tugaskan)',
      slaTargetMin: 15,
      autoAssignAllowed: true,
    },
    {
      id: 'app-2',
      scenario: 'Antar Jemput Tamu VIP / Direksi',
      vehicleGroup: 'Mobil Operasional Tamu (Jaecoo J5 EV, Voxy, XL-7, Camry)',
      level1Approver: 'Admin GA / Staf GA (Verifikasi Jadwal)',
      level2Approver: 'Staf GA / Manajerial IRGA Up (Wajib Otorisasi VIP)',
      slaTargetMin: 20,
      autoAssignAllowed: true,
    },
    {
      id: 'app-3',
      scenario: 'Kirim / Ambil Barang Logistik Antar Plant',
      vehicleGroup: 'Truk & Pick Up',
      level1Approver: 'Admin GA / Staf GA',
      level2Approver: 'Staf GA / Manajerial IRGA Up (Jika Muatan > 3.000 kg / Luar Kota)',
      slaTargetMin: 25,
      autoAssignAllowed: true,
    },
    {
      id: 'app-4',
      scenario: 'Perjalanan Dinas Luar Kota (> 100 KM / Menginap)',
      vehicleGroup: 'Semua Kelompok Kendaraan',
      level1Approver: 'Kepala Departemen Pemohon + Admin GA',
      level2Approver: 'Staf GA & Manajerial IRGA Up',
      slaTargetMin: 45,
      autoAssignAllowed: false,
    },
    {
      id: 'app-5',
      scenario: 'Persetujuan Work Order (SPK) Servis Bengkel Rekanan',
      vehicleGroup: 'Semua Kelompok Kendaraan',
      level1Approver: 'Admin GA (Pengaju Draft SPK)',
      level2Approver: 'Staf GA / Manajerial IRGA Up (Otorisasi Anggaran)',
      slaTargetMin: 60,
      autoAssignAllowed: false,
    },
  ]);

  const totalWeight =
    weights.capacityFit +
    weights.locationProximity +
    weights.driverWorkloadBalance +
    weights.fuelEfficiency +
    weights.driverRating;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Auto-rebalance remaining sliders so total stays 100%
  const handleWeightChange = (key: keyof typeof weights, newVal: number) => {
    const clamped = Math.max(0, Math.min(100, newVal));
    const otherKeys = (Object.keys(weights) as (keyof typeof weights)[]).filter((k) => k !== key);
    const otherSum = otherKeys.reduce((acc, k) => acc + weights[k], 0);
    const remainingTarget = 100 - clamped;

    const updated = { ...weights, [key]: clamped };
    if (otherSum > 0) {
      let distributed = 0;
      otherKeys.forEach((k, idx) => {
        if (idx === otherKeys.length - 1) {
          updated[k] = Math.max(0, remainingTarget - distributed);
        } else {
          const share = Math.round((weights[k] / otherSum) * remainingTarget);
          updated[k] = share;
          distributed += share;
        }
      });
    }
    setWeights(updated);
  };

  const handleResetDefaultWeights = () => {
    setWeights({
      capacityFit: 30,
      locationProximity: 25,
      driverWorkloadBalance: 20,
      fuelEfficiency: 15,
      driverRating: 10,
    });
    showToast('Bobot algoritma Smart Assignment dikembalikan ke standar 100%!');
  };

  const handleSaveAllRules = () => {
    if (onUpdateUnexpectedRules) {
      onUpdateUnexpectedRules(localUnexpectedRules);
    }
    if (onAddAuditLog) {
      onAddAuditLog(
        'UPDATE_SYSTEM_RULES',
        'Aturan Sistem',
        `Menyimpan konfigurasi Aturan Sistem & Aturan Tugas Tak Terduga (HIJAU ≤${localUnexpectedRules.greenMaxMinutes}m/≤${localUnexpectedRules.greenMaxKm}km, KUNING ≤${localUnexpectedRules.yellowMaxMinutes}m/≤${localUnexpectedRules.yellowMaxKm}km, Kuota ${localUnexpectedRules.maxQuotaPerVehiclePerDay}x/hari, Batas susulan ${localUnexpectedRules.lateRecordLimitMinutes}m)`
      );
    }
    showToast(
      'Seluruh konfigurasi Aturan Sistem & Aturan Tugas Tak Terduga berhasil disimpan dan tercatat di Audit Log!'
    );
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
            <Sliders className="w-4 h-4 text-[#EE020E]" />
            <span>Parameter Algoritma &amp; Tata Kelola Operasional</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Aturan Sistem
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Konfigurasi bobot algoritma Smart Assignment (100%), ambang keluhan berulang, SLA tiket, batas minimal pengajuan (H-1), matriks approval, dan Aturan Tugas Tak Terduga
          </p>
        </div>

        <button
          onClick={handleSaveAllRules}
          className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Seluruh Aturan</span>
        </button>
      </div>

      {!isMgmt && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <b>Khusus Manajerial IRGA Up:</b> Konfigurasi aturan sistem hanya dapat disimpan oleh peran <b>Manajerial IRGA Up</b>.
          </span>
        </div>
      )}

      {/* =======================================================================
          SECTION 1: SLIDER BOBOT SMART ASSIGNMENT (TOTAL = 100%)
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3E8F0]">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#013684] uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-[#EE020E]" />
              <span>Mesin Rekomendasi Penugasan Otomatis</span>
            </div>
            <h2 className="text-base font-extrabold text-[#0F1B33] mt-0.5">
              1. Slider Bobot Smart Assignment (Total Wajib 100%)
            </h2>
            <p className="text-xs text-[#5B6B85]">
              Mengatur proporsi perhitungan skor 0–100 saat sistem memilih 3 kandidat pasangan kendaraan &amp; driver terbaik
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-extrabold border ${
                totalWeight === 100
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-red-50 text-red-800 border-red-300'
              }`}
            >
              Total Bobot: {totalWeight}%
            </span>
            <button
              type="button"
              onClick={handleResetDefaultWeights}
              className="px-3 py-1.5 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-xs font-bold text-[#0F1B33] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Standar</span>
            </button>
          </div>
        </div>

        {/* Stacked Proportional Bar */}
        <div className="space-y-1.5">
          <div className="w-full h-3.5 rounded-full overflow-hidden flex border border-slate-200">
            <div
              className="bg-[#013684] transition-all"
              style={{ width: `${weights.capacityFit}%` }}
              title={`Kesesuaian Kapasitas: ${weights.capacityFit}%`}
            />
            <div
              className="bg-[#2E7BE6] transition-all"
              style={{ width: `${weights.locationProximity}%` }}
              title={`Kedekatan Lokasi: ${weights.locationProximity}%`}
            />
            <div
              className="bg-emerald-500 transition-all"
              style={{ width: `${weights.driverWorkloadBalance}%` }}
              title={`Pemerataan Beban Driver: ${weights.driverWorkloadBalance}%`}
            />
            <div
              className="bg-amber-500 transition-all"
              style={{ width: `${weights.fuelEfficiency}%` }}
              title={`Efisiensi BBM: ${weights.fuelEfficiency}%`}
            />
            <div
              className="bg-[#EE020E] transition-all"
              style={{ width: `${weights.driverRating}%` }}
              title={`Rating Driver: ${weights.driverRating}%`}
            />
          </div>
        </div>

        {/* 5 Sliders Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            {
              key: 'capacityFit' as const,
              label: 'Kesesuaian Kapasitas',
              desc: 'Kecocokan jumlah kursi penumpang atau beban muatan (kg)',
              color: 'text-[#013684]',
            },
            {
              key: 'locationProximity' as const,
              label: 'Kedekatan Lokasi',
              desc: 'Jarak lokasi basis kendaraan & driver ke titik jemput',
              color: 'text-[#2E7BE6]',
            },
            {
              key: 'driverWorkloadBalance' as const,
              label: 'Pemerataan Beban Driver',
              desc: 'Prioritas bagi driver dengan jam kerja mingguan terendah',
              color: 'text-emerald-700',
            },
            {
              key: 'fuelEfficiency' as const,
              label: 'Efisiensi BBM / EV',
              desc: 'Prioritas unit hemat konsumsi km/L atau baterai EV',
              color: 'text-amber-700',
            },
            {
              key: 'driverRating' as const,
              label: 'Rating Driver',
              desc: 'Skor kepuasan penumpang & kepatuhan checksheet pagi',
              color: 'text-[#EE020E]',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-[#0F1B33]">{item.label}</span>
                  <span className={`font-mono text-sm font-extrabold ${item.color}`}>
                    {weights[item.key]}%
                  </span>
                </div>
                <p className="text-[11px] text-[#5B6B85] mt-1 leading-snug">{item.desc}</p>
              </div>

              <input
                type="range"
                min={0}
                max={70}
                value={weights[item.key]}
                onChange={(e) => handleWeightChange(item.key, Number(e.target.value))}
                className="w-full accent-[#013684] cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* =======================================================================
          SECTION 2: AMBANG KELUHAN BERULANG, SLA TIKET & BATAS PENGAJUAN (H-1)
         ======================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card A: Ambang Keluhan Berulang */}
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#EE020E] uppercase tracking-wider">
            <Repeat className="w-4 h-4" />
            <span>2. Ambang Keluhan Berulang</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-[#0F1B33] mb-1">
                Frekuensi Minimal Pemicu Kasus Berulang
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={recurringThresholdCount}
                  onChange={(e) => setRecurringThresholdCount(Number(e.target.value))}
                  className="w-20 px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-extrabold text-[#013684]"
                />
                <span className="text-[#5B6B85] font-semibold">
                  Keluhan pada unit / driver yang sama
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#0F1B33] mb-1">
                Rentang Waktu Evaluasi (Rolling Window)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={7}
                  max={90}
                  value={recurringWindowDays}
                  onChange={(e) => setRecurringWindowDays(Number(e.target.value))}
                  className="w-20 px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-extrabold text-[#013684]"
                />
                <span className="text-[#5B6B85] font-semibold">Hari Kalender Terakhir</span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50/50 border border-red-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoCreateTicketOnRecurring}
                onChange={(e) => setAutoCreateTicketOnRecurring(e.target.checked)}
                className="mt-0.5 rounded text-[#EE020E]"
              />
              <span className="text-[11px] text-red-900 font-medium">
                Otomatis naikkan ke daftar <b>Kasus Keluhan Berulang</b> &amp; kirim notifikasi ke Manajerial IRGA Up jika mencapai ≥{recurringThresholdCount} keluhan dalam {recurringWindowDays} hari.
              </span>
            </label>
          </div>
        </div>

        {/* Card B: SLA Tiket & Penugasan */}
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#013684] uppercase tracking-wider">
            <Clock className="w-4 h-4 text-[#EE020E]" />
            <span>3. Target SLA Tiket Defect &amp; Order</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-red-50 border border-red-200">
              <span className="font-bold text-red-900">SLA Defect Kritis (Stop Operasi)</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={slaCriticalMins}
                  onChange={(e) => setSlaCriticalMins(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded-lg border border-red-300 bg-white font-mono font-extrabold text-red-700 text-right"
                />
                <span className="text-[11px] font-bold text-red-800">Mnt (1 Jam)</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-orange-50 border border-orange-200">
              <span className="font-bold text-orange-900">SLA Defect Berat</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={slaHeavyMins}
                  onChange={(e) => setSlaHeavyMins(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded-lg border border-orange-300 bg-white font-mono font-extrabold text-orange-800 text-right"
                />
                <span className="text-[11px] font-bold text-orange-800">Mnt (4 Jam)</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
              <span className="font-bold text-[#0F1B33]">SLA Defect Sedang / Ringan</span>
              <span className="font-mono font-bold text-[#5B6B85]">
                {slaMediumMins}m (8j) / {slaLightMins}m (12j)
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/60 border border-blue-200">
              <span className="font-bold text-[#013684]">SLA Penugasan Order Masuk</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={slaOrderAssignmentMins}
                  onChange={(e) => setSlaOrderAssignmentMins(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded-lg border border-blue-300 bg-white font-mono font-extrabold text-[#013684] text-right"
                />
                <span className="text-[11px] font-bold text-[#013684]">Menit</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card C: Batas Minimal Pengajuan (H-1) */}
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#013684] uppercase tracking-wider">
            <Calendar className="w-4 h-4 text-[#EE020E]" />
            <span>4. Batas Minimal Pengajuan (H-1)</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-[#0F1B33] mb-1">
                Aturan Lead Time Order Reguler
              </label>
              <select
                value={minLeadTimeRule}
                onChange={(e) => setMinLeadTimeRule(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-bold text-[#013684] bg-[#F8FAFC]"
              >
                <option value="H-1 (1 Hari Sebelum Keberangkatan)">
                  H-1 (Minimal 1 Hari Sebelum Keberangkatan)
                </option>
                <option value="H-2 (Khusus Perjalanan Luar Kota)">
                  H-2 (Minimal 2 Hari Sebelum Keberangkatan)
                </option>
                <option value="4 Jam Sebelum Keberangkatan">
                  Minimal 4 Jam Sebelum Keberangkatan
                </option>
              </select>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
              <div>
                <span className="font-bold text-[#0F1B33] block">Jam Cut-Off H-1</span>
                <span className="text-[11px] text-[#5B6B85]">
                  Batas submit order untuk jadwal esok pagi
                </span>
              </div>
              <input
                type="time"
                value={hMinusOneCutoffHour}
                onChange={(e) => setHMinusOneCutoffHour(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] font-mono font-extrabold text-[#013684] bg-white"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={allowUrgentSameDay}
                onChange={(e) => setAllowUrgentSameDay(e.target.checked)}
                className="mt-0.5 rounded text-[#013684]"
              />
              <span className="text-[11px] text-amber-900 font-medium">
                Izinkan pengajuan hari-H (*Same-Day Request*) khusus kategori <b>Mendesak / Darurat</b> dengan alasan wajib &amp; persetujuan Manajerial IRGA Up.
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* =======================================================================
          SECTION 3: MATRIKS APPROVAL BERJENJANG
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC]">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#013684] uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#EE020E]" />
            <span>5. Matriks Approval Berjenjang</span>
          </div>
          <h2 className="text-sm font-extrabold text-[#0F1B33] mt-0.5">
            Konfigurasi Alur Persetujuan Berdasarkan Jenis Perjalanan &amp; Kelompok Kendaraan
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                <th className="py-3.5 px-4 font-semibold">Skenario Keperluan / Transaksi</th>
                <th className="py-3.5 px-4 font-semibold">Kelompok Kendaraan</th>
                <th className="py-3.5 px-4 font-semibold">Approval Tingkat 1</th>
                <th className="py-3.5 px-4 font-semibold">Approval Tingkat 2 (Final)</th>
                <th className="py-3.5 px-4 font-semibold">Target SLA</th>
                <th className="py-3.5 px-4 font-semibold text-center">Pasangkan Otomatis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {approvalMatrix.map((row) => (
                <tr key={row.id} className="hover:bg-[#F4F6FA]">
                  <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{row.scenario}</td>
                  <td className="py-3.5 px-4 text-[#5B6B85]">{row.vehicleGroup}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#013684] font-bold">
                      {row.level1Approver}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F1B33] font-bold">
                      {row.level2Approver}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                    Maks. {row.slaTargetMin} mnt
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={row.autoAssignAllowed}
                      onChange={() =>
                        setApprovalMatrix((prev) =>
                          prev.map((m) =>
                            m.id === row.id
                              ? { ...m, autoAssignAllowed: !m.autoAssignAllowed }
                              : m
                          )
                        )
                      }
                      className="w-4 h-4 rounded accent-[#013684] cursor-pointer"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =======================================================================
          SECTION 4: ATURAN TUGAS TAK TERDUGA (HIJAU, KUNING, MERAH & JALUR DARURAT)
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E3E8F0]">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#013684] uppercase tracking-wider">
              <Zap className="w-4 h-4 text-[#EE020E]" />
              <span>6. Aturan Tugas Tak Terduga (Order Awal Terlindungi)</span>
            </div>
            <h2 className="text-base font-extrabold text-[#0F1B33] mt-0.5">
              Ambang Menit &amp; KM per Warna Dampak, Kuota Harian, Batas Pencatatan Susulan &amp; Matriks Persetujuan
            </h2>
            <p className="text-xs text-[#5B6B85]">
              Perubahan parameter di bawah ini otomatis berlaku di halaman Tugas Tak Terduga dan tercatat di Audit Log
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalUnexpectedRules(DEFAULT_UNEXPECTED_TASK_RULES);
              if (onUpdateUnexpectedRules) {
                onUpdateUnexpectedRules(DEFAULT_UNEXPECTED_TASK_RULES);
              }
              showToast('Aturan Tugas Tak Terduga dikembalikan ke standar!');
            }}
            className="px-3 py-1.5 rounded-xl border border-[#E3E8F0] hover:bg-[#F4F6FA] text-xs font-bold text-[#0F1B33] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Standar</span>
          </button>
        </div>

        {/* 3 Impact Color Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* HIJAU */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white font-extrabold text-[11px]">
                DAMPAK HIJAU (Tidak Mengganggu)
              </span>
            </div>
            <p className="text-[11px] text-emerald-900">
              Searah rute, kapasitas dan jam kerja aman.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-emerald-900 mb-1">
                  Maks. Tambahan Waktu (Mnt)
                </label>
                <input
                  type="number"
                  value={localUnexpectedRules.greenMaxMinutes}
                  onChange={(e) =>
                    setLocalUnexpectedRules({
                      ...localUnexpectedRules,
                      greenMaxMinutes: Number(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white font-mono font-extrabold text-emerald-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-emerald-900 mb-1">
                  Maks. Tambahan Jarak (KM)
                </label>
                <input
                  type="number"
                  value={localUnexpectedRules.greenMaxKm}
                  onChange={(e) =>
                    setLocalUnexpectedRules({
                      ...localUnexpectedRules,
                      greenMaxKm: Number(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white font-mono font-extrabold text-emerald-800"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-emerald-200 text-[11px] text-emerald-900">
              <b>Otorisasi Persetujuan:</b> Staf GA, Admin GA, atau Manajerial IRGA Up
            </div>
          </div>

          {/* KUNING */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white font-extrabold text-[11px]">
                DAMPAK KUNING (Mengganggu Sebagian)
              </span>
            </div>
            <p className="text-[11px] text-amber-900">
              Tambahan 31 sampai batas kuning atau menggeser tugas berikutnya.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-amber-900 mb-1">
                  Maks. Tambahan Waktu (Mnt)
                </label>
                <input
                  type="number"
                  value={localUnexpectedRules.yellowMaxMinutes}
                  onChange={(e) =>
                    setLocalUnexpectedRules({
                      ...localUnexpectedRules,
                      yellowMaxMinutes: Number(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-mono font-extrabold text-amber-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-amber-900 mb-1">
                  Maks. Tambahan Jarak (KM)
                </label>
                <input
                  type="number"
                  value={localUnexpectedRules.yellowMaxKm}
                  onChange={(e) =>
                    setLocalUnexpectedRules({
                      ...localUnexpectedRules,
                      yellowMaxKm: Number(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-mono font-extrabold text-amber-800"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-amber-200 text-[11px] text-amber-900">
              <b>Otorisasi Persetujuan:</b> Admin GA atau Manajerial IRGA Up
            </div>
          </div>

          {/* MERAH */}
          <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-[#EE020E] text-white font-extrabold text-[11px]">
                DAMPAK MERAH &amp; JALUR DARURAT
              </span>
            </div>
            <p className="text-[11px] text-red-900">
              Mengganggu tugas utama, melebihi kapasitas, melewati jam kerja/lembur, atau &gt;{localUnexpectedRules.yellowMaxMinutes} menit.
            </p>
            <div className="p-2.5 rounded-xl bg-white border border-red-200 text-[11px] text-red-900 space-y-1">
              <div>• Hanya <b>Manajerial IRGA Up</b> yang memutuskan, atau dialihkan ke kendaraan lain.</div>
              <div>• <b>Jalur Darurat:</b> Urgensi Darurat + Manager ke atas langsung jalan, wajib Acknowledge Manajerial ≤{localUnexpectedRules.emergencyAckHours} jam.</div>
            </div>
            <div className="pt-1 border-t border-red-200 text-[11px] text-red-900">
              <b>Otorisasi Persetujuan:</b> Khusus Manajerial IRGA Up
            </div>
          </div>
        </div>

        {/* Kuota Harian, Batas Pencatatan Susulan & SLA Acknowledge */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex items-center justify-between">
            <div>
              <span className="font-bold text-[#0F1B33] block">Kuota Harian per Kendaraan</span>
              <span className="text-[11px] text-[#5B6B85]">Tugas ke-3 wajib keputusan Manajerial</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={5}
                value={localUnexpectedRules.maxQuotaPerVehiclePerDay}
                onChange={(e) =>
                  setLocalUnexpectedRules({
                    ...localUnexpectedRules,
                    maxQuotaPerVehiclePerDay: Number(e.target.value),
                  })
                }
                className="w-16 px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-white font-mono font-extrabold text-[#013684] text-right"
              />
              <span className="font-bold text-[#5B6B85]">x/hari</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex items-center justify-between">
            <div>
              <span className="font-bold text-[#0F1B33] block">Batas Pencatatan Susulan</span>
              <span className="text-[11px] text-[#5B6B85]">Lewat batas diberi penanda &quot;Susulan&quot;</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={5}
                max={60}
                value={localUnexpectedRules.lateRecordLimitMinutes}
                onChange={(e) =>
                  setLocalUnexpectedRules({
                    ...localUnexpectedRules,
                    lateRecordLimitMinutes: Number(e.target.value),
                  })
                }
                className="w-16 px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-white font-mono font-extrabold text-[#013684] text-right"
              />
              <span className="font-bold text-[#5B6B85]">menit</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex items-center justify-between">
            <div>
              <span className="font-bold text-[#0F1B33] block">Batas Acknowledge Jalur Darurat</span>
              <span className="text-[11px] text-[#5B6B85]">Pengakuan Manajerial IRGA Up</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={72}
                value={localUnexpectedRules.emergencyAckHours}
                onChange={(e) =>
                  setLocalUnexpectedRules({
                    ...localUnexpectedRules,
                    emergencyAckHours: Number(e.target.value),
                  })
                }
                className="w-16 px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-white font-mono font-extrabold text-[#EE020E] text-right"
              />
              <span className="font-bold text-[#5B6B85]">jam</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
