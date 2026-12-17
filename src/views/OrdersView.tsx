import React, { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
  MapPin,
  Users,
  Package,
  Car,
  ChevronRight,
  LayoutList,
  Kanban,
  AlertTriangle,
  ArrowRight,
  FileText,
  RotateCcw,
  CheckCircle2,
  Navigation,
  Timer,
  Info,
  ClipboardCheck,
  Lock,
  Play,
  PhoneCall,
  Zap,
  X,
  Send,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { OrderItem, UserRole, UserProfile, OrderStatus, UnexpectedTask } from '../types';
import { TASK_GIVERS_LIST, CITY_LOCATION_OPTIONS } from '../data/unexpectedTasksData';
import { StatusBadge } from '../components/common/StatusBadge';
import { ExportButton } from '../components/common/ExportButton';

interface OrdersViewProps {
  orders: OrderItem[];
  currentRole: UserRole;
  userProfile?: UserProfile;
  onOpenOrder: (order: OrderItem) => void;
  onOpenCreateOrder: () => void;
  onApproveOrder1: (orderId: string) => void;
  onApproveOrder2: (orderId: string) => void;
  onRejectOrder: (orderId: string, reason: string) => void;
  onAssignModal: (order: OrderItem) => void;
  onNavigateSmartAssignment?: (orderId: string) => void;
  initialStatusTab?: string;
  onRequestRevision?: (orderId: string, notes: string) => void;
  onUpdateOrderStatus?: (orderId: string, newStatus: OrderStatus) => void;
  onOpenSpjPdf?: (order: OrderItem) => void;
  unexpectedTasks?: UnexpectedTask[];
  onStartUnexpectedTask?: (taskId: string) => void;
  onCompleteUnexpectedTask?: (taskId: string) => void;
  onReportUnexpectedIssue?: (taskId: string, issueNote: string) => void;
  onDriverQuickRecordUnexpected?: (data: {
    giverName: string;
    giverTitle: string;
    giverDepartment: string;
    isManagerialGiver: boolean;
    itemDescription: string;
    fromLocation: string;
    toLocation: string;
    parentOrderId?: string;
  }) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  currentRole,
  userProfile,
  onOpenOrder,
  onOpenCreateOrder,
  onApproveOrder1,
  onApproveOrder2,
  onRejectOrder,
  onAssignModal,
  onNavigateSmartAssignment,
  initialStatusTab,
  onRequestRevision,
  onUpdateOrderStatus,
  onOpenSpjPdf,
  unexpectedTasks = [],
  onStartUnexpectedTask,
  onCompleteUnexpectedTask,
  onReportUnexpectedIssue,
  onDriverQuickRecordUnexpected,
}) => {
  // Staf GA, Admin GA, & Manajerial IRGA Up memiliki wewenang operasional (Approval Tkt 1 & 2, Dispatch/Penugasan)
  const canApprove1 =
    currentRole === 'MANAJERIAL_IRGA_UP' ||
    currentRole === 'STAF_GA' ||
    currentRole === 'ADMIN_GA';
  const canApprove2 =
    currentRole === 'MANAJERIAL_IRGA_UP' ||
    currentRole === 'STAF_GA' ||
    currentRole === 'ADMIN_GA';
  const canDispatch =
    currentRole === 'MANAJERIAL_IRGA_UP' ||
    currentRole === 'STAF_GA' ||
    currentRole === 'ADMIN_GA';
  const isDriver = currentRole === 'DRIVER';
  const isPemesan = currentRole === 'PEMESAN';

  // Quick 1-tap "Catat Permintaan Mendadak" modal state for Driver
  const [isQuickDriverFormOpen, setIsQuickDriverFormOpen] = useState(false);
  const [quickGiverIdx, setQuickGiverIdx] = useState(0);
  const [quickItem, setQuickItem] = useState('');
  const [quickFrom, setQuickFrom] = useState('Gresik - Plant Casting');
  const [quickTo, setQuickTo] = useState('Surabaya - Plant Breaklining');
  const [issueTaskModalId, setIssueTaskModalId] = useState<string | null>(null);
  const [issueNoteText, setIssueNoteText] = useState('');

  // Active status tab
  const [selectedStatusTab, setSelectedStatusTab] = useState<string>(initialStatusTab || 'semua');

  React.useEffect(() => {
    if (initialStatusTab) {
      setSelectedStatusTab(initialStatusTab);
    }
  }, [initialStatusTab]);

  // View mode: 'daftar' (queue list) or 'papan' (kanban)
  const [viewMode, setViewMode] = useState<'daftar' | 'papan'>('daftar');

  // Filters & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('semua');
  const [cargoFilter, setCargoFilter] = useState<'semua' | 'orang' | 'barang'>('semua');
  const [locationFilter, setLocationFilter] = useState('semua');
  const [dateFilter, setDateFilter] = useState('semua');
  const [sortBy, setSortBy] = useState<'terbaru' | 'sla' | 'jarak' | 'pemohon'>('terbaru');

  // Status Tabs definitions
  const statusTabs = [
    { id: 'semua', label: 'Semua' },
    { id: 'menunggu_penugasan', label: 'Menunggu Penugasan' },
    { id: 'diajukan', label: 'Diajukan' },
    { id: 'direview', label: 'Direview' },
    { id: 'menunggu_approval', label: 'Menunggu Approval' },
    { id: 'ditugaskan', label: 'Ditugaskan' },
    { id: 'berjalan', label: 'Berjalan' },
    { id: 'selesai', label: 'Selesai' },
    { id: 'ditolak', label: 'Ditolak' },
    { id: 'dibatalkan', label: 'Dibatalkan' },
  ];

  // Helper count function
  const countByStatus = (statusId: string) => {
    if (statusId === 'semua') return orders.length;
    if (statusId === 'menunggu_penugasan') {
      return orders.filter(
        (o) =>
          o.status === 'diajukan' ||
          o.status === 'direview' ||
          o.status === 'menunggu_approval_1' ||
          o.status === 'menunggu_approval_2' ||
          o.status === 'siap_penugasan'
      ).length;
    }
    if (statusId === 'menunggu_approval') {
      return orders.filter(
        (o) => o.status === 'menunggu_approval_1' || o.status === 'menunggu_approval_2'
      ).length;
    }
    if (statusId === 'ditugaskan') {
      return orders.filter((o) => o.status === 'siap_penugasan' || o.status === 'dijadwalkan').length;
    }
    if (statusId === 'berjalan') {
      return orders.filter((o) => o.status === 'dalam_perjalanan').length;
    }
    return orders.filter((o) => o.status === statusId).length;
  };

  // Filtered orders
  const filteredOrders = orders
    .filter((order) => {
      // Status tab filter
      if (selectedStatusTab !== 'semua') {
        if (selectedStatusTab === 'menunggu_penugasan') {
          if (
            order.status !== 'diajukan' &&
            order.status !== 'direview' &&
            order.status !== 'menunggu_approval_1' &&
            order.status !== 'menunggu_approval_2' &&
            order.status !== 'siap_penugasan'
          ) {
            return false;
          }
        } else if (selectedStatusTab === 'menunggu_approval') {
          if (order.status !== 'menunggu_approval_1' && order.status !== 'menunggu_approval_2') return false;
        } else if (selectedStatusTab === 'ditugaskan') {
          if (order.status !== 'siap_penugasan' && order.status !== 'dijadwalkan') return false;
        } else if (selectedStatusTab === 'berjalan') {
          if (order.status !== 'dalam_perjalanan') return false;
        } else if (order.status !== selectedStatusTab) {
          return false;
        }
      }

    // Cargo type filter
    if (cargoFilter !== 'semua' && order.cargoType !== cargoFilter) {
      return false;
    }

    // Category filter
    if (categoryFilter !== 'semua') {
      const cat = (order.recommendedCategory || order.vehicleCategoryRequested).toLowerCase();
      if (!cat.includes(categoryFilter.toLowerCase())) return false;
    }

    // Location filter
    if (locationFilter !== 'semua') {
      if (!order.origin.includes(locationFilter) && !order.destination.includes(locationFilter)) {
        return false;
      }
    }

    // Date filter
    if (dateFilter === 'hari_ini') {
      if (!order.departureTime.includes('2026-10-21') && !order.departureTime.includes('2026-10-20')) {
        return false;
      }
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = order.orderNumber.toLowerCase().includes(q);
      const matchName = order.applicantName.toLowerCase().includes(q);
      const matchDept = order.department.toLowerCase().includes(q);
      const matchDest = order.destination.toLowerCase().includes(q);
      const matchOrig = order.origin.toLowerCase().includes(q);
      const matchPurpose = order.purpose.toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchDept && !matchDest && !matchOrig && !matchPurpose) {
        return false;
      }
    }

    return true;
  })
  .sort((a, b) => {
    if (sortBy === 'terbaru') {
      if (a.isNew && !b.isNew) return -1;
      if (!a.isNew && b.isNew) return 1;
      return b.orderNumber.localeCompare(a.orderNumber);
    }
    if (sortBy === 'sla') {
      return (a.slaRemainingMinutes ?? 120) - (b.slaRemainingMinutes ?? 120);
    }
    if (sortBy === 'jarak') {
      return (b.estimatedKm ?? 0) - (a.estimatedKm ?? 0);
    }
    return a.applicantName.localeCompare(b.applicantName);
  });

  // Action handlers
  const handleReview = (order: OrderItem) => {
    if (onUpdateOrderStatus && order.status === 'diajukan') {
      onUpdateOrderStatus(order.id, 'direview');
    }
    onOpenOrder(order);
  };

  const handleRevisionPrompt = (order: OrderItem) => {
    const notes = prompt('Masukkan catatan perbaikan untuk pemohon order:');
    if (notes && notes.trim()) {
      if (onRequestRevision) onRequestRevision(order.id, notes);
      else alert(`Permintaan perbaikan dikirim ke pemohon ${order.applicantName}: ${notes}`);
    }
  };

  const handleRejectPrompt = (order: OrderItem) => {
    const reason = prompt('Masukkan alasan penolakan order ini:');
    if (reason && reason.trim()) {
      onRejectOrder(order.id, reason);
    }
  };

  // Kanban Columns definition
  const kanbanColumns = [
    { id: 'diajukan', title: 'Diajukan', statusMatch: ['diajukan'] },
    { id: 'direview', title: 'Direview', statusMatch: ['direview', 'menunggu_approval_1'] },
    { id: 'menunggu_approval', title: 'Menunggu Approval', statusMatch: ['menunggu_approval_2'] },
    { id: 'ditugaskan', title: 'Ditugaskan', statusMatch: ['siap_penugasan', 'dijadwalkan'] },
    { id: 'berjalan', title: 'Dalam Perjalanan', statusMatch: ['dalam_perjalanan'] },
    { id: 'selesai', title: 'Selesai', statusMatch: ['selesai'] },
  ];

  // Driver's unexpected tasks (active/pending on today's trips)
  const driverUnexpectedTasks = unexpectedTasks.filter(
    (ut) =>
      !ut.id.startsWith('ut-hist-') &&
      (ut.driverId === 'drv-1' ||
        ut.driverName.toLowerCase().includes('agus') ||
        ut.vehicleNopol === 'L 1394 IJ' ||
        ut.status === 'Dicatat' ||
        ut.status === 'Dianalisis' ||
        ut.status === 'Menunggu Keputusan' ||
        ut.status === 'Disetujui' ||
        ut.status === 'Dikirim ke Driver' ||
        ut.status === 'Berjalan')
  );

  const handleQuickDriverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickItem.trim()) return;
    const giver = TASK_GIVERS_LIST[quickGiverIdx] || TASK_GIVERS_LIST[0];
    if (onDriverQuickRecordUnexpected) {
      onDriverQuickRecordUnexpected({
        giverName: giver.name,
        giverTitle: giver.title,
        giverDepartment: giver.department,
        isManagerialGiver: giver.isManagerial,
        itemDescription: quickItem.trim(),
        fromLocation: quickFrom,
        toLocation: quickTo,
        parentOrderId: orders[0]?.id || 'ord-2610-0051',
      });
    }
    setQuickItem('');
    setIsQuickDriverFormOpen(false);
  };

  const [csvExportNotice, setCsvExportNotice] = useState<string | null>(null);

  const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
    diajukan: 'Diajukan',
    direview: 'Direview',
    menunggu_approval_1: 'Menunggu Approval 1',
    menunggu_approval_2: 'Menunggu Approval 2',
    siap_penugasan: 'Siap Penugasan',
    dijadwalkan: 'Dijadwalkan',
    dalam_perjalanan: 'Dalam Perjalanan',
    selesai: 'Selesai',
    ditolak: 'Ditolak',
    dibatalkan: 'Dibatalkan',
  };

  const escapeCsvCell = (value: unknown): string => {
    const str = value === null || value === undefined ? '' : String(value);
    if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const buildOrdersCsvContent = (targetOrders: OrderItem[]): string => {
    const headers = [
      'No. Order',
      'Waktu Pengajuan',
      'Nama Pemohon',
      'NIK Pemohon',
      'Departemen',
      'Cost Center',
      'Jenis Muatan',
      'Detail Muatan / Penumpang',
      'Jumlah Penumpang',
      'Daftar Penumpang',
      'Kategori Kendaraan Diminta',
      'Lokasi Asal',
      'Titik Perantara (Stopover)',
      'Lokasi Tujuan',
      'Alamat Lengkap Tujuan',
      'Waktu Berangkat',
      'Waktu Kembali',
      'Estimasi Jarak (KM)',
      'Estimasi Durasi',
      'Keperluan Dinas',
      'Prioritas Mendesak',
      'Status Pesanan',
      'Nopol Kendaraan Ditugaskan',
      'Model Kendaraan Ditugaskan',
      'Driver Ditugaskan',
      'Approval Tingkat 1 Oleh',
      'Waktu Approval 1',
      'Approval Tingkat 2 Oleh',
      'Waktu Approval 2',
      'No. Voucher BBM',
      'Catatan / Alasan Penolakan',
    ];

    const rows = targetOrders.map((order) => [
      order.orderNumber,
      order.createdAt,
      order.applicantName,
      order.applicantNik,
      order.department,
      order.costCenter || '-',
      order.cargoType === 'orang' ? 'Penumpang (Orang)' : 'Muatan Logistik (Barang)',
      order.cargoDetail || `${order.passengerCount} Penumpang`,
      order.passengerCount,
      (order.passengerNames || []).join('; ') || '-',
      order.vehicleCategoryRequested,
      order.origin,
      order.stopover || '-',
      order.destination,
      order.destinationAddress || '-',
      order.departureTime,
      order.returnTime,
      order.estimatedKm ?? '-',
      order.estimatedDuration || '-',
      order.purpose,
      order.isUrgent ? 'Mendesak' : 'Normal',
      ORDER_STATUS_LABELS[order.status] || order.status,
      order.assignedVehicleNopol || 'Belum Ditugaskan',
      order.assignedVehicleModel || '-',
      order.assignedDriverName || 'Belum Ditugaskan',
      order.approval1By || '-',
      order.approval1At || '-',
      order.approval2By || '-',
      order.approval2At || '-',
      order.fuelVoucherNumber || '-',
      order.rejectionReason || order.revisionNotes || order.notes || '-',
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ];

    return `\uFEFF${csvLines.join('\r\n')}`;
  };

  const handleExportOrdersCsv = (scope: 'filtered' | 'all' = 'filtered') => {
    const targetOrders = scope === 'all' ? orders : filteredOrders;
    const csvContent = buildOrdersCsvContent(targetOrders);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const tabSlug = scope === 'all' ? 'semua-bulanan' : selectedStatusTab;
    link.href = url;
    link.download = `laporan-pesanan-kendaraan-${tabSlug}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setCsvExportNotice(
      `Berhasil mengunduh ${targetOrders.length} data pesanan ke berkas CSV untuk pelaporan bulanan.`
    );
    setTimeout(() => setCsvExportNotice(null), 4000);
  };

  return (
    <div className="space-y-5">
      {csvExportNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{csvExportNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setCsvExportNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ================= BAGIAN ATAS: TAB STATUS DENGAN ANGKA ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <span>
              {isDriver
                ? 'Daftar Penugasan Perjalanan Pengemudi'
                : isPemesan
                ? 'Riwayat & Status Permohonan Kendaraan'
                : 'Antrean Pesanan Online Operasional'}
            </span>
            <span>·</span>
            <span>iRGA Dispatch Engine</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            {isDriver
              ? `Tugas Saya — ${userProfile?.name || 'Agus Setiawan'} (${userProfile?.nik || 'DRV-0891'})`
              : isPemesan
              ? `Order Saya — ${userProfile?.name || 'Indra Gunawan, S.E.'} (${userProfile?.nik || 'IPG-2104'})`
              : 'Order Masuk Kendaraan Dinas'}
          </h1>
          <p className="text-xs text-[#5B6B85]">
            {isDriver
              ? 'Order awal terlindungi sebagai Tugas Utama (urutan terkunci) dan segmen Tugas Tambahan setelah disetujui GA'
              : isPemesan
              ? 'Pantau progres persetujuan, penugasan kendaraan, dan unduh SPJ untuk permohonan Anda'
              : 'Alur verifikasi pesanan, rekomendasi armada sistem, penanda SLA, dan penugasan pengemudi'}
          </p>
        </div>

        {/* View Mode Toggle & Action */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isDriver && (
            <button
              type="button"
              onClick={() => setIsQuickDriverFormOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Catat Permintaan Mendadak</span>
            </button>
          )}

          {/* Tampilan: Daftar | Papan */}
          <div className="flex items-center bg-white p-1 rounded-xl border border-[#E3E8F0] shadow-2xs">
            <button
              onClick={() => setViewMode('daftar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'daftar'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Daftar</span>
            </button>
            <button
              onClick={() => setViewMode('papan')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'papan'
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'text-[#5B6B85] hover:text-[#0F1B33]'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Papan</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleExportOrdersCsv('filtered')}
            title={`Unduh ${filteredOrders.length} data pesanan terfilter dalam format CSV untuk laporan bulanan`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-emerald-600/30 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV ({filteredOrders.length})</span>
          </button>

          <ExportButton
            filename="laporan-bulanan-order-kendaraan-irga"
            dataTitle="Laporan Bulanan Antrean Order Masuk Kendaraan PT Indoprima Gemilang"
            getCsvContent={() => buildOrdersCsvContent(filteredOrders)}
          />

          {!isDriver && (
            <button
              onClick={onOpenCreateOrder}
              className="px-4 py-2 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Buat Order</span>
            </button>
          )}
        </div>
      </div>

      {/* ================= KHUSUS TAMPILAN DRIVER: PEMISAHAN TUGAS UTAMA & TUGAS TAMBAHAN ================= */}
      {isDriver && (
        <div className="space-y-5">
          {/* Prinsip Order Awal Terlindungi Banner */}
          <div className="bg-[#0A2457] text-white p-4 rounded-2xl border border-[#013684] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EE020E] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Prinsip Order Awal Terlindungi
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-bold">
                    Urutan &amp; Jadwal Terkunci
                  </span>
                </div>
                <p className="text-xs text-blue-100 mt-0.5">
                  Selesaikan <b>Tugas Utama</b> sesuai rute SPJ terlebih dahulu. Jika menerima telepon tugas mendadak di jalan, tekan tombol <b>&ldquo;Catat Permintaan Mendadak&rdquo;</b> dan tunggu persetujuan GA sebelum bertindak.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsQuickDriverFormOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>+ Catat Permintaan Mendadak</span>
            </button>
          </div>

          {/* BAGIAN 1: TUGAS UTAMA (Kartu dengan garis kiri merah, label Prioritas Utama, urutan terkunci) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#EE020E]" />
                <h2 className="text-sm font-extrabold text-[#0F1B33] uppercase tracking-wider">
                  1. Tugas Utama (Order Awal Terlindungi)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-[#EE020E] border border-red-200">
                  Prioritas Utama · Urutan Terkunci
                </span>
              </div>
              <span className="text-xs font-bold text-[#5B6B85]">
                {orders.length} Tugas Utama Hari Ini
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.map((order, idx) => (
                <div
                  key={order.id}
                  onClick={() => onOpenOrder(order)}
                  className="bg-white rounded-2xl p-5 border border-[#E3E8F0] border-l-4 border-l-[#EE020E] shadow-xs hover:shadow-md transition-all cursor-pointer space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E3E8F0]">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold uppercase">
                          Prioritas Utama #{idx + 1}
                        </span>
                        <span className="font-mono font-bold text-sm text-[#013684]">
                          {order.orderNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[#0F1B33] text-[10px] font-bold border border-slate-200">
                          <Lock className="w-3 h-3 text-[#EE020E]" />
                          Rute &amp; Jadwal Terkunci
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#0F1B33] mt-1">
                        {order.applicantName} <span className="text-[#5B6B85] font-normal">· {order.department}</span>
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#013684]" />
                      <span className="text-[#5B6B85]">Asal:</span>
                      <span className="font-bold text-[#0F1B33]">{order.origin}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#EE020E]" />
                      <span className="text-[#5B6B85]">Tujuan Utama:</span>
                      <span className="font-bold text-[#0F1B33]">{order.destination}</span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex items-center justify-between text-[11px]">
                    <span>
                      Jadwal: <b>{order.departureTime.split(' ')[1] || order.departureTime}</b> –{' '}
                      <b>{order.returnTime.split(' ')[1] || order.returnTime}</b> WIB
                    </span>
                    <span className="font-bold text-[#013684]">
                      {order.cargoDetail || `${order.passengerCount} Penumpang`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* BAGIAN 2: TUGAS TAMBAHAN (Tugas Tak Terduga) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <h2 className="text-sm font-extrabold text-[#0F1B33] uppercase tracking-wider">
                  2. Tugas Tambahan (Tugas Tak Terduga)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Segmen Terpisah Setelah Tugas Utama
                </span>
              </div>
              <span className="text-xs font-bold text-[#5B6B85]">
                {driverUnexpectedTasks.length} Segmen Tercatat
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {driverUnexpectedTasks.map((ut) => {
                const isWaitingApproval =
                  (ut.status === 'Dicatat' ||
                    ut.status === 'Dianalisis' ||
                    ut.status === 'Menunggu Keputusan') &&
                  !ut.isEmergencyLane;
                const isActiveOrApproved =
                  ut.status === 'Disetujui' ||
                  ut.status === 'Dikirim ke Driver' ||
                  ut.status === 'Berjalan' ||
                  ut.isEmergencyLane;
                const isCompleted = ut.status === 'Selesai';

                if (isWaitingApproval) {
                  // Sebelum disetujui tampil abu-abu "Menunggu persetujuan GA" dengan tombol terkunci
                  return (
                    <div
                      key={ut.id}
                      className="bg-slate-100/90 rounded-2xl p-5 border-2 border-dashed border-slate-300 text-slate-600 space-y-3.5 opacity-90"
                    >
                      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-bold text-xs text-slate-700">
                              {ut.code}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800 border border-slate-300">
                              <Lock className="w-3 h-3 text-slate-600" />
                              Menunggu persetujuan GA
                            </span>
                            {ut.isLateFollowUp && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                                Susulan
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-700 mt-1">
                            Pemberi: {ut.giverName} ({ut.giverTitle})
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-200 text-slate-700">
                          Dampak {ut.impactColor}
                        </span>
                      </div>

                      <div className="text-xs space-y-1">
                        <p className="font-bold text-slate-800">
                          {ut.taskType}: {ut.itemDescription}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          Rute Tambahan: <b>{ut.fromLocation}</b> ➔ <b>{ut.toLocation}</b> (+{ut.extraDistanceKm} km / +{ut.extraDurationMinutes} mnt)
                        </p>
                        <p className="text-[11px] italic text-slate-500 pt-1">
                          Driver tidak perlu bertindak sebelum permintaan ini disetujui GA / Manajerial.
                        </p>
                      </div>

                      {/* Locked Buttons */}
                      <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                        <button
                          type="button"
                          disabled
                          className="flex-1 py-2 px-3 rounded-xl bg-slate-200 text-slate-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Mulai (Terkunci)</span>
                        </button>
                        <button
                          type="button"
                          disabled
                          className="flex-1 py-2 px-3 rounded-xl bg-slate-200 text-slate-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Selesai (Terkunci)</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                // Setelah disetujui menjadi kartu aktif dengan waktu mulai terhitung dan tombol Mulai, Selesai, Laporkan Kendala
                return (
                  <div
                    key={ut.id}
                    className={`bg-white rounded-2xl p-5 border-2 shadow-xs space-y-3.5 ${
                      ut.isEmergencyLane
                        ? 'border-[#EE020E] ring-2 ring-[#EE020E]/15'
                        : 'border-amber-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E3E8F0]">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-xs text-[#013684]">
                            {ut.code}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                            {ut.status === 'Berjalan'
                              ? 'Sedang Dijalankan'
                              : isCompleted
                              ? 'Selesai Dikerjakan'
                              : 'Disetujui GA · Siap Jalan'}
                          </span>
                          {ut.isEmergencyLane && (
                            <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold uppercase">
                              Jalur Darurat
                            </span>
                          )}
                          {ut.isLateFollowUp && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Susulan
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#0F1B33] mt-1">
                          Pemberi: {ut.giverName} ({ut.giverTitle})
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-[#5B6B85] block">Waktu Mulai Terhitung:</span>
                        <span className="text-xs font-extrabold text-[#013684]">
                          {ut.scheduledStartTime || '11:30'} WIB (ETA {ut.newEta})
                        </span>
                      </div>
                    </div>

                    <div className="text-xs space-y-1.5">
                      <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                        <span className="font-extrabold text-amber-950 block">
                          {ut.taskType}: {ut.itemDescription}
                        </span>
                        <span className="text-[11px] text-amber-900 block mt-0.5">
                          Dari <b>{ut.fromLocation}</b> ➔ Ke <b>{ut.toLocation}</b>
                        </span>
                        <span className="text-[10px] text-[#5B6B85] block mt-1">
                          Segmen Terpisah: +{ut.extraDistanceKm} km · +{ut.extraDurationMinutes} menit · Disetujui oleh {ut.approvedBy || 'Staf GA'}
                        </span>
                      </div>
                      {ut.driverConstraintNote && (
                        <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-800 font-semibold">
                          Kendala Dilaporkan: {ut.driverConstraintNote}
                        </div>
                      )}
                    </div>

                    {/* Active Driver Buttons: Mulai, Selesai, Laporkan Kendala */}
                    {isActiveOrApproved && (
                      <div className="pt-2 border-t border-[#E3E8F0] flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onStartUnexpectedTask && onStartUnexpectedTask(ut.id)}
                          disabled={ut.status === 'Berjalan'}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            ut.status === 'Berjalan'
                              ? 'bg-emerald-100 text-emerald-800 cursor-default'
                              : 'bg-[#013684] hover:bg-[#0A2457] text-white'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{ut.status === 'Berjalan' ? 'Sedang Berjalan' : 'Mulai'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCompleteUnexpectedTask && onCompleteUnexpectedTask(ut.id)}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Selesai</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIssueTaskModalId(ut.id);
                            setIssueNoteText('');
                          }}
                          className="py-2 px-3 rounded-xl border border-red-300 text-[#EE020E] hover:bg-red-50 text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Laporkan Kendala</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab Status Bar with numeric badges */}
      <div className="bg-white p-1.5 rounded-2xl border border-[#E3E8F0] shadow-2xs overflow-x-auto flex items-center gap-1">
        {statusTabs.map((tab) => {
          const count = countByStatus(tab.id);
          const isActive = selectedStatusTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setSelectedStatusTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors flex items-center gap-2 box-border ${
                isActive
                  ? 'bg-[#013684] text-white border-[#013684] shadow-xs'
                  : 'text-[#5B6B85] border-transparent hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#E3E8F0] text-[#0F1B33]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar: Kelompok Kendaraan, Jenis Muatan, Tanggal, Lokasi, Pencarian */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs grid grid-cols-1 md:grid-cols-5 gap-3">
        {/* Pencarian Global */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari order, pemesan, rute..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33] focus:outline-none focus:ring-2 focus:ring-[#013684]/20"
          />
        </div>

        {/* Filter Kelompok Kendaraan */}
        <div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium cursor-pointer"
          >
            <option value="semua">Semua Kelompok Kendaraan</option>
            <option value="MPV">Mobil Operasional Umum (MPV)</option>
            <option value="Sedan">Mobil Operasional Tamu (Sedan VIP)</option>
            <option value="Truk">Truk &amp; Box Logistik</option>
            <option value="Minibus">Minibus / HiAce</option>
          </select>
        </div>

        {/* Filter Jenis Muatan (Orang / Barang) */}
        <div>
          <select
            value={cargoFilter}
            onChange={(e) => setCargoFilter(e.target.value as any)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium cursor-pointer"
          >
            <option value="semua">Semua Jenis Muatan</option>
            <option value="orang">👥 Penumpang (Orang)</option>
            <option value="barang">📦 Muatan Logistik (Barang)</option>
          </select>
        </div>

        {/* Filter Tanggal */}
        <div>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium cursor-pointer"
          >
            <option value="semua">Semua Tanggal Jadwal</option>
            <option value="hari_ini">Hari Ini (21 Okt 2026)</option>
            <option value="besok">Besok (22 Okt 2026)</option>
            <option value="pekan_ini">Pekan Ini</option>
          </select>
        </div>

        {/* Filter Lokasi & Urutkan */}
        <div className="flex items-center gap-2">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium cursor-pointer"
          >
            <option value="semua">Semua Lokasi</option>
            <option value="Headquarter">Headquarter Surabaya</option>
            <option value="Plant 2">Plant 2 Breaklining Surabaya</option>
            <option value="Plant 1">Plant 1 Breaklining dan Rubber Nganjuk</option>
            <option value="Plant 5">Plant 5 Rubber Gresik</option>
            <option value="SIER">Kawasan Industri SIER</option>
            <option value="Juanda">Bandara Juanda</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            title="Urutkan Daftar Order"
            className="text-xs px-2.5 py-2 rounded-xl border border-[#013684]/30 bg-[#E6EEFB]/50 text-[#013684] font-bold cursor-pointer shrink-0"
          >
            <option value="terbaru">Urut: Terbaru</option>
            <option value="sla">Urut: SLA Mendesak</option>
            <option value="jarak">Urut: Jarak (KM)</option>
            <option value="pemohon">Urut: Pemohon (A-Z)</option>
          </select>
        </div>
      </div>

      {/* ================= BAGIAN UTAMA: TAMPILAN DAFTAR KARTU ================= */}
      {viewMode === 'daftar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {filteredOrders.map((order) => {
            // SLA styling
            let slaBg = 'bg-emerald-50 text-emerald-800 border-emerald-200';
            let slaDot = 'bg-[#12A150]';
            let slaText = `SLA: ${Math.floor((order.slaRemainingMinutes || 60) / 60)}j ${(order.slaRemainingMinutes || 60) % 60}m`;

            if (order.slaStatus === 'mendekati' || ((order.slaRemainingMinutes || 60) > 0 && (order.slaRemainingMinutes || 60) <= 30)) {
              slaBg = 'bg-amber-50 text-amber-800 border-amber-200';
              slaDot = 'bg-[#F5A524]';
              slaText = `SLA: ${order.slaRemainingMinutes || 20}m lagi`;
            } else if (order.slaStatus === 'lewat' || (order.slaRemainingMinutes || 0) < 0) {
              slaBg = 'bg-red-50 text-red-800 border-red-200';
              slaDot = 'bg-[#EE020E]';
              slaText = `SLA: Terlewat ${Math.abs(order.slaRemainingMinutes || 12)}m`;
            }

            return (
              <div
                key={order.id}
                onClick={() => onOpenOrder(order)}
                className={`h-full min-w-0 bg-white rounded-2xl p-5 border shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4 group relative box-border ${
                  order.isNew
                    ? 'border-[#EE020E] ring-2 ring-[#EE020E]/15'
                    : 'border-[#E3E8F0]'
                }`}
              >
                {/* Card Top: Code, Pemesan & Department, SLA indicator, Status Badge */}
                <div>
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E3E8F0]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#013684] group-hover:underline">
                          {order.orderNumber}
                        </span>
                        {/* Badge "Baru" untuk order yang baru diajukan */}
                        {(order.isNew || order.status === 'diajukan') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EE020E] text-white shadow-xs animate-pulse">
                            Baru
                          </span>
                        )}
                        {/* Badge Jenis Muatan */}
                        {order.cargoType === 'orang' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6EEFB] text-[#013684]">
                            <Users className="w-3 h-3" />
                            {order.cargoDetail || `${order.passengerCount} Penumpang`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <Package className="w-3 h-3 text-amber-600" />
                            {order.cargoDetail || 'Logistik Barang'}
                          </span>
                        )}
                      </div>

                      <div className="mt-1">
                        <span className="text-xs font-bold text-[#0F1B33]">{order.applicantName}</span>
                        <span className="text-[11px] text-[#5B6B85] ml-1.5">· {order.department}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <StatusBadge status={order.status} />
                      {/* SLA Pill */}
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${slaBg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${slaDot} animate-pulse`} />
                        {slaText}
                      </span>
                    </div>
                  </div>

                  {/* Route Sequence with Dotted Line (Asal -> Titik 1 -> Tujuan) */}
                  <div className="mt-3.5 space-y-2 text-xs">
                    <div className="flex items-start gap-2.5">
                      <div className="flex flex-col items-center mt-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#013684]" />
                        <span className="w-0.5 h-5 border-l-2 border-dashed border-[#013684]/40 my-0.5" />
                        {order.stopover && (
                          <>
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            <span className="w-0.5 h-5 border-l-2 border-dashed border-amber-500/40 my-0.5" />
                          </>
                        )}
                        <span className="w-2.5 h-2.5 rounded-full bg-[#EE020E]" />
                      </div>

                      <div className="flex-1 space-y-2">
                        {/* Asal */}
                        <div>
                          <span className="text-[10px] text-[#5B6B85] font-semibold block uppercase">Titik Asal</span>
                          <span className="font-semibold text-[#0F1B33] block">{order.origin}</span>
                        </div>

                        {/* Stopover / Titik 1 */}
                        {order.stopover && (
                          <div>
                            <span className="text-[10px] text-amber-700 font-semibold block uppercase">Titik 1 (Perantara / Pickup)</span>
                            <span className="font-medium text-[#0F1B33] block">{order.stopover}</span>
                          </div>
                        )}

                        {/* Tujuan */}
                        <div>
                          <span className="text-[10px] text-[#EE020E] font-semibold block uppercase">Tujuan Akhir</span>
                          <span className="font-bold text-[#0F1B33] block">{order.destination}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Meta Specs: Tanggal/Jam, Estimasi Jarak & Durasi, Rekomendasi Sistem */}
                  <div className="mt-4 p-3 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2 text-[#5B6B85]">
                      <div>
                        <span className="text-[10px] block font-medium">Jadwal Berangkat:</span>
                        <span className="font-bold text-[#0F1B33]">{order.departureTime}</span>
                      </div>
                      <div>
                        <span className="text-[10px] block font-medium">Rencana Kembali:</span>
                        <span className="font-bold text-[#0F1B33]">{order.returnTime}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#E3E8F0] text-[11px]">
                      <span className="text-[#5B6B85] flex items-center gap-1">
                        <Navigation className="w-3.5 h-3.5 text-[#013684]" />
                        <span>Estimasi: <b>{order.estimatedKm || 35} km</b> ({order.estimatedDuration || '1j 15m'})</span>
                      </span>

                      <span className="font-semibold text-[#013684] flex items-center gap-1">
                        <Car className="w-3.5 h-3.5 text-[#EE020E]" />
                        <span>{order.recommendedCategory || order.vehicleCategoryRequested}</span>
                      </span>
                    </div>

                    {order.assignedVehicleNopol && (
                      <div className="p-2 bg-emerald-50 rounded-lg text-emerald-900 font-semibold text-[11px] space-y-1 border border-emerald-200">
                        <div className="flex justify-between items-center">
                          <span>Armada: {order.assignedVehicleNopol} ({order.assignedVehicleModel})</span>
                          <span>Driver: {order.assignedDriverName}</span>
                        </div>
                        <div className="pt-1 border-t border-emerald-200/70 flex items-center justify-between text-[10px]">
                          <span className="flex items-center gap-1 text-[#013684] font-bold">
                            <ClipboardCheck className="w-3 h-3" />
                            <span>Checksheet: Pre-Trip Lengkap (OK)</span>
                            <span>·</span>
                            <span>
                              Post-Trip: {order.status === 'selesai' ? 'Lengkap' : 'Menunggu Selesai'}
                            </span>
                          </span>
                          <span className="underline text-[#013684] font-bold">Lihat Linimasa →</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Action Buttons (Review, Approval Tingkat 1/2, Proses Penugasan, Minta Perbaikan, Tolak) */}
                <div
                  className="pt-2 border-t border-[#E3E8F0] flex flex-wrap items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleReview(order)}
                      className="px-3 py-1.5 rounded-xl border border-[#013684]/30 text-[#013684] hover:bg-[#E6EEFB] text-xs font-bold transition-colors cursor-pointer"
                    >
                      Review Detail
                    </button>
                    {onOpenSpjPdf && order.status !== 'ditolak' && order.status !== 'dibatalkan' && (
                      <button
                        onClick={() => onOpenSpjPdf(order)}
                        title="Pratinjau & Unduh Dokumen Surat Perintah Jalan (PDF)"
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-700" />
                        <span>SPJ (PDF)</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                    {/* Approval Tingkat 1 (Manajerial IRGA Up, Admin GA, Staf GA) */}
                    {canApprove1 &&
                      (order.status === 'diajukan' || order.status === 'menunggu_approval_1') && (
                        <button
                          onClick={() => onApproveOrder1(order.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
                        >
                          Setujui Lvl 1
                        </button>
                      )}

                    {/* Approval Tingkat 2 (Hanya ditampilkan untuk Staf GA & Manajerial IRGA Up) */}
                    {canApprove2 && order.status === 'menunggu_approval_2' && (
                      <button
                        onClick={() => onApproveOrder2(order.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center gap-1 shadow-2xs cursor-pointer"
                      >
                        <span>Approval Lvl 2</span>
                      </button>
                    )}

                    {/* Proses Penugasan, Minta Perbaikan, Tolak (Hanya untuk tim GA & Manajerial) */}
                    {canDispatch && (
                      <>
                        {order.status !== 'selesai' &&
                          order.status !== 'ditolak' &&
                          order.status !== 'dibatalkan' && (
                            <button
                              onClick={() =>
                                onNavigateSmartAssignment
                                  ? onNavigateSmartAssignment(order.id)
                                  : onAssignModal(order)
                              }
                              className="px-3 py-1.5 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                              <span>Proses Penugasan</span>
                            </button>
                          )}

                        <button
                          onClick={() => handleRevisionPrompt(order)}
                          title="Kirim catatan revisi ke pemohon"
                          className="px-2.5 py-1.5 rounded-xl border border-[#E3E8F0] text-[#5B6B85] hover:text-[#0F1B33] hover:bg-[#F4F6FA] text-xs font-medium transition-colors cursor-pointer"
                        >
                          Minta Perbaikan
                        </button>

                        <button
                          onClick={() => handleRejectPrompt(order)}
                          className="px-2.5 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Tolak
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredOrders.length === 0 && (
            <div className="col-span-2 bg-white rounded-2xl p-12 text-center text-xs text-[#5B6B85] border border-[#E3E8F0]">
              Tidak ada order yang sesuai dengan filter atau kata kunci yang dipilih.
            </div>
          )}
        </div>
      ) : (
        /* ================= TAMPILAN PAPAN (KANBAN BOARD) ================= */
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-[1200px]">
            {kanbanColumns.map((col) => {
              const colOrders = orders.filter((o) => col.statusMatch.includes(o.status));

              return (
                <div
                  key={col.id}
                  className="w-80 bg-[#F4F6FA] rounded-2xl p-3.5 border border-[#E3E8F0] flex flex-col max-h-[750px]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#E3E8F0] mb-3">
                    <span className="font-bold text-xs text-[#0F1B33] flex items-center gap-2">
                      <span>{col.title}</span>
                      <span className="px-2 py-0.5 bg-white text-[#013684] text-[10px] font-extrabold rounded-full border border-[#E3E8F0]">
                        {colOrders.length}
                      </span>
                    </span>
                  </div>

                  {/* Orders Column Cards */}
                  <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                    {colOrders.map((ord) => (
                      <div
                        key={ord.id}
                        onClick={() => onOpenOrder(ord)}
                        className="bg-white rounded-xl p-3.5 border border-[#E3E8F0] shadow-2xs hover:shadow-md transition-all cursor-pointer space-y-2 group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-xs text-[#013684] group-hover:underline">
                            {ord.orderNumber}
                          </span>
                          <span className="text-[10px] text-[#5B6B85] font-medium">
                            {ord.departureTime.split(' ')[1]} WIB
                          </span>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-[#0F1B33] block">{ord.applicantName}</span>
                          <span className="text-[10px] text-[#5B6B85] block truncate">{ord.department}</span>
                        </div>

                        <div className="p-2 bg-[#F8FAFC] rounded-lg text-[11px] text-[#0F1B33] space-y-1 border border-[#E3E8F0]/60">
                          <div className="truncate font-medium">
                            ➔ <b>{ord.destination}</b>
                          </div>
                          <div className="text-[10px] text-[#5B6B85] flex justify-between">
                            <span>{ord.cargoDetail}</span>
                            <span>{ord.estimatedKm} km</span>
                          </div>
                        </div>

                        <div className="pt-2 flex items-center justify-between border-t border-[#E3E8F0]">
                          <StatusBadge status={ord.status} />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenOrder(ord);
                            }}
                            className="text-[11px] font-bold text-[#013684] hover:underline"
                          >
                            Detail →
                          </button>
                        </div>
                      </div>
                    ))}

                    {colOrders.length === 0 && (
                      <div className="text-center py-8 text-xs text-[#5B6B85] italic">
                        Kosong
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= MODAL FORM RINGKAS 1-KETUK DRIVER: "CATAT PERMINTAAN MENDADAK" ================= */}
      {isQuickDriverFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsQuickDriverFormOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full border border-[#E3E8F0] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#0A2457] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-amber-300" />
                <div>
                  <h3 className="text-sm font-extrabold">Catat Permintaan Mendadak (1-Ketuk)</h3>
                  <span className="text-[11px] text-blue-200 block">
                    Langsung terkirim ke antrean Tugas Tak Terduga GA
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickDriverFormOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickDriverSubmit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  1. Pemberi Tugas (Nama &amp; Jabatan)
                </label>
                <select
                  value={quickGiverIdx}
                  onChange={(e) => setQuickGiverIdx(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
                >
                  {TASK_GIVERS_LIST.map((g, i) => (
                    <option key={g.name} value={i}>
                      {g.name} — {g.title} ({g.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  2. Barang / Keperluan Mendadak
                </label>
                <input
                  type="text"
                  required
                  value={quickItem}
                  onChange={(e) => setQuickItem(e.target.value)}
                  placeholder="Contoh: 3 boks sampel brake lining mendadak"
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    3. Dari Lokasi (Kota - Lokasi)
                  </label>
                  <select
                    value={quickFrom}
                    onChange={(e) => setQuickFrom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-semibold text-[#0F1B33]"
                  >
                    {CITY_LOCATION_OPTIONS.filter((o) => !o.value.startsWith('Lainnya')).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    4. Ke Lokasi (Kota - Lokasi)
                  </label>
                  <select
                    value={quickTo}
                    onChange={(e) => setQuickTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-semibold text-[#0F1B33]"
                  >
                    {CITY_LOCATION_OPTIONS.filter((o) => !o.value.startsWith('Lainnya')).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                Setelah dikirim, tugas ini tampil sebagai <b>&ldquo;Menunggu persetujuan GA&rdquo;</b> dan urutan Tugas Utama Anda tetap terlindungi.
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsQuickDriverFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim ke Antrean GA</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL LAPORKAN KENDALA TUGAS TAMBAHAN ================= */}
      {issueTaskModalId && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIssueTaskModalId(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full border border-[#E3E8F0] shadow-2xl p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E3E8F0] pb-3">
              <div className="flex items-center gap-2 text-[#EE020E] font-extrabold text-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Laporkan Kendala Tugas Tambahan</span>
              </div>
              <button
                type="button"
                onClick={() => setIssueTaskModalId(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-[#5B6B85]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-[#0F1B33] mb-1">
                Keterangan Kendala di Lapangan (Wajib):
              </label>
              <textarea
                rows={3}
                value={issueNoteText}
                onChange={(e) => setIssueNoteText(e.target.value)}
                placeholder="Contoh: Barang di gudang Gresik masih proses packing, menunggu 15 menit..."
                className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueTaskModalId(null)}
                className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!issueNoteText.trim()) return;
                  if (onReportUnexpectedIssue) {
                    onReportUnexpectedIssue(issueTaskModalId, issueNoteText.trim());
                  }
                  setIssueTaskModalId(null);
                  setIssueNoteText('');
                }}
                className="px-4 py-2 rounded-xl bg-[#EE020E] hover:bg-[#D0020C] text-white font-extrabold cursor-pointer"
              >
                Kirim Laporan Kendala
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
