import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  History,
  Lock,
  ShieldCheck,
  UserCheck,
  XCircle,
  ArrowRight,
  Wallet,
  Send,
  AlertTriangle,
  RotateCcw,
  Layers,
  Building2,
  Calendar,
  Paperclip,
  Search,
} from 'lucide-react';
import {
  JenjangStepConfig,
  PLANT_UNITS,
  PettyCashApprovalRow,
  PettyCashAuditLog,
  PettyCashTransaction,
  ROLE_LABELS_PETTY_CASH,
  formatRpPettyCash,
} from './types';
import { PETTY_CASH_THEME } from './themeConfig';

export interface TransactionAuditHistoryModalProps {
  transaction: PettyCashTransaction;
  approvals: PettyCashApprovalRow[];
  auditLogs: PettyCashAuditLog[];
  allTransactions: PettyCashTransaction[];
  jenjangConfig: JenjangStepConfig[];
  onClose: () => void;
  onOpenDetailModal?: (txId: string) => void;
}

export type TimelineStageCategory =
  | 'CREATION'
  | 'SUBMISSION'
  | 'EXAMINATION'
  | 'AUTHORIZATION'
  | 'REJECTION'
  | 'REVISION'
  | 'DISBURSEMENT'
  | 'POST_DISBURSEMENT';

export interface ExpandedTimelineItem {
  id: string;
  stepOrder: number;
  category: TimelineStageCategory;
  stageBadge: string;
  title: string;
  timestamp: string;
  isFrozenTimestamp: boolean;
  actorName: string;
  actorRole: string;
  actorLocation: string;
  statusFrom: string;
  statusTo: string;
  description: string;
  notes?: string;
  state: 'COMPLETED' | 'CURRENT' | 'REJECTED' | 'UPCOMING' | 'INFO';
  financialEffect?: {
    label: string;
    amountFormatted: string;
    type: 'DEBIT' | 'CREDIT' | 'NONE';
  };
  auditLogRefId?: string;
}

