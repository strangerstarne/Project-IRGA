import React, { useState, useMemo } from 'react';
import {
  Wrench,
  Lock,
  CheckCircle2,
  Search,
  Plus,
  Shield,
  TrendingDown,
  BarChart3,
  ArrowRight,
  Building2,
  Calendar,
  Car,
  X,
  FileCheck2,
  AlertCircle,
} from 'lucide-react';
import { WorkOrder, WorkOrderStatus, UserRole } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ExportButton } from '../components/common/ExportButton';

interface WorkOrdersViewProps {
  workOrders: WorkOrder[];
  currentRole: UserRole;
  onOpenWorkOrder: (wo: WorkOrder) => void;
  onApproveWorkOrder: (woId: string) => void;
  onUpdateWorkOrderStatus?: (woId: string, nextStatus: WorkOrderStatus, actualCost?: number) => void;
  onAddWorkOrder?: (wo: WorkOrder) => void;
}

// Normalize legacy statuses into the 8 required Work Order statuses:
// Dibuat, Disetujui, Dikirim ke Bengkel, Dikerjakan, Menunggu Sparepart, Selesai Dikerjakan, Terverifikasi, Ditutup
const normalizeWoStatus = (
  status: WorkOrderStatus
):
  | 'dibuat'
  | 'disetujui'
  | 'dikirim_bengkel'
  | 'dikerjakan'
  | 'menunggu_sparepart'
  | 'selesai_dikerjakan'
  | 'terverifikasi'
  | 'ditutup' => {
  if (status === 'dibuat' || status === 'draft' || status === 'menunggu_approval_irga') {
    return 'dibuat';
  }
  if (status === 'disetujui') return 'disetujui';
  if (status === 'dikirim_bengkel') return 'dikirim_bengkel';
  if (status === 'dikerjakan') return 'dikerjakan';
  if (status === 'menunggu_sparepart') return 'menunggu_sparepart';
  if (status === 'selesai_dikerjakan') return 'selesai_dikerjakan';
  if (status === 'terverifikasi') return 'terverifikasi';
  return 'ditutup';
};

const WO_STATUS_TABS: {
  id:
    | 'semua'
    | 'dibuat'
    | 'disetujui'
    | 'dikirim_bengkel'
    | 'dikerjakan'
    | 'menunggu_sparepart'
    | 'selesai_dikerjakan'
    | 'terverifikasi'
    | 'ditutup';
  label: string;
}[] = [
  { id: 'semua', label: 'Semua WO' },
  { id: 'dibuat', label: 'Dibuat' },
  { id: 'disetujui', label: 'Disetujui' },
  { id: 'dikirim_bengkel', label: 'Dikirim ke Bengkel' },
  { id: 'dikerjakan', label: 'Dikerjakan' },
  { id: 'menunggu_sparepart', label: 'Menunggu Sparepart' },
  { id: 'selesai_dikerjakan', label: 'Selesai Dikerjakan' },
  { id: 'terverifikasi', label: 'Terverifikasi' },
  { id: 'ditutup', label: 'Ditutup' },
];

