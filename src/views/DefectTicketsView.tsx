import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Plus,
  Search,
  Filter,
  Wrench,
  CheckCircle2,
  ChevronRight,
  Clock,
  Camera,
  Car,
  Zap,
  Disc,
  ThermometerSnowflake,
  ShieldAlert,
  Cog,
  Columns,
  List,
  ArrowRight,
  Eye,
  X,
  FileText,
} from 'lucide-react';
import { DefectTicket, DefectStatus, DefectPriority, DefectCategory } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ExportButton } from '../components/common/ExportButton';

interface DefectTicketsViewProps {
  defects: DefectTicket[];
  onOpenDefect: (defect: DefectTicket) => void;
  onOpenCreateDefect: () => void;
  onEscalateToWorkOrder?: (defect: DefectTicket) => void;
  onUpdateDefectStatus?: (defectId: string, newStatus: DefectStatus) => void;
}

// Normalize legacy statuses into the 6 Kanban columns
const normalizeKanbanColumn = (
  status: DefectStatus
): 'baru' | 'terverifikasi' | 'diteruskan_wo' | 'dalam_penanganan' | 'menunggu_sparepart' | 'selesai' => {
  if (status === 'terbuka' || status === 'baru') return 'baru';
  if (status === 'terverifikasi') return 'terverifikasi';
  if (status === 'diteruskan_wo') return 'diteruskan_wo';
  if (status === 'diproses' || status === 'dalam_penanganan') return 'dalam_penanganan';
  if (status === 'menunggu_sparepart') return 'menunggu_sparepart';
  return 'selesai';
};

// Normalize legacy priority into the 4 Severity badges: Ringan, Sedang, Berat, Kritis
const normalizeSeverity = (p: DefectPriority): 'Kritis' | 'Berat' | 'Sedang' | 'Ringan' => {
  if (p === 'kritis') return 'Kritis';
  if (p === 'berat') return 'Berat';
  if (p === 'sedang') return 'Sedang';
  return 'Ringan';
};

// Normalize category into the 6 core categories: Mesin, Ban, Rem, Kelistrikan, Bodi, AC
const normalizeCategoryLabel = (cat: DefectCategory): 'Mesin' | 'Ban' | 'Rem' | 'Kelistrikan' | 'Bodi' | 'AC' => {
  const lower = cat.toLowerCase();
  if (lower.includes('mesin')) return 'Mesin';
  if (lower.includes('ban') && !lower.includes('rem')) return 'Ban';
  if (lower.includes('rem')) return 'Rem';
  if (lower === 'ac') return 'AC';
  if (lower.includes('listrik')) return 'Kelistrikan';
  return 'Bodi';
};

const KANBAN_COLUMNS: {
  id: 'baru' | 'terverifikasi' | 'diteruskan_wo' | 'dalam_penanganan' | 'menunggu_sparepart' | 'selesai';
  title: string;
  accentColor: string;
  badgeBg: string;
}[] = [
  { id: 'baru', title: 'Baru', accentColor: 'border-t-blue-600', badgeBg: 'bg-blue-100 text-blue-800' },
  { id: 'terverifikasi', title: 'Terverifikasi', accentColor: 'border-t-teal-600', badgeBg: 'bg-teal-100 text-teal-800' },
  { id: 'diteruskan_wo', title: 'Diteruskan ke Work Order', accentColor: 'border-t-indigo-600', badgeBg: 'bg-indigo-100 text-indigo-800' },
  { id: 'dalam_penanganan', title: 'Dalam Penanganan', accentColor: 'border-t-sky-600', badgeBg: 'bg-sky-100 text-sky-800' },
  { id: 'menunggu_sparepart', title: 'Menunggu Sparepart', accentColor: 'border-t-amber-500', badgeBg: 'bg-amber-100 text-amber-800' },
  { id: 'selesai', title: 'Selesai', accentColor: 'border-t-emerald-600', badgeBg: 'bg-emerald-100 text-emerald-800' },
];

