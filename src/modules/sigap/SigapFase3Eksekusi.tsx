import React, { useState, useMemo } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Layers,
  Play,
  QrCode,
  Shield,
  Star,
  UserCheck,
  Users,
  Wrench,
  AlertTriangle,
  Award,
  CheckSquare,
  Eye,
  Zap,
  X,
  Lock,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  ICrewManpower,
  ICrewSite,
  JOB_CATEGORY_LABELS,
} from '../icrew/types';
import {
  SigapSok,
  SigapSokStatus,
  SigapActorRole,
  SigapTugasWbs,
  SigapLogProgres,
  SigapLogPersetujuan,
  SigapVerifikasiPenutupan,
} from '../icrew/sigapTypes';
import {
  TaskTimeTracker,
  TimeLockSnapshot,
  formatDurationHhMmSs,
} from '../../components/common/TaskTimeTracker';
import { getSyncedNowMs, getSyncedWibParts } from '../../hooks/useNow';

export interface SigapFase3EksekusiProps {
  sokList: SigapSok[];
  manpowerList: ICrewManpower[];
  sites: ICrewSite[];
  sigapActorRole: SigapActorRole;
  userName: string;
  evalDate: string;
  nowTimeLabel: string;
  onUpdateSok: (
    updatedSok: SigapSok,
    auditSummary: string,
    toastMsg: string
  ) => void;
  onShowToast: (msg: string) => void;
}

// Preset foto simulasi Sebelum (Before) & Sesudah (After) untuk kemudahan uji lapangan
const PRESET_BEFORE_PHOTOS = [
  {
    label: 'Kondisi Awal: Kerusakan Instalasi / Area Kerja',
    url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=640&q=80',
  },
  {
    label: 'Kondisi Awal: Saluran / Fasilitas Tersumbat',
    url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=640&q=80',
  },
  {
    label: 'Kondisi Awal: Panel & Lampu Area Padam',
    url: 'https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?auto=format&fit=crop&w=640&q=80',
  },
];

const PRESET_AFTER_PHOTOS = [
  {
    label: 'Kondisi Akhir: Instalasi Rapi & Berfungsi Normal',
    url: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=640&q=80',
  },
  {
    label: 'Kondisi Akhir: Area Bersih, Kering & Sesuai Standar 5R',
    url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=640&q=80',
  },
  {
    label: 'Kondisi Akhir: Penerangan Menyala Penuh & LOTO Aman',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=640&q=80',
  },
];

// Rumus Baku Fase 3: Progres % Berbobot = Σ (bobot_pct / 100 * progres_pct)
export function calculateWeightedSokProgress(wbsList: SigapTugasWbs[]): number {
  if (!wbsList || wbsList.length === 0) return 0;
  const totalWeight = wbsList.reduce((acc, w) => acc + (w.bobot_pct || 0), 0);
  if (totalWeight <= 0) {
    const avg =
      wbsList.reduce((acc, w) => acc + (w.progres_pct || 0), 0) / wbsList.length;
    return Number(avg.toFixed(1));
  }
  const weightedSum = wbsList.reduce(
    (acc, w) => acc + ((w.bobot_pct || 0) * (w.progres_pct || 0)) / totalWeight,
    0
  );
  return Number(Math.min(100, Math.max(0, weightedSum)).toFixed(1));
}

