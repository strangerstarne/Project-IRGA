import React, { useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Users,
  Shield,
  FileText,
  Printer,
  CheckCircle,
  XCircle,
  Truck,
  Car,
  Fuel,
  Gauge,
  Phone,
  Sparkles,
  Lock,
  ClipboardCheck,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  Camera,
  BatteryCharging,
  KeyRound,
  Wrench,
  RefreshCw,
  Zap,
  Plus,
  Upload,
  Trash2,
} from 'lucide-react';
import { OrderItem, Vehicle, Driver, DefectTicket, WorkOrder, UserRole, VehicleChecksheet, ChecksheetPhotoAttachment, ChecksheetCategoryGroup, UnexpectedTask } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { TaskTimeTracker } from '../common/TaskTimeTracker';

export type DrawerContent =
  | { type: 'order'; data: OrderItem }
  | { type: 'vehicle'; data: Vehicle }
  | { type: 'driver'; data: Driver }
  | { type: 'defect'; data: DefectTicket }
  | { type: 'work_order'; data: WorkOrder }
  | { type: 'checksheet'; data: VehicleChecksheet }
  | null;

interface DrawerProps {
  content: DrawerContent;
  onClose: () => void;
  currentRole: UserRole;
  onApproveOrder1?: (orderId: string) => void;
  onApproveOrder2?: (orderId: string) => void;
  onRejectOrder?: (orderId: string, reason: string) => void;
  onAssignOrderModal?: (order: OrderItem) => void;
  onCompleteOrder?: (orderId: string) => void;
  onApproveWorkOrder?: (woId: string) => void;
  onQuickAssignCandidate?: (orderId: string, vehicleId: string, driverId: string) => void;
  onOpenSpjPdf?: (order: OrderItem) => void;
  checksheets?: VehicleChecksheet[];
  onNavigateChecksheet?: (checksheetId?: string) => void;
  onCreateDefectFromChecksheet?: (checksheet: VehicleChecksheet) => void;
  onReplaceVehicleFromChecksheet?: (checksheet: VehicleChecksheet) => void;
  onUpdateChecksheet?: (updated: VehicleChecksheet) => void;
  unexpectedTasks?: UnexpectedTask[];
  onOpenUnexpectedModal?: (orderId?: string, vehicleId?: string) => void;
}