// Format minutes into HH:MM:SS countdown string
const formatSlaCountdown = (minutes: number): string => {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hrs).padStart(2, '0')}j ${String(mins).padStart(2, '0')}m`;
};

export const DefectTicketsView: React.FC<DefectTicketsViewProps> = ({
  defects,
  onOpenDefect,
  onOpenCreateDefect,
  onEscalateToWorkOrder,
  onUpdateDefectStatus,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [severityFilter, setSeverityFilter] = useState('semua');
  const [categoryFilter, setCategoryFilter] = useState('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedTicketId, setDraggedTicketId] = useState<string | null>(null);
  const [previewPhotoTicket, setPreviewPhotoTicket] = useState<DefectTicket | null>(null);

  const filteredDefects = useMemo(() => {
    return defects.filter((d) => {
      const sev = normalizeSeverity(d.priority);
      const cat = normalizeCategoryLabel(d.category);
      if (severityFilter !== 'semua' && sev.toLowerCase() !== severityFilter.toLowerCase()) {
        return false;
      }
      if (categoryFilter !== 'semua' && cat.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNopol = d.nopol.toLowerCase().includes(q);
        const matchTitle = d.title.toLowerCase().includes(q);
        const matchNumber = d.ticketNumber.toLowerCase().includes(q);
        const matchModel = d.vehicleModel.toLowerCase().includes(q);
        if (!matchNopol && !matchTitle && !matchNumber && !matchModel) return false;
      }
      return true;
    });
  }, [defects, severityFilter, categoryFilter, searchQuery]);

  // Move ticket to next kanban stage
  const handleAdvanceStage = (ticket: DefectTicket, e: React.MouseEvent) => {
    e.stopPropagation();
    const col = normalizeKanbanColumn(ticket.status);
    let nextStatus: DefectStatus = 'selesai';
    if (col === 'baru') nextStatus = 'terverifikasi';
    else if (col === 'terverifikasi') {
      nextStatus = 'diteruskan_wo';
      if (onEscalateToWorkOrder && !ticket.workOrderId) {
        onEscalateToWorkOrder(ticket);
      }
    } else if (col === 'diteruskan_wo') nextStatus = 'dalam_penanganan';
    else if (col === 'dalam_penanganan') nextStatus = 'menunggu_sparepart';
    else if (col === 'menunggu_sparepart') nextStatus = 'selesai';

    if (onUpdateDefectStatus) {
      onUpdateDefectStatus(ticket.id, nextStatus);
    }
  };

  // Render Category Icon & Pill
  const renderCategoryBadge = (cat: DefectCategory) => {
    const label = normalizeCategoryLabel(cat);
    let icon = <Cog className="w-3 h-3" />;
    let style = 'bg-slate-100 text-slate-800 border-slate-200';
    if (label === 'Mesin') {
      icon = <Cog className="w-3 h-3 text-indigo-600" />;
      style = 'bg-indigo-50 text-indigo-800 border-indigo-200';
    } else if (label === 'Rem') {
      icon = <Disc className="w-3 h-3 text-red-600" />;
      style = 'bg-red-50 text-red-800 border-red-200';
    } else if (label === 'Ban') {
      icon = <Disc className="w-3 h-3 text-amber-600" />;
      style = 'bg-amber-50 text-amber-900 border-amber-200';
    } else if (label === 'Kelistrikan') {
      icon = <Zap className="w-3 h-3 text-purple-600" />;
      style = 'bg-purple-50 text-purple-800 border-purple-200';
    } else if (label === 'AC') {
      icon = <ThermometerSnowflake className="w-3 h-3 text-sky-600" />;
      style = 'bg-sky-50 text-sky-800 border-sky-200';
    } else if (label === 'Bodi') {
      icon = <Car className="w-3 h-3 text-emerald-600" />;
      style = 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${style}`}>
        {icon}
        <span>{label}</span>
      </span>
    );
  };

  // Render Severity Badge (Ringan, Sedang, Berat, Kritis)
  const renderSeverityBadge = (priority: DefectPriority) => {
    const sev = normalizeSeverity(priority);
    if (sev === 'Kritis') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-600 text-white shadow-2xs">
          <AlertTriangle className="w-3 h-3" />
          Kritis
        </span>
      );
    }
    if (sev === 'Berat') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-orange-500 text-white shadow-2xs">
          <ShieldAlert className="w-3 h-3" />
          Berat
        </span>
      );
    }
    if (sev === 'Sedang') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
          Sedang
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-100 text-sky-800 border border-sky-300">
        Ringan
      </span>
    );
  };

  // Render SLA Countdown Box (Kritis = 1 Jam, Berat = 4 Jam)
  const renderSlaTimer = (ticket: DefectTicket) => {
    const sev = normalizeSeverity(ticket.priority);
    const col = normalizeKanbanColumn(ticket.status);
    if (col === 'selesai') {
      return (
        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-[11px] text-emerald-800">
          <span className="font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            SLA Terpenuhi
          </span>
          <span className="text-[10px] font-semibold">Selesai Tepat Waktu</span>
        </div>
      );
    }

    const targetMins =
      ticket.slaTargetMinutes ||
      (sev === 'Kritis' ? 60 : sev === 'Berat' ? 240 : sev === 'Sedang' ? 480 : 720);
    const remMins =
      ticket.slaRemainingMinutes ??
      (sev === 'Kritis' ? 35 : sev === 'Berat' ? 165 : 310);

    const targetLabel =
      sev === 'Kritis'
        ? 'SLA Kritis: 1 Jam'
        : sev === 'Berat'
        ? 'SLA Berat: 4 Jam'
        : sev === 'Sedang'
        ? 'SLA Sedang: 8 Jam'
        : 'SLA Ringan: 12 Jam';

    const isCriticalCountdown = sev === 'Kritis' || remMins <= 45;
    const isHeavyCountdown = sev === 'Berat' || remMins <= 180;

    return (
      <div
        className={`p-2 rounded-xl border text-[11px] flex items-center justify-between ${
          isCriticalCountdown
            ? 'bg-red-50 border-red-300 text-red-900'
            : isHeavyCountdown
            ? 'bg-orange-50 border-orange-300 text-orange-900'
            : 'bg-slate-50 border-slate-200 text-slate-700'
        }`}
      >
        <span className="font-bold flex items-center gap-1">
          <Clock
            className={`w-3.5 h-3.5 ${
              isCriticalCountdown
                ? 'text-red-600 animate-pulse'
                : isHeavyCountdown
                ? 'text-orange-600'
                : 'text-slate-500'
            }`}
          />
          {targetLabel}
        </span>
        <span
          className={`font-mono font-extrabold px-1.5 py-0.5 rounded text-[10px] ${
            isCriticalCountdown
              ? 'bg-red-600 text-white'
              : isHeavyCountdown
              ? 'bg-orange-500 text-white'
              : 'bg-slate-200 text-slate-800'
          }`}
        >
          Sisa {formatSlaCountdown(remMins)}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#EE020E] uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            <span>Papan Kendali Kerusakan &amp; SLA Respon Teknis</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Defect Ticket
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Papan kanban pemantauan laporan temuan kerusakan armada dengan SLA ketat (Kritis: 1 Jam, Berat: 4 Jam)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Toggle Kanban | Tabel */}
          <div className="inline-flex rounded-xl bg-white p-1 border border-[#E3E8F0] shadow-2xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Papan Kanban (6 Kolom)</span>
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
              <span>Tabel Daftar</span>
            </button>
          </div>

          <ExportButton
            filename="defect-ticket-armada-indoprima"
            dataTitle="Daftar Defect Ticket Armada Kendaraan PT Indoprima Gemilang"
          />

          <button
            onClick={onOpenCreateDefect}
            className="px-4 py-2 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Laporkan Defect</span>
          </button>
        </div>
      </div>

      {/* SLA Reference Legend & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari no. tiket, plat kendaraan, merek/model, atau keluhan kerusakan..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium"
            >
              <option value="semua">Semua Kategori (Mesin, Ban, Rem, dll.)</option>
              <option value="Mesin">Kategori: Mesin</option>
              <option value="Ban">Kategori: Ban</option>
              <option value="Rem">Kategori: Rem</option>
              <option value="Kelistrikan">Kategori: Kelistrikan</option>
              <option value="Bodi">Kategori: Bodi</option>
              <option value="AC">Kategori: AC</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium"
            >
              <option value="semua">Semua Keparahan (Ringan, Sedang, Berat, Kritis)</option>
              <option value="Kritis">Keparahan: Kritis (SLA 1 Jam — Stop Operasi)</option>
              <option value="Berat">Keparahan: Berat (SLA 4 Jam)</option>
              <option value="Sedang">Keparahan: Sedang (SLA 8 Jam)</option>
              <option value="Ringan">Keparahan: Ringan (SLA 12 Jam)</option>
            </select>
          </div>
        </div>

        {/* SLA Info Strip */}
        <div className="pt-2.5 border-t border-[#E3E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6B85]">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-bold text-[#0F1B33]">Standar SLA Respon Defect:</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200 font-bold">
              ● Kritis: Maks. 1 Jam (Unit Diblokir Otomatis)
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-800 border border-orange-200 font-bold">
              ● Berat: Maks. 4 Jam
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
              ● Sedang: 8 Jam
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
              ● Ringan: 12 Jam
            </span>
          </div>
          <span className="text-[11px] text-[#013684] font-semibold">
            Tips: Seret kartu antar kolom atau klik tombol aksi untuk memindahkan status
          </span>
        </div>
      </div>

      {/* =====================================================================
          VIEW 1: PAPAN KANBAN 6 KOLOM
         ===================================================================== */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-start">
          {KANBAN_COLUMNS.map((col) => {
            const columnTickets = filteredDefects.filter(
              (t) => normalizeKanbanColumn(t.status) === col.id
            );

            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedTicketId && onUpdateDefectStatus) {
                    onUpdateDefectStatus(draggedTicketId, col.id);
                    setDraggedTicketId(null);
                  }
                }}
                className={`bg-[#F4F6FA] rounded-2xl border border-[#E3E8F0] border-t-4 ${col.accentColor} p-3 space-y-3 min-h-[540px] flex flex-col`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E3E8F0]">
                  <h3 className="text-xs font-extrabold text-[#0F1B33] leading-tight">
                    {col.title}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${col.badgeBg}`}>
                    {columnTickets.length}
                  </span>
                </div>

                {/* Tickets Stack */}
                <div className="space-y-3 flex-1">
                  {columnTickets.length === 0 ? (
                    <div className="h-36 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-center p-3">
                      <span className="text-[11px] text-[#5B6B85]">
                        Tidak ada tiket pada tahap <strong>{col.title}</strong>
                      </span>
                    </div>
                  ) : (
                    columnTickets.map((ticket) => {
                      const photoUrl =
                        ticket.photoUrl ||
                        (ticket.photoUrls && ticket.photoUrls[0]) ||
                        'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80';

                      return (
                        <div
                          key={ticket.id}
                          draggable
                          onDragStart={() => setDraggedTicketId(ticket.id)}
                          onClick={() => onOpenDefect(ticket)}
                          className="bg-white rounded-xl border border-[#E3E8F0] hover:border-[#013684] shadow-2xs hover:shadow-md transition-all cursor-pointer overflow-hidden flex flex-col justify-between group"
                        >
                          <div className="p-3 space-y-2.5">
                            {/* Top Row: Ticket Code + Severity Badge */}
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-mono text-[10px] font-extrabold text-[#013684] bg-[#E6EEFB] px-2 py-0.5 rounded">
                                {ticket.ticketNumber}
                              </span>
                              {renderSeverityBadge(ticket.priority)}
                            </div>

                            {/* Vehicle & Category */}
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-xs font-extrabold text-[#0F1B33]">
                                  {ticket.nopol}
                                </span>
                                {renderCategoryBadge(ticket.category)}
                              </div>
                              <p className="text-[11px] text-[#5B6B85] font-medium truncate mt-0.5">
                                {ticket.vehicleModel}
                              </p>
                            </div>

                            {/* Photo Temuan Thumbnail */}
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewPhotoTicket(ticket);
                              }}
                              className="relative h-24 rounded-lg overflow-hidden bg-slate-900 border border-[#E3E8F0] group/photo"
                            >
                              <img
                                src={photoUrl}
                                alt={ticket.title}
                                className="w-full h-full object-cover opacity-90 group-hover/photo:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                              <span className="absolute bottom-1.5 left-2 text-[10px] font-bold text-white flex items-center gap-1">
                                <Camera className="w-3 h-3 text-sky-300" />
                                Foto Temuan P2H
                              </span>
                              <span className="absolute top-1.5 right-1.5 p-1 rounded bg-black/60 text-white opacity-80 group-hover/photo:opacity-100">
                                <Eye className="w-3 h-3" />
                              </span>
                            </div>

                            {/* Defect Title */}
                            <h4 className="text-xs font-bold text-[#0F1B33] leading-snug line-clamp-2 group-hover:text-[#013684]">
                              {ticket.title}
                            </h4>

                            {/* SLA Countdown */}
                            {renderSlaTimer(ticket)}

                            {/* Linked Work Order Badge if exists */}
                            {ticket.workOrderId && (
                              <div className="px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-between text-[10px] text-indigo-900 font-bold">
                                <span className="flex items-center gap-1">
                                  <Wrench className="w-3 h-3 text-indigo-600" />
                                  SPK Terkait:
                                </span>
                                <span className="font-mono">{ticket.workOrderId}</span>
                              </div>
                            )}
                          </div>

                          {/* Card Footer Actions */}
                          <div className="px-3 py-2 bg-[#F8FAFC] border-t border-[#E3E8F0] flex items-center justify-between gap-2">
                            <span className="text-[10px] text-[#5B6B85] truncate">
                              Oleh: {ticket.reportedBy.split('(')[0]}
                            </span>

                            {col.id !== 'selesai' && (
                              <button
                                onClick={(e) => handleAdvanceStage(ticket, e)}
                                className="px-2 py-1 rounded-lg bg-[#013684] hover:bg-[#0A2457] text-white text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                <span>
                                  {col.id === 'baru'
                                    ? 'Verifikasi'
                                    : col.id === 'terverifikasi'
                                    ? 'Ke WO'
                                    : col.id === 'diteruskan_wo'
                                    ? 'Tangani'
                                    : col.id === 'dalam_penanganan'
                                    ? 'Part'
                                    : 'Selesai'}
                                </span>
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* =====================================================================
           VIEW 2: TABEL DAFTAR DEFECT TICKET
           ===================================================================== */
        <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                  <th className="py-3.5 px-4 font-semibold">Tiket &amp; Foto</th>
                  <th className="py-3.5 px-4 font-semibold">Kendaraan</th>
                  <th className="py-3.5 px-4 font-semibold">Kategori</th>
                  <th className="py-3.5 px-4 font-semibold">Keparahan</th>
                  <th className="py-3.5 px-4 font-semibold">Deskripsi Temuan</th>
                  <th className="py-3.5 px-4 font-semibold">Hitung Mundur SLA</th>
                  <th className="py-3.5 px-4 font-semibold">Kolom Kanban</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0]">
                {filteredDefects.map((ticket) => {
                  const col = normalizeKanbanColumn(ticket.status);
                  const photoUrl =
                    ticket.photoUrl ||
                    'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80';

                  return (
                    <tr
                      key={ticket.id}
                      onClick={() => onOpenDefect(ticket)}
                      className="hover:bg-[#F4F6FA] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={photoUrl}
                            alt={ticket.ticketNumber}
                            className="w-11 h-9 rounded-lg object-cover border border-[#E3E8F0] shrink-0"
                          />
                          <div>
                            <span className="font-mono font-bold text-[#013684] block">
                              {ticket.ticketNumber}
                            </span>
                            <span className="text-[10px] text-[#5B6B85]">{ticket.reportedAt}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono font-extrabold text-[#0F1B33] block">
                          {ticket.nopol}
                        </span>
                        <span className="text-[11px] text-[#5B6B85]">{ticket.vehicleModel}</span>
                      </td>

                      <td className="py-3.5 px-4">{renderCategoryBadge(ticket.category)}</td>

                      <td className="py-3.5 px-4">{renderSeverityBadge(ticket.priority)}</td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="font-bold text-[#0F1B33] block truncate">
                          {ticket.title}
                        </span>
                        <span className="text-[11px] text-[#5B6B85] line-clamp-1">
                          {ticket.description}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[210px]">{renderSlaTimer(ticket)}</td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={col} />
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {col !== 'selesai' ? (
                          <button
                            onClick={(e) => handleAdvanceStage(ticket, e)}
                            className="px-3 py-1.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Lanjut Tahap</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-emerald-700">Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU FOTO TEMUAN DEFECT */}
      {previewPhotoTicket && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewPhotoTicket(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#0F1B33] text-white flex items-center justify-between">
              <div>
                <span className="font-mono text-xs text-sky-300 font-bold">
                  {previewPhotoTicket.ticketNumber} • {previewPhotoTicket.nopol}
                </span>
                <h3 className="text-sm font-bold mt-0.5">
                  Bukti Foto Temuan Defect — {previewPhotoTicket.vehicleModel}
                </h3>
              </div>
              <button
                onClick={() => setPreviewPhotoTicket(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-64 bg-slate-900">
              <img
                src={
                  previewPhotoTicket.photoUrl ||
                  'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80'
                }
                alt={previewPhotoTicket.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                {renderCategoryBadge(previewPhotoTicket.category)}
                {renderSeverityBadge(previewPhotoTicket.priority)}
              </div>
              <h4 className="font-extrabold text-sm text-[#0F1B33]">
                {previewPhotoTicket.title}
              </h4>
              <p className="text-[#5B6B85] leading-relaxed">{previewPhotoTicket.description}</p>
              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-between text-[11px] text-[#5B6B85]">
                <span>Dilaporkan oleh: <strong>{previewPhotoTicket.reportedBy}</strong></span>
                <span>Waktu: <strong>{previewPhotoTicket.reportedAt}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