export const TransactionAuditHistoryModal: React.FC<TransactionAuditHistoryModalProps> = ({
  transaction,
  approvals,
  auditLogs,
  allTransactions,
  jenjangConfig,
  onClose,
  onOpenDetailModal,
}) => {
  const [viewMode, setViewMode] = useState<'ALL' | 'AUDIT_TABLE' | 'MILESTONES' | 'RAW_LOGS'>('ALL');
  const [auditSearch, setAuditSearch] = useState<string>('');
  const [stageFilter, setStageFilter] = useState<'ALL' | TimelineStageCategory>('ALL');

  const plantInfo = useMemo(
    () => PLANT_UNITS.find((p) => p.id === transaction.unit),
    [transaction.unit]
  );

  // Filter approvals for this transaction sorted by urutan
  const txApprovals = useMemo(
    () =>
      approvals
        .filter((a) => a.transaksi_id === transaction.id)
        .sort((a, b) => a.urutan - b.urutan),
    [approvals, transaction.id]
  );

  // Find related transactions (e.g., reversal or kasbon settlement)
  const relatedTransactions = useMemo(() => {
    return allTransactions.filter(
      (t) =>
        t.id !== transaction.id &&
        (t.ref_reversal_of_id === transaction.id ||
          t.id === transaction.ref_reversal_of_id ||
          t.ref_kasbon_id === transaction.id ||
          t.id === transaction.ref_kasbon_id)
    );
  }, [allTransactions, transaction]);

  // Filter immutable system audit logs related to this transaction
  const txAuditLogs = useMemo(() => {
    const relatedBuktiSet = new Set<string>([transaction.no_bukti]);
    relatedTransactions.forEach((rt) => relatedBuktiSet.add(rt.no_bukti));

    return auditLogs
      .filter((log) => {
        const matchesUnitOrHq =
          log.unit === transaction.unit || log.unit === 'HQ' || log.unit === 'SISTEM';
        if (!matchesUnitOrHq) return false;
        if (log.no_bukti === transaction.no_bukti) return true;
        if (
          relatedBuktiSet.has(log.no_bukti) &&
          log.keterangan.toLowerCase().includes(transaction.no_bukti.toLowerCase())
        ) {
          return true;
        }
        return false;
      })
      .slice()
      .reverse(); // chronological order (oldest -> newest)
  }, [auditLogs, transaction, relatedTransactions]);

  // Build comprehensive lifecycle timeline from Creation to Final Disbursement
  const lifecycleTimeline = useMemo<ExpandedTimelineItem[]>(() => {
    const items: ExpandedTimelineItem[] = [];
    let orderCounter = 1;

    const creationLog = txAuditLogs.find(
      (l) =>
        l.aksi.toLowerCase().includes('buat') ||
        l.aksi.toLowerCase().includes('catat kas masuk') ||
        l.status_asal === '-'
    );

    // 1. CREATION MILESTONE
    if (transaction.jenis === 'KM') {
      items.push({
        id: `tl-create-${transaction.id}`,
        stepOrder: orderCounter++,
        category: 'CREATION',
        stageBadge: 'TAHAP 1 · PEMBUATAN & PENCATATAN KAS MASUK',
        title:
          transaction.km_sub_type === 'PELUNASAN_KASBON'
            ? `Pencatatan Pelunasan Kasbon (${transaction.no_bukti})`
            : transaction.km_sub_type === 'PEMBALIK'
            ? `Pencatatan Transaksi Pembalik (${transaction.no_bukti})`
            : `Pembuatan & Pencatatan Kas Masuk (${transaction.no_bukti})`,
        timestamp: transaction.waktu_dibuat || transaction.tanggal_transaksi,
        isFrozenTimestamp: true,
        actorName: transaction.dibuat_oleh_nama,
        actorRole: ROLE_LABELS_PETTY_CASH[transaction.dibuat_oleh_peran] || transaction.dibuat_oleh_peran,
        actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
        statusFrom: '-',
        statusTo: 'Dicatat',
        description: `Transaksi Kas Masuk (KM) sebesar ${formatRpPettyCash(
          transaction.nominal
        )} untuk "${transaction.keterangan}" dicatat langsung ke Buku Kas ${
          plantInfo?.name || transaction.unit
        } tanpa melalui jenjang persetujuan HQ.`,
        notes: creationLog?.keterangan,
        state: 'COMPLETED',
        financialEffect: {
          label: 'Debit Menambah Saldo Kas Harian',
          amountFormatted: `+ ${formatRpPettyCash(transaction.nominal)}`,
          type: 'DEBIT',
        },
        auditLogRefId: creationLog?.id,
      });

      return items;
    }

    // For KK & KB:
    // Step 1: Creation (Draft / Initial Entry)
    items.push({
      id: `tl-create-${transaction.id}`,
      stepOrder: orderCounter++,
      category: 'CREATION',
      stageBadge: 'TAHAP AWAL · PEMBUATAN TRANSAKSI',
      title: `Pembuatan Bukti ${transaction.jenis} (${transaction.no_bukti})`,
      timestamp: transaction.waktu_dibuat || transaction.tanggal_transaksi,
      isFrozenTimestamp: true,
      actorName: transaction.dibuat_oleh_nama,
      actorRole: ROLE_LABELS_PETTY_CASH[transaction.dibuat_oleh_peran] || transaction.dibuat_oleh_peran,
      actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
      statusFrom: '-',
      statusTo: transaction.status === 'Draft' ? 'Draft' : 'Draft / Siap Diajukan',
      description: `Transaksi ${
        transaction.jenis === 'KK' ? 'Kas Keluar (KK)' : 'Kasbon Sementara (KB)'
      } dibuat dengan keterangan "${transaction.keterangan}" senilai ${formatRpPettyCash(
        transaction.nominal
      )}${
        transaction.lampiran_nama ? ` beserta lampiran bukti (${transaction.lampiran_nama})` : ''
      }.`,
      notes:
        transaction.jenis === 'KB'
          ? `Peminjam: ${transaction.peminjam || '-'} · Rincian Uang: ${formatRpPettyCash(
              transaction.rincian_uang || 0
            )} + Bon: ${formatRpPettyCash(transaction.rincian_bon || 0)}`
          : undefined,
      state: 'COMPLETED',
      financialEffect: {
        label: 'Belum Mengubah Saldo Kas',
        amountFormatted: 'Rp 0 (Menunggu Pencairan)',
        type: 'NONE',
      },
      auditLogRefId: creationLog?.id,
    });

    // Step 2: Submission by Admin GA (TTD ① Diajukan)
    const submitLog = txAuditLogs.find(
      (l) =>
        l.aksi.toLowerCase().includes('ajukan') ||
        l.keterangan.toLowerCase().includes('ttd ①')
    );
    const isSubmitted = Boolean(transaction.tanggal_pengajuan_admin) || transaction.status !== 'Draft';
    const firstStepLabel = jenjangConfig[0]?.jabatanLabel || 'AM';

    items.push({
      id: `tl-submit-${transaction.id}`,
      stepOrder: orderCounter++,
      category: 'SUBMISSION',
      stageBadge: 'TAHAP ① · DIAJUKAN (ADMIN GA PLANT)',
      title: 'Pengajuan Persetujuan Berjenjang (TTD ①)',
      timestamp:
        submitLog?.waktu ||
        (transaction.tanggal_pengajuan_admin
          ? `${transaction.tanggal_pengajuan_admin} (Tercatat)`
          : 'Menunggu Pengajuan Admin GA'),
      isFrozenTimestamp: isSubmitted,
      actorName: isSubmitted
        ? submitLog?.pelaku_nama || transaction.dibuat_oleh_nama
        : 'Admin GA Plant',
      actorRole: 'Admin GA (Plant)',
      actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
      statusFrom: 'Draft',
      statusTo: `Menunggu ${firstStepLabel}`,
      description: isSubmitted
        ? `Admin GA Plant telah memverifikasi kelengkapan dokumen dan mengajukan transaksi ke Headquarter (Tahap ① Diajukan).`
        : `Transaksi masih berstatus Draft. Menunggu Admin GA Plant mengajukan persetujuan (TTD ①) untuk memulai antrean berjenjang di Headquarter.`,
      notes: submitLog?.keterangan,
      state: isSubmitted ? 'COMPLETED' : 'CURRENT',
      financialEffect: {
        label: 'Belum Mengubah Saldo Kas',
        amountFormatted: 'Rp 0',
        type: 'NONE',
      },
      auditLogRefId: submitLog?.id,
    });

    // Check if there were any revision logs in audit history
    const revisionLogs = txAuditLogs.filter((l) => l.aksi.toLowerCase().includes('revisi'));
    revisionLogs.forEach((revLog, idx) => {
      items.push({
        id: `tl-rev-${revLog.id}-${idx}`,
        stepOrder: orderCounter++,
        category: 'REVISION',
        stageBadge: 'REVISI & PENGAJUAN ULANG (RESET JENJANG)',
        title: `Revisi Transaksi Ditolak & Pengajuan Ulang`,
        timestamp: revLog.waktu,
        isFrozenTimestamp: true,
        actorName: revLog.pelaku_nama,
        actorRole: revLog.pelaku_peran,
        actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
        statusFrom: revLog.status_asal,
        statusTo: revLog.status_tujuan,
        description:
          'Sesuai Aturan Bisnis #3, revisi transaksi yang ditolak mereset seluruh keputusan pejabat sebelumnya dan mengulang jenjang persetujuan dari pejabat pertama (AM).',
        notes: revLog.keterangan,
        state: 'COMPLETED',
        auditLogRefId: revLog.id,
      });
    });

    // Step 3..7: Sequential Approval Steps (② Diperiksa: AM, M, GM & ③ Disahkan: Kasi Keu, Dir. Finance)
    txApprovals.forEach((appRow, index) => {
      const nextApproval = txApprovals[index + 1];
      const expectedWaitingStatus = `Menunggu ${appRow.jabatan}`;
      const isCurrentWaitingStep =
        transaction.status === expectedWaitingStatus && appRow.keputusan === 'Menunggu';

      // Match specific audit log for this role's decision if available
      const matchingDecisionLog = txAuditLogs
        .slice()
        .reverse()
        .find(
          (l) =>
            (l.aksi.toLowerCase().includes('setuju') ||
              l.aksi.toLowerCase().includes('tolak')) &&
            (l.pelaku_peran.toLowerCase().includes(appRow.jabatan.toLowerCase()) ||
              l.status_asal.toLowerCase().includes(appRow.jabatan.toLowerCase()))
        );

      const nextStatusLabel =
        appRow.keputusan === 'Tolak'
          ? 'Ditolak'
          : nextApproval
          ? `Menunggu ${nextApproval.jabatan}`
          : 'Disetujui';

      const stepCategory: TimelineStageCategory =
        appRow.keputusan === 'Tolak'
          ? 'REJECTION'
          : appRow.tahap === '② Diperiksa'
          ? 'EXAMINATION'
          : 'AUTHORIZATION';

      let stepState: ExpandedTimelineItem['state'] = 'UPCOMING';
      if (appRow.keputusan === 'Setuju') {
        stepState = 'COMPLETED';
      } else if (appRow.keputusan === 'Tolak') {
        stepState = 'REJECTED';
      } else if (isCurrentWaitingStep) {
        stepState = 'CURRENT';
      }

      const timestampDisplay = matchingDecisionLog?.waktu
        ? matchingDecisionLog.waktu
        : appRow.tanggal_persetujuan
        ? `${appRow.tanggal_persetujuan} (Tercatat)`
        : isCurrentWaitingStep
        ? 'Sedang Menunggu Keputusan...'
        : 'Menunggu Giliran Sebelumnya';

      items.push({
        id: `tl-app-${appRow.id}`,
        stepOrder: orderCounter++,
        category: stepCategory,
        stageBadge: `${appRow.tahap.toUpperCase()} · URUTAN #${appRow.urutan} (${appRow.jabatan.toUpperCase()})`,
        title:
          appRow.keputusan === 'Setuju'
            ? `Disetujui oleh ${appRow.jabatan} (${appRow.tahap})`
            : appRow.keputusan === 'Tolak'
            ? `Ditolak oleh ${appRow.jabatan} (${appRow.tahap})`
            : ` Pemeriksaan & Otorisasi ${appRow.jabatan} (${appRow.tahap})`,
        timestamp: timestampDisplay,
        isFrozenTimestamp: appRow.keputusan !== 'Menunggu',
        actorName:
          appRow.pejabat_nama ||
          matchingDecisionLog?.pelaku_nama ||
          `Pejabat ${appRow.jabatan}`,
        actorRole: `${appRow.jabatan} — Headquarter`,
        actorLocation: 'Headquarter (HQ)',
        statusFrom: expectedWaitingStatus,
        statusTo:
          appRow.keputusan === 'Menunggu'
            ? isCurrentWaitingStep
              ? `Giliran Aktif (${expectedWaitingStatus})`
              : nextStatusLabel
            : nextStatusLabel,
        description:
          appRow.keputusan === 'Setuju'
            ? `Pejabat ${appRow.jabatan} (${
                appRow.pejabat_nama || '-'
              }) telah menyetujui transaksi pada tahap ${appRow.tahap}.`
            : appRow.keputusan === 'Tolak'
            ? `Pejabat ${appRow.jabatan} (${
                appRow.pejabat_nama || '-'
              }) menolak pengajuan transaksi ini. Status kembali ke GA Plant untuk direvisi.`
            : isCurrentWaitingStep
            ? `Transaksi saat ini berada pada antrean persetujuan ${appRow.jabatan} di Headquarter.`
            : `Menunggu penyelesaian persetujuan jenjang sebelumnya secara berurutan (tidak boleh melompat).`,
        notes:
          appRow.keputusan === 'Tolak'
            ? `Alasan Penolakan: "${appRow.catatan || transaction.alasan_tolak || '-'}"`
            : appRow.catatan || matchingDecisionLog?.keterangan,
        state: stepState,
        financialEffect: {
          label: 'Belum Mengubah Saldo Kas',
          amountFormatted: 'Rp 0 (Menunggu Dana Dikeluarkan)',
          type: 'NONE',
        },
        auditLogRefId: matchingDecisionLog?.id,
      });
    });

    // Step 8: Final Disbursement (Dana Dikeluarkan)
    const disburseLog = txAuditLogs.find(
      (l) =>
        l.status_tujuan === 'Dana Dikeluarkan' ||
        l.aksi.toLowerCase().includes('dana dikeluarkan')
    );
    const blockedDisburseLogs = txAuditLogs.filter((l) =>
      l.aksi.toLowerCase().includes('gagal dana dikeluarkan')
    );

    // Include any blocked disbursement attempts (e.g., Insufficient balance warning)
    blockedDisburseLogs.forEach((bLog, idx) => {
      items.push({
        id: `tl-blocked-${bLog.id}-${idx}`,
        stepOrder: orderCounter++,
        category: 'DISBURSEMENT',
        stageBadge: 'PERINGATAN PENCAIRAN · SALDO TIDAK CUKUP',
        title: 'Percobaan Pencairan Diblokir (Saldo Tidak Cukup)',
        timestamp: bLog.waktu,
        isFrozenTimestamp: true,
        actorName: bLog.pelaku_nama,
        actorRole: bLog.pelaku_peran,
        actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
        statusFrom: bLog.status_asal,
        statusTo: bLog.status_tujuan,
        description:
          'Sesuai Aturan Bisnis #7, pencairan dana diblokir karena saldo kas berjalan unit tidak mencukupi. Transaksi tetap berstatus Disetujui sambil menunggu pengisian kas masuk (KM).',
        notes: bLog.keterangan,
        state: 'REJECTED',
        financialEffect: {
          label: 'Pencairan Diblokir — Saldo Tetap',
          amountFormatted: 'Rp 0',
          type: 'NONE',
        },
        auditLogRefId: bLog.id,
      });
    });

    const isDisbursed = transaction.status === 'Dana Dikeluarkan';
    const isReadyToDisburse = transaction.status === 'Disetujui';

    items.push({
      id: `tl-disburse-${transaction.id}`,
      stepOrder: orderCounter++,
      category: 'DISBURSEMENT',
      stageBadge: 'TAHAP AKHIR · PENCAIRAN DANA (DANA DIKELUARKAN)',
      title: isDisbursed
        ? `Dana Dikeluarkan & Saldo Kas Terpotong (${transaction.no_bukti})`
        : `Pencairan Kas Fisik (Dana Dikeluarkan — Admin GA Plant)`,
      timestamp: isDisbursed
        ? disburseLog?.waktu ||
          (transaction.tanggal_dana_keluar
            ? `${transaction.tanggal_dana_keluar} (Tercatat)`
            : 'Tercatat')
        : isReadyToDisburse
        ? 'Siap Dicairkan oleh Admin GA Plant'
        : 'Menunggu Seluruh Jenjang ①②③ Disetujui',
      isFrozenTimestamp: isDisbursed,
      actorName: isDisbursed
        ? disburseLog?.pelaku_nama || `Admin GA ${plantInfo?.shortName || ''}`
        : 'Admin GA Plant',
      actorRole: 'Admin GA (Plant)',
      actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
      statusFrom: 'Disetujui',
      statusTo: 'Dana Dikeluarkan',
      description: isDisbursed
        ? `Dana fisik sebesar ${formatRpPettyCash(
            transaction.nominal
          )} telah dikeluarkan oleh Admin GA Plant pada tanggal ${
            transaction.tanggal_dana_keluar || '-'
          }. Transaksi kini terkunci permanen (tanpa edit/hapus) dan resmi memotong saldo kas harian.`
        : isReadyToDisburse
        ? `Seluruh pejabat HQ (Tahap ② & ③) telah menyetujui transaksi ini. Menunggu Admin GA Plant mencatat "Dana Dikeluarkan" untuk mencairkan dana dan memotong saldo.`
        : `Dana baru dapat dikeluarkan setelah seluruh jenjang persetujuan (AM → M → GM → Kasi Keuangan → Direktur Finansial) memberikan keputusan Setuju.`,
      notes: disburseLog?.keterangan,
      state: isDisbursed ? 'COMPLETED' : isReadyToDisburse ? 'CURRENT' : 'UPCOMING',
      financialEffect: isDisbursed
        ? {
            label: 'Kredit Memotong Saldo Kas Harian',
            amountFormatted: `- ${formatRpPettyCash(transaction.nominal)}`,
            type: 'CREDIT',
          }
        : {
            label: 'Akan Memotong Saldo Saat Dana Dikeluarkan',
            amountFormatted: `- ${formatRpPettyCash(transaction.nominal)} (Tertahan)`,
            type: 'NONE',
          },
      auditLogRefId: disburseLog?.id,
    });

    // Step 9: Post-Disbursement Events (Reversal or Kasbon Settlement if any)
    relatedTransactions.forEach((relTx) => {
      if (relTx.km_sub_type === 'PEMBALIK' && relTx.ref_reversal_of_id === transaction.id) {
        items.push({
          id: `tl-post-rev-${relTx.id}`,
          stepOrder: orderCounter++,
          category: 'POST_DISBURSEMENT',
          stageBadge: 'PASCA-PENCAIRAN · TRANSAKSI PEMBALIK (ATURAN #8)',
          title: `Dikoreksi melalui Transaksi Pembalik (${relTx.no_bukti})`,
          timestamp: relTx.waktu_dibuat || relTx.tanggal_transaksi,
          isFrozenTimestamp: true,
          actorName: relTx.dibuat_oleh_nama,
          actorRole: ROLE_LABELS_PETTY_CASH[relTx.dibuat_oleh_peran] || relTx.dibuat_oleh_peran,
          actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
          statusFrom: 'Dana Dikeluarkan (Terkunci)',
          statusTo: `Dibuat Pembalik (${relTx.no_bukti})`,
          description: `Karena transaksi berstatus Dana Dikeluarkan terkunci permanen, koreksi dilakukan melalui pencatatan Kas Masuk Pembalik (${relTx.no_bukti}) senilai ${formatRpPettyCash(
            relTx.nominal
          )}.`,
          notes: relTx.keterangan,
          state: 'INFO',
          financialEffect: {
            label: 'Debit Pembalik Mengembalikan Saldo',
            amountFormatted: `+ ${formatRpPettyCash(relTx.nominal)}`,
            type: 'DEBIT',
          },
        });
      }

      if (relTx.km_sub_type === 'PELUNASAN_KASBON' && relTx.ref_kasbon_id === transaction.id) {
        items.push({
          id: `tl-post-kb-${relTx.id}`,
          stepOrder: orderCounter++,
          category: 'POST_DISBURSEMENT',
          stageBadge: 'PASCA-PENCAIRAN · PELUNASAN KASBON',
          title: `Kasbon Dilunasi melalui Bukti ${relTx.no_bukti}`,
          timestamp: relTx.waktu_dibuat || relTx.tanggal_transaksi,
          isFrozenTimestamp: true,
          actorName: relTx.dibuat_oleh_nama,
          actorRole: ROLE_LABELS_PETTY_CASH[relTx.dibuat_oleh_peran] || relTx.dibuat_oleh_peran,
          actorLocation: `Plant — ${plantInfo?.shortName || transaction.unit}`,
          statusFrom: 'Kasbon Aktif (Dana Dikeluarkan)',
          statusTo: `Kasbon Lunas (${relTx.no_bukti})`,
          description: `Pertanggungjawaban / pelunasan kasbon dicatat melalui transaksi Kas Masuk (${relTx.no_bukti}) senilai ${formatRpPettyCash(
            relTx.nominal
          )}.`,
          notes: relTx.keterangan,
          state: 'COMPLETED',
          financialEffect: {
            label: 'Debit Pelunasan Kasbon',
            amountFormatted: `+ ${formatRpPettyCash(relTx.nominal)}`,
            type: 'DEBIT',
          },
        });
      }
    });

    return items;
  }, [transaction, txApprovals, txAuditLogs, jenjangConfig, plantInfo, relatedTransactions]);

  // Calculate summary progress stats
  const progressStats = useMemo(() => {
    const completedCount = lifecycleTimeline.filter((i) => i.state === 'COMPLETED').length;
    const totalCount = lifecycleTimeline.length;
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;
    return { completedCount, totalCount, percent };
  }, [lifecycleTimeline]);

  // Filtered timeline & audit logs based on Search Audit input
  const filteredTimeline = useMemo(() => {
    return lifecycleTimeline.filter((item) => {
      if (stageFilter !== 'ALL' && item.category !== stageFilter) return false;
      if (!auditSearch.trim()) return true;
      const q = auditSearch.toLowerCase();
      return (
        item.stageBadge.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.actorName.toLowerCase().includes(q) ||
        item.actorRole.toLowerCase().includes(q) ||
        item.actorLocation.toLowerCase().includes(q) ||
        item.timestamp.toLowerCase().includes(q) ||
        item.statusFrom.toLowerCase().includes(q) ||
        item.statusTo.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q)
      );
    });
  }, [lifecycleTimeline, auditSearch, stageFilter]);

  const filteredTxAuditLogs = useMemo(() => {
    if (!auditSearch.trim()) return txAuditLogs;
    const q = auditSearch.toLowerCase();
    return txAuditLogs.filter(
      (log) =>
        log.waktu.toLowerCase().includes(q) ||
        log.pelaku_nama.toLowerCase().includes(q) ||
        log.pelaku_peran.toLowerCase().includes(q) ||
        log.aksi.toLowerCase().includes(q) ||
        log.status_asal.toLowerCase().includes(q) ||
        log.status_tujuan.toLowerCase().includes(q) ||
        log.keterangan.toLowerCase().includes(q) ||
        log.no_bukti.toLowerCase().includes(q)
    );
  }, [txAuditLogs, auditSearch]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 print:hidden">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-[#BFDBFE] overflow-hidden">
        {/* =====================================================================
            HEADER MODAL — MY IPG CORPORATE BLUE GRADIENT
        ===================================================================== */}
        <div
          style={{ background: PETTY_CASH_THEME.headerGradient }}
          className="px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <History className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-black uppercase tracking-wider">
                  JEJAK AUDIT &amp; KRONOLOGI LENGKAP
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-[10px] font-extrabold flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" />
                  Immutable Audit Trail
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight mt-0.5">
                Riwayat Audit Diperluas: {transaction.no_bukti} — {plantInfo?.name || transaction.unit}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold transition-colors cursor-pointer"
          >
            ✕ Tutup
          </button>
        </div>

        {/* =====================================================================
            SUMMARY METRICS & PROGRESS STEPPER BAR + SEARCH AUDIT
        ===================================================================== */}
        <div className="bg-[#F0F5FF] border-b border-[#DBEAFE] px-5 py-3.5 space-y-3 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-white p-2.5 rounded-xl border border-[#DBEAFE] shadow-2xs">
              <div className="text-[10px] font-extrabold uppercase text-[#64748B] flex items-center gap-1">
                <FileText className="w-3 h-3 text-[#1D4ED8]" />
                No. Bukti &amp; Jenis
              </div>
              <div className="font-mono font-extrabold text-sm text-[#0F1B33] mt-0.5 flex items-center gap-1.5">
                <span>{transaction.no_bukti}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                  {transaction.jenis}
                </span>
              </div>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-[#DBEAFE] shadow-2xs">
              <div className="text-[10px] font-extrabold uppercase text-[#64748B] flex items-center gap-1">
                <Wallet className="w-3 h-3 text-[#1D4ED8]" />
                Nominal &amp; Dampak Kas
              </div>
              <div className="font-mono font-extrabold text-sm text-[#1D4ED8] mt-0.5">
                {formatRpPettyCash(transaction.nominal)}
              </div>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-[#DBEAFE] shadow-2xs">
              <div className="text-[10px] font-extrabold uppercase text-[#64748B] flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#1D4ED8]" />
                Waktu Dibuat (Freeze)
              </div>
              <div className="font-mono font-extrabold text-xs text-[#0F1B33] mt-0.5">
                {transaction.waktu_dibuat}
              </div>
            </div>

            <div className="bg-white p-2.5 rounded-xl border border-[#DBEAFE] shadow-2xs">
              <div className="text-[10px] font-extrabold uppercase text-[#64748B] flex items-center gap-1">
                <Layers className="w-3 h-3 text-[#1D4ED8]" />
                Progres Siklus Hidup
              </div>
              <div className="font-extrabold text-xs text-[#0F1B33] mt-0.5 flex items-center justify-between">
                <span>
                  {progressStats.completedCount}/{progressStats.totalCount} Tahap ({progressStats.percent}%)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                  {transaction.status}
                </span>
              </div>
            </div>
          </div>

          {/* Search Audit Bar & Filter Tahap */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-0.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#1D4ED8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search Audit: cari pelaku, jabatan (AM/M/GM/Kasi Keu/Dir), aksi, status, atau waktu freeze..."
                className="w-full pl-9 pr-8 py-1.5 rounded-xl border border-[#BFDBFE] bg-white text-xs font-semibold text-[#0F1B33] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#1D4ED8]"
              />
              {auditSearch && (
                <button
                  type="button"
                  onClick={() => setAuditSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | TimelineStageCategory)}
              className="px-3 py-1.5 rounded-xl border border-[#BFDBFE] bg-white text-xs font-extrabold text-[#1E3A8A]"
            >
              <option value="ALL">Semua Tahap Audit</option>
              <option value="CREATION">Pembuatan Bukti</option>
              <option value="SUBMISSION">Tahap ① Diajukan (Admin GA)</option>
              <option value="EXAMINATION">Tahap ② Diperiksa (AM / M / GM)</option>
              <option value="AUTHORIZATION">Tahap ③ Disahkan (Kasi Keu / Dir. Finance)</option>
              <option value="DISBURSEMENT">Pencairan Dana (Dana Dikeluarkan)</option>
              <option value="REJECTION">Penolakan / Revisi</option>
            </select>
          </div>

          {/* Filter Mode Tampilan */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'ALL'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-white text-[#1E3A8A] border border-[#BFDBFE] hover:bg-[#DBEAFE]/60'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Kronologi &amp; Tabel Audit ({filteredTimeline.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('AUDIT_TABLE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'AUDIT_TABLE'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-white text-[#1E3A8A] border border-[#BFDBFE] hover:bg-[#DBEAFE]/60'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Tabel Audit Tahapan ({filteredTimeline.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('MILESTONES')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'MILESTONES'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-white text-[#1E3A8A] border border-[#BFDBFE] hover:bg-[#DBEAFE]/60'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Ringkasan Tahap ①②③
              </button>
              <button
                type="button"
                onClick={() => setViewMode('RAW_LOGS')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'RAW_LOGS'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-white text-[#1E3A8A] border border-[#BFDBFE] hover:bg-[#DBEAFE]/60'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Tabel Log Audit Sistem ({filteredTxAuditLogs.length})
              </button>
            </div>

            <div className="text-[11px] font-bold text-[#475569] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Pembuat:</span>
              <strong className="text-[#0F1B33]">{transaction.dibuat_oleh_nama}</strong>
            </div>
          </div>
        </div>

        {/* =====================================================================
            BODY MODAL — SCROLLABLE TIMELINE & AUDIT LOGS
        ===================================================================== */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 bg-[#F8FAFF]">
          {/* Keterangan Singkat Transaksi */}
          <div className="bg-white rounded-xl border border-[#DBEAFE] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
            <div className="space-y-0.5">
              <span className="text-[10px] font-extrabold uppercase text-[#64748B]">
                Uraian / Keterangan Transaksi:
              </span>
              <div className="font-extrabold text-[#0F1B33] text-sm">{transaction.keterangan}</div>
              {transaction.jenis === 'KB' && (
                <div className="text-[11px] font-semibold text-amber-800 pt-0.5">
                  Peminjam Kasbon: <strong>{transaction.peminjam || '-'}</strong> · Rincian Uang:{' '}
                  <strong>{formatRpPettyCash(transaction.rincian_uang || 0)}</strong> + Bon:{' '}
                  <strong>{formatRpPettyCash(transaction.rincian_bon || 0)}</strong>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {transaction.lampiran_nama && (
                <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-bold flex items-center gap-1">
                  <Paperclip className="w-3 h-3" />
                  {transaction.lampiran_nama}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 font-bold flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#1D4ED8]" />
                Tgl Bukti: {transaction.tanggal_transaksi}
              </span>
            </div>
          </div>

          {/* MODE 1 & 2: VISUAL TIMELINE FROM CREATION TO FINAL DISBURSEMENT */}
          {(viewMode === 'ALL' || viewMode === 'MILESTONES') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A] flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[#1D4ED8]" />
                  Alur Kronologi End-to-End (Pembuatan → Persetujuan ①②③ → Pencairan Dana)
                </h4>
                <span className="text-[11px] font-bold text-[#64748B]">
                  Menampilkan {filteredTimeline.length} dari {lifecycleTimeline.length} Tahap
                </span>
              </div>

              {filteredTimeline.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#DBEAFE] p-6 text-center text-xs text-slate-500">
                  Tidak ada tahap audit yang cocok dengan pencarian <strong>"{auditSearch}"</strong>.
                </div>
              ) : (
                <div className="relative pl-6 sm:pl-8 space-y-4 before:content-[''] before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#BFDBFE]">
                  {filteredTimeline.map((item) => {
                    const isCompleted = item.state === 'COMPLETED';
                    const isCurrent = item.state === 'CURRENT';
                    const isRejected = item.state === 'REJECTED';
                    const isInfo = item.state === 'INFO';

                    const dotStyles = isCompleted
                      ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                      : isRejected
                      ? 'bg-red-600 text-white ring-4 ring-red-100'
                      : isCurrent
                      ? 'bg-[#1D4ED8] text-white ring-4 ring-blue-200 animate-pulse'
                      : isInfo
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                      : 'bg-slate-200 text-slate-500 ring-4 ring-slate-100';

                    const cardBorderStyles = isCompleted
                      ? 'border-emerald-200 bg-white'
                      : isRejected
                      ? 'border-red-300 bg-red-50/40'
                      : isCurrent
                      ? 'border-[#2563EB] bg-[#EFF6FF]/60 shadow-md'
                      : 'border-slate-200 bg-white/80 opacity-85';

                    return (
                      <div key={item.id} className="relative">
                        {/* Node Indikator Timeline */}
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black absolute -left-6 sm:-left-8 top-3.5 ${dotStyles}`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : isRejected ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : isCurrent ? (
                            <Clock className="w-3.5 h-3.5" />
                          ) : isInfo ? (
                            <RotateCcw className="w-3.5 h-3.5" />
                          ) : (
                            item.stepOrder
                          )}
                        </div>

                        {/* Kartu Tahap Timeline */}
                        <div className={`rounded-xl border p-4 space-y-2.5 transition-all ${cardBorderStyles}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : isRejected
                                    ? 'bg-red-100 text-red-800 border border-red-200'
                                    : isCurrent
                                    ? 'bg-[#1D4ED8] text-white'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                              >
                                {item.stageBadge}
                              </span>

                              <span className="text-xs sm:text-sm font-extrabold text-[#0F1B33]">
                                {item.title}
                              </span>
                            </div>

                            {/* Timestamp dengan indikator Freeze */}
                            <div
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold ${
                                item.isFrozenTimestamp
                                  ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {item.isFrozenTimestamp ? (
                                <Lock className="w-3 h-3 text-[#1D4ED8] shrink-0" />
                              ) : (
                                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                              )}
                              <span>{item.timestamp}</span>
                            </div>
                          </div>

                          {/* Baris Pelaku, Lokasi & Transisi Status */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1 font-bold text-[#0F1B33]">
                                <UserCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                {item.actorName}
                              </span>
                              <span className="text-slate-400">•</span>
                              <span className="font-semibold text-[#1D4ED8]">{item.actorRole}</span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                                {item.actorLocation}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 font-mono text-[11px]">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                                {item.statusFrom}
                              </span>
                              <ArrowRight className="w-3 h-3 text-slate-400" />
                              <span
                                className={`px-2 py-0.5 rounded font-bold ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : isRejected
                                    ? 'bg-red-50 text-red-700 border border-red-200'
                                    : isCurrent
                                    ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {item.statusTo}
                              </span>
                            </div>
                          </div>

                          {/* Deskripsi Detail Tahap (Ditampilkan penuh pada mode ALL) */}
                          {viewMode === 'ALL' && (
                            <p className="text-xs text-[#334155] leading-relaxed">{item.description}</p>
                          )}

                          {/* Catatan / Alasan Penolakan / Keterangan Log */}
                          {item.notes && (
                            <div
                              className={`p-2.5 rounded-lg text-xs font-semibold flex items-start gap-2 ${
                                isRejected
                                  ? 'bg-red-100/80 text-red-900 border border-red-200'
                                  : 'bg-[#F8FAFF] text-[#1E3A8A] border border-[#DBEAFE]'
                              }`}
                            >
                              {isRejected ? (
                                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                              ) : (
                                <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                              )}
                              <div>
                                <span className="font-extrabold block text-[10px] uppercase tracking-wider opacity-75">
                                  Catatan Rekaman Audit:
                                </span>
                                <span>{item.notes}</span>
                              </div>
                            </div>
                          )}

                          {/* Dampak Finansial terhadap Buku Kas Unit */}
                          {item.financialEffect && (
                            <div className="flex items-center justify-between pt-1 text-[11px]">
                              <span className="text-slate-500 font-semibold">
                                Dampak Buku Kas Unit ({plantInfo?.shortName}):
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded font-mono font-extrabold ${
                                  item.financialEffect.type === 'DEBIT'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : item.financialEffect.type === 'CREDIT'
                                    ? 'bg-amber-50 text-amber-900 border border-amber-200'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {item.financialEffect.label}: {item.financialEffect.amountFormatted}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TABEL AUDIT TAHAPAN KRONOLOGI (Structured Audit Table) */}
          {(viewMode === 'ALL' || viewMode === 'AUDIT_TABLE') && (
            <div className="bg-white rounded-xl border border-[#DBEAFE] shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-[#EFF6FF] border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#1D4ED8]" />
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                    Tabel Audit Tahapan Siklus Transaksi — {transaction.no_bukti}
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-white text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-extrabold">
                  {filteredTimeline.length} Baris Tahapan Audit
                </span>
              </div>

              {filteredTimeline.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tidak ada baris pada Tabel Audit Tahapan yang cocok dengan filter/pencarian.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#1D4ED8] text-white text-[10px] uppercase">
                        <th className="py-2.5 px-3 font-extrabold text-center">No</th>
                        <th className="py-2.5 px-3 font-extrabold">Tahap &amp; Aktivitas Audit</th>
                        <th className="py-2.5 px-3 font-extrabold">Waktu (Freeze WIB)</th>
                        <th className="py-2.5 px-3 font-extrabold">Pelaku &amp; Jabatan</th>
                        <th className="py-2.5 px-3 font-extrabold">Lokasi</th>
                        <th className="py-2.5 px-3 font-extrabold">Status Asal → Tujuan</th>
                        <th className="py-2.5 px-3 font-extrabold">Dampak Kas</th>
                        <th className="py-2.5 px-3 font-extrabold">Catatan / Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredTimeline.map((item) => {
                        const isCompleted = item.state === 'COMPLETED';
                        const isRejected = item.state === 'REJECTED';
                        const isCurrent = item.state === 'CURRENT';
                        return (
                          <tr
                            key={`tbl-${item.id}`}
                            className={`hover:bg-blue-50/40 ${
                              isCurrent ? 'bg-[#EFF6FF]/60' : isRejected ? 'bg-red-50/40' : ''
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500">
                              {item.stepOrder}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase mb-0.5 ${
                                  isCompleted
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : isRejected
                                    ? 'bg-red-100 text-red-700 border border-red-200'
                                    : isCurrent
                                    ? 'bg-[#1D4ED8] text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {item.stageBadge}
                              </span>
                              <div className="font-extrabold text-[#0F1B33]">{item.title}</div>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 ${
                                  item.isFrozenTimestamp ? 'text-[#1D4ED8]' : 'text-slate-500'
                                }`}
                              >
                                {item.isFrozenTimestamp ? (
                                  <Lock className="w-3 h-3 shrink-0" />
                                ) : (
                                  <Clock className="w-3 h-3 shrink-0" />
                                )}
                                {item.timestamp}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-[#0F1B33]">{item.actorName}</div>
                              <div className="text-[10px] font-semibold text-[#1D4ED8]">
                                {item.actorRole}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-600 whitespace-nowrap">
                              {item.actorLocation}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                              <span className="text-slate-500">{item.statusFrom}</span>
                              <span className="mx-1 text-slate-400">→</span>
                              <strong
                                className={
                                  isCompleted
                                    ? 'text-emerald-700'
                                    : isRejected
                                    ? 'text-red-700'
                                    : 'text-[#1D4ED8]'
                                }
                              >
                                {item.statusTo}
                              </strong>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                              {item.financialEffect ? (
                                <span
                                  className={`px-2 py-0.5 rounded font-bold ${
                                    item.financialEffect.type === 'DEBIT'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : item.financialEffect.type === 'CREDIT'
                                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {item.financialEffect.amountFormatted}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 max-w-xs">
                              {item.notes || item.description}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* MODE 1 & 3: IMMUTABLE SYSTEM AUDIT LOG TABLE FOR THIS TRANSACTION */}
          {(viewMode === 'ALL' || viewMode === 'RAW_LOGS') && (
            <div className="bg-white rounded-xl border border-[#DBEAFE] shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-[#EFF6FF] border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                    Tabel Log Audit Sistem Permanen — Bukti {transaction.no_bukti}
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-white text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-extrabold">
                  {filteredTxAuditLogs.length} Kejadian Tercatat
                </span>
              </div>

              {filteredTxAuditLogs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada rekaman log sistem yang cocok dengan filter/pencarian.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFF] text-[#1E40AF] border-b border-[#DBEAFE] text-[10px] uppercase">
                        <th className="py-2.5 px-3 font-extrabold">No</th>
                        <th className="py-2.5 px-3 font-extrabold">Waktu (Freeze WIB)</th>
                        <th className="py-2.5 px-3 font-extrabold">Pelaku &amp; Peran</th>
                        <th className="py-2.5 px-3 font-extrabold">Aksi Sistem</th>
                        <th className="py-2.5 px-3 font-extrabold">Transisi Status</th>
                        <th className="py-2.5 px-3 font-extrabold">Keterangan Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredTxAuditLogs.map((log, index) => (
                        <tr key={log.id} className="hover:bg-blue-50/40">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-500">
                            {index + 1}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#1D4ED8] whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3 shrink-0" />
                              {log.waktu}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-[#0F1B33]">{log.pelaku_nama}</div>
                            <div className="text-[10px] text-slate-500">{log.pelaku_peran}</div>
                          </td>
                          <td className="py-2.5 px-3 font-extrabold text-[#1E3A8A]">{log.aksi}</td>
                          <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                            <span className="text-slate-500">{log.status_asal}</span>
                            <span className="mx-1 text-slate-400">→</span>
                            <strong className="text-emerald-700">{log.status_tujuan}</strong>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{log.keterangan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* =====================================================================
            FOOTER MODAL
        ===================================================================== */}
        <div className="px-5 py-3.5 bg-[#F0F5FF] border-t border-[#DBEAFE] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#1E3A8A]">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>
              Jejak audit ini bersifat permanen (tidak dapat dihapus) sesuai Aturan Bagian 4 &amp; Bagian 6.
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenDetailModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDetailModal(transaction.id);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-xs font-extrabold cursor-pointer"
              >
                Buka Ringkasan Detail &amp; Aksi
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold shadow-xs cursor-pointer"
            >
              Tutup Riwayat Audit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