export const Drawer: React.FC<DrawerProps> = ({
  content,
  onClose,
  currentRole,
  onApproveOrder1,
  onApproveOrder2,
  onRejectOrder,
  onAssignOrderModal,
  onCompleteOrder,
  onApproveWorkOrder,
  onQuickAssignCandidate,
  onOpenSpjPdf,
  checksheets = [],
  onNavigateChecksheet,
  onCreateDefectFromChecksheet,
  onReplaceVehicleFromChecksheet,
  onUpdateChecksheet,
  unexpectedTasks = [],
  onOpenUnexpectedModal,
}) => {
  const [orderTab, setOrderTab] = useState<'detail' | 'checksheet' | 'tugas_tambahan'>('detail');
  const [drawerPhotoCategory, setDrawerPhotoCategory] = useState<ChecksheetPhotoAttachment['category']>('Fisik & Bodi Kendaraan');
  const [drawerPhotoCaption, setDrawerPhotoCaption] = useState('');

  if (!content) return null;

  // Keputusan operasional (Approval Tkt 1 & 2, Tindak Lanjut Checksheet/Ganti Unit, Setujui WO) berada di level Staf GA & Manajerial IRGA Up
  const canManageChecksheet =
    currentRole === 'MANAJERIAL_IRGA_UP' ||
    currentRole === 'STAF_GA';
  const canApprove1 =
    currentRole === 'MANAJERIAL_IRGA_UP' ||
    currentRole === 'STAF_GA';
  const canApprove2 = currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';
  const canApproveWo = currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end transition-opacity duration-200">
      <div
        className="w-full max-w-[520px] bg-white h-full shadow-2xl flex flex-col border-l border-[#E3E8F0] animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-[#DBEAFE] flex items-center justify-between bg-gradient-to-r from-[#EFF6FF] via-white to-[#E0F2FE]">
          <div>
            <span className="text-[11px] font-extrabold text-[#1D4ED8] uppercase tracking-wider block">
              {content.type === 'order' && 'Detail Surat Perintah Jalan (SPJ) · MyIPG'}
              {content.type === 'vehicle' && 'Spesifikasi & Telematika Armada · MyIPG'}
              {content.type === 'driver' && 'Profil Pengemudi Operasional · MyIPG'}
              {content.type === 'defect' && 'Tiket Kerusakan Kendaraan · MyIPG'}
              {content.type === 'work_order' && 'Surat Perintah Kerja (SPK) Servis · MyIPG'}
              {content.type === 'checksheet' && `Pemeriksaan Checksheet ${content.data.type} · MyIPG`}
            </span>
            <h2 className="text-base font-bold text-[#0F1B33] mt-0.5">
              {content.type === 'order' && content.data.orderNumber}
              {content.type === 'vehicle' && `${content.data.nopol} · ${content.data.model}`}
              {content.type === 'driver' && content.data.name}
              {content.type === 'defect' && content.data.ticketNumber}
              {content.type === 'work_order' && content.data.woNumber}
              {content.type === 'checksheet' && `${content.data.tripCode} · ${content.data.vehicleNopol}`}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#5B6B85] hover:text-[#1D4ED8] hover:bg-white transition-colors border border-transparent hover:border-[#BFDBFE]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ================= ORDER DETAILS ================= */}
          {content.type === 'order' && (
            <>
              {/* TaskTimeTracker Live Counter & Frozen WIB Time Lock inside Drawer */}
              <TaskTimeTracker
                taskTitle={`Pemesanan SPJ: ${content.data.destination}`}
                taskCode={content.data.orderNumber}
                taskType="ORDER_PEMESANAN"
                actorName={content.data.applicantName}
                actorRole={content.data.department}
                initialStartTimeWib={content.data.initiationWib || `${content.data.createdAt}:00 WIB`}
                completedTimeWib={
                  content.data.status === 'selesai' || content.data.completionWib
                    ? content.data.completionWib || content.data.approval2At || `${content.data.createdAt}:45 WIB`
                    : null
                }
                isFrozenCompleted={
                  content.data.status === 'selesai' || Boolean(content.data.completionWib)
                }
                currentProgressPct={
                  content.data.status === 'selesai'
                    ? 100
                    : content.data.status === 'dalam_perjalanan'
                    ? 80
                    : content.data.status === 'dijadwalkan' || content.data.status === 'siap_penugasan'
                    ? 65
                    : content.data.status === 'menunggu_approval_2'
                    ? 45
                    : 25
                }
                compact
                variant="glass-blue"
              />

              {/* Sub-Tab Selector inside Order Detail Drawer: Rincian Order | Checksheet | Tugas Tambahan */}
              {(() => {
                const relatedUnexpected = unexpectedTasks.filter(
                  (ut) =>
                    !ut.id.startsWith('ut-hist-') &&
                    (ut.parentOrderId === content.data.id ||
                      ut.parentOrderNumber === content.data.orderNumber ||
                      (content.data.assignedVehicleNopol &&
                        ut.vehicleNopol === content.data.assignedVehicleNopol))
                );
                return (
                  <div className="flex items-center gap-1 bg-[#EFF6FF] p-1 rounded-xl border border-[#BFDBFE]">
                    <button
                      type="button"
                      onClick={() => setOrderTab('detail')}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        orderTab === 'detail'
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'text-[#1E3A8A] hover:text-[#1D4ED8]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Rincian Order</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderTab('checksheet')}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        orderTab === 'checksheet'
                          ? 'bg-[#013684] text-white shadow-xs'
                          : 'text-[#5B6B85] hover:text-[#0F1B33]'
                      }`}
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Checksheet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderTab('tugas_tambahan')}
                      className={`flex-1 py-2 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        orderTab === 'tugas_tambahan'
                          ? 'bg-[#013684] text-white shadow-xs'
                          : 'text-[#5B6B85] hover:text-[#0F1B33]'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>Tugas Tambahan</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                          orderTab === 'tugas_tambahan'
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {relatedUnexpected.length}
                      </span>
                    </button>
                  </div>
                );
              })()}

              {orderTab === 'tugas_tambahan' ? (
                (() => {
                  const relatedUnexpected = unexpectedTasks.filter(
                    (ut) =>
                      !ut.id.startsWith('ut-hist-') &&
                      (ut.parentOrderId === content.data.id ||
                        ut.parentOrderNumber === content.data.orderNumber ||
                        (content.data.assignedVehicleNopol &&
                          ut.vehicleNopol === content.data.assignedVehicleNopol))
                  );
                  return (
                    <div className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900 block">
                            Prinsip Order Awal Terlindungi
                          </span>
                          <span className="text-xs font-bold text-[#0F1B33]">
                            Segmen Tugas Tak Terduga pada Trip {content.data.orderNumber}
                          </span>
                        </div>
                        {onOpenUnexpectedModal && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenUnexpectedModal(content.data.id, content.data.assignedVehicleId);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#EE020E] hover:bg-[#D0020C] text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ Tugas Mendadak</span>
                          </button>
                        )}
                      </div>

                      {relatedUnexpected.length === 0 ? (
                        <div className="p-8 rounded-2xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] text-center space-y-2">
                          <Zap className="w-6 h-6 text-[#5B6B85] mx-auto" />
                          <p className="text-xs font-bold text-[#0F1B33]">
                            Belum ada Tugas Tak Terduga pada perjalanan ini
                          </p>
                          <p className="text-[11px] text-[#5B6B85]">
                            Tugas Utama berjalan normal sesuai jadwal dan rute awal.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {relatedUnexpected.map((ut) => (
                            <div
                              key={ut.id}
                              className="p-4 rounded-xl bg-white border border-[#E3E8F0] shadow-2xs space-y-2.5 text-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-mono font-bold text-[#013684]">
                                      {ut.code}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                        ut.impactColor === 'HIJAU'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : ut.impactColor === 'KUNING'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-red-100 text-red-800'
                                      }`}
                                    >
                                      Dampak {ut.impactColor}
                                    </span>
                                    {ut.isEmergencyLane && (
                                      <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold">
                                        Jalur Darurat
                                      </span>
                                    )}
                                    {ut.isLateFollowUp && (
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                        Susulan
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-bold text-[#0F1B33] mt-1">
                                    {ut.taskType}: {ut.itemDescription}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6EEFB] text-[#013684]">
                                  {ut.status}
                                </span>
                              </div>

                              <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E3E8F0] space-y-1 text-[11px]">
                                <div className="flex justify-between">
                                  <span className="text-[#5B6B85]">Pemberi Tugas:</span>
                                  <span className="font-bold text-[#0F1B33]">
                                    {ut.giverName} ({ut.giverTitle})
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#5B6B85]">Saluran &amp; Urgensi:</span>
                                  <span className="font-semibold text-[#0F1B33]">
                                    {ut.channel} · {ut.urgency}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#5B6B85]">Rute Segmen Tambahan:</span>
                                  <span className="font-bold text-[#013684]">
                                    {ut.fromLocation} ➔ {ut.toLocation}
                                  </span>
                                </div>
                                <div className="flex justify-between pt-1 border-t border-[#E3E8F0]">
                                  <span className="text-[#5B6B85]">Hitungan Terpisah:</span>
                                  <span className="font-mono font-bold text-amber-800">
                                    +{ut.extraDistanceKm} km · +{ut.extraDurationMinutes} mnt · Rp{' '}
                                    {ut.estimatedCostRp.toLocaleString('id-ID')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : orderTab === 'checksheet' ? (
                (() => {
                  const matchedPre =
                    checksheets.find(
                      (c) =>
                        c.type === 'Pre-Trip' &&
                        (c.orderId === content.data.id ||
                          c.nopol === content.data.assignedVehicleNopol)
                    ) || checksheets.find((c) => c.type === 'Pre-Trip');
                  const matchedPost =
                    checksheets.find(
                      (c) =>
                        c.type === 'Post-Trip' &&
                        (c.orderId === content.data.id ||
                          c.nopol === content.data.assignedVehicleNopol)
                    ) || checksheets.find((c) => c.type === 'Post-Trip');

                  return (
                    <div className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-[#E6EEFB]/60 border border-[#013684]/20 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#013684] block">
                            Linimasa Pemeriksaan Kendaraan
                          </span>
                          <span className="text-xs font-extrabold text-[#0F1B33]">
                            {content.data.assignedVehicleNopol || 'L 1394 IJ'} ·{' '}
                            {content.data.assignedVehicleModel || 'Toyota Innova 2.0 G'}
                          </span>
                        </div>
                        {onNavigateChecksheet && (
                          <button
                            onClick={() => {
                              onClose();
                              onNavigateChecksheet(matchedPre?.id);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#013684] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <span>Buka Halaman Checksheet</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Timeline Pre-Trip -> Trip -> Post-Trip */}
                      <div className="relative pl-6 border-l-2 border-[#013684]/30 ml-3 space-y-5">
                        {/* Step 1: Pre-Trip Checksheet */}
                        <div className="relative">
                          <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-emerald-600 ring-4 ring-emerald-100" />
                          <div className="p-4 rounded-xl bg-white border border-[#E3E8F0] shadow-2xs space-y-2.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#013684] font-extrabold text-[11px] border border-blue-200">
                                1. Pre-Trip Checksheet (27 Titik)
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  matchedPre?.submissionStatus === 'Lengkap'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {matchedPre?.submissionStatus || 'Lengkap'}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E3E8F0]">
                              <div>
                                <span className="text-[#5B6B85] block">Waktu Pemeriksaan:</span>
                                <strong className="text-[#0F1B33]">{matchedPre?.submittedAt || '2026-10-21 06:55'} WIB</strong>
                              </div>
                              <div>
                                <span className="text-[#5B6B85] block">KM Awal &amp; Energi:</span>
                                <strong className="text-[#0F1B33]">
                                  {(matchedPre?.odometerKm || 68420).toLocaleString('id-ID')} km · {matchedPre?.fuelOrBatteryPercent || 85}%
                                </strong>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                                {matchedPre?.okCount ?? 27} OK
                              </span>
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                                {matchedPre?.attentionCount ?? 0} Perlu Perhatian
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                                {matchedPre?.ngCount ?? 0} NG
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Step 2: Pelaksanaan Perjalanan */}
                        <div className="relative">
                          <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-[#013684] ring-4 ring-blue-100" />
                          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] text-xs space-y-1">
                            <span className="font-bold text-[#013684] block">
                              2. Pelaksanaan Perjalanan Dinas ({content.data.orderNumber})
                            </span>
                            <p className="text-[11px] text-[#5B6B85]">
                              Rute: {content.data.origin} ➔ {content.data.destination} ({content.data.estimatedKm || 38} km)
                            </p>
                          </div>
                        </div>

                        {/* Step 3: Post-Trip Checksheet */}
                        <div className="relative">
                          <span
                            className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full ${
                              content.data.status === 'selesai'
                                ? 'bg-emerald-600 ring-4 ring-emerald-100'
                                : 'bg-amber-500 ring-4 ring-amber-100'
                            }`}
                          />
                          <div className="p-4 rounded-xl bg-white border border-[#E3E8F0] shadow-2xs space-y-2.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-extrabold text-[11px] border border-purple-200">
                                3. Post-Trip Checksheet &amp; Serah Terima Kunci
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  content.data.status === 'selesai'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {content.data.status === 'selesai' ? 'Lengkap' : 'Menunggu Kembali ke Pool'}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E3E8F0]">
                              <div>
                                <span className="text-[#5B6B85] block">KM Akhir &amp; Selisih:</span>
                                <strong className="text-[#0F1B33]">
                                  {content.data.status === 'selesai'
                                    ? `${((matchedPre?.odometerKm || 68420) + (content.data.estimatedKm || 38)).toLocaleString('id-ID')} km (+${content.data.estimatedKm || 38} km)`
                                    : 'Diisi saat kembali'}
                                </strong>
                              </div>
                              <div>
                                <span className="text-[#5B6B85] block">Serah Terima Kunci &amp; Barang:</span>
                                <strong className="text-emerald-700">
                                  {content.data.status === 'selesai'
                                    ? 'Kunci Diterima Pos GA · Nihil Barang Tertinggal'
                                    : 'Menunggu selesai trip'}
                                </strong>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <>
              {/* Status & Quick Stats */}
              <div className="flex items-center justify-between p-3.5 bg-[#F4F6FA] rounded-xl border border-[#E3E8F0]">
                <div>
                  <span className="text-[11px] text-[#5B6B85] block font-medium">Status Pengajuan</span>
                  <div className="mt-1">
                    <StatusBadge status={content.data.status} />
                  </div>
                </div>
                {content.data.isUrgent && (
                  <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[#EE020E] text-white">
                    Prioritas VIP / Mendesak
                  </span>
                )}
              </div>

              {/* Pemohon & Cost Center */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-[#013684] uppercase tracking-wider">
                  Informasi Pemohon &amp; Cost Center
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-[#E3E8F0]">
                    <span className="text-[#5B6B85] block text-[11px]">Nama Pemohon</span>
                    <span className="font-semibold text-[#0F1B33] mt-0.5 block">{content.data.applicantName}</span>
                    <span className="text-[10px] text-[#5B6B85]">NIK: {content.data.applicantNik}</span>
                    {content.data.applicantPhone && (
                      <span className="text-[10px] text-[#013684] block font-medium mt-0.5">
                        Telp: {content.data.applicantPhone}
                      </span>
                    )}
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-[#E3E8F0]">
                    <span className="text-[#5B6B85] block text-[11px]">Departemen &amp; Cost Center</span>
                    <span className="font-semibold text-[#0F1B33] mt-0.5 block">{content.data.department}</span>
                    <span className="text-[11px] font-mono font-bold text-[#013684] block mt-0.5">
                      {content.data.costCenter || 'CC-4100-OPS'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Rute & Stopover */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-[#013684] uppercase tracking-wider">
                  Rute &amp; Jadwal Perjalanan
                </h3>
                <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-3">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#013684] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] text-[#5B6B85]">Titik Keberangkatan</span>
                      <p className="text-xs font-semibold text-[#0F1B33]">{content.data.origin}</p>
                    </div>
                  </div>

                  {content.data.stopover && (
                    <div className="flex items-start gap-3 pl-1 border-l-2 border-dashed border-amber-400 ml-2 my-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5 ml-[-7px]" />
                      <div>
                        <span className="text-[10px] font-semibold text-amber-700">Titik 1 (Perantara / Pickup)</span>
                        <p className="text-xs font-medium text-[#0F1B33]">{content.data.stopover}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#EE020E] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[11px] text-[#5B6B85]">Tujuan Operasional</span>
                      <p className="text-xs font-semibold text-[#0F1B33]">{content.data.destination}</p>
                      <p className="text-[11px] text-[#5B6B85] mt-0.5">{content.data.destinationAddress}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E3E8F0]">
                    <div>
                      <span className="text-[10px] text-[#5B6B85] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#013684]" /> Berangkat
                      </span>
                      <span className="text-xs font-bold text-[#0F1B33]">{content.data.departureTime}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#5B6B85] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#013684]" /> Rencana Kembali
                      </span>
                      <span className="text-xs font-bold text-[#0F1B33]">{content.data.returnTime}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Keperluan, Muatan & Lampiran Surat Tugas */}
              <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-3">
                <div>
                  <span className="text-[11px] font-bold text-[#5B6B85] uppercase">Keperluan Dinas</span>
                  <p className="text-xs text-[#0F1B33] leading-relaxed font-medium mt-0.5">{content.data.purpose}</p>
                </div>

                <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-[#5B6B85] block font-medium">Jenis &amp; Rincian Muatan:</span>
                    <span className="font-bold text-[#013684]">
                      {content.data.cargoDetail || `${content.data.passengerCount} Penumpang`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5B6B85] block font-medium">Jarak &amp; Durasi:</span>
                    <span className="font-semibold text-[#0F1B33]">
                      {content.data.estimatedKm || 35} km ({content.data.estimatedDuration || '1j 15m'})
                    </span>
                  </div>
                </div>

                {/* Lampiran Surat Tugas */}
                <div className="pt-2 border-t border-[#E3E8F0]">
                  <span className="text-[11px] font-bold text-[#5B6B85] uppercase block mb-1.5">
                    Lampiran Surat Tugas / Izin
                  </span>
                  <div className="p-2.5 bg-white rounded-xl border border-[#E3E8F0] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="text-xs font-mono font-medium text-[#0F1B33] truncate">
                        {content.data.attachmentName || 'Surat_Tugas_Resmi_IPG.pdf'}
                      </span>
                    </div>
                    <button
                      onClick={() => onOpenSpjPdf && onOpenSpjPdf(content.data)}
                      className="px-2.5 py-1 text-[11px] font-bold text-[#013684] hover:bg-[#E6EEFB] rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      Lihat / Unduh PDF
                    </button>
                  </div>
                </div>

                {content.data.notes && (
                  <p className="text-[11px] text-[#5B6B85] italic pt-1 border-t border-[#E3E8F0]">
                    Catatan: {content.data.notes}
                  </p>
                )}
              </div>

              {/* ================= REKOMENDASI SISTEM (3 KANDIDAT KENDARAAN & DRIVER) ================= */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#013684] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#EE020E]" />
                    <span>Rekomendasi Sistem (3 Kandidat)</span>
                  </h3>
                  <span className="text-[10px] font-semibold text-[#5B6B85]">Berdasarkan SLA &amp; Rute</span>
                </div>

                <div className="space-y-2.5">
                  {(content.data.systemRecommendations || [
                    {
                      vehicleId: 'veh-1',
                      nopol: 'L 1024 IG',
                      model: 'Innova Zenix 2.0 V',
                      driverId: 'drv-5',
                      driverName: 'Joko Susilo',
                      scorePercent: 96,
                      reason: 'Kapasitas pas, armada standby di pool Plant 1, konsumsi BBM efisien.',
                    },
                    {
                      vehicleId: 'veh-7',
                      nopol: 'L 1492 IG',
                      model: 'Innova Reborn 2.4 D',
                      driverId: 'drv-6',
                      driverName: 'Slamet Riyadi',
                      scorePercent: 88,
                      reason: 'Mesin diesel prima, siap jalan di Karangpilang.',
                    },
                    {
                      vehicleId: 'veh-8',
                      nopol: 'L 1337 IG',
                      model: 'Xpander Ultimate',
                      driverId: 'drv-3',
                      driverName: 'Dwi Kurniawan',
                      scorePercent: 78,
                      reason: 'Standby Head Office Raden Saleh.',
                    },
                  ]).map((cand, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[#F8FAFC] hover:bg-[#F0F5FF] rounded-xl border border-[#E3E8F0] space-y-2 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#013684] text-white flex items-center justify-center text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-xs text-[#0F1B33]">
                            {cand.nopol} ({cand.model})
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {cand.scorePercent}% Match
                        </span>
                      </div>

                      <p className="text-[11px] text-[#5B6B85] leading-relaxed">
                        Driver: <b>{cand.driverName}</b> · {cand.reason}
                      </p>

                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => {
                            if (onQuickAssignCandidate) {
                              onQuickAssignCandidate(content.data.id, cand.vehicleId, cand.driverId);
                            } else if (onAssignOrderModal) {
                              onAssignOrderModal(content.data);
                            }
                          }}
                          className="px-3 py-1 bg-[#013684] hover:bg-[#0A2457] text-white text-[11px] font-bold rounded-lg transition-all shadow-2xs flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-amber-300" />
                          <span>Pilih &amp; Pasangkan</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Riwayat Status dengan Waktu dan Pelaku */}
              <div className="space-y-2 pt-2 border-t border-[#E3E8F0]">
                <h3 className="text-xs font-bold text-[#013684] uppercase tracking-wider">
                  Riwayat Status &amp; Jejak Waktu
                </h3>
                <div className="border-l-2 border-[#E3E8F0] ml-3 pl-4 space-y-3 text-xs">
                  <div>
                    <span className="text-[10px] text-[#5B6B85]">{content.data.createdAt}</span>
                    <p className="font-semibold text-[#0F1B33]">Diajukan oleh {content.data.applicantName}</p>
                    <span className="text-[10px] text-[#5B6B85]">Status awal tercatat di sistem</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-[#5B6B85]">
                      {content.data.approval1At || 'Dalam antrean verifikasi'}
                    </span>
                    <p className={`font-semibold ${content.data.approval1By ? 'text-emerald-700' : 'text-amber-600'}`}>
                      {content.data.approval1By ? `Diverifikasi oleh ${content.data.approval1By}` : 'Menunggu Review Staf GA'}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-[#5B6B85]">
                      {content.data.approval2At || 'Menunggu otorisasi tingkat 2'}
                    </span>
                    <p className={`font-semibold ${content.data.approval2By ? 'text-emerald-700' : 'text-slate-400'}`}>
                      {content.data.approval2By ? `Disetujui akhir oleh ${content.data.approval2By}` : 'Approval Tingkat 2 (Staf GA / Manajerial IRGA Up)'}
                    </p>
                  </div>
                </div>
              </div>
                </>
              )}
            </>
          )}

          {/* ================= VEHICLE DETAILS ================= */}
          {content.type === 'vehicle' && (
            <>
              <div className="rounded-xl overflow-hidden border border-[#E3E8F0] bg-slate-900 h-44 relative">
                <img
                  src={content.data.image}
                  alt={content.data.model}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg text-white font-mono font-bold text-sm">
                  {content.data.nopol}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-[#F4F6FA] rounded-xl border border-[#E3E8F0]">
                <div>
                  <span className="text-[11px] text-[#5B6B85] block">Status Operasional</span>
                  <div className="mt-1">
                    <StatusBadge status={content.data.status} />
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-[#5B6B85] block">Pool Pangkalan</span>
                  <span className="text-xs font-bold text-[#0F1B33]">{content.data.poolLocation}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-[#E3E8F0]">
                  <span className="text-[11px] text-[#5B6B85] flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-[#013684]" /> Odometer
                  </span>
                  <span className="text-sm font-bold text-[#0F1B33] mt-1 block">
                    {content.data.odometerKm.toLocaleString('id-ID')} KM
                  </span>
                </div>
                <div className="p-3 bg-white rounded-xl border border-[#E3E8F0]">
                  <span className="text-[11px] text-[#5B6B85] flex items-center gap-1.5">
                    <Fuel className="w-3.5 h-3.5 text-[#EE020E]" /> Bahan Bakar
                  </span>
                  <span className="text-sm font-bold text-[#0F1B33] mt-1 block">
                    {content.data.fuelPercent}% ({content.data.fuelType})
                  </span>
                </div>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-2 text-xs">
                <h4 className="font-bold text-[#013684] uppercase text-[11px]">Kelengkapan Dokumen &amp; Uji</h4>
                <div className="flex justify-between py-1 border-b border-[#E3E8F0]">
                  <span className="text-[#5B6B85]">Pajak STNK Tahunan:</span>
                  <span className="font-semibold text-[#0F1B33]">{content.data.taxExpiryDate}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E3E8F0]">
                  <span className="text-[#5B6B85]">Uji Berkala (KIR Dishub):</span>
                  <span className="font-semibold text-[#0F1B33]">{content.data.kirExpiryDate}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#5B6B85]">Servis Rutin Berikutnya:</span>
                  <span className="font-semibold text-[#0F1B33]">
                    {content.data.nextServiceKm.toLocaleString('id-ID')} KM
                  </span>
                </div>
              </div>

              {/* Live Track Location (Google Maps Jawa Timur) */}
              <div className="p-3.5 bg-white rounded-xl border border-[#E3E8F0] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-[#013684] uppercase text-[11px] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#EE020E]" />
                    <span>Track Location · Google Maps Jawa Timur</span>
                  </h4>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                    Satelit GPS Aktif
                  </span>
                </div>
                <div className="rounded-xl overflow-hidden border border-[#CBD5E1] h-44 bg-slate-900 relative">
                  <iframe
                    title={`Track Location ${content.data.nopol}`}
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(
                      content.data.poolLocation.includes('Nganjuk')
                        ? 'Nganjuk, Jawa Timur'
                        : content.data.poolLocation.includes('Gresik')
                        ? 'Jalan Mayjend Sungkono Gresik, Jawa Timur'
                        : 'Margomulyo Surabaya, Jawa Timur'
                    )}&t=h&z=13&output=embed&hl=id`}
                    className="w-full h-full border-0"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            </>
          )}

          {/* ================= DRIVER DETAILS ================= */}
          {content.type === 'driver' && (
            <>
              <div className="flex items-center gap-4 p-4 bg-[#F4F6FA] rounded-xl border border-[#E3E8F0]">
                <img
                  src={content.data.avatar}
                  alt={content.data.name}
                  className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-sm"
                />
                <div>
                  <h3 className="font-bold text-base text-[#0F1B33]">{content.data.name}</h3>
                  <p className="text-xs text-[#5B6B85]">NIK: {content.data.nik} · {content.data.basePool}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <StatusBadge status={content.data.status} />
                    <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      ★ {content.data.rating} / 5.0
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-[#E3E8F0]">
                  <span className="text-[11px] text-[#5B6B85]">Lisensi Mengemudi</span>
                  <span className="font-bold text-sm text-[#0F1B33] block mt-0.5">{content.data.licenseType}</span>
                  <span className="text-[10px] text-[#5B6B85]">Berlaku sd {content.data.licenseExpiry}</span>
                </div>
                <div className="p-3 bg-white rounded-xl border border-[#E3E8F0]">
                  <span className="text-[11px] text-[#5B6B85]">Pengalaman &amp; Trip</span>
                  <span className="font-bold text-sm text-[#0F1B33] block mt-0.5">
                    {content.data.totalTrips} Selesai
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">{content.data.experienceYears} Tahun Pengalaman</span>
                </div>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-2 text-xs">
                <h4 className="font-bold text-[#013684] uppercase text-[11px]">Kontak Driver</h4>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#5B6B85]">No. Telepon / WhatsApp</span>
                  <a
                    href={`tel:${content.data.phone}`}
                    className="font-bold text-[#013684] flex items-center gap-1 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {content.data.phone}
                  </a>
                </div>
              </div>
            </>
          )}

          {/* ================= DEFECT TICKET DETAILS ================= */}
          {content.type === 'defect' && (
            <>
              <div className="p-4 bg-[#F4F6FA] rounded-xl border border-[#E3E8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#5B6B85]">Tingkat Urgensi</span>
                  <StatusBadge status={content.data.priority} />
                </div>
                <h3 className="font-bold text-sm text-[#0F1B33]">{content.data.title}</h3>
                <p className="text-xs text-[#5B6B85] leading-relaxed">{content.data.description}</p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#E3E8F0]">
                  <span className="text-[#5B6B85]">Kendaraan:</span>
                  <span className="font-bold text-[#0F1B33]">{content.data.nopol} ({content.data.vehicleModel})</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E3E8F0]">
                  <span className="text-[#5B6B85]">Pelapor:</span>
                  <span className="font-medium text-[#0F1B33]">{content.data.reportedBy}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E3E8F0]">
                  <span className="text-[#5B6B85]">Waktu Dilaporkan:</span>
                  <span className="text-[#0F1B33]">{content.data.reportedAt}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#5B6B85]">Estimasi Biaya:</span>
                  <span className="font-bold text-[#EE020E]">
                    {content.data.estimatedCost ? `Rp ${content.data.estimatedCost.toLocaleString('id-ID')}` : '-'}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* ================= WORK ORDER DETAILS ================= */}
          {content.type === 'work_order' && (
            <>
              <TaskTimeTracker
                taskTitle={`SPK Bengkel: ${content.data.serviceType}`}
                taskCode={content.data.woNumber}
                taskType="ORDER_PEMESANAN"
                actorName={content.data.vendorName}
                actorRole="Mitra Bengkel IRGA"
                initialStartTimeWib={`${content.data.createdAt} 08:10:00 WIB`}
                completedTimeWib={
                  content.data.status === 'selesai' ? `${content.data.createdAt} 15:40:00 WIB` : null
                }
                isFrozenCompleted={content.data.status === 'selesai'}
                currentProgressPct={content.data.status === 'selesai' ? 100 : 60}
                compact
                variant="glass-blue"
              />
              <div className="p-4 bg-[#EFF6FF] rounded-xl border border-[#BFDBFE] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#1E3A8A] font-semibold">Status SPK Bengkel</span>
                  <StatusBadge status={content.data.status} />
                </div>
                <h3 className="font-bold text-sm text-[#0F1B33]">{content.data.serviceType}</h3>
                <p className="text-xs text-[#1D4ED8] font-semibold">{content.data.vendorName}</p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-3">
                <h4 className="text-xs font-bold text-[#1D4ED8] uppercase">Rincian Komponen &amp; Jasa Servis</h4>
                <div className="divide-y divide-[#E3E8F0] text-xs">
                  {content.data.items.map((item, idx) => (
                    <div key={idx} className="py-2 flex justify-between items-center">
                      <span className="text-[#0F1B33]">{item.description}</span>
                      <span className="font-semibold text-[#0F1B33]">Rp {item.cost.toLocaleString('id-ID')}</span>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between items-center font-bold text-sm text-[#1D4ED8]">
                    <span>Total Estimasi Biaya</span>
                    <span>Rp {content.data.estimatedCost.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ================= CHECKSHEET KENDARAAN DETAILS (PRE-TRIP & POST-TRIP) ================= */}
          {content.type === 'checksheet' && (() => {
            const chk = content.data;
            const chkItems = chk.preTripItems || chk.items || [];
            const isEvUnit = Boolean(
              chk.isEV ||
                chk.isEv ||
                chk.vehicleName.toLowerCase().includes('ev') ||
                chk.vehicleName.toLowerCase().includes('jaecoo')
            );
            const ticketNum = chk.defectTicketNumber || chk.autoDefectTicketNumber;
            const critReason = chk.criticalNgSummary || chk.criticalNgReason;

            const PRE_TRIP_GROUPS: ChecksheetCategoryGroup[] = [
              'Mesin dan cairan',
              'Ban dan roda',
              'Kelistrikan',
              'Keselamatan',
              'Kebersihan dan bodi',
              'Dokumen',
            ];

            const estKm =
              chk.postTripDetail?.estimatedKm ||
              chk.postTripSummary?.estimatedDistanceKm ||
              chk.estimatedKm ||
              0;
            const actKm = chk.postTripDetail
              ? chk.postTripDetail.endKm - chk.postTripDetail.startKm
              : chk.postTripSummary?.actualDistanceKm ||
                (chk.endKm !== undefined ? chk.endKm - chk.startKm : 0);
            const diffPercent = estKm > 0 ? Math.round(((actKm - estKm) / estKm) * 100) : 0;
            const isOver20Percent = Math.abs(diffPercent) > 20;

            const parkingLoc =
              chk.postTripDetail?.parkingLocation ||
              chk.postTripSummary?.parkingLocation ||
              'Headquarter Surabaya — Pool Utama';
            const cleanText =
              chk.postTripDetail?.cleanlinessNote ||
              chk.postTripDetail?.cleanlinessStatus ||
              chk.postTripSummary?.cleanlinessStatus ||
              'OK';
            const newFindText =
              chk.postTripDetail?.newFindingsNote ||
              chk.postTripSummary?.newFindings ||
              'Tidak ada temuan baru';
            const equipText =
              chk.postTripDetail?.completenessNote ||
              chk.postTripSummary?.equipmentCompleteness ||
              'Lengkap';
            const leftBehindText =
              chk.postTripDetail?.leftBehindItems ||
              chk.postTripSummary?.leftBehindItems ||
              'Tidak ada';
            const keyConfirmed =
              chk.postTripDetail?.keyHandoverConfirmed ??
              chk.postTripSummary?.keyHandoverConfirmed ??
              true;

            return (
              <div className="space-y-4">
                <TaskTimeTracker
                  taskTitle={`Inspeksi Checksheet ${chk.type}: ${chk.vehicleNopol}`}
                  taskCode={chk.tripCode}
                  taskType="CHECKSHEET_INSPEKSI"
                  actorName={chk.driverName}
                  actorRole="Driver Operasional"
                  initialStartTimeWib={`${chk.submittedAt}:00 WIB`}
                  completedTimeWib={
                    chk.status === 'Lengkap' ? `${chk.submittedAt}:48 WIB` : null
                  }
                  isFrozenCompleted={chk.status === 'Lengkap'}
                  currentProgressPct={chk.status === 'Lengkap' ? 100 : 55}
                  compact
                  variant="glass-blue"
                />
                {/* Aturan Item Kritis: jika rem, ban, atau lampu rem berstatus NG */}
                {chk.hasCriticalNg && (
                  <div className="p-4 rounded-2xl bg-red-50 border-2 border-[#EE020E] space-y-2 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EE020E] text-white text-[11px] font-extrabold uppercase tracking-wider">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Kendaraan diblokir
                      </span>
                      {ticketNum && (
                        <span className="text-[10px] font-mono font-bold text-[#EE020E] bg-white px-2 py-0.5 rounded border border-red-200">
                          Auto Defect: {ticketNum}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-extrabold text-[#EE020E]">
                      Tombol Mulai Trip driver nonaktif sampai ditangani
                    </p>
                    {critReason && (
                      <p className="text-[11px] text-red-900 bg-white/80 p-2 rounded-lg border border-red-200 font-medium">
                        Penyebab Kritis (Rem / Ban / Lampu Rem): <b>{critReason}</b>
                      </p>
                    )}
                  </div>
                )}

                {/* Vehicle & Driver Summary Header */}
                <div className="p-4 bg-[#F8FAFC] rounded-xl border border-[#E3E8F0] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-extrabold text-[#0F1B33] block">
                        {chk.vehicleName} ({chk.vehicleNopol})
                      </span>
                      <span className="text-[11px] text-[#5B6B85] font-medium">
                        {chk.vehicleGroup} • Driver: <b className="text-[#0F1B33]">{chk.driverName}</b>
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        chk.status === 'Lengkap'
                          ? 'bg-emerald-100 text-emerald-800'
                          : chk.status === 'Terlambat'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-[#EE020E]'
                      }`}
                    >
                      {chk.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E3E8F0] text-xs">
                    <div className="p-2 bg-white rounded-lg border border-[#E3E8F0]">
                      <span className="text-[10px] text-[#5B6B85] block">Waktu Isi</span>
                      <span className="font-bold text-[#0F1B33]">{chk.submitTime}</span>
                      <span className="text-[10px] text-[#5B6B85] block">{chk.date}</span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E3E8F0]">
                      <span className="text-[10px] text-[#5B6B85] block">
                        {chk.type === 'Pre-Trip' ? 'KM Awal' : 'KM Akhir'}
                      </span>
                      <span className="font-mono font-extrabold text-[#013684]">
                        {(chk.kmValue || chk.endKm || chk.startKm) > 0
                          ? `${(chk.kmValue || chk.endKm || chk.startKm).toLocaleString('id-ID')} km`
                          : 'Belum diisi'}
                      </span>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-[#E3E8F0]">
                      <span className="text-[10px] text-[#5B6B85] block">
                        {isEvUnit ? 'Level Baterai (EV)' : 'Level BBM'}
                      </span>
                      <span className="font-extrabold text-[#0F1B33] flex items-center gap-1">
                        {isEvUnit ? (
                          <>
                            <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{chk.batteryPercent ?? chk.fuelPercent}%</span>
                          </>
                        ) : (
                          <>
                            <Fuel className="w-3.5 h-3.5 text-[#013684]" />
                            <span>{chk.fuelPercent}%</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Summary Counts OK / Perlu perhatian / NG */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-800">OK</span>
                      <span className="font-extrabold text-emerald-700">{chk.okCount}</span>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-800">Perhatian</span>
                      <span className="font-extrabold text-amber-700">{chk.attentionCount}</span>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#EE020E]">NG</span>
                      <span className="font-extrabold text-[#EE020E]">{chk.ngCount}</span>
                    </div>
                  </div>
                </div>

                {/* Foto Odometer & KM Awal / Akhir */}
                <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold text-[#013684] uppercase tracking-wider flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5" />
                      <span>
                        Foto Odometer &amp; {chk.type === 'Pre-Trip' ? 'KM Awal' : 'KM Akhir'}
                      </span>
                    </h4>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold text-[#0F1B33] bg-[#F4F6FA] px-2.5 py-1 rounded-md border border-[#E3E8F0]">
                        {(chk.kmValue || chk.endKm || chk.startKm) > 0
                          ? `${(chk.kmValue || chk.endKm || chk.startKm).toLocaleString('id-ID')} KM`
                          : 'Belum Diunggah'}
                      </span>
                      {onUpdateChecksheet && (
                        <label className="px-2.5 py-1 rounded-md bg-[#013684] hover:bg-[#0A2457] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
                          <Upload className="w-3 h-3" />
                          <span>{chk.odometerPhotoUrl ? 'Ganti Foto' : 'Upload Odo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  onUpdateChecksheet({
                                    ...chk,
                                    odometerPhotoUrl: reader.result,
                                    ...(chk.postTripDetail
                                      ? {
                                          postTripDetail: {
                                            ...chk.postTripDetail,
                                            odometerPhotoUrl: reader.result,
                                          },
                                        }
                                      : {}),
                                  });
                                }
                              };
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                  {chk.odometerPhotoUrl ? (
                    <div className="relative rounded-xl overflow-hidden border border-[#E3E8F0] h-36 bg-slate-900">
                      <img
                        src={chk.odometerPhotoUrl}
                        alt={`Odometer ${chk.vehicleNopol}`}
                        className="w-full h-full object-cover opacity-90"
                      />
                      <div className="absolute bottom-2 left-2 right-2 bg-black/70 backdrop-blur-xs text-white px-3 py-1.5 rounded-lg flex items-center justify-between text-[11px]">
                        <span className="font-mono font-bold">
                          ODO: {(chk.kmValue || chk.endKm || chk.startKm).toLocaleString('id-ID')} km
                        </span>
                        <span className="text-emerald-300 font-semibold">Terverifikasi GPS &amp; Waktu</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-[#5B6B85]">
                      Driver belum mengunggah foto bukti odometer ({chk.status}).
                    </div>
                  )}
                </div>

                {/* Bagian Upload Foto / Gambar Dokumentasi Checksheet di Drawer */}
                <div className="p-4 bg-[#F0F6FF]/80 rounded-xl border border-[#BFDBFE] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-[#013684] uppercase tracking-wider flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Foto &amp; Dokumentasi Checksheet</span>
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#BFDBFE] text-[#013684] text-[10px] font-extrabold">
                      {chk.photoAttachments?.length || 0} Foto
                    </span>
                  </div>

                  {onUpdateChecksheet && (
                    <div className="space-y-2 bg-white p-3 rounded-xl border border-[#E3E8F0]">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <select
                          value={drawerPhotoCategory}
                          onChange={(e) =>
                            setDrawerPhotoCategory(e.target.value as ChecksheetPhotoAttachment['category'])
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-[#F8FAFC] text-[#0F1B33] font-semibold text-[11px]"
                        >
                          <option value="Fisik & Bodi Kendaraan">Fisik &amp; Bodi Kendaraan</option>
                          <option value="Temuan Item NG / Perhatian">Temuan Item NG / Perhatian</option>
                          <option value="Kabin & Kelengkapan">Kabin &amp; Kelengkapan</option>
                          <option value="Odometer & BBM">Odometer &amp; BBM</option>
                        </select>
                        <input
                          type="text"
                          value={drawerPhotoCaption}
                          onChange={(e) => setDrawerPhotoCaption(e.target.value)}
                          placeholder="Judul / keterangan foto..."
                          className="px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-[#F8FAFC] text-[#0F1B33] text-[11px]"
                        />
                      </div>

                      <label className="w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-[#93C5FD] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#013684] text-[#013684] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
                        <Camera className="w-4 h-4" />
                        <span>Pilih / Upload Foto Gambar Checksheet</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => {
                            const files = e.target.files;
                            if (!files || files.length === 0) return;
                            const fileArray = Array.from(files);
                            const newPhotos: ChecksheetPhotoAttachment[] = [];
                            let processed = 0;
                            fileArray.forEach((f, idx) => {
                              const reader = new FileReader();
                              reader.onload = () => {
                                processed += 1;
                                if (typeof reader.result === 'string') {
                                  newPhotos.push({
                                    id: `drw-photo-${Date.now()}-${idx}`,
                                    url: reader.result,
                                    category: drawerPhotoCategory,
                                    caption: drawerPhotoCaption.trim() || f.name.replace(/\.[^/.]+$/, ''),
                                    uploadedAt: `${chk.date} ${chk.submitTime !== '-' ? chk.submitTime : '09:15'}`,
                                  });
                                }
                                if (processed === fileArray.length && newPhotos.length > 0) {
                                  onUpdateChecksheet({
                                    ...chk,
                                    photoAttachments: [...(chk.photoAttachments || []), ...newPhotos],
                                  });
                                  setDrawerPhotoCaption('');
                                }
                              };
                              reader.readAsDataURL(f);
                            });
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  )}

                  {(chk.photoAttachments && chk.photoAttachments.length > 0) ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {chk.photoAttachments.map((att) => (
                        <div
                          key={att.id}
                          className="rounded-xl overflow-hidden border border-[#E3E8F0] bg-white shadow-2xs flex flex-col"
                        >
                          <div className="h-24 bg-slate-900 relative">
                            <img
                              src={att.url}
                              alt={att.caption}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                              {att.category}
                            </span>
                            {onUpdateChecksheet && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateChecksheet({
                                    ...chk,
                                    photoAttachments: (chk.photoAttachments || []).filter(
                                      (p) => p.id !== att.id
                                    ),
                                  })
                                }
                                className="absolute top-1.5 right-1.5 p-1 rounded bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                title="Hapus Foto"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <div className="p-2 text-[10px]">
                            <p className="font-bold text-[#0F1B33] truncate">{att.caption}</p>
                            <p className="text-[9px] text-[#5B6B85]">{att.uploadedAt} WIB</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#5B6B85] text-center py-1">
                      Belum ada foto dokumentasi tambahan yang diunggah pada checksheet ini.
                    </p>
                  )}
                </div>

                {/* PRE-TRIP GROUPED ITEMS */}
                {chk.type === 'Pre-Trip' && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-extrabold text-[#0F1B33] uppercase tracking-wider">
                      Rincian Parameter Pre-Trip (6 Kelompok Standar)
                    </h4>
                    {chkItems.length === 0 ? (
                      <div className="p-5 bg-red-50/60 rounded-xl border border-red-200 text-center space-y-1">
                        <p className="text-xs font-bold text-[#EE020E]">
                          Checksheet Pre-Trip Belum Diisi oleh Driver
                        </p>
                        <p className="text-[11px] text-[#5B6B85]">
                          Driver ({chk.driverName}) melewati batas waktu pengisian pagi (07:30 WIB).
                        </p>
                      </div>
                    ) : (
                      PRE_TRIP_GROUPS.map((groupName) => {
                        const groupItems = chkItems.filter((i) => i.group === groupName);
                        if (groupItems.length === 0) return null;
                        return (
                          <div
                            key={groupName}
                            className="bg-white rounded-xl border border-[#E3E8F0] overflow-hidden"
                          >
                            <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-[#E3E8F0] flex items-center justify-between">
                              <span className="text-xs font-extrabold text-[#013684]">{groupName}</span>
                              <span className="text-[10px] font-bold text-[#5B6B85]">
                                {groupItems.length} Parameter
                              </span>
                            </div>
                            <div className="divide-y divide-[#E3E8F0]">
                              {groupItems.map((item) => {
                                const itemTitle = item.name || item.label || 'Parameter';
                                const itemNote = item.note || item.notes;
                                return (
                                  <div key={item.id} className="p-3 space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                      <div>
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-xs font-bold text-[#0F1B33]">
                                            {itemTitle}
                                          </span>
                                          {item.isCritical && (
                                            <span className="px-1.5 py-0.5 rounded bg-red-50 text-[#EE020E] border border-red-200 text-[9px] font-extrabold uppercase">
                                              Kritis
                                            </span>
                                          )}
                                        </div>
                                        {itemNote && (
                                          <p className="text-[11px] text-[#5B6B85] mt-0.5">{itemNote}</p>
                                        )}
                                      </div>
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                                          item.status === 'OK'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : item.status === 'Perlu perhatian'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-[#EE020E] text-white'
                                        }`}
                                      >
                                        {item.status}
                                      </span>
                                    </div>

                                    {/* Foto temuan untuk item Perlu perhatian atau NG */}
                                    {(item.status === 'Perlu perhatian' || item.status === 'NG') &&
                                      item.photoUrl && (
                                        <div className="mt-2 rounded-lg overflow-hidden border border-[#E3E8F0] bg-[#F8FAFC]">
                                          <img
                                            src={item.photoUrl}
                                            alt={`Temuan ${itemTitle}`}
                                            className="w-full h-32 object-cover"
                                          />
                                          <div className="px-2.5 py-1.5 bg-slate-900/90 text-white text-[10px] flex items-center justify-between">
                                            <span>Bukti Foto Temuan: {itemTitle}</span>
                                            <span className="font-bold text-amber-300">{item.status}</span>
                                          </div>
                                        </div>
                                      )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* POST-TRIP VERSI RINGKAS */}
                {chk.type === 'Post-Trip' && (chk.postTripDetail || chk.postTripSummary) && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-extrabold text-[#0F1B33] uppercase tracking-wider">
                      Evaluasi Ringkas Post-Trip &amp; Selisih Jarak Tempuh
                    </h4>

                    {/* Perhitungan Otomatis Jarak Aktual vs Estimasi */}
                    <div
                      className={`p-3.5 rounded-xl border space-y-2 ${
                        isOver20Percent
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-emerald-50/70 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0F1B33]">
                          Jarak Aktual vs Estimasi Rute
                        </span>
                        {isOver20Percent ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#EE020E] text-white text-[10px] font-extrabold">
                            ⚠️ Selisih &gt; 20% ({diffPercent > 0 ? `+${diffPercent}%` : `${diffPercent}%`})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                            Normal ({diffPercent > 0 ? `+${diffPercent}%` : `${diffPercent}%`})
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="p-2 bg-white rounded-lg border border-black/5">
                          <span className="text-[10px] text-[#5B6B85] block">Estimasi SPJ</span>
                          <span className="font-mono font-bold text-[#0F1B33]">{estKm} km</span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-black/5">
                          <span className="text-[10px] text-[#5B6B85] block">Aktual Odometer</span>
                          <span className="font-mono font-extrabold text-[#013684]">{actKm} km</span>
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-black/5">
                          <span className="text-[10px] text-[#5B6B85] block">Deviasi</span>
                          <span
                            className={`font-mono font-extrabold ${
                              isOver20Percent ? 'text-[#EE020E]' : 'text-emerald-700'
                            }`}
                          >
                            {actKm - estKm > 0 ? `+${actKm - estKm}` : actKm - estKm} km
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Ringkasan Parameter Post-Trip */}
                    <div className="p-4 bg-white rounded-xl border border-[#E3E8F0] space-y-2.5 text-xs">
                      <div className="flex justify-between py-1.5 border-b border-[#E3E8F0]">
                        <span className="text-[#5B6B85]">Lokasi Parkir Akhir</span>
                        <span className="font-bold text-[#0F1B33] text-right">
                          {parkingLoc}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-[#E3E8F0]">
                        <span className="text-[#5B6B85]">Kebersihan Kabin &amp; Eksterior</span>
                        <span className="font-bold text-[#0F1B33] text-right max-w-[240px]">
                          {cleanText}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-[#E3E8F0]">
                        <span className="text-[#5B6B85]">Temuan Kerusakan / Bodi Baru</span>
                        <span className="font-bold text-[#0F1B33] text-right max-w-[240px]">
                          {newFindText}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-[#E3E8F0]">
                        <span className="text-[#5B6B85]">Kelengkapan Inventaris &amp; Dokumen</span>
                        <span className="font-bold text-[#0F1B33] text-right max-w-[240px]">
                          {equipText}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-[#E3E8F0]">
                        <span className="text-[#5B6B85]">Barang Tertinggal Penumpang</span>
                        <span
                          className={`font-extrabold text-right max-w-[240px] ${
                            leftBehindText.toLowerCase().includes('tidak ada')
                              ? 'text-emerald-700'
                              : 'text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200'
                          }`}
                        >
                          {leftBehindText}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-[#5B6B85] flex items-center gap-1">
                          <KeyRound className="w-3.5 h-3.5 text-[#013684]" />
                          <span>Konfirmasi Serah Terima Kunci</span>
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            keyConfirmed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-[#EE020E]'
                          }`}
                        >
                          {keyConfirmed
                            ? 'Sudah Diserahkan ke Pos GA'
                            : 'Belum Diserahkan'}
                        </span>
                      </div>
                    </div>

                    {/* Foto Temuan Post-Trip jika ada */}
                    {chkItems
                      .filter((i) => i.photoUrl)
                      .map((item) => {
                        const itemTitle = item.name || item.label || 'Temuan';
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl overflow-hidden border border-[#E3E8F0] bg-[#F8FAFC]"
                          >
                            <img
                              src={item.photoUrl}
                              alt={itemTitle}
                              className="w-full h-36 object-cover"
                            />
                            <div className="p-2.5 bg-slate-900 text-white text-[11px] flex items-center justify-between">
                              <span>Dokumentasi Post-Trip: {itemTitle}</span>
                              <span className="text-amber-300 font-bold">{item.status}</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Drawer Actions Footer */}
        <div className="p-4 bg-white border-t border-[#E3E8F0] space-y-2">
          {/* Checksheet Actions (Aktif untuk Manajerial IRGA Up, Admin GA, dan Staf GA) */}
          {content.type === 'checksheet' && canManageChecksheet && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    onCreateDefectFromChecksheet && onCreateDefectFromChecksheet(content.data)
                  }
                  className="py-2.5 px-3 bg-[#EE020E] hover:bg-[#c5020c] text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Buat Defect Ticket</span>
                </button>
                <button
                  onClick={() =>
                    onReplaceVehicleFromChecksheet && onReplaceVehicleFromChecksheet(content.data)
                  }
                  className="py-2.5 px-3 bg-[#013684] hover:bg-[#0A2457] text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Pasangkan Kendaraan Pengganti</span>
                </button>
              </div>
            </div>
          )}

          {/* Order Actions */}
          {content.type === 'order' && (
            <div className="space-y-2">
              {/* Approval Tier 1 */}
              {canApprove1 && content.data.status === 'menunggu_approval_1' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => onApproveOrder1 && onApproveOrder1(content.data.id)}
                    className="flex-1 py-2.5 bg-[#013684] hover:bg-[#0A2457] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Setujui (Approval Tkt 1)
                  </button>
                  <button
                    onClick={() => {
                      const reason = prompt('Masukkan alasan penolakan order:');
                      if (reason && onRejectOrder) onRejectOrder(content.data.id, reason);
                    }}
                    className="px-4 py-2.5 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Tolak
                  </button>
                </div>
              )}

              {/* Approval Tier 2 (Hanya ditampilkan untuk Staf GA & Manajerial IRGA Up) */}
              {canApprove2 && content.data.status === 'menunggu_approval_2' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => onApproveOrder2 && onApproveOrder2(content.data.id)}
                    className="flex-1 py-2.5 bg-[#EE020E] hover:bg-[#D0020C] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-white" />
                    Persetujuan Akhir (Approval Tkt 2)
                  </button>
                  <button
                    onClick={() => {
                      const reason = prompt('Masukkan alasan penolakan:');
                      if (reason && onRejectOrder) onRejectOrder(content.data.id, reason);
                    }}
                    className="px-4 py-2.5 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Tolak
                  </button>
                </div>
              )}

              {/* Siap Penugasan -> Assign vehicle/driver */}
              {canApprove1 && content.data.status === 'siap_penugasan' && (
                <button
                  onClick={() => onAssignOrderModal && onAssignOrderModal(content.data)}
                  className="w-full py-2.5 bg-[#013684] hover:bg-[#0A2457] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  Pasangkan Kendaraan &amp; Driver
                </button>
              )}

              {/* Dalam Perjalanan -> Selesaikan */}
              {content.data.status === 'dalam_perjalanan' && (
                <button
                  onClick={() => onCompleteOrder && onCompleteOrder(content.data.id)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4 text-white" />
                  Konfirmasi Perjalanan Selesai &amp; Parkir di Pool
                </button>
              )}

              {/* Lihat & Unduh SPJ (PDF) button */}
              <button
                onClick={() => {
                  if (onOpenSpjPdf) {
                    onOpenSpjPdf(content.data);
                  } else {
                    window.print();
                  }
                }}
                className="w-full py-2.5 bg-gradient-to-r from-[#013684] to-[#0A2457] hover:opacity-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Lihat &amp; Unduh Surat Perintah Jalan (PDF)</span>
              </button>
            </div>
          )}

          {/* Work Order Actions (Hanya ditampilkan untuk Staf GA & Manajerial IRGA Up) */}
          {content.type === 'work_order' &&
            (content.data.status === 'menunggu_approval_irga' || content.data.status === 'dibuat') &&
            canApproveWo && (
              <div>
                <button
                  onClick={() => onApproveWorkOrder && onApproveWorkOrder(content.data.id)}
                  className="w-full py-2.5 bg-[#013684] hover:bg-[#0A2457] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Setujui Anggaran &amp; Terbitkan SPK Bengkel
                </button>
              </div>
            )}

          <button
            onClick={onClose}
            className="w-full py-2 text-xs font-medium text-[#5B6B85] hover:text-[#0F1B33] text-center"
          >
            Tutup Panel
          </button>
        </div>
      </div>
    </div>
  );
};