export const SigapFase3Eksekusi: React.FC<SigapFase3EksekusiProps> = ({
  sokList,
  manpowerList,
  sigapActorRole,
  userName,
  evalDate,
  nowTimeLabel,
  onUpdateSok,
  onShowToast,
}) => {
  // SOK yang relevan untuk Fase 3 (Diterima, Terjadwal, Berjalan, Menunggu Verifikasi, Selesai, Ditutup)
  const fase3Soks = useMemo(
    () =>
      sokList.filter(
        (s) =>
          s.status === 'Diterima' ||
          s.status === 'Terjadwal' ||
          s.status === 'Berjalan' ||
          s.status === 'Menunggu Verifikasi' ||
          s.status === 'Selesai' ||
          s.status === 'Ditutup'
      ),
    [sokList]
  );

  const [selectedSokId, setSelectedSokId] = useState<string>(
    () =>
      fase3Soks.find(
        (s) => s.status === 'Berjalan' || s.status === 'Terjadwal'
      )?.id ||
      fase3Soks[0]?.id ||
      ''
  );

  const activeSok = useMemo(
    () =>
      fase3Soks.find((s) => s.id === selectedSokId) || fase3Soks[0] || null,
    [fase3Soks, selectedSokId]
  );

  // Sub-panel aktif di dalam Fase 3
  type Fase3SubView =
    | 'PERINTAH_KERJA_SHE'
    | 'MANDOR_TUGAS_WBS'
    | 'QR_LOG_HARIAN_FOTO'
    | 'VERIFIKASI_PENUTUPAN';

  const [activeSubView, setActiveSubView] = useState<Fase3SubView>(
    'PERINTAH_KERJA_SHE'
  );

  // Hitung metrik Dashboard Eksekusi Fase 3
  const fase3Metrics = useMemo(() => {
    const runningCount = fase3Soks.filter(
      (s) => s.status === 'Berjalan' || s.status === 'Terjadwal'
    ).length;
    const waitingVerifyCount = fase3Soks.filter(
      (s) => s.status === 'Menunggu Verifikasi'
    ).length;
    const completedCount = fase3Soks.filter(
      (s) => s.status === 'Selesai' || s.status === 'Ditutup'
    ).length;
    const shePermitCount = fase3Soks.filter(
      (s) => s.asesmen_rab?.status_izin_she === 'TERBIT'
    ).length;
    const totalQrLogs = fase3Soks.reduce(
      (acc, s) =>
        acc + s.log_progres.filter((l) => Boolean(l.qr_presensi_token)).length,
      0
    );
    const avgProgress =
      fase3Soks.length > 0
        ? Number(
            (
              fase3Soks.reduce(
                (acc, s) => acc + calculateWeightedSokProgress(s.tugas_wbs),
                0
              ) / fase3Soks.length
            ).toFixed(1)
          )
        : 0;

    return {
      runningCount,
      waitingVerifyCount,
      completedCount,
      shePermitCount,
      totalQrLogs,
      avgProgress,
    };
  }, [fase3Soks]);

  const activeSokWeightedProgress = useMemo(
    () => (activeSok ? calculateWeightedSokProgress(activeSok.tugas_wbs) : 0),
    [activeSok]
  );

  // ===========================================================================
  // 1. HANDLER PENERBITAN PERINTAH KERJA (MANAJER IRGA) & IZIN KERJA SHE
  // ===========================================================================
  const [sheChecklistConfirmed, setSheChecklistConfirmed] = useState<{
    apd_lengkap: boolean;
    loto_terpasang: boolean;
    briefing_k3: boolean;
    catatan_she: string;
  }>({
    apd_lengkap: true,
    loto_terpasang: true,
    briefing_k3: true,
    catatan_she:
      'APD lengkap (Helm, Safety Shoes, Full Body Harness/Sarung Tangan Isolasi) & LOTO terverifikasi aman.',
  });

  const handleIssueShePermitFase3 = () => {
    if (!activeSok || !activeSok.asesmen_rab) return;
    if (
      !sheChecklistConfirmed.apd_lengkap ||
      !sheChecklistConfirmed.loto_terpasang ||
      !sheChecklistConfirmed.briefing_k3
    ) {
      onShowToast(
        'Seluruh item pemeriksaan APD, LOTO, dan Safety Briefing wajib dicentang sebelum Izin Kerja SHE diterbitkan!'
      );
      return;
    }

    const permitNo = `SHE-WP/${evalDate.slice(0, 4)}/${evalDate.slice(
      5,
      7
    )}/${String(Math.floor(100 + Math.random() * 899))}`;

    const newLog: SigapLogPersetujuan = {
      id: `log-she-f3-${Date.now()}`,
      sok_id: activeSok.id,
      nomor_sok: activeSok.nomor_sok,
      tahap: 'Fase 3: Penerbitan Izin Kerja SHE (Working Permit)',
      status_sebelum: activeSok.status,
      status_sesudah: activeSok.status,
      pelaku_nama: `${userName} (SHE Officer)`,
      pelaku_peran: 'SHE',
      keputusan: `Izin Kerja SHE Terbit (${permitNo})`,
      alasan: sheChecklistConfirmed.catatan_she,
      waktu: nowTimeLabel,
    };

    const updated: SigapSok = {
      ...activeSok,
      asesmen_rab: {
        ...activeSok.asesmen_rab,
        nomor_izin_kerja_she: permitNo,
        status_izin_she: 'TERBIT',
      },
      log_persetujuan: [...activeSok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updated,
      `Fase 3 SHE: Menerbitkan Izin Kerja K3 ${permitNo} untuk SOK ${activeSok.nomor_sok}.`,
      `Izin Kerja SHE (${permitNo}) resmi terbit. Pekerjaan berisiko kini diizinkan dimulai.`
    );
  };

  const handleIssueWorkOrderStartSok = () => {
    if (!activeSok) return;

    // Aturan Bisnis Wajib: Pekerjaan berisiko tidak boleh dimulai sebelum izin kerja SHE terbit
    if (
      activeSok.asesmen_rab?.is_pekerjaan_berisiko &&
      activeSok.asesmen_rab.status_izin_she !== 'TERBIT'
    ) {
      onShowToast(
        'DIBLOKIR ATURAN KESELAMATAN SHE: Pekerjaan berisiko tidak boleh dimulai sebelum Izin Kerja SHE terbit!'
      );
      return;
    }

    if (activeSok.alokasi_sumber_daya.length === 0) {
      onShowToast(
        'ATURAN WLA-FTE: Alokasikan Mandor & Pekerja terlebih dahulu di Fase 2 sebelum menerbitkan Perintah Kerja!'
      );
      return;
    }

    const spkInternalNo = `SPK-IRGA/${evalDate.slice(0, 4)}/${evalDate.slice(
      5,
      7
    )}/${activeSok.nomor_sok.slice(-4)}`;

    const newLog: SigapLogPersetujuan = {
      id: `log-wo-${Date.now()}`,
      sok_id: activeSok.id,
      nomor_sok: activeSok.nomor_sok,
      tahap: 'Fase 3: Penerbitan Perintah Kerja (Manajer IRGA)',
      status_sebelum: activeSok.status,
      status_sesudah: 'Berjalan',
      pelaku_nama: userName,
      pelaku_peran: sigapActorRole,
      keputusan: `Perintah Kerja Terbit (${spkInternalNo}) -> Status: Berjalan`,
      alasan: `Perintah kerja resmi diterbitkan kepada Mandor & tim pelaksana (${activeSok.alokasi_sumber_daya.length} personil).`,
      waktu: nowTimeLabel,
    };

    const updated: SigapSok = {
      ...activeSok,
      status: 'Berjalan',
      log_persetujuan: [...activeSok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updated,
      `Fase 3 Perintah Kerja: Manajer IRGA menerbitkan ${spkInternalNo} untuk ${activeSok.nomor_sok} -> Status: Berjalan.`,
      `Perintah Kerja ${spkInternalNo} berhasil diterbitkan! Status SOK kini BERJALAN.`
    );
  };

  // ===========================================================================
  // 2. HANDLER PEMBAGIAN TUGAS HARIAN WBS OLEH MANDOR (SETARA ADMIN)
  // ===========================================================================
  const handleAssignWorkerToWbsTask = (
    wbsId: string,
    manpowerCode: string
  ) => {
    if (!activeSok) return;
    const updatedWbs = activeSok.tugas_wbs.map((w) => {
      if (w.id !== wbsId) return w;
      const exists = w.assigned_manpower_codes.includes(manpowerCode);
      const nextCodes = exists
        ? w.assigned_manpower_codes.filter((c) => c !== manpowerCode)
        : [...w.assigned_manpower_codes, manpowerCode];
      return {
        ...w,
        assigned_manpower_codes: nextCodes,
      };
    });

    const updatedSok: SigapSok = {
      ...activeSok,
      tugas_wbs: updatedWbs,
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updatedSok,
      `Fase 3 Mandor: Memperbarui pembagian personil (${manpowerCode}) pada tugas WBS ${wbsId} di ${activeSok.nomor_sok}.`,
      `Pembagian tugas harian WBS oleh Mandor berhasil diperbarui.`
    );
  };

  const handleNormalizeWbsWeights = () => {
    if (!activeSok || activeSok.tugas_wbs.length === 0) return;
    const totalHours = activeSok.tugas_wbs.reduce(
      (acc, w) => acc + (w.total_jam_orang_standar || 1),
      0
    );
    const updatedWbs = activeSok.tugas_wbs.map((w) => ({
      ...w,
      bobot_pct: Number(
        (((w.total_jam_orang_standar || 1) / totalHours) * 100).toFixed(1)
      ),
    }));

    const updatedSok: SigapSok = {
      ...activeSok,
      tugas_wbs: updatedWbs,
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updatedSok,
      `Fase 3 Mandor: Menormalisasi bobot % WBS proporsional terhadap jam-orang standar pada ${activeSok.nomor_sok}.`,
      'Bobot (%) seluruh item WBS berhasil disinkronkan (Total = 100%).'
    );
  };

  // ===========================================================================
  // 3. HANDLER PRESENSI QR, LOG HARIAN, FOTO SEBELUM/SESUDAH & PROGRES BERBOBOT
  // ===========================================================================
  const [isTimeLockDrawerOpen, setIsTimeLockDrawerOpen] = useState<boolean>(false);
  const [mandorReportStartLock, setMandorReportStartLock] = useState<{
    ms: number;
    wib: string;
  }>(() => {
    const ms = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(ms));
    return {
      ms,
      wib: `${parts.dateStr} ${parts.timeStr} WIB`,
    };
  });
  const [frozenReportCompletion, setFrozenReportCompletion] = useState<{
    ms: number;
    wib: string;
  } | null>(null);
  const [, setLatestMandorTimeSnapshot] =
    useState<TimeLockSnapshot | null>(null);

  const handleResetMandorReportTimer = () => {
    const ms = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(ms));
    setMandorReportStartLock({
      ms,
      wib: `${parts.dateStr} ${parts.timeStr} WIB`,
    });
    setFrozenReportCompletion(null);
  };

  const [selectedWbsIdForLog, setSelectedWbsIdForLog] = useState<string>('');
  const [newProgressPctInput, setNewProgressPctInput] = useState<number>(100);
  const [catatanHarianInput, setCatatanHarianInput] = useState<string>('');
  const [qrScanMode, setQrScanMode] = useState<
    'SELF_WORKER_QR' | 'MANDOR_COLLECTIVE_QR'
  >('MANDOR_COLLECTIVE_QR');
  const [activeQrToken, setActiveQrToken] = useState<string>(
    () => `SIGAP-QR-${evalDate.replace(/-/g, '')}-OFC-001`
  );
  const [fotoSebelumInput, setFotoSebelumInput] = useState<string>(
    PRESET_BEFORE_PHOTOS[0].url
  );
  const [fotoSesudahInput, setFotoSesudahInput] = useState<string>(
    PRESET_AFTER_PHOTOS[0].url
  );

  const activeWbsItemForLog = useMemo(() => {
    if (!activeSok || activeSok.tugas_wbs.length === 0) return null;
    return (
      activeSok.tugas_wbs.find((w) => w.id === selectedWbsIdForLog) ||
      activeSok.tugas_wbs[0]
    );
  }, [activeSok, selectedWbsIdForLog]);

  const handleSimulateQrPresensiScan = () => {
    if (!activeSok) return;
    const rand = Math.floor(1000 + Math.random() * 8999);
    const token = `SIGAP-QR-${evalDate.replace(/-/g, '')}-${
      activeSok.site_code
    }-${rand}`;
    setActiveQrToken(token);
    onShowToast(
      `Presensi QR berhasil dipindai (${
        qrScanMode === 'MANDOR_COLLECTIVE_QR'
          ? 'Scan Kolektif oleh Mandor'
          : 'Scan Mandiri Pekerja'
      }): ${token}`
    );
  };

  const handleSubmitDailyProgressLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSok || !activeWbsItemForLog) return;

    // Pastikan pekerjaan berisiko memiliki izin SHE
    if (
      activeSok.asesmen_rab?.is_pekerjaan_berisiko &&
      activeSok.asesmen_rab.status_izin_she !== 'TERBIT'
    ) {
      onShowToast(
        'DIBLOKIR SHE: Tidak dapat mencatat progres eksekusi sebelum Izin Kerja SHE diterbitkan!'
      );
      return;
    }

    if (!catatanHarianInput.trim()) {
      onShowToast('Catatan harian pelaksanaan pekerjaan wajib diisi.');
      return;
    }

    const prevWbsPct = activeWbsItemForLog.progres_pct || 0;
    const clampedNextPct = Math.min(100, Math.max(0, newProgressPctInput));

    const updatedWbsList = activeSok.tugas_wbs.map((w) =>
      w.id === activeWbsItemForLog.id
        ? { ...w, progres_pct: clampedNextPct }
        : w
    );

    const newWeightedTotal = calculateWeightedSokProgress(updatedWbsList);

    const newLogProgres: SigapLogProgres = {
      id: `prog-${Date.now()}`,
      sok_id: activeSok.id,
      wbs_task_id: activeWbsItemForLog.id,
      tanggal: evalDate,
      pelapor_nama: userName,
      pelapor_peran: sigapActorRole,
      progres_sebelum_pct: prevWbsPct,
      progres_sesudah_pct: clampedNextPct,
      catatan_harian: `[${
        qrScanMode === 'MANDOR_COLLECTIVE_QR'
          ? 'Presensi QR Kolektif Mandor'
          : 'Presensi QR Pekerja'
      }] ${catatanHarianInput.trim()}`,
      foto_sebelum_url: fotoSebelumInput.trim() || null,
      foto_sesudah_url: fotoSesudahInput.trim() || null,
      qr_presensi_token: activeQrToken,
      created_at: nowTimeLabel,
    };

    // Jika progres berbobot mencapai 100%, otomatis tawarkan transisi ke Menunggu Verifikasi
    const shouldMoveToVerify =
      newWeightedTotal >= 100 &&
      (activeSok.status === 'Berjalan' || activeSok.status === 'Terjadwal');

    const nextStatus: SigapSokStatus = shouldMoveToVerify
      ? 'Menunggu Verifikasi'
      : activeSok.status === 'Terjadwal'
      ? 'Berjalan'
      : activeSok.status;

    const nextApprovalLogs = [...activeSok.log_persetujuan];
    if (nextStatus !== activeSok.status) {
      nextApprovalLogs.push({
        id: `log-f3-prog-${Date.now()}`,
        sok_id: activeSok.id,
        nomor_sok: activeSok.nomor_sok,
        tahap: 'Fase 3: Pelaporan Progres Lapangan & Bukti Kerja',
        status_sebelum: activeSok.status,
        status_sesudah: nextStatus,
        pelaku_nama: userName,
        pelaku_peran: sigapActorRole,
        keputusan:
          nextStatus === 'Menunggu Verifikasi'
            ? 'Progres Berbobot Mencapai 100% -> Menunggu Verifikasi Pemohon'
            : 'Eksekusi Lapangan Dimulai -> Status: Berjalan',
        alasan: `Progres berbobot SOK kini ${newWeightedTotal}%. Bukti foto sebelum/sesudah dan presensi QR (${activeQrToken}) tercatat.`,
        waktu: nowTimeLabel,
      });
    }

    const updatedSok: SigapSok = {
      ...activeSok,
      status: nextStatus,
      tugas_wbs: updatedWbsList,
      log_progres: [newLogProgres, ...activeSok.log_progres],
      log_persetujuan: nextApprovalLogs,
      updated_at: nowTimeLabel,
    };

    const freezeEndMs = getSyncedNowMs();
    const freezeEndParts = getSyncedWibParts(new Date(freezeEndMs));
    setFrozenReportCompletion({
      ms: freezeEndMs,
      wib: `${freezeEndParts.dateStr} ${freezeEndParts.timeStr} WIB`,
    });

    onUpdateSok(
      updatedSok,
      `Fase 3 Log Harian: ${userName} melaporkan progres WBS "${activeWbsItemForLog.nama_tugas}" (${prevWbsPct}% -> ${clampedNextPct}%). Progres Berbobot SOK: ${newWeightedTotal}%.`,
      `Log harian & foto Before/After tersimpan! Progres berbobot SOK kini ${newWeightedTotal}%.`
    );

    setCatatanHarianInput('');
  };

  // ===========================================================================
  // 4. HANDLER VERIFIKASI PEMOHON (RATING 1-5) & PENUTUPAN SOK (STAFF GA)
  // ===========================================================================
  const [ratingPemohonInput, setRatingPemohonInput] = useState<number>(5);
  const [hasilSesuaiInput, setHasilSesuaiInput] = useState<boolean>(true);
  const [ulasanPemohonInput, setUlasanPemohonInput] = useState<string>(
    'Pekerjaan selesai tepat waktu, area bersih kembali, dan hasil sesuai dengan spesifikasi yang diharapkan.'
  );
  const [catatanPenutupanGaInput, setCatatanPenutupanGaInput] =
    useState<string>(
      'Seluruh WBS 100%, foto Before/After lengkap, rating pemohon tercatat, dan biaya aktual sesuai RAB.'
    );

  const handleVerifyByPemohon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSok) return;

    const verifikasiBaru: SigapVerifikasiPenutupan = {
      id: activeSok.verifikasi_penutupan?.id || `ver-${Date.now()}`,
      sok_id: activeSok.id,
      verified_by_pemohon: activeSok.pemohon_nama || userName,
      verified_at: nowTimeLabel,
      hasil_sesuai_harapan: hasilSesuaiInput,
      rating_pemohon: ratingPemohonInput,
      ulasan_pemohon: ulasanPemohonInput.trim(),
      closed_by_ga: activeSok.verifikasi_penutupan?.closed_by_ga || null,
      closed_at: activeSok.verifikasi_penutupan?.closed_at || null,
      catatan_penutupan_ga:
        activeSok.verifikasi_penutupan?.catatan_penutupan_ga || null,
    };

    const nextStatus: SigapSokStatus = hasilSesuaiInput
      ? 'Selesai'
      : 'Berjalan';

    const newLog: SigapLogPersetujuan = {
      id: `log-ver-${Date.now()}`,
      sok_id: activeSok.id,
      nomor_sok: activeSok.nomor_sok,
      tahap: 'Fase 3: Verifikasi Hasil & Rating oleh Pemohon',
      status_sebelum: activeSok.status,
      status_sesudah: nextStatus,
      pelaku_nama: activeSok.pemohon_nama || userName,
      pelaku_peran: 'PEMOHON',
      keputusan: hasilSesuaiInput
        ? `Verifikasi Diterima (Rating ${ratingPemohonInput}/5 Bintang) -> Selesai`
        : 'Hasil Belum Sesuai Harapan -> Dikembalikan ke Eksekusi (Berjalan)',
      alasan: ulasanPemohonInput.trim(),
      waktu: nowTimeLabel,
    };

    const updatedSok: SigapSok = {
      ...activeSok,
      status: nextStatus,
      verifikasi_penutupan: verifikasiBaru,
      log_persetujuan: [...activeSok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updatedSok,
      `Fase 3 Verifikasi Pemohon: ${activeSok.nomor_sok} diverifikasi dengan rating ${ratingPemohonInput}/5 bintang -> Status: ${nextStatus}.`,
      `Verifikasi Pemohon (${ratingPemohonInput} Bintang) berhasil disimpan -> Status SOK: ${nextStatus}.`
    );
  };

  const handleCloseSokByGa = () => {
    if (!activeSok) return;
    if (activeSok.status !== 'Selesai') {
      onShowToast(
        'SOK harus diverifikasi oleh Pemohon (status Selesai) terlebih dahulu sebelum ditutup oleh Staff GA Operational.'
      );
      return;
    }

    const updatedVerifikasi: SigapVerifikasiPenutupan = {
      id: activeSok.verifikasi_penutupan?.id || `ver-${Date.now()}`,
      sok_id: activeSok.id,
      verified_by_pemohon:
        activeSok.verifikasi_penutupan?.verified_by_pemohon ||
        activeSok.pemohon_nama,
      verified_at:
        activeSok.verifikasi_penutupan?.verified_at || nowTimeLabel,
      hasil_sesuai_harapan: true,
      rating_pemohon: activeSok.verifikasi_penutupan?.rating_pemohon || 5,
      ulasan_pemohon:
        activeSok.verifikasi_penutupan?.ulasan_pemohon ||
        'Hasil pekerjaan sesuai harapan.',
      closed_by_ga: userName,
      closed_at: nowTimeLabel,
      catatan_penutupan_ga: catatanPenutupanGaInput.trim(),
    };

    const newLog: SigapLogPersetujuan = {
      id: `log-close-${Date.now()}`,
      sok_id: activeSok.id,
      nomor_sok: activeSok.nomor_sok,
      tahap: 'Fase 3: Penutupan Akhir SOK (Staff GA Operational)',
      status_sebelum: activeSok.status,
      status_sesudah: 'Ditutup',
      pelaku_nama: userName,
      pelaku_peran: 'STAFF_GA_OPERATIONAL',
      keputusan: 'SOK Resmi Ditutup (Closed)',
      alasan: catatanPenutupanGaInput.trim(),
      waktu: nowTimeLabel,
    };

    const updatedSok: SigapSok = {
      ...activeSok,
      status: 'Ditutup',
      verifikasi_penutupan: updatedVerifikasi,
      log_persetujuan: [...activeSok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updatedSok,
      `Fase 3 Penutupan SOK: Staff GA Operational (${userName}) menutup resmi SOK ${activeSok.nomor_sok}.`,
      `SOK ${activeSok.nomor_sok} resmi DITUTUP.`
    );
  };

  return (
    <div className="space-y-6">
      {/* HEADER & DASHBOARD EKSEKUSI LAPANGAN FASE 3 */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-extrabold tracking-wide">
                SIGAP · FASE 3 (EKSEKUSI LAPANGAN &amp; PROGRES BERBOBOT)
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-extrabold">
                Mandor = SETARA ADMIN · Presensi QR · Foto Before/After · Izin Kerja SHE
              </span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Pusat Komando Eksekusi SOK, Pembagian Tugas Mandor &amp; Progres Berbobot (&Sigma; Bobot &times; % Selesai)
            </h3>
            <p className="text-xs text-slate-600">
              Mengintegrasikan penerbitan Perintah Kerja (SPK Internal), Izin Kerja SHE untuk pekerjaan berisiko, pembagian tugas harian WBS oleh Mandor, presensi QR lapangan, log foto Sebelum/Sesudah, hingga verifikasi &amp; rating Pemohon.
            </p>
          </div>

          {/* Rumus Baku Progres Berbobot */}
          <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-3.5 min-w-[290px] text-xs space-y-1">
            <div className="text-[10px] font-extrabold text-[#1D4ED8] uppercase tracking-wider">
              Rumus Progres Berbobot Fase 3
            </div>
            <div className="font-mono font-extrabold text-slate-900">
              Progres SOK (%) = &Sigma; (Bobot WBS &times; % Selesai)
            </div>
            <div className="text-[11px] text-slate-600">
              Rata-rata Progres SOK Aktif:{' '}
              <strong className="text-[#1D4ED8]">{fase3Metrics.avgProgress}%</strong>
            </div>
          </div>
        </div>

        {/* 5 Kartu Statistik Ringkas Dashboard Fase 3 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-blue-800">
              <span>TERJADWAL / BERJALAN</span>
              <Play className="w-3.5 h-3.5 text-[#1D4ED8]" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {fase3Metrics.runningCount} <span className="text-xs font-bold">SOK</span>
            </div>
            <div className="text-[10px] text-slate-600 mt-0.5">
              Aktif dieksekusi di lapangan
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-800">
              <span>RATA-RATA PROGRES</span>
              <Layers className="w-3.5 h-3.5 text-emerald-700" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-900 mt-1">
              {fase3Metrics.avgProgress}%
            </div>
            <div className="text-[10px] text-emerald-700 mt-0.5">
              Tertimbang otomatis dari WBS
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-200">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-red-800">
              <span>IZIN KERJA SHE TERBIT</span>
              <Shield className="w-3.5 h-3.5 text-red-600" />
            </div>
            <div className="text-2xl font-extrabold text-red-900 mt-1">
              {fase3Metrics.shePermitCount}{' '}
              <span className="text-xs font-bold">Permit</span>
            </div>
            <div className="text-[10px] text-red-700 mt-0.5">
              Wajib sebelum kerja berisiko
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-purple-900">
              <span>PRESENSI QR TERCATAT</span>
              <QrCode className="w-3.5 h-3.5 text-purple-700" />
            </div>
            <div className="text-2xl font-extrabold text-purple-900 mt-1">
              {fase3Metrics.totalQrLogs}{' '}
              <span className="text-xs font-bold">Scan</span>
            </div>
            <div className="text-[10px] text-purple-700 mt-0.5">
              Mandiri &amp; kolektif Mandor
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-teal-900">
              <span>VERIFIKASI / SELESAI</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
            </div>
            <div className="text-2xl font-extrabold text-teal-900 mt-1">
              {fase3Metrics.waitingVerifyCount + fase3Metrics.completedCount}{' '}
              <span className="text-xs font-bold">SOK</span>
            </div>
            <div className="text-[10px] text-teal-700 mt-0.5">
              {fase3Metrics.waitingVerifyCount} tunggu verifikasi · {fase3Metrics.completedCount} selesai
            </div>
          </div>
        </div>
      </div>

      {/* BARIS PEMILIHAN SOK & NAVIGASI 4 SUB-FITUR FASE 3 */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5">
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1">
              Pilih SOK Eksekusi Lapangan:
            </label>
            <select
              value={activeSok?.id || ''}
              onChange={(e) => setSelectedSokId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-300 font-extrabold text-xs text-slate-900 cursor-pointer"
            >
              {fase3Soks.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nomor_sok} [{s.status}] — {s.judul_pekerjaan} (Progres:{' '}
                  {calculateWeightedSokProgress(s.tugas_wbs)}%)
                </option>
              ))}
            </select>
          </div>

          {/* Progress Bar Berbobot Real-Time SOK Terpilih */}
          {activeSok && (
            <div className="lg:col-span-7 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-extrabold text-[#1D4ED8]">
                    {activeSok.nomor_sok}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-300 font-extrabold text-[10px] text-slate-800">
                    Status: {activeSok.status}
                  </span>
                  {activeSok.asesmen_rab?.is_pekerjaan_berisiko && (
                    <span
                      className={`px-2 py-0.5 rounded-full font-extrabold text-[10px] ${
                        activeSok.asesmen_rab.status_izin_she === 'TERBIT'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      SHE: {activeSok.asesmen_rab.status_izin_she}
                    </span>
                  )}
                </div>
                <span className="font-mono font-extrabold text-sm text-[#1D4ED8]">
                  Progres Berbobot: {activeSokWeightedProgress}%
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#1D4ED8] to-emerald-500 transition-all duration-300"
                  style={{ width: `${activeSokWeightedProgress}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500">
                <span>
                  Area: <strong>{activeSok.site_code}</strong> ({activeSok.lokasi_aset_spesifik})
                </span>
                <span>
                  Target Selesai: <strong>{activeSok.target_selesai}</strong> · Personil:{' '}
                  <strong>{activeSok.alokasi_sumber_daya.length} orang</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 4 Tombol Sub-Modul Fase 3 + Tombol Drawer Time Lock Mandor (Grid Terstruktur Warna MyIPG) */}
        <div className="pt-3 border-t border-[#DBEAFE]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => setActiveSubView('PERINTAH_KERJA_SHE')}
              className={`h-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer transition-all border ${
                activeSubView === 'PERINTAH_KERJA_SHE'
                  ? 'bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white border-[#1D4ED8] shadow-[0_4px_12px_rgba(29,78,216,0.28)]'
                  : 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] hover:bg-[#DBEAFE]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Shield className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div
                    className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                      activeSubView === 'PERINTAH_KERJA_SHE' ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    Tahap 1 · Safety
                  </div>
                  <div className="text-xs font-extrabold truncate mt-0.5">
                    Perintah Kerja &amp; SHE
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubView('MANDOR_TUGAS_WBS')}
              className={`h-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer transition-all border ${
                activeSubView === 'MANDOR_TUGAS_WBS'
                  ? 'bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white border-[#1D4ED8] shadow-[0_4px_12px_rgba(29,78,216,0.28)]'
                  : 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] hover:bg-[#DBEAFE]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <ClipboardList className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div
                    className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                      activeSubView === 'MANDOR_TUGAS_WBS' ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    Tahap 2 · Mandor
                  </div>
                  <div className="text-xs font-extrabold truncate mt-0.5">
                    Pembagian Tugas WBS
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                  activeSubView === 'MANDOR_TUGAS_WBS'
                    ? 'bg-white text-[#1D4ED8]'
                    : 'bg-white text-[#1E3A8A] border border-[#BFDBFE]'
                }`}
              >
                {activeSok?.tugas_wbs.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubView('QR_LOG_HARIAN_FOTO')}
              className={`h-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer transition-all border ${
                activeSubView === 'QR_LOG_HARIAN_FOTO'
                  ? 'bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white border-[#1D4ED8] shadow-[0_4px_12px_rgba(29,78,216,0.28)]'
                  : 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] hover:bg-[#DBEAFE]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Camera className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div
                    className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                      activeSubView === 'QR_LOG_HARIAN_FOTO' ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    Tahap 3 · Lapangan
                  </div>
                  <div className="text-xs font-extrabold truncate mt-0.5">
                    Presensi QR &amp; Log Foto
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                  activeSubView === 'QR_LOG_HARIAN_FOTO'
                    ? 'bg-white text-[#1D4ED8]'
                    : 'bg-white text-[#1E3A8A] border border-[#BFDBFE]'
                }`}
              >
                {activeSok?.log_progres.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubView('VERIFIKASI_PENUTUPAN')}
              className={`h-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer transition-all border ${
                activeSubView === 'VERIFIKASI_PENUTUPAN'
                  ? 'bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white border-[#1D4ED8] shadow-[0_4px_12px_rgba(29,78,216,0.28)]'
                  : 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] hover:bg-[#DBEAFE]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Star className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div
                    className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                      activeSubView === 'VERIFIKASI_PENUTUPAN' ? 'text-blue-100' : 'text-[#2563EB]'
                    }`}
                  >
                    Tahap 4 · Serah Terima
                  </div>
                  <div className="text-xs font-extrabold truncate mt-0.5">
                    Verifikasi &amp; Penutupan
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsTimeLockDrawerOpen(true)}
              className="h-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer bg-gradient-to-r from-[#0284C7] to-[#1D4ED8] text-white border border-[#0284C7] shadow-[0_4px_14px_rgba(2,132,199,0.25)] hover:opacity-95 transition-all"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[9px] font-bold uppercase tracking-wider leading-none text-sky-100">
                    Audit Waktu
                  </div>
                  <div className="text-xs font-extrabold truncate mt-0.5">
                    Drawer Time Lock
                  </div>
                </div>
              </div>
              <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-extrabold shrink-0">
                Log
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          SUB-VIEW 1: PERINTAH KERJA (MANAJER IRGA) & IZIN KERJA SHE (SAFETY)
          ===================================================================== */}
      {activeSok && activeSubView === 'PERINTAH_KERJA_SHE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Panel Kiri: Izin Kerja SHE (Safety Working Permit) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-extrabold">
                  OTORITAS SHE · SAFETY WORKING PERMIT
                </span>
                <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                  Pemeriksaan K3 &amp; Izin Kerja SHE Pra-Eksekusi
                </h4>
              </div>
              <Shield className="w-5 h-5 text-red-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">
                  Status Risiko Pekerjaan:
                </span>
                {activeSok.asesmen_rab?.is_pekerjaan_berisiko ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 font-extrabold text-[10px]">
                    BERISIKO TINGGI (WAJIB IZIN SHE)
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                    RISIKO STANDAR (NON-PERMIT)
                  </span>
                )}
              </div>

              <div className="text-[11px] text-slate-600">
                <strong>Daftar Bahaya/Risiko K3 Teridentifikasi:</strong>{' '}
                {(activeSok.asesmen_rab?.checklist_risiko || []).join(', ') ||
                  'Risiko operasional ringan standar'}
              </div>

              <div className="text-[11px] text-slate-600">
                <strong>Nomor Izin Kerja SHE:</strong>{' '}
                <span className="font-mono font-extrabold text-slate-900">
                  {activeSok.asesmen_rab?.nomor_izin_kerja_she ||
                    'BELUM DITERBITKAN'}
                </span>{' '}
                ({activeSok.asesmen_rab?.status_izin_she || 'TIDAK_DIPERLUKAN'})
              </div>
            </div>

            {/* Checklist K3 Sebelum Terbit Izin SHE */}
            <div className="space-y-2">
              <div className="font-extrabold text-slate-800">
                Checklist Kesiapan Keselamatan Kerja (SHE):
              </div>
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sheChecklistConfirmed.apd_lengkap}
                  onChange={(e) =>
                    setSheChecklistConfirmed({
                      ...sheChecklistConfirmed,
                      apd_lengkap: e.target.checked,
                    })
                  }
                />
                <span className="font-bold text-slate-800">
                  APD Wajib (Helm, Safety Shoes, Sarung Tangan / Body Harness) Lengkap &amp; Layak
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sheChecklistConfirmed.loto_terpasang}
                  onChange={(e) =>
                    setSheChecklistConfirmed({
                      ...sheChecklistConfirmed,
                      loto_terpasang: e.target.checked,
                    })
                  }
                />
                <span className="font-bold text-slate-800">
                  Isolasi Energi / Lockout-Tagout (LOTO) &amp; Barikade Area Kerja Terpasang
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sheChecklistConfirmed.briefing_k3}
                  onChange={(e) =>
                    setSheChecklistConfirmed({
                      ...sheChecklistConfirmed,
                      briefing_k3: e.target.checked,
                    })
                  }
                />
                <span className="font-bold text-slate-800">
                  Safety Briefing / Toolbox Meeting Bersama Mandor &amp; Pelaksana Selesai
                </span>
              </label>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan Verifikasi Officer SHE
                </label>
                <input
                  type="text"
                  value={sheChecklistConfirmed.catatan_she}
                  onChange={(e) =>
                    setSheChecklistConfirmed({
                      ...sheChecklistConfirmed,
                      catatan_she: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-medium"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleIssueShePermitFase3}
              className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              <span>
                {activeSok.asesmen_rab?.status_izin_she === 'TERBIT'
                  ? 'Perbarui / Terbitkan Ulang Izin Kerja SHE'
                  : 'Terbitkan Izin Kerja SHE (Working Permit)'}
              </span>
            </button>
          </div>

          {/* Panel Kanan: Dokumen Perintah Kerja (SPK Internal Manajer IRGA) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] border border-blue-200 text-[10px] font-extrabold">
                  OTORITAS MANAJER IRGA · PERINTAH KERJA RESMI
                </span>
                <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                  Surat Perintah Kerja (SPK Internal) &amp; Mulai Eksekusi SOK
                </h4>
              </div>
              <FileText className="w-5 h-5 text-[#1D4ED8]" />
            </div>

            {/* Kartu Pratinjau Dokumen Perintah Kerja */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div>
                  <div className="text-[10px] font-extrabold text-slate-500">
                    DOKUMEN PERINTAH KERJA SIGAP — DIVISI iRGA
                  </div>
                  <div className="font-mono font-extrabold text-sm text-[#1D4ED8]">
                    SPK-IRGA/{evalDate.slice(0, 4)}/{evalDate.slice(5, 7)}/
                    {activeSok.nomor_sok.slice(-4)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-white border border-slate-300 font-mono font-extrabold text-[11px]">
                  Ref: {activeSok.nomor_sok}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500">Pemohon / Divisi:</span>
                  <div className="font-bold text-slate-900">
                    {activeSok.pemohon_nama} ({activeSok.divisi_nama})
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Lokasi / Area Aset:</span>
                  <div className="font-bold text-slate-900">
                    {activeSok.site_code} — {activeSok.lokasi_aset_spesifik}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Total Anggaran RAB:</span>
                  <div className="font-mono font-extrabold text-slate-900">
                    Rp{' '}
                    {Math.round(
                      activeSok.asesmen_rab?.total_rab_rp || 0
                    ).toLocaleString('id-ID')}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Total Jam-Orang WBS:</span>
                  <div className="font-mono font-extrabold text-slate-900">
                    {activeSok.asesmen_rab?.total_jam_orang_standar || 0} Jam-Orang
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <div className="text-[10px] font-extrabold text-slate-500 uppercase">
                  Hasil Akhir yang Diharapkan (Target Verifikasi):
                </div>
                <div className="font-bold text-slate-800 mt-0.5">
                  {activeSok.hasil_diharapkan}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-extrabold text-slate-500 uppercase">
                  Tim Pelaksana &amp; Mandor Penanggung Jawab:
                </div>
                {activeSok.alokasi_sumber_daya.length === 0 ? (
                  <div className="text-amber-700 font-bold">
                    Belum ada personil dialokasikan (Silakan alokasikan di tab Fase 2 WLA-FTE).
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {activeSok.alokasi_sumber_daya.map((al) => (
                      <span
                        key={al.id}
                        className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-800"
                      >
                        {al.manpower_code} · {al.manpower_name} ({al.jam_orang_dialokasikan} j/o)
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleIssueWorkOrderStartSok}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>
                {activeSok.status === 'Berjalan'
                  ? 'Perintah Kerja Sudah Aktif (Status: Berjalan)'
                  : 'Terbitkan Perintah Kerja & Mulai Eksekusi SOK'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 2: PEMBAGIAN TUGAS HARIAN WBS OLEH MANDOR (SETARA ADMIN)
          ===================================================================== */}
      {activeSok && activeSubView === 'MANDOR_TUGAS_WBS' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-extrabold">
                MANDOR = LEADER LAPANGAN (LEVEL SETARA ADMIN)
              </span>
              <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                Pembagian Tugas Harian WBS &amp; Kalkulasi Bobot Progres ({activeSok.nomor_sok})
              </h4>
              <p className="text-xs text-slate-500">
                Mandor membagi item pekerjaan WBS kepada pekerja pelaksana dan memantau kontribusi progres berbobot tiap tugas.
              </p>
            </div>

            <button
              type="button"
              onClick={handleNormalizeWbsWeights}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold cursor-pointer self-start"
            >
              Sinkronkan Bobot (%) Proporsional Jam-Orang
            </button>
          </div>

          {activeSok.tugas_wbs.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-slate-500">
              Belum ada rincian tugas WBS pada SOK ini. Tambahkan item WBS pada tahap M2 Triase &amp; Asesmen.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">#</th>
                    <th className="py-2.5 px-3 font-bold">Rincian Tugas WBS</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">
                      Volume &amp; Jam-Orang
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-right">
                      Bobot (%)
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-right">
                      % Selesai
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-right">
                      Kontribusi Berbobot
                    </th>
                    <th className="py-2.5 px-3 font-bold">
                      Penugasan Pekerja oleh Mandor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeSok.tugas_wbs.map((wbs) => {
                    const weightedContrib = Number(
                      (((wbs.bobot_pct || 0) * (wbs.progres_pct || 0)) / 100).toFixed(1)
                    );
                    const candidateWorkers =
                      activeSok.alokasi_sumber_daya.length > 0
                        ? activeSok.alokasi_sumber_daya
                        : manpowerList.slice(0, 4).map((m) => ({
                            id: m.id,
                            sok_id: activeSok.id,
                            manpower_code: m.manpower_code,
                            manpower_name: m.full_name,
                            supplier_code: m.supplier_code,
                            origin_site_code: m.site_code,
                            peran_penugasan: 'PEKERJA_PELAKSANA' as const,
                            jam_orang_dialokasikan: 4,
                            fte_load_sok: 0.03,
                            sisa_kapasitas_fte_saat_alokasi: 0.25,
                            assigned_by: userName,
                            assigned_at: nowTimeLabel,
                          }));

                    return (
                      <tr key={wbs.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono font-extrabold text-slate-500">
                          {wbs.urutan}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900">
                            {wbs.nama_tugas}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Katalog: {wbs.kode_katalog || 'Custom'} · Kompetensi:{' '}
                            {wbs.kompetensi_dibutuhkan.join(', ') || 'Umum'}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono">
                          <div className="font-bold text-slate-900">
                            {wbs.volume} {wbs.satuan}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {wbs.total_jam_orang_standar} jam-orang
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono font-extrabold text-slate-800">
                          {wbs.bobot_pct}%
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono">
                          <span
                            className={`px-2 py-0.5 rounded-lg font-extrabold ${
                              wbs.progres_pct >= 100
                                ? 'bg-emerald-100 text-emerald-800'
                                : wbs.progres_pct > 0
                                ? 'bg-blue-100 text-[#1D4ED8]'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {wbs.progres_pct}%
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono font-extrabold text-emerald-700">
                          +{weightedContrib}%
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {candidateWorkers.map((cw) => {
                              const isAssigned =
                                wbs.assigned_manpower_codes.includes(
                                  cw.manpower_code
                                );
                              return (
                                <button
                                  key={cw.manpower_code}
                                  type="button"
                                  onClick={() =>
                                    handleAssignWorkerToWbsTask(
                                      wbs.id,
                                      cw.manpower_code
                                    )
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer transition-all ${
                                    isAssigned
                                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  {isAssigned ? '✓ ' : '+ '}
                                  {cw.manpower_code}
                                </button>
                              );
                            })}
                          </div>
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

      {/* =====================================================================
          SUB-VIEW 3: PRESENSI QR, LOG HARIAN & FOTO SEBELUM / SESUDAH
          + AUTO-DETECT & AUTO-STOP TIME LOCK MANDOR / LEADER LAPANGAN
          ===================================================================== */}
      {activeSok && activeSubView === 'QR_LOG_HARIAN_FOTO' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kolom Kiri (5 Kolom): Form Input Presensi QR, Progres WBS & Foto Before/After */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-[#DBEAFE] shadow-[0_8px_24px_rgba(29,78,216,0.06)] space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-[#DBEAFE] pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white text-[10px] font-extrabold">
                  MANDOR / LEADER LAPANGAN · AUTO-DETECT TIME LOCK
                </span>
                <h4 className="text-sm font-extrabold text-[#0F172A] mt-1">
                  Input Laporan Progres Harian &amp; Foto Sebelum/Sesudah
                </h4>
              </div>

              {frozenReportCompletion && (
                <button
                  type="button"
                  onClick={handleResetMandorReportTimer}
                  className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] font-extrabold text-[10px] flex items-center gap-1 cursor-pointer shrink-0"
                  title="Mulai sesi laporan progres harian baru"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Laporan Baru</span>
                </button>
              )}
            </div>

            {/* TaskTimeTracker Live Counter & Auto-Freeze WIB untuk Laporan Progres Harian Mandor */}
            <TaskTimeTracker
              taskTitle={`Laporan Progres Harian: ${
                activeWbsItemForLog?.nama_tugas || activeSok.judul_pekerjaan
              }`}
              taskCode={activeSok.nomor_sok}
              taskType="LAPORAN_PROGRES_MANDOR"
              actorName={userName}
              actorRole="Mandor / Leader Lapangan"
              initialStartTimeWib={mandorReportStartLock.wib}
              initialStartMs={mandorReportStartLock.ms}
              completedTimeWib={frozenReportCompletion?.wib || null}
              completedMs={frozenReportCompletion?.ms || null}
              isFrozenCompleted={Boolean(frozenReportCompletion)}
              currentProgressPct={newProgressPctInput}
              onTimeLockChange={setLatestMandorTimeSnapshot}
              compact
              variant="glass-blue"
            />

            <form onSubmit={handleSubmitDailyProgressLog} className="space-y-3.5">
              {/* Kotak Presensi QR */}
              <div className="p-3.5 rounded-2xl bg-[#EFF6FF]/70 border border-[#BFDBFE] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#1E3A8A] flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#1D4ED8]" />
                    1. Verifikasi Presensi QR Lokasi Kerja
                  </span>
                  <button
                    type="button"
                    onClick={handleSimulateQrPresensiScan}
                    className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] hover:opacity-95 text-white font-extrabold text-[10px] cursor-pointer"
                  >
                    Scan QR Baru
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setQrScanMode('MANDOR_COLLECTIVE_QR')}
                    className={`p-2 rounded-xl border text-[10px] font-extrabold cursor-pointer ${
                      qrScanMode === 'MANDOR_COLLECTIVE_QR'
                        ? 'bg-white border-[#1D4ED8] text-[#1E3A8A] shadow-2xs'
                        : 'bg-white/60 border-[#BFDBFE] text-slate-600'
                    }`}
                  >
                    Scan Kolektif Mandor (Pekerja Tanpa HP)
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrScanMode('SELF_WORKER_QR')}
                    className={`p-2 rounded-xl border text-[10px] font-extrabold cursor-pointer ${
                      qrScanMode === 'SELF_WORKER_QR'
                        ? 'bg-white border-[#1D4ED8] text-[#1E3A8A] shadow-2xs'
                        : 'bg-white/60 border-[#BFDBFE] text-slate-600'
                    }`}
                  >
                    Scan QR Mandiri Pekerja
                  </button>
                </div>

                <div className="font-mono text-[11px] font-extrabold text-[#1E3A8A] bg-white px-2.5 py-1.5 rounded-xl border border-[#BFDBFE]">
                  Token Aktif: {activeQrToken}
                </div>
              </div>

              {/* Pilih Tugas WBS & % Selesai */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  2. Pilih Item Tugas WBS yang Dilaporkan
                </label>
                <select
                  value={activeWbsItemForLog?.id || ''}
                  onChange={(e) => {
                    setSelectedWbsIdForLog(e.target.value);
                    if (frozenReportCompletion) {
                      handleResetMandorReportTimer();
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold text-slate-900"
                >
                  {activeSok.tugas_wbs.map((w) => (
                    <option key={w.id} value={w.id}>
                      #{w.urutan} {w.nama_tugas} (Bobot {w.bobot_pct}% · Saat ini:{' '}
                      {w.progres_pct}%)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    3. Capaian Progres Tugas WBS Ini (%)
                  </label>
                  <span className="font-mono font-extrabold text-sm text-[#1D4ED8]">
                    {newProgressPctInput}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={newProgressPctInput}
                  onChange={(e) =>
                    setNewProgressPctInput(Number(e.target.value))
                  }
                  className="w-full accent-[#1D4ED8] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100% (Tuntas)</span>
                </div>
              </div>

              {/* Pilihan Foto Sebelum & Sesudah */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    4. Bukti Foto Sebelum (Before)
                  </label>
                  <select
                    value={fotoSebelumInput}
                    onChange={(e) => setFotoSebelumInput(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-[11px] font-bold"
                  >
                    {PRESET_BEFORE_PHOTOS.map((p, idx) => (
                      <option key={idx} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    5. Bukti Foto Sesudah (After)
                  </label>
                  <select
                    value={fotoSesudahInput}
                    onChange={(e) => setFotoSesudahInput(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-[11px] font-bold"
                  >
                    {PRESET_AFTER_PHOTOS.map((p, idx) => (
                      <option key={idx} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  6. Catatan Harian Pelaksanaan Pekerjaan
                </label>
                <textarea
                  rows={2}
                  value={catatanHarianInput}
                  onChange={(e) => setCatatanHarianInput(e.target.value)}
                  placeholder="Contoh: Pemasangan komponen selesai 100%, pengujian fungsi normal, dan area telah dibersihkan..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0284C7] hover:opacity-95 text-white font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_16px_rgba(29,78,216,0.28)]"
              >
                <Lock className="w-4 h-4" />
                <span>Simpan Laporan Progres &amp; Berhentikan Waktu Otomatis (Freeze)</span>
              </button>
            </form>
          </div>

          {/* Kolom Kanan (7 Kolom): Riwayat Log Harian & Komparasi Visual Foto Before vs After */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-[#DBEAFE] shadow-[0_8px_24px_rgba(29,78,216,0.06)] space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#DBEAFE] pb-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-extrabold">
                  GALERI KOMPARASI BEFORE vs AFTER &amp; LOG TIME LOCK AKTUAL
                </span>
                <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                  Riwayat Eksekusi Lapangan ({activeSok.log_progres.length} Catatan)
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-extrabold text-[#1D4ED8]">
                  Total Berbobot: {activeSokWeightedProgress}%
                </span>
                <button
                  type="button"
                  onClick={() => setIsTimeLockDrawerOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] font-extrabold text-[10px] cursor-pointer"
                >
                  Buka Drawer
                </button>
              </div>
            </div>

            {activeSok.log_progres.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                Belum ada log progres harian pada SOK ini. Gunakan formulir di sebelah kiri untuk mencatat presensi QR, progres WBS, dan foto Sebelum/Sesudah.
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {activeSok.log_progres.map((log) => {
                  const linkedWbs = activeSok.tugas_wbs.find(
                    (w) => w.id === log.wbs_task_id
                  );
                  return (
                    <div
                      key={log.id}
                      className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#DBEAFE] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-extrabold text-slate-900">
                            {linkedWbs?.nama_tugas || 'Pelaksanaan Umum SOK'}
                          </span>
                          <div className="text-[10px] text-slate-500">
                            Oleh: <strong>{log.pelapor_nama}</strong> ({log.pelapor_peran}) ·{' '}
                            {log.created_at}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {log.qr_presensi_token && (
                            <span className="px-2 py-0.5 rounded-lg bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE] font-mono font-bold text-[10px]">
                              QR: {log.qr_presensi_token}
                            </span>
                          )}
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono font-extrabold text-[11px] tabular-nums">
                            {log.progres_sebelum_pct}% &rarr; {log.progres_sesudah_pct}%
                          </span>
                        </div>
                      </div>

                      {/* Rincian Time Lock Aktual (Waktu Mulai, Waktu Selesai Berhenti, & Durasi) */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-gradient-to-r from-[#EFF6FF] to-[#E0F2FE] border border-[#BFDBFE] text-[10px]">
                        <div>
                          <span className="text-[#475569] font-bold block uppercase">
                            Waktu Mulai (Auto-Detect)
                          </span>
                          <span className="font-mono font-extrabold text-[#1E3A8A] tabular-nums">
                            {log.waktu_mulai_wib || log.created_at}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] font-bold block uppercase">
                            Waktu Berhenti (Frozen)
                          </span>
                          <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                            {log.waktu_selesai_wib || log.created_at}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#475569] font-bold block uppercase">
                            Durasi Aktual &amp; Proporsi
                          </span>
                          <span className="font-mono font-extrabold text-[#1D4ED8] tabular-nums">
                            {log.durasi_aktual_label || '00:04:15'} ·{' '}
                            {log.proporsi_waktu_aktual_pct ?? log.progres_sesudah_pct}%
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
                        {log.catatan_harian}
                      </p>

                      {(log.foto_sebelum_url || log.foto_sesudah_url) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {log.foto_sebelum_url && (
                            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                              <div className="px-2.5 py-1 bg-amber-50 border-b border-amber-200 text-[10px] font-extrabold text-amber-900">
                                FOTO SEBELUM (BEFORE)
                              </div>
                              <img
                                src={log.foto_sebelum_url}
                                alt="Foto Sebelum"
                                className="w-full h-32 object-cover"
                              />
                            </div>
                          )}
                          {log.foto_sesudah_url && (
                            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                              <div className="px-2.5 py-1 bg-emerald-50 border-b border-emerald-200 text-[10px] font-extrabold text-emerald-900">
                                FOTO SESUDAH (AFTER)
                              </div>
                              <img
                                src={log.foto_sesudah_url}
                                alt="Foto Sesudah"
                                className="w-full h-32 object-cover"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-VIEW 4: VERIFIKASI HASIL PEMOHON, RATING & PENUTUPAN SOK
          ===================================================================== */}
      {activeSok && activeSubView === 'VERIFIKASI_PENUTUPAN' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kolom Kiri: Form Verifikasi & Rating oleh Pemohon */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-extrabold">
                OTORITAS PEMOHON · VERIFIKASI HASIL &amp; RATING KEPUASAN
              </span>
              <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                Verifikasi Hasil Pekerjaan terhadap Ekspektasi Awal
              </h4>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="text-[10px] font-extrabold text-slate-500 uppercase">
                Hasil yang Diharapkan Pemohon Saat Menerbitkan SOK:
              </div>
              <div className="font-bold text-slate-900">
                {activeSok.hasil_diharapkan}
              </div>
              <div className="text-[11px] text-slate-600 pt-1">
                Capaian Progres Berbobot WBS Saat Ini:{' '}
                <strong className="text-[#1D4ED8]">{activeSokWeightedProgress}%</strong>
              </div>
            </div>

            <form onSubmit={handleVerifyByPemohon} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  1. Apakah Hasil Pekerjaan Sesuai dengan Ekspektasi?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHasilSesuaiInput(true)}
                    className={`p-2.5 rounded-xl border font-extrabold cursor-pointer ${
                      hasilSesuaiInput
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    ✓ Sesuai Harapan (Terima Hasil)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasilSesuaiInput(false)}
                    className={`p-2.5 rounded-xl border font-extrabold cursor-pointer ${
                      !hasilSesuaiInput
                        ? 'bg-red-50 border-red-400 text-red-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    ✕ Belum Sesuai (Minta Perbaikan)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  2. Berikan Rating Kepuasan Pemohon (1 &ndash; 5 Bintang)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingPemohonInput(star)}
                      className={`px-3 py-2 rounded-xl border font-extrabold flex items-center gap-1 cursor-pointer ${
                        ratingPemohonInput >= star
                          ? 'bg-amber-50 border-amber-400 text-amber-700'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                      <span>{star}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  3. Ulasan / Catatan Verifikasi Pemohon
                </label>
                <textarea
                  rows={2}
                  value={ulasanPemohonInput}
                  onChange={(e) => setUlasanPemohonInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer"
              >
                Simpan Verifikasi &amp; Rating Pemohon ({ratingPemohonInput} Bintang)
              </button>
            </form>
          </div>

          {/* Kolom Kanan: Penutupan SOK oleh Staff GA Operational */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-900 border border-teal-200 text-[10px] font-extrabold">
                OTORITAS STAFF GA OPERATIONAL · PENUTUPAN SOK (CLOSING)
              </span>
              <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                Penutupan Administrasi Akhir SOK
              </h4>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status Verifikasi Pemohon:</span>
                <span className="font-extrabold text-slate-900">
                  {activeSok.verifikasi_penutupan?.verified_by_pemohon
                    ? `Terverifikasi oleh ${activeSok.verifikasi_penutupan.verified_by_pemohon} (${activeSok.verifikasi_penutupan.rating_pemohon}/5 Bintang)`
                    : 'Belum Diverifikasi Pemohon'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status Penutupan GA:</span>
                <span className="font-extrabold text-teal-800">
                  {activeSok.verifikasi_penutupan?.closed_by_ga
                    ? `Ditutup oleh ${activeSok.verifikasi_penutupan.closed_by_ga} (${activeSok.verifikasi_penutupan.closed_at})`
                    : 'Belum Ditutup'}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Catatan Penutupan &amp; Arsip SOK (Staff GA Operational)
              </label>
              <textarea
                rows={3}
                value={catatanPenutupanGaInput}
                onChange={(e) => setCatatanPenutupanGaInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              />
            </div>

            <button
              type="button"
              onClick={handleCloseSokByGa}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold cursor-pointer"
            >
              Tutup SOK Secara Resmi (Status &rarr; Ditutup)
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          SLIDE-OVER DRAWER: TASK TIME TRACKER & LOG AKTUAL MANDOR / PEMESAN
          ===================================================================== */}
      {isTimeLockDrawerOpen && activeSok && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex justify-end"
          onClick={() => setIsTimeLockDrawerOpen(false)}
        >
          <div
            className="w-full max-w-[520px] bg-white h-full shadow-2xl border-l border-[#DBEAFE] flex flex-col animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-5 border-b border-[#DBEAFE] bg-gradient-to-r from-[#EFF6FF] via-white to-[#E0F2FE] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1D4ED8] block">
                  Drawer Time Lock &amp; Pelaporan Aktual · MyIPG L-PRO
                </span>
                <h3 className="text-base font-extrabold text-[#0F172A] mt-0.5">
                  {activeSok.nomor_sok} — {activeSok.judul_pekerjaan}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTimeLockDrawerOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:text-[#1D4ED8] hover:bg-white border border-transparent hover:border-[#BFDBFE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* 1. TaskTimeTracker untuk Laporan Progres Harian Mandor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                    1. Counter Waktu Laporan Progres Harian Mandor
                  </span>
                  {frozenReportCompletion && (
                    <button
                      type="button"
                      onClick={handleResetMandorReportTimer}
                      className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-extrabold cursor-pointer"
                    >
                      Mulai Laporan Baru
                    </button>
                  )}
                </div>
                <TaskTimeTracker
                  taskTitle={`Laporan Progres Mandor: ${
                    activeWbsItemForLog?.nama_tugas || activeSok.judul_pekerjaan
                  }`}
                  taskCode={activeSok.nomor_sok}
                  taskType="LAPORAN_PROGRES_MANDOR"
                  actorName={userName}
                  actorRole="Mandor / Leader Lapangan"
                  initialStartTimeWib={mandorReportStartLock.wib}
                  initialStartMs={mandorReportStartLock.ms}
                  completedTimeWib={frozenReportCompletion?.wib || null}
                  completedMs={frozenReportCompletion?.ms || null}
                  isFrozenCompleted={Boolean(frozenReportCompletion)}
                  currentProgressPct={activeSokWeightedProgress}
                  variant="glass-blue"
                />
              </div>

              {/* 2. TaskTimeTracker untuk Pembuatan SOK oleh Pemesan */}
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E3A8A] block">
                  2. Time Lock Pembuatan Pesanan SOK (Oleh Pemesan)
                </span>
                <TaskTimeTracker
                  taskTitle={`Penerbitan SOK: ${activeSok.judul_pekerjaan}`}
                  taskCode={activeSok.nomor_sok}
                  taskType="SOK_PEMESANAN"
                  actorName={activeSok.pemohon_nama}
                  actorRole={activeSok.divisi_nama}
                  initialStartTimeWib={
                    activeSok.waktu_mulai_pembuatan_wib || activeSok.created_at
                  }
                  completedTimeWib={
                    activeSok.waktu_selesai_pembuatan_wib || activeSok.created_at
                  }
                  isFrozenCompleted={true}
                  currentProgressPct={100}
                  compact
                  variant="glass-light"
                />
              </div>

              {/* 3. Log Riwayat Waktu Aktual & Persetujuan */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E3A8A] block">
                  3. Catatan Log Waktu Aktual (Mulai &rarr; Berhenti / Frozen)
                </span>
                {activeSok.log_progres.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
                    Belum ada laporan progres harian yang di-submit.
                  </div>
                ) : (
                  activeSok.log_progres.map((lp) => (
                    <div
                      key={lp.id}
                      className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#DBEAFE] space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#0F172A]">
                          {lp.pelapor_nama} ({lp.pelapor_peran})
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono text-[10px] font-extrabold">
                          TER-FREEZE · {lp.durasi_aktual_label || '00:03:20'}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-[#1D4ED8] font-bold tabular-nums">
                        Mulai: {lp.waktu_mulai_wib || lp.created_at} &rarr; Berhenti:{' '}
                        {lp.waktu_selesai_wib || lp.created_at}
                      </div>
                      <p className="text-[11px] text-slate-600">{lp.catatan_harian}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