// Monthly Preventive vs Corrective Cost Comparison (in Millions IDR - Jan to Oct 2026)
const MONTHLY_COST_COMPARISON = [
  { month: 'Jan', preventif: 14.2, korektif: 11.8 },
  { month: 'Feb', preventif: 15.0, korektif: 10.4 },
  { month: 'Mar', preventif: 16.5, korektif: 9.2 },
  { month: 'Apr', preventif: 15.8, korektif: 8.6 },
  { month: 'Mei', preventif: 17.2, korektif: 7.9 },
  { month: 'Jun', preventif: 16.4, korektif: 7.1 },
  { month: 'Jul', preventif: 18.0, korektif: 6.4 },
  { month: 'Agu', preventif: 17.5, korektif: 6.0 },
  { month: 'Sep', preventif: 18.2, korektif: 5.5 },
  { month: 'Okt', preventif: 16.8, korektif: 5.2 },
];

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  workOrders,
  currentRole,
  onOpenWorkOrder,
  onApproveWorkOrder,
  onUpdateWorkOrderStatus,
  onAddWorkOrder,
}) => {
  const canApproveWo = currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';
  const [statusFilter, setStatusFilter] = useState<string>('semua');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | 'Preventif' | 'Korektif'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New WO form state
  const [newNopol, setNewNopol] = useState('L 1024 IG');
  const [newModel, setNewModel] = useState('Toyota Innova Zenix 2.0 V CVT');
  const [newCategory, setNewCategory] = useState<'Preventif' | 'Korektif'>('Preventif');
  const [newServiceType, setNewServiceType] = useState('');
  const [newVendor, setNewVendor] = useState('Auto2000 HR Muhammad Surabaya');
  const [newEstimatedCost, setNewEstimatedCost] = useState(2100000);
  const [newNotes, setNewNotes] = useState('');

  const enrichedWOs = useMemo(() => {
    return workOrders.map((wo) => {
      const normStatus = normalizeWoStatus(wo.status);
      const maintCat: 'Preventif' | 'Korektif' =
        wo.maintenanceCategory ||
        (wo.serviceType.toLowerCase().includes('berkala') ||
        wo.serviceType.toLowerCase().includes('inspeksi') ||
        wo.serviceType.toLowerCase().includes('oli')
          ? 'Preventif'
          : 'Korektif');
      return {
        ...wo,
        normStatus,
        maintCat,
      };
    });
  }, [workOrders]);

  const filteredWO = useMemo(() => {
    return enrichedWOs.filter((wo) => {
      if (statusFilter !== 'semua' && wo.normStatus !== statusFilter) return false;
      if (categoryFilter !== 'Semua' && wo.maintCat !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = wo.woNumber.toLowerCase().includes(q);
        const matchNopol = wo.nopol.toLowerCase().includes(q);
        const matchVendor = wo.vendorName.toLowerCase().includes(q);
        const matchType = wo.serviceType.toLowerCase().includes(q);
        if (!matchNumber && !matchNopol && !matchVendor && !matchType) return false;
      }
      return true;
    });
  }, [enrichedWOs, statusFilter, categoryFilter, searchQuery]);

  // Financial Summary Calculations
  const costSummary = useMemo(() => {
    const totalEstimated = enrichedWOs.reduce((acc, w) => acc + w.estimatedCost, 0);
    const completedOrActual = enrichedWOs.reduce(
      (acc, w) => acc + (w.actualCost ?? w.estimatedCost),
      0
    );
    const preventifTotal = enrichedWOs
      .filter((w) => w.maintCat === 'Preventif')
      .reduce((acc, w) => acc + (w.actualCost ?? w.estimatedCost), 0);
    const korektifTotal = enrichedWOs
      .filter((w) => w.maintCat === 'Korektif')
      .reduce((acc, w) => acc + (w.actualCost ?? w.estimatedCost), 0);

    return {
      totalEstimated,
      completedOrActual,
      variance: totalEstimated - completedOrActual,
      preventifTotal,
      korektifTotal,
      preventifShare: Math.round((preventifTotal / Math.max(1, preventifTotal + korektifTotal)) * 100),
    };
  }, [enrichedWOs]);

  const handleAdvanceStatus = (wo: (typeof enrichedWOs)[number], e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onUpdateWorkOrderStatus) return;

    const orderMap: Record<string, WorkOrderStatus> = {
      disetujui: 'dikirim_bengkel',
      dikirim_bengkel: 'dikerjakan',
      dikerjakan: 'selesai_dikerjakan',
      menunggu_sparepart: 'dikerjakan',
      selesai_dikerjakan: 'terverifikasi',
      terverifikasi: 'ditutup',
    };

    const next = orderMap[wo.normStatus];
    if (next) {
      const actualCost =
        next === 'selesai_dikerjakan' && !wo.actualCost
          ? Math.round(wo.estimatedCost * 0.96)
          : wo.actualCost;
      onUpdateWorkOrderStatus(wo.id, next, actualCost);
    }
  };

  const handleCreateWoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddWorkOrder) return;

    const created: WorkOrder = {
      id: `wo-${Date.now()}`,
      woNumber: `WO/2026/10/00${90 + workOrders.length}`,
      vehicleId: 'veh-1',
      nopol: newNopol,
      vehicleModel: newModel,
      serviceType: newServiceType || 'Servis Berkala & Pengecekan Komponen',
      maintenanceCategory: newCategory,
      vendorName: newVendor,
      estimatedCost: newEstimatedCost,
      requestedBy:
        currentRole === 'MANAJERIAL_IRGA_UP'
          ? 'Ir. Hendra Kusuma (Manajerial IRGA Up)'
          : currentRole === 'ADMIN_GA'
          ? 'Budi Santoso (Admin GA)'
          : 'Eko Prasetyo (Staf GA)',
      createdAt: '2026-10-21 09:45',
      status: 'dibuat',
      items: [{ description: newServiceType || 'Paket Pekerjaan Servis Bengkel', cost: newEstimatedCost }],
      notes: newNotes || 'Menunggu persetujuan anggaran servis.',
    };

    onAddWorkOrder(created);
    setIsCreateModalOpen(false);
    setNewServiceType('');
    setNewNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <Wrench className="w-4 h-4 text-[#013684]" />
            <span>Surat Perintah Kerja (SPK) Bengkel &amp; Kontrol Biaya Servis</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Work Order &amp; Service
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Manajemen siklus Work Order 8 tahap, vendor bengkel rekanan, estimasi vs biaya aktual, dan analisis biaya preventif vs korektif
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton
            filename="work-orders-indoprima"
            dataTitle="Daftar Work Order & Analisis Biaya Servis PT Indoprima Gemilang"
          />
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Buat Work Order</span>
          </button>
        </div>
      </div>

      {/* Role Authority Banner (Only shown when canApproveWo is active) */}
      {canApproveWo && (
        <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <b>Otoritas Persetujuan SPK Aktif:</b> Anda dapat menyetujui estimasi anggaran Work Order sebelum dikirim ke vendor bengkel.
            </span>
          </div>
          <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-200/60 px-2.5 py-1 rounded-lg shrink-0">
            Persetujuan SPK Aktif
          </span>
        </div>
      )}

      {/* =======================================================================
          SECTION 1: GRAFIK PERBANDINGAN BIAYA PREVENTIF VS KOREKTIF & KPI BIAYA
         ======================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 8 Cols: Interactive Bar Chart Preventif vs Korektif */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#013684] uppercase tracking-wider">
                <BarChart3 className="w-3.5 h-3.5 text-[#EE020E]" />
                <span>Tren Pengendalian Biaya Pemeliharaan (Jan – Okt 2026)</span>
              </div>
              <h2 className="text-base font-bold text-[#0F1B33] mt-0.5">
                Grafik Perbandingan Biaya Preventif vs Korektif (Juta Rp)
              </h2>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#013684]">
                <span className="w-3 h-3 rounded-xs bg-[#013684] inline-block" />
                Preventif (Terjadwal)
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#EE020E]">
                <span className="w-3 h-3 rounded-xs bg-[#EE020E] inline-block" />
                Korektif (Perbaikan Kerusakan)
              </span>
            </div>
          </div>

          {/* Grouped Bar Chart */}
          <div className="pt-4 pb-1 px-2">
            <div className="grid grid-cols-10 gap-2 items-end h-44 border-b border-[#E3E8F0] pb-2">
              {MONTHLY_COST_COMPARISON.map((item) => {
                const maxVal = 22; // 22 Juta scale
                const prevHeight = Math.round((item.preventif / maxVal) * 100);
                const korHeight = Math.round((item.korektif / maxVal) * 100);

                return (
                  <div
                    key={item.month}
                    className="h-full flex flex-col justify-end items-center group relative"
                  >
                    {/* Hover Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-14 z-20 bg-[#0F1B33] text-white text-[10px] px-2.5 py-1.5 rounded-lg shadow-md whitespace-nowrap pointer-events-none">
                      <p className="font-bold">{item.month} 2026</p>
                      <p className="text-sky-300">Preventif: Rp {item.preventif} Jt</p>
                      <p className="text-red-300">Korektif: Rp {item.korektif} Jt</p>
                    </div>

                    <div className="w-full flex items-end justify-center gap-1 h-36">
                      {/* Preventif Bar */}
                      <div
                        className="w-3.5 sm:w-4 bg-[#013684] hover:bg-[#1E56B5] rounded-t-md transition-all relative"
                        style={{ height: `${prevHeight}%` }}
                      >
                        <span className="text-[9px] font-mono font-bold text-[#013684] absolute -top-4 left-1/2 -translate-x-1/2">
                          {item.preventif}
                        </span>
                      </div>

                      {/* Korektif Bar */}
                      <div
                        className="w-3.5 sm:w-4 bg-[#EE020E] hover:bg-red-500 rounded-t-md transition-all relative"
                        style={{ height: `${korHeight}%` }}
                      >
                        <span className="text-[9px] font-mono font-bold text-[#EE020E] absolute -top-4 left-1/2 -translate-x-1/2">
                          {item.korektif}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* X-Axis Labels */}
            <div className="grid grid-cols-10 gap-2 text-center pt-2">
              {MONTHLY_COST_COMPARISON.map((item) => (
                <span key={item.month} className="text-[11px] font-bold text-[#5B6B85]">
                  {item.month}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#5B6B85]">
              Insight IRGA: Peningkatan disiplin servis preventif menurunkan biaya perbaikan korektif darurat sebesar <strong className="text-emerald-700">55,9%</strong> sejak Januari 2026.
            </span>
            <span className="font-mono font-bold text-[#013684]">
              Rasio Ideal Tercapai: 76% Preventif : 24% Korektif
            </span>
          </div>
        </div>

        {/* Right 4 Cols: Estimasi vs Biaya Aktual Summary */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[11px] font-bold text-[#013684] uppercase tracking-wider block">
              Rekapitulasi Anggaran SPK Bulan Ini
            </span>
            <h3 className="text-base font-bold text-[#0F1B33] mt-0.5">
              Estimasi vs Realisasi Biaya Aktual
            </h3>

            <div className="mt-4 space-y-3">
              <div className="p-3.5 rounded-xl bg-[#F4F6FA] border border-[#E3E8F0]">
                <span className="text-[11px] text-[#5B6B85] block">Total Estimasi Anggaran WO</span>
                <span className="text-lg font-extrabold font-mono text-[#0F1B33]">
                  Rp {costSummary.totalEstimated.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-emerald-900 font-semibold">
                    Total Biaya Aktual / Proyeksi Realisasi
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    <TrendingDown className="w-3 h-3" />
                    Hemat Rp {Math.max(0, costSummary.variance).toLocaleString('id-ID')}
                  </span>
                </div>
                <span className="text-lg font-extrabold font-mono text-emerald-900 block mt-0.5">
                  Rp {costSummary.completedOrActual.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Split Bar Preventif vs Korektif on active WOs */}
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-[#013684]">
                  Preventif: Rp {costSummary.preventifTotal.toLocaleString('id-ID')}
                </span>
                <span className="text-[#EE020E]">
                  Korektif: Rp {costSummary.korektifTotal.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-red-100 overflow-hidden flex border border-slate-200">
                <div
                  className="h-full bg-[#013684]"
                  style={{ width: `${costSummary.preventifShare}%` }}
                />
                <div
                  className="h-full bg-[#EE020E]"
                  style={{ width: `${100 - costSummary.preventifShare}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#5B6B85]">
                <span>{costSummary.preventifShare}% Servis Terjadwal</span>
                <span>{100 - costSummary.preventifShare}% Perbaikan Defect</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-between text-xs text-[#5B6B85]">
            <span>Total Dokumen SPK Aktif:</span>
            <span className="font-extrabold text-[#0F1B33]">{workOrders.length} Work Order</span>
          </div>
        </div>
      </div>

      {/* =======================================================================
          SECTION 2: FILTER 8 STATUS WORK ORDER & PENCARIAN
         ======================================================================= */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
        {/* 9 Status Tabs Terstruktur */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-1.5">
          {WO_STATUS_TABS.map((tab) => {
            const count =
              tab.id === 'semua'
                ? enrichedWOs.length
                : enrichedWOs.filter((w) => w.normStatus === tab.id).length;

            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-1.5 transition-all cursor-pointer border ${
                  statusFilter === tab.id
                    ? 'bg-[#013684] text-white border-[#013684] shadow-2xs'
                    : 'bg-[#F4F6FA] text-[#5B6B85] border-transparent hover:border-[#CBD5E1] hover:text-[#0F1B33]'
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-[#0F1B33]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Category Filter */}
        <div className="pt-2 border-t border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor WO, plat kendaraan, vendor bengkel, atau item servis..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33]"
            />
          </div>

          <div className="flex items-center gap-2">
            {(['Semua', 'Preventif', 'Korektif'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#0F1B33] text-white'
                    : 'bg-[#F4F6FA] text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                {cat === 'Semua' ? 'Semua Jenis' : `WO ${cat}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =======================================================================
          SECTION 3: TABEL DAFTAR WORK ORDER & SERVICE
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                <th className="py-3.5 px-4 font-semibold">No. WO &amp; Tanggal</th>
                <th className="py-3.5 px-4 font-semibold">Kendaraan</th>
                <th className="py-3.5 px-4 font-semibold">Jenis Servis &amp; Kategori</th>
                <th className="py-3.5 px-4 font-semibold">Vendor Bengkel</th>
                <th className="py-3.5 px-4 font-semibold min-w-[195px]">
                  Estimasi vs Biaya Aktual
                </th>
                <th className="py-3.5 px-4 font-semibold">Status Work Order</th>
                <th className="py-3.5 px-4 font-semibold text-right">
                  Persetujuan &amp; Aksi Tahap
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {filteredWO.map((wo) => {
                const isWaitingApproval = wo.normStatus === 'dibuat';
                const diff = wo.actualCost ? wo.estimatedCost - wo.actualCost : 0;

                return (
                  <tr
                    key={wo.id}
                    onClick={() => onOpenWorkOrder(wo)}
                    className="hover:bg-[#F4F6FA] cursor-pointer transition-colors"
                  >
                    {/* No WO */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="font-mono font-extrabold text-[#013684] block">
                        {wo.woNumber}
                      </span>
                      <span className="text-[11px] text-[#5B6B85] flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {wo.createdAt}
                      </span>
                    </td>

                    {/* Kendaraan */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-[#013684] shrink-0" />
                        <div>
                          <span className="font-mono font-extrabold text-[#0F1B33] block">
                            {wo.nopol}
                          </span>
                          <span className="text-[11px] text-[#5B6B85]">{wo.vehicleModel}</span>
                        </div>
                      </div>
                    </td>

                    {/* Jenis Servis & Kategori Preventif/Korektif */}
                    <td className="py-4 px-4 max-w-xs">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold mb-1 ${
                          wo.maintCat === 'Preventif'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}
                      >
                        {wo.maintCat}
                      </span>
                      <span className="font-bold text-[#0F1B33] block leading-snug">
                        {wo.serviceType}
                      </span>
                    </td>

                    {/* Vendor Bengkel */}
                    <td className="py-4 px-4">
                      <div className="flex items-start gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#013684] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-[#0F1B33] block">{wo.vendorName}</span>
                          <span className="text-[10px] text-[#5B6B85]">
                            Diajukan: {wo.requestedBy}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Estimasi vs Biaya Aktual */}
                    <td className="py-4 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#5B6B85]">Estimasi:</span>
                          <span className="font-mono font-bold text-[#0F1B33]">
                            Rp {wo.estimatedCost.toLocaleString('id-ID')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#5B6B85]">Aktual:</span>
                          {wo.actualCost ? (
                            <span className="font-mono font-extrabold text-emerald-700">
                              Rp {wo.actualCost.toLocaleString('id-ID')}
                            </span>
                          ) : (
                            <span className="text-[10px] italic text-[#5B6B85]">
                              Menunggu tagihan final
                            </span>
                          )}
                        </div>

                        {wo.actualCost && (
                          <div className="pt-0.5">
                            <span
                              className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                diff >= 0
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {diff >= 0
                                ? `Efisiensi Rp ${diff.toLocaleString('id-ID')}`
                                : `Over Rp ${Math.abs(diff).toLocaleString('id-ID')}`}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status Work Order */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusBadge status={wo.normStatus} />
                    </td>

                    {/* Tombol Setujui (Hanya ditampilkan untuk Staf GA & Manajerial IRGA Up) */}
                    <td
                      className="py-4 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isWaitingApproval ? (
                        canApproveWo ? (
                          <button
                            onClick={() => onApproveWorkOrder(wo.id)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all bg-[#EE020E] hover:bg-[#D0020C] text-white shadow-2xs cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Setujui</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                            Menunggu Persetujuan
                          </span>
                        )
                      ) : wo.normStatus !== 'ditutup' ? (
                        <button
                          onClick={(e) => handleAdvanceStatus(wo, e)}
                          className="px-3 py-1.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <span>
                            {wo.normStatus === 'disetujui'
                              ? 'Kirim ke Bengkel'
                              : wo.normStatus === 'dikirim_bengkel'
                              ? 'Mulai Dikerjakan'
                              : wo.normStatus === 'dikerjakan'
                              ? 'Selesai Dikerjakan'
                              : wo.normStatus === 'menunggu_sparepart'
                              ? 'Lanjut Kerjakan'
                              : wo.normStatus === 'selesai_dikerjakan'
                              ? 'Verifikasi GA'
                              : 'Tutup WO'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                          Arsip Ditutup
                        </span>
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
          MODAL "+ BUAT WORK ORDER BARU"
         ======================================================================= */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsCreateModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">Buat Work Order (SPK) Servis Baru</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWoSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Plat Nomor Armada</label>
                  <input
                    type="text"
                    required
                    value={newNopol}
                    onChange={(e) => setNewNopol(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Model Kendaraan</label>
                  <input
                    type="text"
                    required
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Kategori Pemeliharaan</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as 'Preventif' | 'Korektif')}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33] font-bold"
                  >
                    <option value="Preventif">Preventif (Servis Berkala)</option>
                    <option value="Korektif">Korektif (Perbaikan Kerusakan)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Estimasi Biaya (Rp)</label>
                  <input
                    type="number"
                    required
                    min={100000}
                    step={50000}
                    value={newEstimatedCost}
                    onChange={(e) => setNewEstimatedCost(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#0F1B33]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Vendor Bengkel Rekanan</label>
                <input
                  type="text"
                  required
                  value={newVendor}
                  onChange={(e) => setNewVendor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Rincian Pekerjaan Servis</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Servis Berkala 40.000 KM & Ganti Kampas Rem"
                  value={newServiceType}
                  onChange={(e) => setNewServiceType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan Status: Dibuat</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
