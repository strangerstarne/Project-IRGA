import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Plus,
  PlusCircle,
  Lock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Shield,
  Wrench,
  Layers,
  DollarSign,
  ArrowRight,
  Building2,
  Users,
  ClipboardList,
  Sliders,
  Zap,
  RotateCcw,
  Eye,
  Trash2,
  CheckSquare,
  Briefcase,
  Search,
  History,
  BarChart3,
  Cpu,
} from 'lucide-react';
import {
  ICrewRole,
  ICrewSite,
  ICrewManpower,
  ICrewJobdesk,
  ICrewSupplier,
  ACTIVE_JOB_CATEGORIES,
  JOB_CATEGORY_LABELS,
  JobCategory,
  MyIpgDivisionRequesterRef,
} from './types';
import {
  SigapSok,
  SigapSokStatus,
  ALL_SIGAP_SOK_STATUSES,
  SigapActorRole,
  SIGAP_ROLE_DEFINITIONS,
  SigapKatalogPekerjaan,
  SigapKebijakanConfig,
  SigapUrgensi,
  SigapKlasifikasi,
  SigapAlasanPenolakanKategori,
  SigapTugasWbs,
  SigapPermintaanMaterial,
  SigapLogPersetujuan,
  SigapTabId,
} from './sigapTypes';
import {
  INITIAL_SIGAP_KATALOG_PEKERJAAN,
  INITIAL_SIGAP_KEBIJAKAN_CONFIG,
  INITIAL_SIGAP_SOK_SEED,
  generateNomorSok,
  mapICrewRoleToDefaultSigapRole,
  getAvailableSigapRolesForICrewRole,
  recalculateAsesmenAndRab,
} from './sigapSeeder';
import { SigapDashboard } from '../sigap/SigapDashboard';
import { SigapSokForm, SigapSokFormValues } from '../sigap/SigapSokForm';
import { SigapFase2WlaFte } from '../sigap/SigapFase2WlaFte';
import { SigapFase3Eksekusi } from '../sigap/SigapFase3Eksekusi';
import { SigapFase4Analitik } from '../sigap/SigapFase4Analitik';

interface SigapViewProps {
  activeRole: ICrewRole;
  userName: string;
  userNik: string;
  userJobLevelLabel?: string;
  canOrderSok?: boolean;
  isAdminPosition?: boolean;
  isAdminGa?: boolean;
  activeWorkerCode?: string;
  evalDate: string;
  wibTimeStr: string;
  sites: ICrewSite[];
  manpowerList: ICrewManpower[];
  jobdesks: ICrewJobdesk[];
  suppliers: ICrewSupplier[];
  divisionRequesters: MyIpgDivisionRequesterRef[];
  activeRequesterDivisionCode: string;
  activeSigapOrderingMenu?: 'BUAT_ORDER_BARU' | 'ORDER_SAYA';
  onSelectSigapOrderingMenu?: (menu: 'BUAT_ORDER_BARU' | 'ORDER_SAYA') => void;
  controlledTab?: SigapTabId;
  onChangeTab?: (tab: SigapTabId) => void;
  onUpdateMyOrderCount?: (count: number) => void;
  onAppendAudit: (
    entityTable: string,
    entityKey: string,
    summary: string
  ) => void;
  onShowToast: (msg: string) => void;
}

function formatRp(val: number): string {
  return Math.round(val || 0).toLocaleString('id-ID');
}

export const SigapView: React.FC<SigapViewProps> = ({
  activeRole,
  userName,
  userNik,
  userJobLevelLabel,
  canOrderSok = true,
  isAdminPosition = false,
  isAdminGa = false,
  activeWorkerCode,
  evalDate,
  wibTimeStr,
  sites,
  manpowerList,
  jobdesks,
  suppliers,
  divisionRequesters,
  activeRequesterDivisionCode,
  activeSigapOrderingMenu,
  onSelectSigapOrderingMenu,
  controlledTab,
  onChangeTab,
  onUpdateMyOrderCount,
  onAppendAudit,
  onShowToast,
}) => {
  // Sinkronisasi "Satu Otak" Level Jabatan + Role I-CREW + Jobdesk ke Peran Aktor SIGAP
  const allowedSigapRoles = useMemo(
    () => getAvailableSigapRolesForICrewRole(activeRole, userJobLevelLabel),
    [activeRole, userJobLevelLabel]
  );

  const resolveSatuOtakDefaultSigapRole = (
    role: ICrewRole,
    levelLabel?: string
  ): SigapActorRole => {
    const lv = (levelLabel || '').toUpperCase();
    if (role === 'ICREW_WORKER') return 'PEKERJA';
    if (role === 'ICREW_REQUESTER') {
      if (
        lv.includes('LEVEL 2') ||
        lv.includes('LEVEL 3') ||
        lv.includes('MANAJER') ||
        lv.includes('ASISTEN MANAJER') ||
        lv.includes('SUPERVISOR')
      ) {
        return 'ATASAN_PEMOHON';
      }
      return 'PEMOHON';
    }
    if (role === 'ICREW_STAFF') return 'STAFF_GA_OPERATIONAL';
    if (
      lv.includes('LEVEL 4') ||
      lv.includes('LEVEL 5') ||
      lv.includes('DIREKTUR') ||
      lv.includes('GENERAL MANAJER')
    ) {
      return 'TOP_MANAGEMENT';
    }
    if (
      lv.includes('LEVEL 2') ||
      lv.includes('LEVEL 3') ||
      lv.includes('MANAJER') ||
      lv.includes('ASISTEN MANAJER') ||
      role === 'ICREW_ADMIN'
    ) {
      return 'MANAJER_IRGA';
    }
    return mapICrewRoleToDefaultSigapRole(role);
  };

  const [sigapActorRole, setSigapActorRole] = useState<SigapActorRole>(() =>
    resolveSatuOtakDefaultSigapRole(activeRole, userJobLevelLabel)
  );

  useEffect(() => {
    const recommended = resolveSatuOtakDefaultSigapRole(activeRole, userJobLevelLabel);
    setSigapActorRole(recommended);
  }, [activeRole, userJobLevelLabel]);

  const rawRoleDef = SIGAP_ROLE_DEFINITIONS[sigapActorRole];

  // Seluruh jabatan Admin (termasuk Admin GA) dilarang melakukan pemesanan/pembuatan order SOK.
  // Admin GA hanya bertugas menerima order masuk dan mengolah data SOK.
  const effectiveCanOrderSok = canOrderSok && !isAdminPosition;

  const currentRoleDef = useMemo(() => {
    if (effectiveCanOrderSok) return rawRoleDef;
    const filteredTabs: SigapTabId[] = rawRoleDef.allowedFase1Tabs.filter(
      (t) => t !== 'BUAT_ORDER_BARU' && t !== 'ORDER_SAYA'
    );
    return {
      ...rawRoleDef,
      allowedFase1Tabs: filteredTabs,
    };
  }, [rawRoleDef, effectiveCanOrderSok]);

  // Tab Navigasi Fase 1 & Fase 2 (Tampil sesuai peran; Admin GA langsung ke DASHBOARD pengolahan data)
  const [activeTab, setActiveTab] = useState<SigapTabId>(() => {
    if (controlledTab && currentRoleDef.allowedFase1Tabs.includes(controlledTab)) {
      return controlledTab;
    }
    if (!effectiveCanOrderSok) return 'DASHBOARD';
    if (activeSigapOrderingMenu) return activeSigapOrderingMenu;
    return activeRole === 'ICREW_REQUESTER' ? 'BUAT_ORDER_BARU' : 'BUAT_ORDER_BARU';
  });

  useEffect(() => {
    if (
      controlledTab &&
      currentRoleDef.allowedFase1Tabs.includes(controlledTab) &&
      controlledTab !== activeTab
    ) {
      setActiveTab(controlledTab);
    }
  }, [controlledTab, currentRoleDef]);

  useEffect(() => {
    if (
      !controlledTab &&
      effectiveCanOrderSok &&
      activeSigapOrderingMenu &&
      currentRoleDef.allowedFase1Tabs.includes(activeSigapOrderingMenu)
    ) {
      setActiveTab(activeSigapOrderingMenu);
    }
  }, [controlledTab, effectiveCanOrderSok, activeSigapOrderingMenu, currentRoleDef]);

  useEffect(() => {
    if (!currentRoleDef.allowedFase1Tabs.includes(activeTab)) {
      const fallbackTab: SigapTabId =
        effectiveCanOrderSok && currentRoleDef.allowedFase1Tabs.includes('BUAT_ORDER_BARU')
          ? 'BUAT_ORDER_BARU'
          : 'DASHBOARD';
      setActiveTab(fallbackTab);
      onChangeTab?.(fallbackTab);
    }
  }, [currentRoleDef, activeTab, effectiveCanOrderSok]);

  const handleSelectSigapTab = (tab: SigapTabId) => {
    if (
      !effectiveCanOrderSok &&
      (tab === 'BUAT_ORDER_BARU' || tab === 'ORDER_SAYA')
    ) {
      onShowToast(
        'Akses Ditolak (RBAC): Seluruh jabatan Admin tidak diberikan akses untuk melakukan pemesanan SOK.'
      );
      return;
    }
    setActiveTab(tab);
    onChangeTab?.(tab);
    if (tab === 'BUAT_ORDER_BARU' || tab === 'ORDER_SAYA') {
      onSelectSigapOrderingMenu?.(tab);
    }
  };

  const [showGovernanceBanner, setShowGovernanceBanner] = useState<boolean>(false);

  // State Utama SIGAP Fase 1
  const [sokList, setSokList] = useState<SigapSok[]>(INITIAL_SIGAP_SOK_SEED);

  useEffect(() => {
    onUpdateMyOrderCount?.(sokList.length);
  }, [sokList.length, onUpdateMyOrderCount]);

  const [katalogPekerjaan, setKatalogPekerjaan] = useState<SigapKatalogPekerjaan[]>(
    INITIAL_SIGAP_KATALOG_PEKERJAAN
  );
  const [kebijakanConfig, setKebijakanConfig] = useState<SigapKebijakanConfig>(
    INITIAL_SIGAP_KEBIJAKAN_CONFIG
  );

  // Filter Dashboard
  const [statusFilter, setStatusFilter] = useState<SigapSokStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDetailSokId, setSelectedDetailSokId] = useState<string | null>(
    INITIAL_SIGAP_SOK_SEED[0]?.id || null
  );

  const selectedDetailSok = useMemo(
    () => sokList.find((s) => s.id === selectedDetailSokId) || null,
    [sokList, selectedDetailSokId]
  );

  // Hitung jumlah SOK per status untuk Dashboard Ringkas
  const sokCountByStatus = useMemo(() => {
    const counts: Record<SigapSokStatus, number> = {
      Draft: 0,
      Diajukan: 0,
      Triase: 0,
      Asesmen: 0,
      'Menunggu Keputusan': 0,
      Diterima: 0,
      Ditolak: 0,
      'Dialihkan ke HC/Vendor': 0,
      Terjadwal: 0,
      Berjalan: 0,
      'Menunggu Verifikasi': 0,
      Selesai: 0,
      Ditutup: 0,
      Ditunda: 0,
      Dibatalkan: 0,
    };
    for (const s of sokList) {
      counts[s.status] = (counts[s.status] || 0) + 1;
    }
    return counts;
  }, [sokList]);

  const filteredSokList = useMemo(() => {
    return sokList.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          s.nomor_sok.toLowerCase().includes(q) ||
          s.judul_pekerjaan.toLowerCase().includes(q) ||
          s.uraian_masalah.toLowerCase().includes(q) ||
          s.site_code.toLowerCase().includes(q) ||
          s.divisi_nama.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [sokList, statusFilter, searchQuery]);

  const nowTimeLabel = `${evalDate} ${wibTimeStr || '09:00'} WIB`;

  // ===========================================================================
  // STATE & HANDLER M1: PENERBITAN SOK & PERSETUJUAN ATASAN PEMOHON
  // ===========================================================================
  const activeDivisionRef = useMemo(
    () =>
      divisionRequesters.find(
        (d) => d.division_code === activeRequesterDivisionCode
      ) || divisionRequesters[0],
    [divisionRequesters, activeRequesterDivisionCode]
  );

  const [editingSok, setEditingSok] = useState<SigapSok | null>(null);

  const [atasanDecisionNotes, setAtasanDecisionNotes] = useState<
    Record<string, string>
  >({});

  const previewAutoNomorSok = useMemo(
    () => generateNomorSok(sokList, evalDate),
    [sokList, evalDate]
  );

  const handleCreateOrSubmitSok = (
    values: SigapSokFormValues,
    saveAsDraft: boolean
  ) => {
    if (!effectiveCanOrderSok) {
      onShowToast(
        'Akses Ditolak (RBAC): Seluruh jabatan Admin (termasuk Admin GA) tidak diberikan akses untuk melakukan pemesanan / pembuatan order SOK.'
      );
      return;
    }
    const siteObj = sites.find((st) => st.site_code === values.site_code);
    const targetStatus: SigapSokStatus = saveAsDraft ? 'Draft' : 'Diajukan';

    if (values.editingSokId) {
      // Update Draft yang dikembalikan sebelumnya
      const existing = sokList.find((s) => s.id === values.editingSokId);
      if (!existing) return;

      const timeLockNote = values.waktu_mulai_pembuatan_wib
        ? ` [Time Lock Mulai: ${values.waktu_mulai_pembuatan_wib} → Ter-Freeze: ${values.waktu_selesai_pembuatan_wib || nowTimeLabel} · Durasi: ${values.durasi_pembuatan_label || '00:00:10'}]`
        : '';

      const newLog: SigapLogPersetujuan = {
        id: `log-${Date.now()}`,
        sok_id: existing.id,
        nomor_sok: existing.nomor_sok,
        tahap: 'M1 Penerbitan SOK (Perbaikan Draft)',
        status_sebelum: existing.status,
        status_sesudah: targetStatus,
        pelaku_nama: userName,
        pelaku_peran: sigapActorRole,
        keputusan: saveAsDraft
          ? 'Disimpan sebagai Draft'
          : 'Diajukan Kembali ke Atasan Pemohon',
        alasan: `Pembaruan uraian masalah & hasil yang diharapkan: ${values.judul_pekerjaan}${timeLockNote}`,
        waktu: values.waktu_selesai_pembuatan_wib || nowTimeLabel,
      };

      const updated: SigapSok = {
        ...existing,
        judul_pekerjaan: values.judul_pekerjaan.trim(),
        uraian_masalah: values.uraian_masalah.trim(),
        hasil_diharapkan: values.hasil_diharapkan.trim(),
        site_code: values.site_code,
        site_name: siteObj?.site_name || values.site_code,
        lokasi_aset_spesifik: values.lokasi_aset_spesifik.trim(),
        kategori: values.kategori,
        urgensi: values.urgensi,
        is_darurat_jalan_dulu:
          values.urgensi === 'DARURAT' ? values.is_darurat_jalan_dulu : false,
        target_selesai: values.target_selesai,
        foto_kondisi_awal_urls:
          values.foto_kondisi_awal_urls.length > 0
            ? values.foto_kondisi_awal_urls
            : existing.foto_kondisi_awal_urls,
        atasan_pemohon_nama: values.atasan_pemohon_nama.trim(),
        status: targetStatus,
        log_persetujuan: [...existing.log_persetujuan, newLog],
        updated_at: values.waktu_selesai_pembuatan_wib || nowTimeLabel,
        waktu_mulai_pembuatan_wib:
          values.waktu_mulai_pembuatan_wib || existing.waktu_mulai_pembuatan_wib,
        waktu_selesai_pembuatan_wib:
          values.waktu_selesai_pembuatan_wib || nowTimeLabel,
        durasi_pembuatan_label:
          values.durasi_pembuatan_label || existing.durasi_pembuatan_label,
        proporsi_waktu_pembuatan_pct: 100,
      };

      setSokList((prev) =>
        prev.map((item) => (item.id === existing.id ? updated : item))
      );
      setSelectedDetailSokId(existing.id);
      setEditingSok(null);
      onAppendAudit(
        'sigap_sok',
        existing.nomor_sok,
        `Memperbarui SOK ${existing.nomor_sok} menjadi status ${targetStatus}.${timeLockNote}`
      );
      onShowToast(
        `SOK ${existing.nomor_sok} berhasil diperbarui & Time Lock ter-freeze (${values.durasi_pembuatan_label || 'Aktual'}).`
      );
    } else {
      const nomorBaru = generateNomorSok(sokList, evalDate);
      const newId = `sok-${Date.now()}`;
      const timeLockNote = values.waktu_mulai_pembuatan_wib
        ? ` [Time Lock Mulai: ${values.waktu_mulai_pembuatan_wib} → Ter-Freeze: ${values.waktu_selesai_pembuatan_wib || nowTimeLabel} · Durasi Aktual: ${values.durasi_pembuatan_label || '00:00:12'}]`
        : '';

      const initLog: SigapLogPersetujuan = {
        id: `log-${Date.now()}`,
        sok_id: newId,
        nomor_sok: nomorBaru,
        tahap: 'M1 Penerbitan SOK',
        status_sebelum: null,
        status_sesudah: targetStatus,
        pelaku_nama:
          activeDivisionRef?.requester_name || userName || 'Pemohon Divisi',
        pelaku_peran: sigapActorRole,
        keputusan: saveAsDraft
          ? 'Simpan Draft SOK (Time Lock Frozen)'
          : values.urgensi === 'DARURAT' && values.is_darurat_jalan_dulu
          ? 'Terbitkan SOK Susulan (Darurat Jalan Dulu · Time Lock Frozen)'
          : 'Terbitkan & Ajukan ke Atasan Pemohon (Time Lock Frozen)',
        alasan: `Meminta pekerjaan: ${values.judul_pekerjaan} (Target selesai: ${values.target_selesai}).${timeLockNote}`,
        waktu: values.waktu_selesai_pembuatan_wib || nowTimeLabel,
      };

      const created: SigapSok = {
        id: newId,
        nomor_sok: nomorBaru,
        tanggal_terbit: evalDate,
        divisi_kode: activeDivisionRef?.division_code || 'DIV-LOG',
        divisi_nama: activeDivisionRef?.division_name || 'Divisi Operasional',
        pemohon_nik:
          userNik || activeDivisionRef?.requester_employee_id || 'IPG-26-0801',
        pemohon_nama: activeDivisionRef?.requester_name || userName,
        pemohon_telepon: activeDivisionRef?.requester_phone || '0812-9000-0001',
        atasan_pemohon_nama: values.atasan_pemohon_nama.trim(),
        judul_pekerjaan: values.judul_pekerjaan.trim(),
        uraian_masalah: values.uraian_masalah.trim(),
        hasil_diharapkan: values.hasil_diharapkan.trim(),
        site_code: values.site_code,
        site_name: siteObj?.site_name || values.site_code,
        lokasi_aset_spesifik: values.lokasi_aset_spesifik.trim(),
        kategori: values.kategori,
        urgensi: values.urgensi,
        is_darurat_jalan_dulu:
          values.urgensi === 'DARURAT' ? values.is_darurat_jalan_dulu : false,
        target_selesai: values.target_selesai,
        foto_kondisi_awal_urls: values.foto_kondisi_awal_urls,
        status: targetStatus,
        atasan_approved_at: null,
        atasan_catatan: null,
        keputusan_irga_oleh: null,
        keputusan_irga_waktu: null,
        alasan_penolakan_kategori: null,
        alasan_penolakan_detail: null,
        alternatif_solusi_wajib: null,
        hc_vendor_handover: null,
        asesmen_rab: null,
        tugas_wbs: [],
        permintaan_material: [],
        alokasi_sumber_daya: [],
        log_progres: [],
        log_persetujuan: [initLog],
        verifikasi_penutupan: null,
        created_at: values.waktu_mulai_pembuatan_wib || nowTimeLabel,
        updated_at: values.waktu_selesai_pembuatan_wib || nowTimeLabel,
        waktu_mulai_pembuatan_wib: values.waktu_mulai_pembuatan_wib || nowTimeLabel,
        waktu_selesai_pembuatan_wib: values.waktu_selesai_pembuatan_wib || nowTimeLabel,
        durasi_pembuatan_label: values.durasi_pembuatan_label || '00:00:12',
        proporsi_waktu_pembuatan_pct: 100,
      };

      setSokList((prev) => [created, ...prev]);
      setSelectedDetailSokId(created.id);
      if (activeTab === 'BUAT_ORDER_BARU') {
        handleSelectSigapTab('ORDER_SAYA');
      }
      onAppendAudit(
        'sigap_sok',
        created.nomor_sok,
        `Menerbitkan SOK baru ${created.nomor_sok} (${created.judul_pekerjaan}) dengan status ${targetStatus}.${timeLockNote}`
      );
      onShowToast(
        `SOK ${created.nomor_sok} berhasil diterbitkan & Time Lock ter-freeze (${created.durasi_pembuatan_label}).`
      );
    }
  };

  // Handler Persetujuan Atasan Pemohon (Setuju -> Triase | Kembalikan -> Draft)
  const handleAtasanPemohonDecision = (
    sok: SigapSok,
    action: 'SETUJU' | 'KEMBALIKAN'
  ) => {
    const note = (atasanDecisionNotes[sok.id] || '').trim();
    if (action === 'KEMBALIKAN' && !note) {
      onShowToast(
        'Catatan alasan pengembalian wajib diisi saat mengembalikan SOK ke Pemohon.'
      );
      return;
    }

    const nextStatus: SigapSokStatus =
      action === 'SETUJU' ? 'Triase' : 'Draft';
    const newLog: SigapLogPersetujuan = {
      id: `log-${Date.now()}`,
      sok_id: sok.id,
      nomor_sok: sok.nomor_sok,
      tahap: 'M1 Persetujuan Atasan Pemohon',
      status_sebelum: sok.status,
      status_sesudah: nextStatus,
      pelaku_nama: sok.atasan_pemohon_nama || userName,
      pelaku_peran: 'ATASAN_PEMOHON',
      keputusan:
        action === 'SETUJU'
          ? 'Disetujui Atasan Pemohon (Lanjut Triase GA)'
          : 'Dikembalikan ke Pemohon (Revisi Draft)',
      alasan:
        note ||
        'Permintaan pekerjaan valid dan disetujui untuk diteruskan ke Triase GA Operational.',
      waktu: nowTimeLabel,
    };

    const updated: SigapSok = {
      ...sok,
      status: nextStatus,
      atasan_approved_at: action === 'SETUJU' ? nowTimeLabel : null,
      atasan_catatan: newLog.alasan,
      log_persetujuan: [...sok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    setSokList((prev) => prev.map((s) => (s.id === sok.id ? updated : s)));
    onAppendAudit(
      'sigap_sok',
      sok.nomor_sok,
      `Atasan Pemohon (${newLog.pelaku_nama}) memutuskan ${action} pada ${sok.nomor_sok} -> Status: ${nextStatus}.`
    );
    onShowToast(
      `SOK ${sok.nomor_sok} ${
        action === 'SETUJU'
          ? 'disetujui Atasan Pemohon -> Masuk antrean Triase GA'
          : 'dikembalikan ke Draft Pemohon'
      }.`
    );
  };

  // ===========================================================================
  // STATE & HANDLER M2: TRIASE & ASESMEN (Staff GA Operational & SHE)
  // ===========================================================================
  const m2CandidateSoks = useMemo(
    () =>
      sokList.filter(
        (s) =>
          s.status === 'Triase' ||
          s.status === 'Asesmen' ||
          s.status === 'Menunggu Keputusan' ||
          s.status === 'Diterima'
      ),
    [sokList]
  );

  const [selectedM2SokId, setSelectedM2SokId] = useState<string>(
    () =>
      sokList.find((s) => s.status === 'Triase' || s.status === 'Asesmen')?.id ||
      sokList[0]?.id ||
      ''
  );

  const activeM2Sok = useMemo(
    () => sokList.find((s) => s.id === selectedM2SokId) || null,
    [sokList, selectedM2SokId]
  );

  // State Form Asesmen M2
  const [m2ValidScope, setM2ValidScope] = useState<boolean>(true);
  const [m2CatatanScope, setM2CatatanScope] = useState<string>(
    'Scope pekerjaan valid dan termasuk cakupan pemeliharaan/fasilitas IRGA.'
  );
  const [m2Klasifikasi, setM2Klasifikasi] = useState<SigapKlasifikasi>('Ringan');
  const [m2IsBerisiko, setM2IsBerisiko] = useState<boolean>(false);
  const [m2ChecklistRisiko, setM2ChecklistRisiko] = useState<string[]>([]);
  const [m2ChecklistKompetensi, setM2ChecklistKompetensi] = useState<string[]>([]);
  const [m2DurasiHari, setM2DurasiHari] = useState<number>(1);
  const [m2EstimasiPekerja, setM2EstimasiPekerja] = useState<number>(1);
  const [m2BiayaAlatRp, setM2BiayaAlatRp] = useState<number>(0);
  const [m2WbsItems, setM2WbsItems] = useState<SigapTugasWbs[]>([]);
  const [m2MaterialItems, setM2MaterialItems] = useState<
    SigapPermintaanMaterial[]
  >([]);
  const [selectedKatalogIdToAdd, setSelectedKatalogIdToAdd] = useState<string>(
    katalogPekerjaan[0]?.id || ''
  );
  const [katalogVolumeToAdd, setKatalogVolumeToAdd] = useState<number>(1);

  // Sinkronkan state editor M2 ketika berpindah SOK
  useEffect(() => {
    if (!activeM2Sok) return;
    if (activeM2Sok.asesmen_rab) {
      const asr = activeM2Sok.asesmen_rab;
      setM2ValidScope(asr.validasi_scope_sesuai);
      setM2CatatanScope(asr.catatan_validasi_scope);
      setM2Klasifikasi(asr.klasifikasi);
      setM2IsBerisiko(asr.is_pekerjaan_berisiko);
      setM2ChecklistRisiko(asr.checklist_risiko);
      setM2ChecklistKompetensi(asr.checklist_kompetensi);
      setM2DurasiHari(asr.estimasi_durasi_hari);
      setM2EstimasiPekerja(asr.estimasi_jumlah_pekerja);
      setM2BiayaAlatRp(asr.biaya_alat_atau_lainnya_rp);
      setM2WbsItems(activeM2Sok.tugas_wbs);
      setM2MaterialItems(activeM2Sok.permintaan_material);
    } else {
      setM2ValidScope(true);
      setM2CatatanScope(
        'Scope pekerjaan valid dan termasuk cakupan fasilitas/operasional IRGA.'
      );
      setM2Klasifikasi(
        activeM2Sok.urgensi === 'DARURAT'
          ? 'Darurat'
          : activeM2Sok.kategori === 'PROJECT'
          ? 'Project'
          : 'Ringan'
      );
      setM2IsBerisiko(false);
      setM2ChecklistRisiko([]);
      setM2ChecklistKompetensi([]);
      setM2DurasiHari(1);
      setM2EstimasiPekerja(1);
      setM2BiayaAlatRp(0);
      setM2WbsItems([]);
      setM2MaterialItems([]);
    }
  }, [activeM2Sok]);

  // Daftar seluruh skill unik dari Master Manpower I-CREW (29 pekerja)
  const allICrewSkills = useMemo(() => {
    const mapCount: Record<string, number> = {};
    for (const mp of manpowerList) {
      for (const sk of mp.skill_tags || []) {
        mapCount[sk] = (mapCount[sk] || 0) + 1;
      }
    }
    return Object.entries(mapCount).map(([skill, count]) => ({ skill, count }));
  }, [manpowerList]);

  const RISK_CHECKLIST_OPTIONS = [
    'Bahaya Sengatan Listrik (LOTO Panel)',
    'Bekerja di Ketinggian > 2m (Tangga/Scaffolding)',
    'Pekerjaan Panas / Percikan Api Las (Hot Work Permit)',
    'Lalu Lintas Forklift / Truk Logistik',
    'Ruang Sempit / Lembab / Kurang Ventilasi',
    'Paparan Bahan Kimia / Refrigeran / Uap Cat',
  ];

  // Kalkulasi live preview RAB & Jalur Cepat di M2
  const liveM2Calc = useMemo(() => {
    if (!activeM2Sok) return null;
    return recalculateAsesmenAndRab({
      sokId: activeM2Sok.id,
      existingAsesmen: {
        id: activeM2Sok.asesmen_rab?.id,
        validasi_scope_sesuai: m2ValidScope,
        catatan_validasi_scope: m2CatatanScope,
        klasifikasi: m2Klasifikasi,
        checklist_risiko: m2ChecklistRisiko,
        is_pekerjaan_berisiko: m2IsBerisiko,
        nomor_izin_kerja_she: activeM2Sok.asesmen_rab?.nomor_izin_kerja_she,
        status_izin_she: activeM2Sok.asesmen_rab?.status_izin_she,
        checklist_kompetensi: m2ChecklistKompetensi,
        estimasi_durasi_hari: m2DurasiHari,
        estimasi_jumlah_pekerja: m2EstimasiPekerja,
        biaya_alat_atau_lainnya_rp: m2BiayaAlatRp,
      },
      wbsList: m2WbsItems,
      materialList: m2MaterialItems,
      kebijakan: kebijakanConfig,
      actorName: userName,
      nowLabel: nowTimeLabel,
    });
  }, [
    activeM2Sok,
    m2ValidScope,
    m2CatatanScope,
    m2Klasifikasi,
    m2ChecklistRisiko,
    m2IsBerisiko,
    m2ChecklistKompetensi,
    m2DurasiHari,
    m2EstimasiPekerja,
    m2BiayaAlatRp,
    m2WbsItems,
    m2MaterialItems,
    kebijakanConfig,
    userName,
    nowTimeLabel,
  ]);

  // Tambah WBS otomatis dari M0 Katalog Pekerjaan & Waktu Standar
  const handleAddWbsFromCatalog = () => {
    if (!activeM2Sok) return;
    const kat = katalogPekerjaan.find((k) => k.id === selectedKatalogIdToAdd);
    if (!kat) return;

    const vol = Math.max(0.5, Number(katalogVolumeToAdd || 1));
    const newWbs: SigapTugasWbs = {
      id: `wbs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sok_id: activeM2Sok.id,
      urutan: m2WbsItems.length + 1,
      kode_katalog: kat.kode_katalog,
      nama_tugas: kat.nama_pekerjaan,
      volume: vol,
      satuan: kat.satuan_output,
      jam_orang_standar_per_unit: kat.waktu_standar_jam_orang,
      total_jam_orang_standar:
        Math.round(vol * kat.waktu_standar_jam_orang * 100) / 100,
      tarif_per_jam_orang: kat.tarif_jam_orang_standar,
      subtotal_biaya_tenaga: Math.round(
        vol * kat.waktu_standar_jam_orang * kat.tarif_jam_orang_standar
      ),
      kompetensi_dibutuhkan: kat.kompetensi_wajib,
      bobot_pct: 0,
      progres_pct: 0,
      assigned_manpower_codes: [],
    };

    setM2WbsItems((prev) => [...prev, newWbs]);

    // Otomatis tambahkan kompetensi & risiko dari katalog
    setM2ChecklistKompetensi((prev) =>
      Array.from(new Set([...prev, ...kat.kompetensi_wajib]))
    );
    if (kat.risiko_k3_default.length > 0) {
      setM2ChecklistRisiko((prev) =>
        Array.from(new Set([...prev, ...kat.risiko_k3_default]))
      );
    }
    if (kat.wajib_izin_she) {
      setM2IsBerisiko(true);
    }

    // Otomatis tambahkan material standar dari katalog
    if (kat.material_standar.length > 0) {
      const addedMats: SigapPermintaanMaterial[] = kat.material_standar.map(
        (ms, idx) => {
          const matQty = Math.max(1, Math.round(ms.qty_standar * vol * 100) / 100);
          return {
            id: `mat-${Date.now()}-${idx}`,
            sok_id: activeM2Sok.id,
            jenis_material: ms.jenis,
            nama_item: ms.nama_material,
            spesifikasi: `Standar ${kat.kode_katalog}`,
            qty: matQty,
            satuan: ms.satuan,
            harga_satuan_rp: ms.harga_satuan_estimasi,
            subtotal_rp: Math.round(matQty * ms.harga_satuan_estimasi),
            sumber_pengadaan: 'STOK_GUDANG_GA',
          };
        }
      );
      setM2MaterialItems((prev) => [...prev, ...addedMats]);
    }

    onShowToast(
      `Tugas WBS "${kat.kode_katalog}" (${vol} ${kat.satuan_output}) beserta standar jam-orang & material berhasil ditambahkan.`
    );
  };

  // Tambah baris Material / Raw Material manual
  const handleAddEmptyMaterialRow = (
    jenis: 'MATERIAL_JADI' | 'RAW_MATERIAL'
  ) => {
    if (!activeM2Sok) return;
    const newMat: SigapPermintaanMaterial = {
      id: `mat-${Date.now()}`,
      sok_id: activeM2Sok.id,
      jenis_material: jenis,
      nama_item:
        jenis === 'MATERIAL_JADI'
          ? 'Komponen Suku Cadang Baru'
          : 'Raw Material Pendukung',
      spesifikasi: 'Standar GA',
      qty: 1,
      satuan: 'Unit',
      harga_satuan_rp: 100000,
      subtotal_rp: 100000,
      sumber_pengadaan: 'STOK_GUDANG_GA',
    };
    setM2MaterialItems((prev) => [...prev, newMat]);
  };

  // Simpan Triase & Asesmen M2 (Bisa Simpan Asesmen, Kirim ke M3 Keputusan, atau Lewat Jalur Cepat)
  const handleSaveM2Asesmen = (
    mode: 'SAVE_ASESMEN' | 'SUBMIT_TO_M3' | 'FAST_TRACK_ACCEPT'
  ) => {
    if (!activeM2Sok || !liveM2Calc) return;
    if (liveM2Calc.updatedWbs.length === 0) {
      onShowToast(
        'Minimal 1 tugas WBS dengan jam-orang standar wajib diisi sebelum menyimpan asesmen.'
      );
      return;
    }

    let nextStatus: SigapSokStatus = 'Asesmen';
    let decisionText = 'Simpan Asesmen & WBS';
    let budgetStatus = liveM2Calc.asesmenRab.status_persetujuan_anggaran;

    if (mode === 'SUBMIT_TO_M3') {
      nextStatus = 'Menunggu Keputusan';
      decisionText = `Selesai Triase & Asesmen (${liveM2Calc.asesmenRab.total_jam_orang_standar} Jam-Orang, RAB Rp ${formatRp(
        liveM2Calc.asesmenRab.total_rab_rp
      )}) -> Menunggu Keputusan`;
      budgetStatus = 'MENUNGGU_APPROVAL';
    } else if (mode === 'FAST_TRACK_ACCEPT') {
      if (!liveM2Calc.asesmenRab.is_jalur_cepat) {
        onShowToast(
          'Pekerjaan ini melebihi batas jam-orang/RAB Jalur Cepat atau berisiko tinggi.'
        );
        return;
      }
      nextStatus = 'Diterima';
      decisionText = `Disetujui via Jalur Cepat / Fast-Track (${liveM2Calc.asesmenRab.total_jam_orang_standar} Jam-Orang <= ${kebijakanConfig.fast_track_max_man_hours} Jam-Orang)`;
      budgetStatus = 'DISETUJUI';
    }

    const finalAsesmen = {
      ...liveM2Calc.asesmenRab,
      status_persetujuan_anggaran: budgetStatus,
      approved_budget_by:
        mode === 'FAST_TRACK_ACCEPT'
          ? `${userName} (Jalur Cepat GA Operational)`
          : liveM2Calc.asesmenRab.approved_budget_by,
      approved_budget_at:
        mode === 'FAST_TRACK_ACCEPT'
          ? nowTimeLabel
          : liveM2Calc.asesmenRab.approved_budget_at,
    };

    const newLog: SigapLogPersetujuan = {
      id: `log-${Date.now()}`,
      sok_id: activeM2Sok.id,
      nomor_sok: activeM2Sok.nomor_sok,
      tahap: 'M2 Triase & Asesmen (Staff GA Operational)',
      status_sebelum: activeM2Sok.status,
      status_sesudah: nextStatus,
      pelaku_nama: userName,
      pelaku_peran: sigapActorRole,
      keputusan: decisionText,
      alasan: `Klasifikasi: ${m2Klasifikasi} | Total WBS: ${
        liveM2Calc.updatedWbs.length
      } tugas (${
        liveM2Calc.asesmenRab.total_jam_orang_standar
      } jam-orang) | Total RAB: Rp ${formatRp(
        liveM2Calc.asesmenRab.total_rab_rp
      )}.`,
      waktu: nowTimeLabel,
    };

    const updatedSok: SigapSok = {
      ...activeM2Sok,
      status: nextStatus,
      asesmen_rab: finalAsesmen,
      tugas_wbs: liveM2Calc.updatedWbs,
      permintaan_material: liveM2Calc.updatedMaterials,
      keputusan_irga_oleh:
        mode === 'FAST_TRACK_ACCEPT'
          ? `${userName} (Jalur Cepat)`
          : activeM2Sok.keputusan_irga_oleh,
      keputusan_irga_waktu:
        mode === 'FAST_TRACK_ACCEPT'
          ? nowTimeLabel
          : activeM2Sok.keputusan_irga_waktu,
      log_persetujuan: [...activeM2Sok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    setSokList((prev) =>
      prev.map((s) => (s.id === activeM2Sok.id ? updatedSok : s))
    );
    onAppendAudit(
      'sigap_asesmen_rab',
      activeM2Sok.nomor_sok,
      `${decisionText} oleh ${userName}.`
    );
    onShowToast(`SOK ${activeM2Sok.nomor_sok}: ${decisionText}`);
  };

  // Handler Penerbitan Izin Kerja SHE (Aturan Bisnis: Pekerjaan berisiko tidak boleh dimulai sebelum izin kerja SHE terbit)
  const handleIssueShePermit = (sok: SigapSok) => {
    if (!sok.asesmen_rab) return;
    const permitNo = `SHE-WP/${evalDate.slice(0, 4)}/${evalDate.slice(
      5,
      7
    )}/${String(Math.floor(100 + Math.random() * 899))}`;
    const newLog: SigapLogPersetujuan = {
      id: `log-she-${Date.now()}`,
      sok_id: sok.id,
      nomor_sok: sok.nomor_sok,
      tahap: 'Verifikasi K3 & Izin Kerja SHE',
      status_sebelum: sok.status,
      status_sesudah: sok.status,
      pelaku_nama: `${userName} (Officer SHE)`,
      pelaku_peran: 'SHE',
      keputusan: `Izin Kerja SHE Terbit (${permitNo})`,
      alasan: `Checklist risiko (${sok.asesmen_rab.checklist_risiko.join(
        ', '
      )}) telah diverifikasi dan izin kerja K3 diterbitkan.`,
      waktu: nowTimeLabel,
    };

    const updated: SigapSok = {
      ...sok,
      asesmen_rab: {
        ...sok.asesmen_rab,
        nomor_izin_kerja_she: permitNo,
        status_izin_she: 'TERBIT',
      },
      log_persetujuan: [...sok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    setSokList((prev) => prev.map((s) => (s.id === sok.id ? updated : s)));
    onAppendAudit(
      'sigap_she_permit',
      sok.nomor_sok,
      `Officer SHE menerbitkan Izin Kerja K3 ${permitNo} untuk SOK berisiko ${sok.nomor_sok}.`
    );
    onShowToast(
      `Izin Kerja SHE (${permitNo}) berhasil diterbitkan untuk ${sok.nomor_sok}.`
    );
  };

  // ===========================================================================
  // STATE & HANDLER M3: KEPUTUSAN MANAJER IRGA & PENGALIHAN HC/VENDOR
  // ===========================================================================
  const [m3DecisionForm, setM3DecisionForm] = useState<{
    sokId: string;
    keputusan: 'TERIMA' | 'TOLAK';
    alasan_kategori: SigapAlasanPenolakanKategori;
    alasan_detail: string;
    alternatif_solusi: string;
    langsung_alihkan_hc: boolean;
  }>({
    sokId:
      sokList.find((s) => s.status === 'Menunggu Keputusan')?.id ||
      sokList[0]?.id ||
      '',
    keputusan: 'TERIMA',
    alasan_kategori: 'kapasitas',
    alasan_detail: '',
    alternatif_solusi: '',
    langsung_alihkan_hc: true,
  });

  const activeM3Sok = useMemo(
    () => sokList.find((s) => s.id === m3DecisionForm.sokId) || null,
    [sokList, m3DecisionForm.sokId]
  );

  const handleExecuteM3IrgaDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeM3Sok) return;

    if (m3DecisionForm.keputusan === 'TERIMA') {
      if (!m3DecisionForm.alasan_detail.trim()) {
        onShowToast('Catatan persetujuan / alasan penerimaan wajib diisi.');
        return;
      }

      const newLog: SigapLogPersetujuan = {
        id: `log-m3-${Date.now()}`,
        sok_id: activeM3Sok.id,
        nomor_sok: activeM3Sok.nomor_sok,
        tahap: 'M3 Keputusan & Persetujuan (Manajer IRGA)',
        status_sebelum: activeM3Sok.status,
        status_sesudah: 'Diterima',
        pelaku_nama: userName,
        pelaku_peran: sigapActorRole,
        keputusan: 'SOK Diterima & Anggaran Disetujui',
        alasan: m3DecisionForm.alasan_detail.trim(),
        waktu: nowTimeLabel,
      };

      const updated: SigapSok = {
        ...activeM3Sok,
        status: 'Diterima',
        keputusan_irga_oleh: userName,
        keputusan_irga_waktu: nowTimeLabel,
        alasan_penolakan_kategori: null,
        alasan_penolakan_detail: null,
        alternatif_solusi_wajib: null,
        asesmen_rab: activeM3Sok.asesmen_rab
          ? {
              ...activeM3Sok.asesmen_rab,
              status_persetujuan_anggaran: 'DISETUJUI',
              approved_budget_by: userName,
              approved_budget_at: nowTimeLabel,
            }
          : null,
        log_persetujuan: [...activeM3Sok.log_persetujuan, newLog],
        updated_at: nowTimeLabel,
      };

      setSokList((prev) =>
        prev.map((s) => (s.id === activeM3Sok.id ? updated : s))
      );
      onAppendAudit(
        'sigap_sok',
        activeM3Sok.nomor_sok,
        `Manajer IRGA menerima SOK ${activeM3Sok.nomor_sok} dan menyetujui anggaran RAB.`
      );
      onShowToast(`SOK ${activeM3Sok.nomor_sok} resmi DITERIMA.`);
    } else {
      // ATURAN BISNIS WAJIB: Setiap penolakan wajib beralasan dan beralternatif!
      if (
        !m3DecisionForm.alasan_detail.trim() ||
        !m3DecisionForm.alternatif_solusi.trim()
      ) {
        onShowToast(
          'ATURAN BISNIS WAJIB: Setiap penolakan wajib mencantumkan alasan terstruktur DAN alternatif solusi!'
        );
        return;
      }

      const targetStatus: SigapSokStatus = m3DecisionForm.langsung_alihkan_hc
        ? 'Dialihkan ke HC/Vendor'
        : 'Ditolak';

      const newLog: SigapLogPersetujuan = {
        id: `log-m3-rej-${Date.now()}`,
        sok_id: activeM3Sok.id,
        nomor_sok: activeM3Sok.nomor_sok,
        tahap: 'M3 Keputusan & Persetujuan (Manajer IRGA)',
        status_sebelum: activeM3Sok.status,
        status_sesudah: targetStatus,
        pelaku_nama: userName,
        pelaku_peran: sigapActorRole,
        keputusan: `Ditolak IRGA (Kategori: ${m3DecisionForm.alasan_kategori}) -> ${targetStatus}`,
        alasan: m3DecisionForm.alasan_detail.trim(),
        alternatif_solusi: m3DecisionForm.alternatif_solusi.trim(),
        waktu: nowTimeLabel,
      };

      const updated: SigapSok = {
        ...activeM3Sok,
        status: targetStatus,
        keputusan_irga_oleh: userName,
        keputusan_irga_waktu: nowTimeLabel,
        alasan_penolakan_kategori: m3DecisionForm.alasan_kategori,
        alasan_penolakan_detail: m3DecisionForm.alasan_detail.trim(),
        alternatif_solusi_wajib: m3DecisionForm.alternatif_solusi.trim(),
        asesmen_rab: activeM3Sok.asesmen_rab
          ? {
              ...activeM3Sok.asesmen_rab,
              status_persetujuan_anggaran: 'DITOLAK',
            }
          : null,
        hc_vendor_handover: {
          diajukan_oleh_pemohon_ke_hc: false,
          waktu_pengajuan_ke_hc: null,
          catatan_permintaan_pemohon: '',
          diproses_oleh_hc_nama: null,
          waktu_respon_hc: null,
          skema_pemenuhan_hc: 'BELUM_DIPROSES',
          mitra_vendor_ditunjuk: null,
          nomor_spk_atau_tiket_hc: null,
          estimasi_biaya_vendor_rp: activeM3Sok.asesmen_rab?.total_rab_rp || null,
          status_pantauan_hc: 'MENUNGGU_PENGAJUAN_PEMOHON',
          catatan_hc: '',
        },
        log_persetujuan: [...activeM3Sok.log_persetujuan, newLog],
        updated_at: nowTimeLabel,
      };

      setSokList((prev) =>
        prev.map((s) => (s.id === activeM3Sok.id ? updated : s))
      );
      onAppendAudit(
        'sigap_sok',
        activeM3Sok.nomor_sok,
        `Manajer IRGA menolak SOK ${activeM3Sok.nomor_sok} (Alasan: ${m3DecisionForm.alasan_kategori}) dengan alternatif wajib -> Status: ${targetStatus}.`
      );
      onShowToast(
        `SOK ${activeM3Sok.nomor_sok} ditolak dengan alasan & alternatif wajib -> Status: ${targetStatus}.`
      );
    }

    setM3DecisionForm((prev) => ({
      ...prev,
      alasan_detail: '',
      alternatif_solusi: '',
    }));
  };

  // Handler Pemohon Mengajukan Tambahan Tenaga / Paket ke HC (Saat SOK Ditolak IRGA)
  const [hcRequestNotes, setHcRequestNotes] = useState<Record<string, string>>(
    {}
  );

  const handlePemohonRequestToHc = (sok: SigapSok) => {
    const note =
      (hcRequestNotes[sok.id] || '').trim() ||
      `Mengajukan pemenuhan tenaga outsourcing/vendor ke HC sesuai alternatif Manajer IRGA: ${
        sok.alternatif_solusi_wajib || ''
      }`;

    const newLog: SigapLogPersetujuan = {
      id: `log-hc-req-${Date.now()}`,
      sok_id: sok.id,
      nomor_sok: sok.nomor_sok,
      tahap: 'M3 Pengajuan Pemenuhan ke HC oleh Pemohon',
      status_sebelum: sok.status,
      status_sesudah: 'Dialihkan ke HC/Vendor',
      pelaku_nama: sok.pemohon_nama || userName,
      pelaku_peran: 'PEMOHON',
      keputusan: 'Pemohon Mengajukan Tambahan Tenaga / Vendor ke HC',
      alasan: note,
      waktu: nowTimeLabel,
    };

    const updated: SigapSok = {
      ...sok,
      status: 'Dialihkan ke HC/Vendor',
      hc_vendor_handover: {
        diajukan_oleh_pemohon_ke_hc: true,
        waktu_pengajuan_ke_hc: nowTimeLabel,
        catatan_permintaan_pemohon: note,
        diproses_oleh_hc_nama:
          sok.hc_vendor_handover?.diproses_oleh_hc_nama || null,
        waktu_respon_hc: sok.hc_vendor_handover?.waktu_respon_hc || null,
        skema_pemenuhan_hc:
          sok.hc_vendor_handover?.skema_pemenuhan_hc || 'BELUM_DIPROSES',
        mitra_vendor_ditunjuk:
          sok.hc_vendor_handover?.mitra_vendor_ditunjuk || null,
        nomor_spk_atau_tiket_hc:
          sok.hc_vendor_handover?.nomor_spk_atau_tiket_hc || null,
        estimasi_biaya_vendor_rp:
          sok.hc_vendor_handover?.estimasi_biaya_vendor_rp ||
          sok.asesmen_rab?.total_rab_rp ||
          0,
        status_pantauan_hc: 'SEDANG_DIPROSES_HC',
        catatan_hc:
          sok.hc_vendor_handover?.catatan_hc ||
          'Menunggu penunjukan vendor/outsourcing oleh HC.',
      },
      log_persetujuan: [...sok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    setSokList((prev) => prev.map((s) => (s.id === sok.id ? updated : s)));
    onAppendAudit(
      'sigap_hc_handover',
      sok.nomor_sok,
      `Pemohon mengajukan tambahan tenaga/vendor ke HC untuk SOK ${sok.nomor_sok}.`
    );
    onShowToast(
      `Pengajuan ke HC berhasil dikirim untuk ${sok.nomor_sok}. Status: Dialihkan ke HC/Vendor.`
    );
  };

  // Handler HC Memproses Outsourcing / Vendor
  const [hcProcessForm, setHcProcessForm] = useState<{
    sokId: string;
    skema:
      | 'OUTSOURCING_SBU_EXISTING'
      | 'VENDOR_BORONGAN_EKSTERNAL'
      | 'REKRUTMEN_HL_BARU';
    mitra_vendor: string;
    nomor_spk: string;
    status_pantauan:
      | 'SEDANG_DIPROSES_HC'
      | 'VENDOR_DITUNJUK_BERJALAN'
      | 'SELESAI_VENDOR';
    catatan_hc: string;
  }>({
    sokId: 'sok-seed-005',
    skema: 'OUTSOURCING_SBU_EXISTING',
    mitra_vendor: 'TKB — TK BORONGAN (Mandor Suharto)',
    nomor_spk: 'HC-SPK/IRGA-TKB/2026/10-025',
    status_pantauan: 'VENDOR_DITUNJUK_BERJALAN',
    catatan_hc:
      'HC telah memproses penunjukan mitra outsourcing/vendor. Pekerjaan tetap dipantau di SIGAP.',
  });

  const handleHcProcessVendor = (sok: SigapSok) => {
    const newLog: SigapLogPersetujuan = {
      id: `log-hc-proc-${Date.now()}`,
      sok_id: sok.id,
      nomor_sok: sok.nomor_sok,
      tahap: 'M3 Pemrosesan Outsourcing/Vendor oleh HC',
      status_sebelum: sok.status,
      status_sesudah: 'Dialihkan ke HC/Vendor',
      pelaku_nama: `${userName} (HC Officer)`,
      pelaku_peran: 'HC',
      keputusan: `Diproses HC (${hcProcessForm.skema} — ${hcProcessForm.mitra_vendor})`,
      alasan: `No. SPK/Tiket HC: ${hcProcessForm.nomor_spk}. ${hcProcessForm.catatan_hc}`,
      waktu: nowTimeLabel,
    };

    const updated: SigapSok = {
      ...sok,
      status: 'Dialihkan ke HC/Vendor',
      hc_vendor_handover: {
        diajukan_oleh_pemohon_ke_hc: true,
        waktu_pengajuan_ke_hc:
          sok.hc_vendor_handover?.waktu_pengajuan_ke_hc || nowTimeLabel,
        catatan_permintaan_pemohon:
          sok.hc_vendor_handover?.catatan_permintaan_pemohon ||
          'Permintaan pengalihan ke HC.',
        diproses_oleh_hc_nama: `${userName} (HC)`,
        waktu_respon_hc: nowTimeLabel,
        skema_pemenuhan_hc: hcProcessForm.skema,
        mitra_vendor_ditunjuk: hcProcessForm.mitra_vendor,
        nomor_spk_atau_tiket_hc: hcProcessForm.nomor_spk,
        estimasi_biaya_vendor_rp:
          sok.asesmen_rab?.total_rab_rp ||
          sok.hc_vendor_handover?.estimasi_biaya_vendor_rp ||
          0,
        status_pantauan_hc: hcProcessForm.status_pantauan,
        catatan_hc: hcProcessForm.catatan_hc,
      },
      log_persetujuan: [...sok.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    setSokList((prev) => prev.map((s) => (s.id === sok.id ? updated : s)));
    onAppendAudit(
      'sigap_hc_handover',
      sok.nomor_sok,
      `HC memproses outsourcing/vendor (${hcProcessForm.mitra_vendor}, SPK: ${hcProcessForm.nomor_spk}) untuk ${sok.nomor_sok}.`
    );
    onShowToast(
      `Proses HC/Vendor untuk ${sok.nomor_sok} berhasil disimpan dan tetap dipantau.`
    );
  };

  // ===========================================================================
  // STATE & HANDLER M0: KATALOG PEKERJAAN & AMBANG KEBIJAKAN
  // ===========================================================================
  const [newKatalogDraft, setNewKatalogDraft] = useState<{
    kode_katalog: string;
    nama_pekerjaan: string;
    kategori: JobCategory;
    linked_jobdesk_code: string;
    satuan_output: string;
    waktu_standar_jam_orang: number;
    tarif_jam_orang_standar: number;
    kompetensi_csv: string;
    wajib_izin_she: boolean;
  }>({
    kode_katalog: 'KAT-MT-09',
    nama_pekerjaan: '',
    kategori: 'MAINTENANCE',
    linked_jobdesk_code: jobdesks[0]?.jobdesk_code || 'MT-01',
    satuan_output: 'Titik',
    waktu_standar_jam_orang: 2.0,
    tarif_jam_orang_standar: 40000,
    kompetensi_csv: 'Instalasi Listrik, Perbaikan Pintu & Furniture',
    wajib_izin_she: false,
  });

  const handleAddKatalogPekerjaan = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newKatalogDraft.kode_katalog.trim() ||
      !newKatalogDraft.nama_pekerjaan.trim()
    ) {
      onShowToast('Kode Katalog dan Nama Pekerjaan wajib diisi.');
      return;
    }

    const created: SigapKatalogPekerjaan = {
      id: `kat-${Date.now()}`,
      kode_katalog: newKatalogDraft.kode_katalog.trim().toUpperCase(),
      nama_pekerjaan: newKatalogDraft.nama_pekerjaan.trim(),
      kategori: newKatalogDraft.kategori,
      linked_jobdesk_code: newKatalogDraft.linked_jobdesk_code || null,
      satuan_output: newKatalogDraft.satuan_output.trim() || 'Unit',
      waktu_standar_jam_orang: Number(
        newKatalogDraft.waktu_standar_jam_orang || 1
      ),
      tarif_jam_orang_standar: Number(
        newKatalogDraft.tarif_jam_orang_standar || 38000
      ),
      kompetensi_wajib: newKatalogDraft.kompetensi_csv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      risiko_k3_default: newKatalogDraft.wajib_izin_she
        ? ['Pekerjaan Berisiko Tinggi (Wajib Izin SHE)']
        : [],
      wajib_izin_she: newKatalogDraft.wajib_izin_she,
      material_standar: [],
      aktif: true,
    };

    setKatalogPekerjaan((prev) => [created, ...prev]);
    setSelectedKatalogIdToAdd(created.id);
    onAppendAudit(
      'sigap_katalog_pekerjaan',
      created.kode_katalog,
      `Menambahkan katalog pekerjaan standar M0: ${created.kode_katalog} (${created.nama_pekerjaan}, ${created.waktu_standar_jam_orang} jam-orang).`
    );
    onShowToast(
      `Katalog pekerjaan ${created.kode_katalog} berhasil ditambahkan ke M0 Data Master.`
    );
    setNewKatalogDraft((prev) => ({
      ...prev,
      kode_katalog: `KAT-MT-${String(katalogPekerjaan.length + 2).padStart(
        2,
        '0'
      )}`,
      nama_pekerjaan: '',
    }));
  };

  // Helper warna badge status SOK (Gaya Bubble Transparan iPhone 1 Baris Proporsional)
  const getStatusBadgeStyle = (st: SigapSokStatus): string => {
    switch (st) {
      case 'Draft':
        return 'bg-slate-100/85 text-slate-700 border-slate-300/80 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Diajukan':
        return 'bg-blue-50/90 text-[#1D4ED8] border-blue-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Triase':
      case 'Asesmen':
        return 'bg-amber-50/90 text-amber-800 border-amber-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Menunggu Keputusan':
        return 'bg-purple-50/90 text-purple-800 border-purple-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Diterima':
      case 'Terjadwal':
      case 'Berjalan':
        return 'bg-emerald-50/90 text-emerald-800 border-emerald-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Ditolak':
      case 'Dibatalkan':
        return 'bg-red-50/90 text-red-700 border-red-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Dialihkan ke HC/Vendor':
        return 'bg-indigo-50/90 text-indigo-800 border-indigo-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      case 'Selesai':
      case 'Ditutup':
        return 'bg-teal-50/90 text-teal-800 border-teal-200/90 whitespace-nowrap shrink-0 backdrop-blur-md';
      default:
        return 'bg-slate-100/85 text-slate-700 border-slate-200/80 whitespace-nowrap shrink-0 backdrop-blur-md';
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER MODUL SIGAP & MENU PEMESANAN UTAMA (LEVEL STAFF UP) */}
      <div className="ios-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        {/* ===================================================================
            MENU PEMESANAN SIGAP (LEVEL STAFF UP) — TRANSPARAN IPHONE LIQUID GLASS
            Menampilkan grup "UTAMA": (+) Buat Order Baru & [Clipboard] Order Saya (Badge)
           =================================================================== */}
        {!effectiveCanOrderSok && (
          <div className="ios-glass-dock p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-extrabold tracking-wide">
                  {isAdminGa
                    ? 'ADMIN GA OPERATIONAL · PENERIMAAN ORDER & PENGOLAHAN DATA SOK'
                    : 'MONITORING & PENGOLAHAN DATA SOK'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                  Tanpa Akses Pemesanan SOK Baru (RBAC Jabatan Admin)
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E3A8A]">
                Penerimaan Order Masuk, Pengolahan Data Triase/RAB &amp; Alokasi Kapasitas SOK
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed max-w-4xl">
                Sesuai kebijakan akses jabatan <strong>Admin</strong>, akun <strong>{userName}</strong> tidak diberikan akses untuk melakukan pemesanan / pembuatan order SOK baru. Sebagai <strong>Admin GA</strong>, Anda berwenang penuh untuk <strong>menerima order SOK yang masuk</strong> dan <strong>mengolah data SOK</strong> (Dashboard Status, Verifikasi Masuk M1, Triase/Asesmen/WBS/RAB M2, Keputusan M3, WLA-FTE Fase 2, Eksekusi Fase 3, Analitik Fase 4, serta Data Master M0).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGovernanceBanner((prev) => !prev)}
              className="px-3.5 py-2 rounded-full bg-white/85 hover:bg-white backdrop-blur-md text-[#1D4ED8] border border-white/90 shadow-2xs text-[11px] font-extrabold cursor-pointer transition-all shrink-0 self-start lg:self-center"
            >
              {showGovernanceBanner
                ? 'Sembunyikan Info Peran & Aturan'
                : 'Info Peran & Aturan SIGAP'}
            </button>
          </div>
        )}

        {(currentRoleDef.allowedFase1Tabs.includes('BUAT_ORDER_BARU') ||
          currentRoleDef.allowedFase1Tabs.includes('ORDER_SAYA')) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center ios-glass-dock">
            {/* Panel Menu Pemesanan "UTAMA" dalam gaya Bubble Transparan iPhone */}
            <div className="lg:col-span-5 ios-glass-card rounded-[20px] p-3.5 space-y-2">
              <div className="px-2 pb-1 text-[11px] font-extrabold text-[#64748B] tracking-wider uppercase flex items-center justify-between">
                <span>UTAMA</span>
                <span className="text-[10px] font-extrabold text-[#1D4ED8] bg-white/80 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-[#BFDBFE]/80 shadow-2xs">
                  Bubble Menu · Level Staff Up
                </span>
              </div>

              {currentRoleDef.allowedFase1Tabs.includes('BUAT_ORDER_BARU') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('BUAT_ORDER_BARU')}
                  className={`w-full text-left cursor-pointer ${
                    activeTab === 'BUAT_ORDER_BARU'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="ios-bubble-icon">
                      <PlusCircle className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'BUAT_ORDER_BARU'
                            ? 'text-blue-100'
                            : 'text-[#2563EB]'
                        }`}
                      >
                        Pemesanan SOK
                      </div>
                      <div className="text-sm font-extrabold truncate mt-0.5">
                        Buat Order Baru
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">+ SOK</span>
                </button>
              )}

              {currentRoleDef.allowedFase1Tabs.includes('ORDER_SAYA') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('ORDER_SAYA')}
                  className={`w-full text-left cursor-pointer ${
                    activeTab === 'ORDER_SAYA'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="ios-bubble-icon">
                      <ClipboardList className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'ORDER_SAYA'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        }`}
                      >
                        Riwayat &amp; Progres
                      </div>
                      <div className="text-sm font-extrabold truncate mt-0.5">
                        Order Saya
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">{sokList.length}</span>
                </button>
              )}
            </div>

            {/* Ringkasan Cepat Layanan Pemesanan SIGAP Level Staff Up */}
            <div className="lg:col-span-7 space-y-2.5 px-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1D4ED8]/90 backdrop-blur-md text-white text-[10px] font-extrabold tracking-wide shadow-2xs">
                    LAYANAN PEMESANAN PEKERJAAN SIGAP (LEVEL STAFF UP)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50/85 backdrop-blur-md text-emerald-800 border border-emerald-200/80 text-[10px] font-extrabold flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Time Lock Real-Time WIB Otomatis Aktif
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGovernanceBanner((prev) => !prev)}
                  className="px-3 py-1 rounded-full bg-white/80 hover:bg-white backdrop-blur-md text-[#1D4ED8] border border-white/90 shadow-2xs text-[10px] font-extrabold cursor-pointer transition-all"
                >
                  {showGovernanceBanner
                    ? 'Sembunyikan Info Peran & Aturan'
                    : 'Info Peran & Aturan SIGAP'}
                </button>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#1E3A8A]">
                Pemesanan Penyelesaian Pekerjaan (SOK) &amp; Pemantauan Order Saya
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Khusus <strong>Level Staff ke Atas ({userJobLevelLabel || 'Level Staff Up'})</strong>: Gunakan bubble menu{' '}
                <strong className="text-[#1D4ED8]">Buat Order Baru</strong> untuk mengajukan permintaan penyelesaian masalah &amp; hasil yang diharapkan (waktu pembuatan otomatis terdeteksi &amp; ter-<em>freeze</em>), atau buka{' '}
                <strong className="text-[#1D4ED8]">Order Saya ({sokList.length})</strong> untuk memantau status persetujuan, progres harian Mandor, dan verifikasi hasil kerja.
              </p>
              <div className="grid grid-cols-3 gap-2.5 pt-1 text-[11px]">
                <div className="p-2.5 rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-2xs flex items-center justify-between">
                  <span className="font-bold text-slate-600">Total Order Saya</span>
                  <span className="font-mono font-extrabold text-sm text-[#1D4ED8] tabular-nums">
                    {sokList.length}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-2xs flex items-center justify-between">
                  <span className="font-bold text-slate-600">Diproses / Jalan</span>
                  <span className="font-mono font-extrabold text-sm text-[#0284C7] tabular-nums">
                    {sokCountByStatus.Diajukan +
                      sokCountByStatus.Triase +
                      sokCountByStatus.Asesmen +
                      sokCountByStatus['Menunggu Keputusan'] +
                      sokCountByStatus.Diterima +
                      sokCountByStatus.Terjadwal +
                      sokCountByStatus.Berjalan}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-2xs flex items-center justify-between">
                  <span className="font-bold text-slate-600">Siap Verifikasi / Selesai</span>
                  <span className="font-mono font-extrabold text-sm text-emerald-700 tabular-nums">
                    {sokCountByStatus['Menunggu Verifikasi'] +
                      sokCountByStatus.Selesai +
                      sokCountByStatus.Ditutup}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DETAIL PERAN AKTOR, PITA SATU OTAK & ATURAN BISNIS (DAPAT DIBUKA/TUTUP) */}
        {(showGovernanceBanner || activeRole === 'ICREW_WORKER') && (
          <div className="space-y-4 pt-2 border-t border-slate-200/60">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-[11px] font-extrabold tracking-wide">
                    MODUL SIGAP TERINTEGRASI · FASE 1, 2, 3 &amp; 4 (SATU OTAK)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold">
                    Memakai Master Data I-CREW ({manpowerList.length} Pekerja ·{' '}
                    {jobdesks.length} Jobdesk · {sites.length} Area/Site)
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  SIGAP — Surat Order Kerja (SOK) Terintegrasi Divisi iRGA
                </h2>
                <p className="text-xs text-slate-600">
                  <strong>Konsep Baku:</strong> Pemohon meminta{' '}
                  <span className="underline font-bold text-slate-900">
                    PEKERJAAN (masalah + hasil yang diharapkan)
                  </span>
                  , bukan meminta orang. IRGA menentukan material, tenaga, biaya
                  (RAB), dan durasi.
                </p>
              </div>

              {/* Selector Peran Aktor SIGAP (Dipetakan dari Role I-CREW & Level Jabatan) */}
              <div className="ios-glass-card p-3.5 rounded-2xl min-w-[290px] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Peran Aktor SIGAP Aktif:
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100/80 text-[#1D4ED8] font-extrabold text-[10px]">
                    {currentRoleDef.levelBadge}
                  </span>
                </div>
                <select
                  value={sigapActorRole}
                  onChange={(e) =>
                    setSigapActorRole(e.target.value as SigapActorRole)
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/85 backdrop-blur-md border border-slate-300/80 font-extrabold text-slate-900 cursor-pointer"
                >
                  {allowedSigapRoles.map((r) => (
                    <option key={r} value={r}>
                      {SIGAP_ROLE_DEFINITIONS[r].label} (
                      {SIGAP_ROLE_DEFINITIONS[r].levelBadge})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 leading-snug">
                  {currentRoleDef.description}
                </p>
              </div>
            </div>

            {/* PITA SINKRONISASI "SATU OTAK": LEVEL JABATAN · ROLE · JOBDESK · HAK EKSEKUSI */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-900/95 via-blue-950/95 to-slate-900/95 backdrop-blur-xl text-white border border-blue-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Cpu className="w-4 h-4 text-blue-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-extrabold text-[10px]">
                      SATU OTAK AKTIF · MY IPG &rarr; L-PRO &rarr; I-MOVE &rarr; I-CREW &rarr; SIGAP
                    </span>
                    <span className="font-mono font-bold text-blue-200 text-[11px]">
                      {userName} ({userNik}) · {userJobLevelLabel || 'Level 3 — Staf / Officer / Koordinator GA'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Otorisasi selaras satu otak berdasarkan <strong>Susunan Level Jabatan</strong> ({userJobLevelLabel || 'Level 3'}), <strong>Role I-CREW</strong> (<code>{activeRole}</code>), dan <strong>Peran SIGAP</strong> (<code>{sigapActorRole}</code>).
                  </p>
                </div>
              </div>
            </div>

            {/* Pita Aturan Bisnis Wajib */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-blue-50/75 backdrop-blur-md border border-blue-200/80 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Aturan SOK &amp; Darurat:</strong>{' '}
                  <span className="text-slate-600">
                    Tanpa SOK tidak ada alokasi tenaga (Darurat boleh jalan dulu, SOK susulan).
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/75 backdrop-blur-md border border-amber-200/80 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Aturan Penolakan IRGA:</strong>{' '}
                  <span className="text-slate-600">
                    Setiap penolakan wajib beralasan terstruktur dan mencantumkan alternatif solusi.
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-red-50/75 backdrop-blur-md border border-red-200/80 flex items-start gap-2">
                <Shield className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900">Aturan Keselamatan SHE:</strong>{' '}
                  <span className="text-slate-600">
                    Pekerjaan berisiko tidak boleh dimulai sebelum izin kerja SHE terbit.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            BUBBLE MENU FITUR SIGAP — MODEL TRANSPARAN IPHONE (IOS LIQUID GLASS)
            DENGAN ATURAN PROPORSIONAL:
            - Wadah Luar (Dock): r_outer = 26px, padding = 10px
            - Bubble Menu Dalam: r_inner = 16px (26 - 10 = 16px), tinggi seragam 54px
            - Grid Proporsional Seimbang: 100% rata tanpa celah timpang
           =================================================================== */}
        <div className="ios-glass-dock space-y-3">
          {/* Baris 1: Aksi Utama & Alur Fase 1 (Penerbitan, Triase, Asesmen & Keputusan) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1.5 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E3A8A]">
                  Bubble Menu Fitur · Alur Fase 1 (Penerbitan, Triase &amp; Keputusan SOK)
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/80 border border-white text-[9px] font-bold text-[#1D4ED8] shadow-2xs">
                  iOS Liquid Glass · Proporsional
                </span>
              </div>
              <span className="text-[10px] font-semibold text-slate-600">
                Total Antrean SOK:{' '}
                <strong className="text-[#1E3A8A] tabular-nums">{sokList.length}</strong>
              </span>
            </div>

            <div className="ios-proportional-bubble-grid-compact">
              {currentRoleDef.allowedFase1Tabs.includes('BUAT_ORDER_BARU') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('BUAT_ORDER_BARU')}
                  className={`text-left cursor-pointer ${
                    activeTab === 'BUAT_ORDER_BARU'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ios-bubble-icon">
                      <PlusCircle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'BUAT_ORDER_BARU'
                            ? 'text-blue-100'
                            : 'text-[#2563EB]'
                        }`}
                      >
                        Pemesanan
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        Buat Order Baru
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">+ SOK</span>
                </button>
              )}

              {currentRoleDef.allowedFase1Tabs.includes('ORDER_SAYA') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('ORDER_SAYA')}
                  className={`text-left cursor-pointer ${
                    activeTab === 'ORDER_SAYA'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ios-bubble-icon">
                      <ClipboardList className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'ORDER_SAYA'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        }`}
                      >
                        Riwayat &amp; Lacak
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        Order Saya
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">{sokList.length}</span>
                </button>
              )}

              {currentRoleDef.allowedFase1Tabs.includes('DASHBOARD') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('DASHBOARD')}
                  className={`text-left cursor-pointer ${
                    activeTab === 'DASHBOARD'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ios-bubble-icon">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'DASHBOARD'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        }`}
                      >
                        Monitoring
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        Dashboard Status SOK
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">{sokList.length}</span>
                </button>
              )}

              {currentRoleDef.allowedFase1Tabs.includes('M1_PENERBITAN') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('M1_PENERBITAN')}
                  className={`text-left cursor-pointer ${
                    activeTab === 'M1_PENERBITAN'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ios-bubble-icon">
                      <Plus className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'M1_PENERBITAN'
                            ? 'text-blue-100'
                            : 'text-[#2563EB]'
                        }`}
                      >
                        Modul M1
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        Penerbitan &amp; Atasan
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">
                    {sokCountByStatus.Diajukan}
                  </span>
                </button>
              )}

              {currentRoleDef.allowedFase1Tabs.includes('M2_TRIASE_ASESMEN') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('M2_TRIASE_ASESMEN')}
                  className={`text-left cursor-pointer ${
                    activeTab === 'M2_TRIASE_ASESMEN'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ios-bubble-icon">
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'M2_TRIASE_ASESMEN'
                            ? 'text-blue-100'
                            : 'text-[#2563EB]'
                        }`}
                      >
                        Modul M2
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        Triase, Asesmen &amp; RAB
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">
                    {sokCountByStatus.Triase + sokCountByStatus.Asesmen}
                  </span>
                </button>
              )}

              {currentRoleDef.allowedFase1Tabs.includes('M3_KEPUTUSAN_HC') && (
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('M3_KEPUTUSAN_HC')}
                  className={`text-left cursor-pointer ${
                    activeTab === 'M3_KEPUTUSAN_HC'
                      ? 'ios-bubble-item-active'
                      : 'ios-bubble-item'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ios-bubble-icon">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                          activeTab === 'M3_KEPUTUSAN_HC'
                            ? 'text-blue-100'
                            : 'text-[#2563EB]'
                        }`}
                      >
                        Modul M3
                      </div>
                      <div className="text-xs font-extrabold truncate mt-0.5">
                        Keputusan IRGA &amp; HC
                      </div>
                    </div>
                  </div>
                  <span className="ios-bubble-badge">
                    {sokCountByStatus['Menunggu Keputusan'] +
                      sokCountByStatus['Dialihkan ke HC/Vendor']}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Baris 2: Eksekusi Lanjutan (Fase 2 s/d Fase 4) & Tata Kelola Master (M0) */}
          {(currentRoleDef.allowedFase1Tabs.includes('FASE2_WLA_FTE') ||
            currentRoleDef.allowedFase1Tabs.includes('FASE3_EKSEKUSI_PROGRES') ||
            currentRoleDef.allowedFase1Tabs.includes('FASE4_ANALITIK') ||
            currentRoleDef.allowedFase1Tabs.includes('M0_MASTER_KEBIJAKAN')) && (
            <div className="pt-2.5 border-t border-white/70 space-y-2">
              <div className="flex items-center justify-between px-1.5 flex-wrap gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0369A1]">
                  Alokasi Kapasitas, Eksekusi Lapangan, Analitik &amp; Master Kebijakan (Fase 2–4 &amp; M0)
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  Rasio Grid Proporsional · r_in(16px) = r_out(26px) - pad(10px)
                </span>
              </div>

              <div className="ios-proportional-bubble-grid">
                {currentRoleDef.allowedFase1Tabs.includes('FASE2_WLA_FTE') && (
                  <button
                    type="button"
                    onClick={() => handleSelectSigapTab('FASE2_WLA_FTE')}
                    className={`text-left cursor-pointer ${
                      activeTab === 'FASE2_WLA_FTE'
                        ? 'ios-bubble-item-active'
                        : 'ios-bubble-item'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="ios-bubble-icon">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                            activeTab === 'FASE2_WLA_FTE'
                              ? 'text-blue-100'
                              : 'text-[#0284C7]'
                          }`}
                        >
                          Fase 2 · Kapasitas WLA
                        </div>
                        <div className="text-xs font-extrabold truncate mt-0.5">
                          WLA-FTE &amp; Alokasi Sisa Kapasitas
                        </div>
                      </div>
                    </div>
                    <span className="ios-bubble-badge">
                      {manpowerList.length} HL
                    </span>
                  </button>
                )}

                {currentRoleDef.allowedFase1Tabs.includes('FASE3_EKSEKUSI_PROGRES') && (
                  <button
                    type="button"
                    onClick={() => handleSelectSigapTab('FASE3_EKSEKUSI_PROGRES')}
                    className={`text-left cursor-pointer ${
                      activeTab === 'FASE3_EKSEKUSI_PROGRES'
                        ? 'ios-bubble-item-active'
                        : 'ios-bubble-item'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="ios-bubble-icon">
                        <ClipboardList className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                            activeTab === 'FASE3_EKSEKUSI_PROGRES'
                              ? 'text-blue-100'
                              : 'text-[#2563EB]'
                          }`}
                        >
                          Fase 3 · Eksekusi &amp; SHE
                        </div>
                        <div className="text-xs font-extrabold truncate mt-0.5">
                          Perintah Kerja, Mandor &amp; QR
                        </div>
                      </div>
                    </div>
                    <span className="ios-bubble-badge">
                      {sokCountByStatus.Terjadwal +
                        sokCountByStatus.Berjalan +
                        sokCountByStatus['Menunggu Verifikasi']}
                    </span>
                  </button>
                )}

                {currentRoleDef.allowedFase1Tabs.includes('FASE4_ANALITIK') && (
                  <button
                    type="button"
                    onClick={() => handleSelectSigapTab('FASE4_ANALITIK')}
                    className={`text-left cursor-pointer ${
                      activeTab === 'FASE4_ANALITIK'
                        ? 'ios-bubble-item-active'
                        : 'ios-bubble-item'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="ios-bubble-icon">
                        <BarChart3 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                            activeTab === 'FASE4_ANALITIK'
                              ? 'text-blue-100'
                              : 'text-[#0284C7]'
                          }`}
                        >
                          Fase 4 · Satu Otak Jobdesk
                        </div>
                        <div className="text-xs font-extrabold truncate mt-0.5">
                          Analitik Berulang &amp; Akurasi
                        </div>
                      </div>
                    </div>
                    <span className="ios-bubble-badge">WLA</span>
                  </button>
                )}

                {currentRoleDef.allowedFase1Tabs.includes('M0_MASTER_KEBIJAKAN') && (
                  <button
                    type="button"
                    onClick={() => handleSelectSigapTab('M0_MASTER_KEBIJAKAN')}
                    className={`text-left cursor-pointer ${
                      activeTab === 'M0_MASTER_KEBIJAKAN'
                        ? 'ios-bubble-item-active'
                        : 'ios-bubble-item'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="ios-bubble-icon">
                        <Sliders className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-[9px] font-bold uppercase tracking-wider leading-none ${
                            activeTab === 'M0_MASTER_KEBIJAKAN'
                              ? 'text-blue-100'
                              : 'text-slate-500'
                          }`}
                        >
                          Modul M0 · Master
                        </div>
                        <div className="text-xs font-extrabold truncate mt-0.5">
                          Data Master &amp; Kebijakan
                        </div>
                      </div>
                    </div>
                    <span className="ios-bubble-badge">
                      {katalogPekerjaan.length}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          TAB UTAMA 1: BUAT ORDER BARU (MENU PEMESANAN SIGAP LEVEL STAFF UP)
         ===================================================================== */}
      {activeTab === 'BUAT_ORDER_BARU' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kolom Kiri: Form Buat Order Baru (SOK) dengan Time Lock Otomatis */}
          <div className="lg:col-span-7">
            <SigapSokForm
              sites={sites}
              autoNomorSok={previewAutoNomorSok}
              currentDate={evalDate}
              requesterName={activeDivisionRef?.requester_name || userName}
              requesterDivisionName={
                activeDivisionRef?.division_name || 'Divisi Operasional'
              }
              editingSok={editingSok}
              onCancelEdit={() => setEditingSok(null)}
              onSubmitSok={handleCreateOrSubmitSok}
            />
          </div>

          {/* Kolom Kanan: Ringkasan Order Saya & Katalog Acuan Cepat */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl p-5 border border-[#BFDBFE] shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-extrabold">
                    UTAMA · ORDER SAYA ({sokList.length})
                  </span>
                  <h3 className="text-sm font-extrabold text-[#1E3A8A] mt-1">
                    Daftar Pesanan SOK Terbaru Anda
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectSigapTab('ORDER_SAYA')}
                  className="px-3.5 py-2 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Buka Order Saya ({sokList.length})</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {sokList.map((sok) => (
                  <div
                    key={sok.id}
                    onClick={() => {
                      setSelectedDetailSokId(sok.id);
                      handleSelectSigapTab('ORDER_SAYA');
                    }}
                    className="p-3.5 rounded-2xl border border-slate-200 hover:border-[#1D4ED8] bg-[#F8FAFC] hover:bg-[#EFF6FF]/50 transition-all cursor-pointer space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-[#1D4ED8]">
                        {sok.nomor_sok}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getStatusBadgeStyle(
                          sok.status
                        )}`}
                      >
                        {sok.status}
                      </span>
                    </div>
                    <div className="font-extrabold text-slate-900">
                      {sok.judul_pekerjaan}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {sok.site_code} · {sok.divisi_nama}
                      </span>
                      <span className="font-semibold text-[#1D4ED8]">
                        Target: {sok.target_selesai}
                      </span>
                    </div>
                    {sok.waktu_mulai_pembuatan_wib && (
                      <div className="pt-1 border-t border-slate-200/70 flex items-center justify-between text-[10px] font-mono text-[#1E3A8A]">
                        <span className="flex items-center gap-1 font-bold">
                          <Lock className="w-3 h-3 text-[#1D4ED8]" />
                          Time Lock: {sok.waktu_mulai_pembuatan_wib}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-blue-100 text-[#1D4ED8] font-extrabold">
                          Durasi: {sok.durasi_pembuatan_label || 'Aktual'}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Panduan Standar Katalog Pekerjaan M0 untuk Pemesan Staff Up */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#1E3A8A]">
                  Referensi Katalog Pekerjaan GA ({katalogPekerjaan.length} Standar)
                </span>
                <span className="text-[10px] font-bold text-[#0284C7] bg-[#E0F2FE] px-2 py-0.5 rounded-full">
                  Acuan Masalah &amp; Output
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Saat membuat Order Baru, cukup uraikan masalah dan hasil akhir yang diharapkan. Tim GA Operational akan memetakan ke standar WBS &amp; RAB berikut:
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {katalogPekerjaan.slice(0, 5).map((kat) => (
                  <div
                    key={kat.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div>
                      <div className="font-extrabold text-slate-800">
                        {kat.kode_katalog} — {kat.nama_pekerjaan}
                      </div>
                      <div className="text-slate-500">
                        Kategori: {kat.kategori} · Output: {kat.satuan_output}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] font-mono font-extrabold shrink-0">
                      {kat.waktu_standar_jam_orang} Jam-Org
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB UTAMA 2: ORDER SAYA (DAFTAR & PANTAUAN PESANAN SOK LEVEL STAFF UP)
         ===================================================================== */}
      {activeTab === 'ORDER_SAYA' && (
        <div className="space-y-6">
          {/* Header & Filter Bar Order Saya */}
          <div className="bg-white rounded-3xl p-5 border border-[#BFDBFE] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-extrabold">
                  UTAMA · ORDER SAYA ({sokList.length} PESANAN SOK)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-[10px] font-extrabold">
                  Pemohon Aktif: {activeDivisionRef?.requester_name || userName} ({activeDivisionRef?.division_name || 'Level Staff Up'})
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E3A8A]">
                Order Saya — Daftar &amp; Pantauan Surat Order Kerja (SOK)
              </h3>
              <p className="text-xs text-slate-600">
                Pantau progres pengerjaan, persetujuan Atasan Pemohon, pengajuan ke HC/Vendor bila ditolak, serta jejak waktu aktual (<em>Time Lock</em>).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari No. SOK, pekerjaan, site..."
                  className="pl-8 pr-3 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-xs w-full sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={() => handleSelectSigapTab('BUAT_ORDER_BARU')}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#1E40AF] to-[#2563EB] hover:opacity-95 text-white text-xs font-extrabold flex items-center gap-2 shadow-[0_6px_16px_rgba(29,78,216,0.3)] cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Buat Order Baru</span>
              </button>
            </div>
          </div>

          {/* Filter Cepat Status Order Saya */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'ALL', label: `Semua Order Saya (${sokList.length})` },
                { id: 'Diajukan', label: `Menunggu Atasan (${sokCountByStatus.Diajukan})` },
                { id: 'Triase', label: `Triase & Asesmen GA (${sokCountByStatus.Triase + sokCountByStatus.Asesmen})` },
                { id: 'Diterima', label: `Diterima / Dijadwalkan (${sokCountByStatus.Diterima + sokCountByStatus.Terjadwal + sokCountByStatus.Berjalan})` },
                { id: 'Dialihkan ke HC/Vendor', label: `Dialihkan ke HC/Vendor (${sokCountByStatus['Dialihkan ke HC/Vendor'] + sokCountByStatus.Ditolak})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id as SigapSokStatus | 'ALL')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold cursor-pointer transition-all ${
                  statusFilter === f.id
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Grid Daftar Order Saya & Rincian Lengkap + Tindak Lanjut Staff Up */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              {filteredSokList.map((sok) => {
                const isSelected = selectedDetailSok?.id === sok.id;
                const totalWeightedPct =
                  sok.tugas_wbs.length > 0
                    ? Math.round(
                        sok.tugas_wbs.reduce(
                          (acc, w) => acc + (w.bobot_pct * w.progres_pct) / 100,
                          0
                        )
                      )
                    : sok.status === 'Selesai' || sok.status === 'Ditutup'
                    ? 100
                    : 0;

                return (
                  <div
                    key={sok.id}
                    onClick={() => setSelectedDetailSokId(sok.id)}
                    className={`bg-white p-5 rounded-3xl border transition-all cursor-pointer space-y-3 ${
                      isSelected
                        ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15 shadow-sm'
                        : 'border-slate-200/80 hover:border-[#93C5FD]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-extrabold text-[#1D4ED8]">
                            {sok.nomor_sok}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1E3A8A] font-bold text-[10px]">
                            {sok.site_code} · {sok.kategori}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              sok.urgensi === 'DARURAT'
                                ? 'bg-red-100 text-red-800'
                                : sok.urgensi === 'MENDESAK'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {sok.urgensi}
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                          {sok.judul_pekerjaan}
                        </h4>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-[10px] font-extrabold border shrink-0 ${getStatusBadgeStyle(
                          sok.status
                        )}`}
                      >
                        {sok.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="font-extrabold text-slate-700 block text-[10px] uppercase">
                          Masalah Dilaporkan:
                        </span>
                        <span className="text-slate-600 line-clamp-2 mt-0.5">
                          {sok.uraian_masalah}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#EFF6FF]/60 border border-[#BFDBFE]">
                        <span className="font-extrabold text-[#1E3A8A] block text-[10px] uppercase">
                          Hasil Diharapkan:
                        </span>
                        <span className="text-[#1E3A8A] line-clamp-2 mt-0.5">
                          {sok.hasil_diharapkan}
                        </span>
                      </div>
                    </div>

                    {/* Bar Progres & Info Time Lock Pembuatan */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-600">
                          Progres Penyelesaian Pekerjaan
                        </span>
                        <span className="font-mono font-extrabold text-[#1D4ED8]">
                          {totalWeightedPct}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0284C7] transition-all"
                          style={{ width: `${totalWeightedPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Baris Bawah: Pemohon, Target, RAB, & Time Lock */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <div>
                        Pemohon: <strong className="text-slate-800">{sok.pemohon_nama}</strong> · Target:{' '}
                        <strong className="text-[#1D4ED8]">{sok.target_selesai}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        {sok.waktu_mulai_pembuatan_wib && (
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1D4ED8] border border-blue-200 font-mono font-bold text-[10px] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Frozen: {sok.durasi_pembuatan_label || 'Aktual'}
                          </span>
                        )}
                        {sok.asesmen_rab && (
                          <span className="font-mono font-extrabold text-[#1E3A8A]">
                            RAB Rp {formatRp(sok.asesmen_rab.total_rab_rp)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Aksi Cepat Level Staff Up (Atasan Pemohon / Revisi Draft / Pengajuan HC) */}
                    {sok.status === 'Diajukan' && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2 text-xs"
                      >
                        <div className="font-extrabold text-amber-950 flex items-center justify-between">
                          <span>Menunggu Verifikasi Atasan Pemohon ({sok.atasan_pemohon_nama})</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-extrabold">
                            Aksi Staff Up
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={atasanDecisionNotes[sok.id] || ''}
                            onChange={(e) =>
                              setAtasanDecisionNotes({
                                ...atasanDecisionNotes,
                                [sok.id]: e.target.value,
                              })
                            }
                            placeholder="Catatan persetujuan / alasan revisi..."
                            className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleAtasanPemohonDecision(sok, 'KEMBALIKAN')}
                            className="px-3 py-1.5 rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-950 font-extrabold cursor-pointer shrink-0"
                          >
                            Kembalikan Draft
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAtasanPemohonDecision(sok, 'SETUJU')}
                            className="px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white font-extrabold cursor-pointer shrink-0"
                          >
                            Setujui &rarr; Triase GA
                          </button>
                        </div>
                      </div>
                    )}

                    {sok.status === 'Draft' && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center justify-between pt-1"
                      >
                        <span className="text-[11px] text-amber-800 font-semibold">
                          Status Draft: Dapat diedit &amp; diajukan kembali
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSok(sok);
                            handleSelectSigapTab('BUAT_ORDER_BARU');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer"
                        >
                          Edit di Buat Order Baru
                        </button>
                      </div>
                    )}

                    {(sok.status === 'Ditolak' ||
                      (sok.status === 'Dialihkan ke HC/Vendor' &&
                        !sok.hc_vendor_handover?.diajukan_oleh_pemohon_ke_hc)) && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-3 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-2 text-xs"
                      >
                        <div className="font-extrabold text-indigo-950 flex items-center justify-between">
                          <span>
                            Alternatif Solusi IRGA: {sok.alternatif_solusi_wajib || 'Pengalihan Pemenuhan ke HC/Vendor'}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-200 text-indigo-900 font-extrabold">
                            Tindak Lanjut Staff Up
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={hcRequestNotes[sok.id] || ''}
                            onChange={(e) =>
                              setHcRequestNotes({
                                ...hcRequestNotes,
                                [sok.id]: e.target.value,
                              })
                            }
                            placeholder="Catatan pengajuan pemenuhan tenaga/vendor ke HC..."
                            className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handlePemohonRequestToHc(sok)}
                            className="px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white font-extrabold cursor-pointer shrink-0"
                          >
                            Ajukan ke HC/Vendor &rarr;
                          </button>
                        </div>
                      </div>
                    )}

                    {sok.status === 'Menunggu Verifikasi' && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-extrabold text-emerald-950">
                          Progres Fisik 100% — Siap Diverifikasi &amp; Diberi Rating oleh Pemohon Staff Up
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectSigapTab('FASE3_EKSEKUSI_PROGRES')}
                          className="px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white font-extrabold cursor-pointer"
                        >
                          Verifikasi &amp; Beri Rating &rarr;
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Kolom Kanan: Rincian Lengkap Order Terpilih & Jejak Log Persetujuan */}
            <div className="lg:col-span-5 ios-glass-card rounded-3xl p-5 sm:p-6 space-y-4 self-start sticky top-4">
              {selectedDetailSok ? (
                <>
                  <div className="border-b border-slate-200/70 pb-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-bold tracking-tight text-[#1D4ED8] bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-200/70">
                        {selectedDetailSok.nomor_sok}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border shadow-2xs ${getStatusBadgeStyle(
                          selectedDetailSok.status
                        )}`}
                      >
                        {selectedDetailSok.status}
                      </span>
                    </div>
                    <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug tracking-tight">
                      {selectedDetailSok.judul_pekerjaan}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>
                        Site: <strong className="font-semibold text-slate-700">{selectedDetailSok.site_code}</strong> ({selectedDetailSok.lokasi_aset_spesifik})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Target: <strong className="font-mono font-semibold text-slate-700">{selectedDetailSok.target_selesai}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Time Lock Metadata Card — Ideal & Aesthetic iPhone Translucent Bubble */}
                  <div className="ios-timelock-card space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#1D4ED8]/10 border border-[#93C5FD]/80 flex items-center justify-center text-[#1D4ED8] shrink-0 shadow-2xs">
                          <Lock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        </div>
                        <span className="font-bold text-[#1E3A8A] tracking-tight text-xs truncate">
                          Jejak Time Lock Pembuatan Order
                        </span>
                      </div>
                      <span className="ios-status-pill-solid">
                        TER-FREEZE OTOMATIS
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="ios-timelock-tile">
                        <span className="text-slate-500 font-medium block text-[10px]">
                          Waktu Mulai (Locked)
                        </span>
                        <strong className="font-mono font-semibold text-[#1E3A8A] text-[11px] mt-0.5 block truncate">
                          {selectedDetailSok.waktu_mulai_pembuatan_wib || selectedDetailSok.created_at}
                        </strong>
                      </div>
                      <div className="ios-timelock-tile">
                        <span className="text-slate-500 font-medium block text-[10px]">
                          Waktu Selesai (Frozen)
                        </span>
                        <strong className="font-mono font-semibold text-[#1D4ED8] text-[11px] mt-0.5 block truncate">
                          {selectedDetailSok.waktu_selesai_pembuatan_wib || selectedDetailSok.updated_at}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Masalah & Hasil yang Diharapkan */}
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-extrabold text-slate-800">
                        1. Uraian Masalah (Kondisi Awal):
                      </div>
                      <p className="text-slate-600">
                        {selectedDetailSok.uraian_masalah}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1">
                      <div className="font-extrabold text-blue-950">
                        2. Hasil yang Diharapkan (Output Pekerjaan):
                      </div>
                      <p className="text-blue-900">
                        {selectedDetailSok.hasil_diharapkan}
                      </p>
                    </div>
                  </div>

                  {/* Ringkasan Log Progres Mandor bila ada */}
                  {selectedDetailSok.log_progres.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="text-xs font-extrabold text-[#1E3A8A] flex items-center justify-between">
                        <span>Log Progres Harian Mandor ({selectedDetailSok.log_progres.length})</span>
                        <button
                          type="button"
                          onClick={() => handleSelectSigapTab('FASE3_EKSEKUSI_PROGRES')}
                          className="text-[11px] text-[#1D4ED8] underline cursor-pointer"
                        >
                          Buka Fase 3 &rarr;
                        </button>
                      </div>
                      {selectedDetailSok.log_progres.slice(0, 3).map((lp) => (
                        <div
                          key={lp.id}
                          className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#BFDBFE] text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between font-bold text-[#1E3A8A]">
                            <span>{lp.pelapor_nama}</span>
                            <span className="font-mono text-[#1D4ED8]">
                              {lp.progres_sebelum_pct}% &rarr; {lp.progres_sesudah_pct}%
                            </span>
                          </div>
                          <p className="text-slate-600">{lp.catatan_harian}</p>
                          <div className="text-[10px] font-mono text-slate-500">
                            Waktu Laporan (Frozen): {lp.waktu_selesai_wib || lp.created_at}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Log Persetujuan */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <History className="w-4 h-4 text-[#1D4ED8]" />
                      <span>
                        Log Persetujuan &amp; Jejak Status (
                        {selectedDetailSok.log_persetujuan.length})
                      </span>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {selectedDetailSok.log_persetujuan.map((lg) => (
                        <div
                          key={lg.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-[#1D4ED8]">
                              {lg.tahap}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">
                              {lg.waktu}
                            </span>
                          </div>
                          <div className="font-bold text-slate-900">
                            {lg.keputusan} ({lg.status_sebelum || 'Baru'} &rarr;{' '}
                            {lg.status_sesudah})
                          </div>
                          <div className="text-slate-600">
                            <strong>Pelaku:</strong> {lg.pelaku_nama}
                          </div>
                          <div className="text-slate-600">
                            <strong>Catatan:</strong> {lg.alasan}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400 text-center py-12">
                  Pilih salah satu Order SOK di sebelah kiri untuk melihat rincian.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 1: DASHBOARD RINGKAS (JUMLAH SOK PER STATUS & LOG PERSETUJUAN)
         ===================================================================== */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* Komponen Dashboard Utama SIGAP (Desain Seragam L-PRO) */}
          <SigapDashboard
            sokList={sokList}
            selectedStatus={statusFilter}
            onSelectStatus={setStatusFilter}
            onOpenPhaseTab={(tab) => {
              if (currentRoleDef.allowedFase1Tabs.includes(tab)) {
                handleSelectSigapTab(tab);
              }
            }}
          />

          {/* Tabel Daftar SOK & Panel Rincian + Log Persetujuan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-slate-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Daftar Surat Order Kerja ({filteredSokList.length} SOK)
                </h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari No. SOK, masalah, site..."
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs w-full sm:w-64"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredSokList.map((sok) => {
                  const isSelected = selectedDetailSok?.id === sok.id;
                  return (
                    <div
                      key={sok.id}
                      onClick={() => setSelectedDetailSokId(sok.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? 'border-[#1D4ED8] bg-blue-50/30 shadow-xs'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-[#1D4ED8]">
                              {sok.nomor_sok}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                              {sok.site_code} · {sok.kategori}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                sok.urgensi === 'DARURAT'
                                  ? 'bg-red-100 text-red-800'
                                  : sok.urgensi === 'MENDESAK'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {sok.urgensi}
                            </span>
                            {sok.asesmen_rab?.is_jalur_cepat && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center gap-1">
                                <Zap className="w-3 h-3" />
                                Jalur Cepat
                              </span>
                            )}
                            {sok.asesmen_rab?.is_pekerjaan_berisiko && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  sok.asesmen_rab.status_izin_she === 'TERBIT'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                SHE: {sok.asesmen_rab.status_izin_she}
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 mt-1">
                            {sok.judul_pekerjaan}
                          </h4>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border shrink-0 ${getStatusBadgeStyle(
                            sok.status
                          )}`}
                        >
                          {sok.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2">
                        <strong>Masalah:</strong> {sok.uraian_masalah}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                        <div>
                          Pemohon: <strong>{sok.pemohon_nama}</strong> (
                          {sok.divisi_nama})
                        </div>
                        <div className="flex items-center gap-3 font-mono font-bold text-slate-700">
                          {sok.asesmen_rab ? (
                            <>
                              <span>
                                {sok.asesmen_rab.total_jam_orang_standar} Jam-Orang
                              </span>
                              <span>·</span>
                              <span className="text-[#1D4ED8]">
                                RAB Rp {formatRp(sok.asesmen_rab.total_rab_rp)}
                              </span>
                            </>
                          ) : (
                            <span>Belum Asesmen/RAB</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Panel Rincian SOK & Log Persetujuan */}
            <div className="lg:col-span-5 ios-glass-card rounded-3xl p-5 sm:p-6 space-y-4">
              {selectedDetailSok ? (
                <>
                  <div className="border-b border-slate-200/70 pb-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-bold tracking-tight text-[#1D4ED8] bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-200/70">
                        {selectedDetailSok.nomor_sok}
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border shadow-2xs ${getStatusBadgeStyle(
                          selectedDetailSok.status
                        )}`}
                      >
                        {selectedDetailSok.status}
                      </span>
                    </div>
                    <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug tracking-tight">
                      {selectedDetailSok.judul_pekerjaan}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>
                        Site: <strong className="font-semibold text-slate-700">{selectedDetailSok.site_code}</strong> ({selectedDetailSok.lokasi_aset_spesifik})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Target: <strong className="font-mono font-semibold text-slate-700">{selectedDetailSok.target_selesai}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Masalah & Hasil yang Diharapkan */}
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="font-extrabold text-slate-800">
                        1. Uraian Masalah (Kondisi Awal):
                      </div>
                      <p className="text-slate-600">
                        {selectedDetailSok.uraian_masalah}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1">
                      <div className="font-extrabold text-blue-950">
                        2. Hasil yang Diharapkan (Output Pekerjaan):
                      </div>
                      <p className="text-blue-900">
                        {selectedDetailSok.hasil_diharapkan}
                      </p>
                    </div>
                  </div>

                  {/* Ringkasan Asesmen, WBS & RAB bila sudah ada */}
                  {selectedDetailSok.asesmen_rab && (
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-extrabold text-slate-900">
                        <span>
                          Ringkasan Asesmen &amp; RAB (Klasifikasi:{' '}
                          {selectedDetailSok.asesmen_rab.klasifikasi})
                        </span>
                        <span className="font-mono text-[#1D4ED8]">
                          Rp {formatRp(selectedDetailSok.asesmen_rab.total_rab_rp)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                        <div>
                          Total Jam-Orang Standar:{' '}
                          <strong>
                            {
                              selectedDetailSok.asesmen_rab
                                .total_jam_orang_standar
                            }{' '}
                            Jam-Orang
                          </strong>
                        </div>
                        <div>
                          Durasi &amp; Tenaga:{' '}
                          <strong>
                            {selectedDetailSok.asesmen_rab.estimasi_durasi_hari}{' '}
                            hari (
                            {
                              selectedDetailSok.asesmen_rab
                                .estimasi_jumlah_pekerja
                            }{' '}
                            org)
                          </strong>
                        </div>
                        <div>
                          Biaya Tenaga WBS:{' '}
                          <strong>
                            Rp{' '}
                            {formatRp(
                              selectedDetailSok.asesmen_rab
                                .biaya_tenaga_kerja_rp
                            )}
                          </strong>
                        </div>
                        <div>
                          Material + Raw Material:{' '}
                          <strong>
                            Rp{' '}
                            {formatRp(
                              selectedDetailSok.asesmen_rab
                                .biaya_material_jadi_rp +
                                selectedDetailSok.asesmen_rab
                                  .biaya_raw_material_rp
                            )}
                          </strong>
                        </div>
                      </div>

                      {selectedDetailSok.asesmen_rab.is_pekerjaan_berisiko && (
                        <div
                          className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-between ${
                            selectedDetailSok.asesmen_rab.status_izin_she ===
                            'TERBIT'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-red-50 border-red-200 text-red-900'
                          }`}
                        >
                          <span>
                            Izin Kerja SHE:{' '}
                            {selectedDetailSok.asesmen_rab
                              .nomor_izin_kerja_she ||
                              'WAJIB TERBIT SEBELUM MULAI'}
                          </span>
                          {(sigapActorRole === 'SHE' ||
                            sigapActorRole === 'STAFF_GA_OPERATIONAL') &&
                            selectedDetailSok.asesmen_rab.status_izin_she !==
                              'TERBIT' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleIssueShePermit(selectedDetailSok)
                                }
                                className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-extrabold cursor-pointer"
                              >
                                Terbitkan Izin SHE
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Informasi Penolakan & Status HC/Vendor bila Ditolak / Dialihkan */}
                  {(selectedDetailSok.status === 'Ditolak' ||
                    selectedDetailSok.status === 'Dialihkan ke HC/Vendor') && (
                    <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-2 text-xs">
                      <div className="font-extrabold text-indigo-950">
                        Alasan Penolakan IRGA ({selectedDetailSok.alasan_penolakan_kategori?.toUpperCase()}
                        ) &amp; Alternatif Solusi:
                      </div>
                      <p className="text-indigo-900 text-[11px]">
                        <strong>Alasan:</strong>{' '}
                        {selectedDetailSok.alasan_penolakan_detail}
                      </p>
                      <p className="text-indigo-900 text-[11px]">
                        <strong>Alternatif Wajib:</strong>{' '}
                        {selectedDetailSok.alternatif_solusi_wajib}
                      </p>
                      {selectedDetailSok.hc_vendor_handover && (
                        <div className="pt-2 border-t border-indigo-200/80 text-[11px] space-y-1">
                          <div className="font-bold text-indigo-950">
                            Status Pantauan HC/Vendor:{' '}
                            <span className="px-2 py-0.5 rounded bg-indigo-200 text-indigo-950">
                              {
                                selectedDetailSok.hc_vendor_handover
                                  .status_pantauan_hc
                              }
                            </span>
                          </div>
                          {selectedDetailSok.hc_vendor_handover
                            .mitra_vendor_ditunjuk && (
                            <div>
                              Mitra Ditunjuk:{' '}
                              <strong>
                                {
                                  selectedDetailSok.hc_vendor_handover
                                    .mitra_vendor_ditunjuk
                                }
                              </strong>{' '}
                              (
                              {
                                selectedDetailSok.hc_vendor_handover
                                  .nomor_spk_atau_tiket_hc
                              }
                              )
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Log Persetujuan (Tahap, Pelaku, Keputusan, Alasan, Waktu) */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <History className="w-4 h-4 text-[#1D4ED8]" />
                      <span>
                        Log Persetujuan &amp; Jejak Status (
                        {selectedDetailSok.log_persetujuan.length})
                      </span>
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {selectedDetailSok.log_persetujuan.map((lg) => (
                        <div
                          key={lg.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-[#1D4ED8]">
                              {lg.tahap}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">
                              {lg.waktu}
                            </span>
                          </div>
                          <div className="font-bold text-slate-900">
                            {lg.keputusan} ({lg.status_sebelum || 'Baru'} &rarr;{' '}
                            {lg.status_sesudah})
                          </div>
                          <div className="text-slate-600">
                            <strong>Pelaku:</strong> {lg.pelaku_nama} (
                            {lg.pelaku_peran})
                          </div>
                          <div className="text-slate-600">
                            <strong>Alasan/Catatan:</strong> {lg.alasan}
                          </div>
                          {lg.alternatif_solusi && (
                            <div className="text-indigo-800 font-semibold">
                              <strong>Alternatif:</strong> {lg.alternatif_solusi}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400 text-center py-12">
                  Pilih salah satu SOK di sebelah kiri untuk melihat rincian dan
                  Log Persetujuan.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: M1 PENERBITAN SOK & PERSETUJUAN ATASAN PEMOHON / PENERIMAAN ORDER MASUK
         ===================================================================== */}
      {activeTab === 'M1_PENERBITAN' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form M1 Penerbitan SOK — Hanya dirender jika jabatan diizinkan melakukan pemesanan SOK (Non-Admin) */}
          {effectiveCanOrderSok && (
            <div className="lg:col-span-6">
              <SigapSokForm
                sites={sites}
                autoNomorSok={previewAutoNomorSok}
                currentDate={evalDate}
                requesterName={activeDivisionRef?.requester_name || userName}
                requesterDivisionName={
                  activeDivisionRef?.division_name || 'Divisi Operasional'
                }
                editingSok={editingSok}
                onCancelEdit={() => setEditingSok(null)}
                onSubmitSok={handleCreateOrSubmitSok}
              />
            </div>
          )}

          {/* Panel Penerimaan Order Masuk & Verifikasi Awal (Setuju / Kembalikan) */}
          <div
            className={`${
              effectiveCanOrderSok ? 'lg:col-span-6' : 'lg:col-span-12'
            } bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 space-y-4`}
          >
            <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold">
                  {effectiveCanOrderSok
                    ? 'M1 · PERSETUJUAN ATASAN PEMOHON'
                    : 'M1 · PENERIMAAN ORDER MASUK & VERIFIKASI AWAL (ADMIN GA)'}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                  {effectiveCanOrderSok
                    ? 'Verifikasi Awal Atasan Pemohon (Setujui / Kembalikan)'
                    : 'Antrean Penerimaan Order SOK Masuk & Pengolahan Awal Data SOK'}
                </h3>
                <p className="text-xs text-slate-500">
                  SOK berstatus <strong>Diajukan</strong> wajib diverifikasi sebelum masuk ke{' '}
                  <strong>Triase GA Operational</strong>, atau dikembalikan ke{' '}
                  <strong>Draft</strong> bila perlu revisi oleh pemohon.
                </p>
              </div>
              {!effectiveCanOrderSok && (
                <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1D4ED8] border border-blue-200 text-[11px] font-extrabold shrink-0">
                  Mode Admin GA: Menerima &amp; Mengolah Data (Tanpa Pemesanan SOK)
                </span>
              )}
            </div>

            <div className="space-y-3">
              {sokList.filter(
                (s) => s.status === 'Diajukan' || s.status === 'Draft'
              ).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                  Tidak ada SOK berstatus Draft atau Diajukan saat ini.
                </div>
              ) : (
                sokList
                  .filter(
                    (s) => s.status === 'Diajukan' || s.status === 'Draft'
                  )
                  .map((sok) => (
                    <div
                      key={sok.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-extrabold text-[#1D4ED8]">
                              {sok.nomor_sok}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-bold text-[10px]">
                              {sok.site_code} · {sok.urgensi}
                            </span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-sm mt-0.5">
                            {sok.judul_pekerjaan}
                          </h4>
                          <div className="text-[11px] text-slate-500">
                            Pemohon: <strong>{sok.pemohon_nama}</strong> ·
                            Atasan: <strong>{sok.atasan_pemohon_nama}</strong>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${getStatusBadgeStyle(
                            sok.status
                          )}`}
                        >
                          {sok.status}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1 text-[11px]">
                        <div>
                          <strong>Masalah:</strong> {sok.uraian_masalah}
                        </div>
                        <div>
                          <strong>Hasil Diharapkan:</strong>{' '}
                          {sok.hasil_diharapkan}
                        </div>
                      </div>

                      {sok.status === 'Diajukan' ? (
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={atasanDecisionNotes[sok.id] || ''}
                            onChange={(e) =>
                              setAtasanDecisionNotes({
                                ...atasanDecisionNotes,
                                [sok.id]: e.target.value,
                              })
                            }
                            placeholder="Catatan Atasan Pemohon (Wajib diisi jika dikembalikan)..."
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleAtasanPemohonDecision(sok, 'KEMBALIKAN')
                              }
                              className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Kembalikan ke Draft</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleAtasanPemohonDecision(sok, 'SETUJU')
                              }
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Setujui &rarr; Kirim ke Triase GA</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-amber-800 font-semibold">
                            Catatan Terakhir: {sok.atasan_catatan || 'Draft'}
                          </span>
                          {effectiveCanOrderSok && (
                            <button
                              type="button"
                              onClick={() => setEditingSok(sok)}
                              className="px-3 py-1.5 rounded-xl bg-[#1D4ED8] text-white font-extrabold cursor-pointer"
                            >
                              Edit &amp; Ajukan Ulang
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: M2 TRIASE & ASESMEN (STAFF GA OPERATIONAL)
         ===================================================================== */}
      {activeTab === 'M2_TRIASE_ASESMEN' && (
        <div className="space-y-6">
          {/* Pemilih SOK untuk Triase & Asesmen */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-[10px] font-extrabold">
                M2 · TRIASE &amp; ASESMEN TEKNIS (STAFF GA OPERATIONAL)
              </span>
              <h3 className="text-base font-extrabold text-slate-900 mt-1">
                Validasi Scope, Klasifikasi, Risiko/Kompetensi, WBS, Material &amp;
                RAB Otomatis
              </h3>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-600">Pilih SOK:</span>
              <select
                value={selectedM2SokId}
                onChange={(e) => setSelectedM2SokId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-extrabold text-slate-900 cursor-pointer"
              >
                {sokList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nomor_sok} [{s.status}] — {s.judul_pekerjaan}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeM2Sok && liveM2Calc && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Kolom Kiri: Validasi Scope, Klasifikasi, Risiko & Kompetensi */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200/80 space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-[#1D4ED8]">
                      {activeM2Sok.nomor_sok}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getStatusBadgeStyle(
                        activeM2Sok.status
                      )}`}
                    >
                      {activeM2Sok.status}
                    </span>
                  </div>
                  <div className="font-extrabold text-slate-900">
                    {activeM2Sok.judul_pekerjaan}
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    <strong>Masalah:</strong> {activeM2Sok.uraian_masalah}
                  </p>
                  <p className="text-blue-900 text-[11px]">
                    <strong>Hasil Diharapkan:</strong>{' '}
                    {activeM2Sok.hasil_diharapkan}
                  </p>
                </div>

                {/* 1. Validasi Scope & Klasifikasi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Klasifikasi SOK
                    </label>
                    <select
                      value={m2Klasifikasi}
                      onChange={(e) =>
                        setM2Klasifikasi(e.target.value as SigapKlasifikasi)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
                    >
                      <option value="Ringan">Ringan</option>
                      <option value="Project">Project</option>
                      <option value="Darurat">Darurat</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Estimasi Durasi (Hari) &amp; Pekerja
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={1}
                        value={m2DurasiHari}
                        onChange={(e) =>
                          setM2DurasiHari(Math.max(1, Number(e.target.value)))
                        }
                        className="px-2.5 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                        title="Estimasi Durasi Hari"
                      />
                      <input
                        type="number"
                        min={1}
                        value={m2EstimasiPekerja}
                        onChange={(e) =>
                          setM2EstimasiPekerja(
                            Math.max(1, Number(e.target.value))
                          )
                        }
                        className="px-2.5 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                        title="Estimasi Jumlah Pekerja"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 font-bold text-slate-700 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m2ValidScope}
                      onChange={(e) => setM2ValidScope(e.target.checked)}
                    />
                    <span>Scope Pekerjaan Sesuai Kewenangan IRGA</span>
                  </label>
                  <input
                    type="text"
                    value={m2CatatanScope}
                    onChange={(e) => setM2CatatanScope(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    placeholder="Catatan validasi scope..."
                  />
                </div>

                {/* 2. Checklist Risiko & Flag Izin Kerja SHE */}
                <div className="p-3.5 rounded-2xl bg-red-50/50 border border-red-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 font-extrabold text-red-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={m2IsBerisiko}
                        onChange={(e) => setM2IsBerisiko(e.target.checked)}
                      />
                      <span>
                        Pekerjaan Berisiko Tinggi (Wajib Izin Kerja SHE)
                      </span>
                    </label>
                  </div>
                  <div className="space-y-1">
                    {RISK_CHECKLIST_OPTIONS.map((risk) => {
                      const checked = m2ChecklistRisiko.includes(risk);
                      return (
                        <label
                          key={risk}
                          className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setM2ChecklistRisiko((p) => [...p, risk]);
                                setM2IsBerisiko(true);
                              } else {
                                setM2ChecklistRisiko((p) =>
                                  p.filter((r) => r !== risk)
                                );
                              }
                            }}
                          />
                          <span>{risk}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Checklist Kompetensi (Terhubung ke Master Manpower I-CREW) */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-extrabold text-slate-900">
                    Checklist Kompetensi (Terhubung Skill Pekerja I-CREW)
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                    {allICrewSkills.map(({ skill, count }) => {
                      const selected = m2ChecklistKompetensi.includes(skill);
                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() =>
                            setM2ChecklistKompetensi((prev) =>
                              prev.includes(skill)
                                ? prev.filter((k) => k !== skill)
                                : [...prev, skill]
                            )
                          }
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                            selected
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {skill} ({count} HL)
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Kolom Kanan: Penyusunan WBS, Material/Raw Material & RAB Otomatis */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-slate-200/80 space-y-5 text-xs">
                {/* WBS Builder dari M0 Katalog */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">
                        1. Work Breakdown Structure (WBS) &amp; Jam-Orang Standar
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Pilih dari Katalog Pekerjaan M0 untuk mengisi jam-orang
                        standar, kompetensi, dan material secara otomatis.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200 flex flex-wrap items-center gap-2">
                    <select
                      value={selectedKatalogIdToAdd}
                      onChange={(e) =>
                        setSelectedKatalogIdToAdd(e.target.value)
                      }
                      className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold"
                    >
                      {katalogPekerjaan.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.kode_katalog} — {k.nama_pekerjaan} (
                          {k.waktu_standar_jam_orang} jam-orang/{k.satuan_output}
                          )
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0.5}
                      step={0.5}
                      value={katalogVolumeToAdd}
                      onChange={(e) =>
                        setKatalogVolumeToAdd(Number(e.target.value))
                      }
                      className="w-20 px-2.5 py-2 rounded-xl bg-white border border-slate-200 font-mono font-bold text-center"
                      title="Volume Output"
                    />
                    <button
                      type="button"
                      onClick={handleAddWbsFromCatalog}
                      className="px-3.5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah ke WBS</span>
                    </button>
                  </div>

                  {/* Tabel WBS */}
                  <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <th className="py-2 px-2.5 font-bold">#</th>
                          <th className="py-2 px-2.5 font-bold">
                            Tugas WBS &amp; Katalog
                          </th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Volume
                          </th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Std Jam-Org
                          </th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Total Jam-Org (Bobot)
                          </th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Biaya Tenaga (Rp)
                          </th>
                          <th className="py-2 px-2.5 font-bold text-center">
                            Hapus
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {liveM2Calc.updatedWbs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-4 text-center text-slate-400"
                            >
                              Belum ada item WBS. Tambahkan dari katalog di
                              atas.
                            </td>
                          </tr>
                        ) : (
                          liveM2Calc.updatedWbs.map((w) => (
                            <tr key={w.id}>
                              <td className="py-2 px-2.5 font-mono font-bold">
                                {w.urutan}
                              </td>
                              <td className="py-2 px-2.5">
                                <div className="font-bold text-slate-900">
                                  {w.nama_tugas}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {w.kode_katalog || 'CUSTOM'} · Kompetensi:{' '}
                                  {w.kompetensi_dibutuhkan.join(', ')}
                                </div>
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono">
                                <input
                                  type="number"
                                  min={0.5}
                                  step={0.5}
                                  value={w.volume}
                                  onChange={(e) => {
                                    const v = Math.max(
                                      0.5,
                                      Number(e.target.value)
                                    );
                                    setM2WbsItems((prev) =>
                                      prev.map((item) =>
                                        item.id === w.id
                                          ? { ...item, volume: v }
                                          : item
                                      )
                                    );
                                  }}
                                  className="w-16 px-1.5 py-1 rounded border border-slate-200 text-right font-bold"
                                />{' '}
                                {w.satuan}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono">
                                {w.jam_orang_standar_per_unit} j/o
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-extrabold text-[#1D4ED8]">
                                {w.total_jam_orang_standar} j/o ({w.bobot_pct}%)
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-bold">
                                {formatRp(w.subtotal_biaya_tenaga)}
                              </td>
                              <td className="py-2 px-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setM2WbsItems((prev) =>
                                      prev.filter((item) => item.id !== w.id)
                                    )
                                  }
                                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Kebutuhan Material Jadi & Raw Material */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-extrabold text-slate-900">
                      2. Kebutuhan Material Jadi &amp; Raw Material
                    </h4>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleAddEmptyMaterialRow('MATERIAL_JADI')
                        }
                        className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-[11px] cursor-pointer"
                      >
                        + Material Jadi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddEmptyMaterialRow('RAW_MATERIAL')}
                        className="px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-[11px] cursor-pointer"
                      >
                        + Raw Material
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <th className="py-2 px-2.5 font-bold">Jenis</th>
                          <th className="py-2 px-2.5 font-bold">Nama Item</th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Qty
                          </th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Harga Satuan (Rp)
                          </th>
                          <th className="py-2 px-2.5 font-bold text-right">
                            Subtotal (Rp)
                          </th>
                          <th className="py-2 px-2.5 font-bold text-center">
                            Hapus
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {liveM2Calc.updatedMaterials.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-3 text-center text-slate-400"
                            >
                              Tidak ada kebutuhan material/raw material.
                            </td>
                          </tr>
                        ) : (
                          liveM2Calc.updatedMaterials.map((m) => (
                            <tr key={m.id}>
                              <td className="py-2 px-2.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                    m.jenis_material === 'MATERIAL_JADI'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  {m.jenis_material}
                                </span>
                              </td>
                              <td className="py-2 px-2.5">
                                <input
                                  type="text"
                                  value={m.nama_item}
                                  onChange={(e) =>
                                    setM2MaterialItems((prev) =>
                                      prev.map((it) =>
                                        it.id === m.id
                                          ? { ...it, nama_item: e.target.value }
                                          : it
                                      )
                                    )
                                  }
                                  className="w-full px-2 py-1 rounded border border-slate-200 font-bold"
                                />
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono">
                                <input
                                  type="number"
                                  min={0.1}
                                  step={0.5}
                                  value={m.qty}
                                  onChange={(e) =>
                                    setM2MaterialItems((prev) =>
                                      prev.map((it) =>
                                        it.id === m.id
                                          ? {
                                              ...it,
                                              qty: Math.max(
                                                0.1,
                                                Number(e.target.value)
                                              ),
                                            }
                                          : it
                                      )
                                    )
                                  }
                                  className="w-16 px-1.5 py-1 rounded border border-slate-200 text-right font-bold"
                                />
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono">
                                <input
                                  type="number"
                                  min={0}
                                  step={5000}
                                  value={m.harga_satuan_rp}
                                  onChange={(e) =>
                                    setM2MaterialItems((prev) =>
                                      prev.map((it) =>
                                        it.id === m.id
                                          ? {
                                              ...it,
                                              harga_satuan_rp: Math.max(
                                                0,
                                                Number(e.target.value)
                                              ),
                                            }
                                          : it
                                      )
                                    )
                                  }
                                  className="w-24 px-1.5 py-1 rounded border border-slate-200 text-right font-bold"
                                />
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-extrabold">
                                {formatRp(m.subtotal_rp)}
                              </td>
                              <td className="py-2 px-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setM2MaterialItems((prev) =>
                                      prev.filter((it) => it.id !== m.id)
                                    )
                                  }
                                  className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Ringkasan RAB Otomatis (Σ Biaya) & Deteksi Jalur Cepat */}
                <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-300">
                        KALKULASI RAB OTOMATIS (&Sigma; BIAYA) &amp; AMBANG KEBIJAKAN
                      </span>
                      <div className="text-base font-extrabold font-mono mt-0.5">
                        Total RAB: Rp{' '}
                        {formatRp(liveM2Calc.asesmenRab.total_rab_rp)} · Total
                        WBS: {liveM2Calc.asesmenRab.total_jam_orang_standar}{' '}
                        Jam-Orang
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {liveM2Calc.asesmenRab.is_jalur_cepat ? (
                        <span className="px-3 py-1 rounded-full bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" />
                          Memenuhi Syarat Jalur Cepat (&le;{' '}
                          {kebijakanConfig.fast_track_max_man_hours} Jam-Orang)
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/30 font-extrabold text-[11px]">
                          Level Anggaran:{' '}
                          {liveM2Calc.asesmenRab.level_persetujuan_anggaran}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-300 pt-2 border-t border-slate-800">
                    <div>
                      Biaya Tenaga WBS:{' '}
                      <strong className="text-white font-mono">
                        Rp {formatRp(liveM2Calc.asesmenRab.biaya_tenaga_kerja_rp)}
                      </strong>
                    </div>
                    <div>
                      Material Jadi:{' '}
                      <strong className="text-white font-mono">
                        Rp{' '}
                        {formatRp(liveM2Calc.asesmenRab.biaya_material_jadi_rp)}
                      </strong>
                    </div>
                    <div>
                      Raw Material:{' '}
                      <strong className="text-white font-mono">
                        Rp {formatRp(liveM2Calc.asesmenRab.biaya_raw_material_rp)}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>Alat/Lain:</span>
                      <input
                        type="number"
                        min={0}
                        step={25000}
                        value={m2BiayaAlatRp}
                        onChange={(e) =>
                          setM2BiayaAlatRp(Math.max(0, Number(e.target.value)))
                        }
                        className="w-24 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-white font-mono font-bold text-right"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSaveM2Asesmen('SAVE_ASESMEN')}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                    >
                      Simpan Draft Asesmen
                    </button>
                    {liveM2Calc.asesmenRab.is_jalur_cepat && (
                      <button
                        type="button"
                        onClick={() => handleSaveM2Asesmen('FAST_TRACK_ACCEPT')}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-4 h-4" />
                        <span>Setujui Langsung via Jalur Cepat</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSaveM2Asesmen('SUBMIT_TO_M3')}
                      className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Kirim ke M3 Keputusan Manajer IRGA</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 4: M3 KEPUTUSAN MANAJER IRGA & PENGALIHAN KE HC/VENDOR
         ===================================================================== */}
      {activeTab === 'M3_KEPUTUSAN_HC' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kolom Kiri: Panel Keputusan Manajer IRGA (Terima / Tolak Terstruktur) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 text-[10px] font-extrabold">
                M3 · KEPUTUSAN &amp; PERSETUJUAN ANGGARAN BERJENJANG (MANAJER IRGA)
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                Terima / Tolak SOK dengan Alasan Terstruktur &amp; Alternatif Wajib
              </h3>
            </div>

            <form onSubmit={handleExecuteM3IrgaDecision} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pilih SOK untuk Diputuskan
                </label>
                <select
                  value={m3DecisionForm.sokId}
                  onChange={(e) =>
                    setM3DecisionForm({
                      ...m3DecisionForm,
                      sokId: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-extrabold text-slate-900"
                >
                  {sokList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nomor_sok} [{s.status}] — {s.judul_pekerjaan} (RAB: Rp{' '}
                      {formatRp(s.asesmen_rab?.total_rab_rp || 0)})
                    </option>
                  ))}
                </select>
              </div>

              {activeM3Sok && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">
                      {activeM3Sok.judul_pekerjaan}
                    </span>
                    <span className="font-mono font-extrabold text-[#1D4ED8]">
                      RAB: Rp{' '}
                      {formatRp(activeM3Sok.asesmen_rab?.total_rab_rp || 0)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Bebas Jobdesk Utama · Beban SOK:{' '}
                    <strong>
                      {activeM3Sok.asesmen_rab?.total_jam_orang_standar || 0}{' '}
                      Jam-Orang
                    </strong>{' '}
                    · Jenjang Anggaran:{' '}
                    <strong className="text-purple-800">
                      {activeM3Sok.asesmen_rab?.level_persetujuan_anggaran ||
                        'TIER_1_GA_OPERATIONAL'}
                    </strong>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setM3DecisionForm({
                      ...m3DecisionForm,
                      keputusan: 'TERIMA',
                    })
                  }
                  className={`py-2.5 px-3 rounded-2xl font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    m3DecisionForm.keputusan === 'TERIMA'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>TERIMA SOK &amp; ANGGARAN</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setM3DecisionForm({ ...m3DecisionForm, keputusan: 'TOLAK' })
                  }
                  className={`py-2.5 px-3 rounded-2xl font-extrabold border flex items-center justify-center gap-1.5 cursor-pointer ${
                    m3DecisionForm.keputusan === 'TOLAK'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <XCircle className="w-4 h-4" />
                  <span>TOLAK &amp; ALIHKAN KE HC</span>
                </button>
              </div>

              {m3DecisionForm.keputusan === 'TOLAK' && (
                <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-200 space-y-3">
                  <div>
                    <label className="block font-extrabold text-red-900 mb-1">
                      Kategori Alasan Penolakan Terstruktur *
                    </label>
                    <select
                      value={m3DecisionForm.alasan_kategori}
                      onChange={(e) =>
                        setM3DecisionForm({
                          ...m3DecisionForm,
                          alasan_kategori:
                            e.target.value as SigapAlasanPenolakanKategori,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-white border border-red-300 font-bold"
                    >
                      <option value="kapasitas">
                        kapasitas — Sisa kapasitas FTE internal tidak mencukupi
                        (Jobdesk rutin dilindungi)
                      </option>
                      <option value="scope">
                        scope — Di luar lingkup kompetensi teknis GA Operational
                      </option>
                      <option value="anggaran">
                        anggaran — Melebihi pagu anggaran pemeliharaan berjalan
                      </option>
                      <option value="risiko">
                        risiko — Risiko keselamatan K3 terlalu tinggi untuk tim
                        internal
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-extrabold text-red-900 mb-1">
                      Alternatif Solusi Wajib (Wajib Diisi Sesuai Aturan Bisnis) *
                    </label>
                    <textarea
                      rows={2}
                      value={m3DecisionForm.alternatif_solusi}
                      onChange={(e) =>
                        setM3DecisionForm({
                          ...m3DecisionForm,
                          alternatif_solusi: e.target.value,
                        })
                      }
                      placeholder="Contoh: Dialihkan ke HC untuk diproses melalui vendor borongan SBU TKB / Mitra Outsourcing..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-red-300"
                    />
                  </div>

                  <label className="flex items-center gap-2 font-bold text-red-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m3DecisionForm.langsung_alihkan_hc}
                      onChange={(e) =>
                        setM3DecisionForm({
                          ...m3DecisionForm,
                          langsung_alihkan_hc: e.target.checked,
                        })
                      }
                    />
                    <span>
                      Otomatis set status SOK menjadi &quot;Dialihkan ke
                      HC/Vendor&quot; agar tetap dipantau
                    </span>
                  </label>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {m3DecisionForm.keputusan === 'TERIMA'
                    ? 'Catatan Persetujuan Manajer IRGA *'
                    : 'Uraian Detail Alasan Penolakan *'}
                </label>
                <textarea
                  rows={2}
                  value={m3DecisionForm.alasan_detail}
                  onChange={(e) =>
                    setM3DecisionForm({
                      ...m3DecisionForm,
                      alasan_detail: e.target.value,
                    })
                  }
                  placeholder={
                    m3DecisionForm.keputusan === 'TERIMA'
                      ? 'Contoh: Sisa kapasitas mencukupi, RAB disetujui untuk dijadwalkan.'
                      : 'Contoh: Jam-orang WBS melebihi sisa kapasitas tim internal PRJ-G32...'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold cursor-pointer"
                >
                  Simpan Keputusan &amp; Catat ke Log Persetujuan
                </button>
              </div>
            </form>
          </div>

          {/* Kolom Kanan: Pantauan SOK "Dialihkan ke HC/Vendor" (Pemohon & HC Outsourcing) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 text-[10px] font-extrabold">
                M3 · TINDAK LANJUT PENOLAKAN: DIALIHKAN KE HC / VENDOR
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                Pengajuan Tambahan Tenaga oleh Pemohon &amp; Pemrosesan
                Outsourcing/Vendor oleh HC
              </h3>
              <p className="text-xs text-slate-500">
                Jika SOK ditolak IRGA, Pemohon mengajukan pemenuhan ke HC dan HC
                memproses outsourcing/vendor sambil SOK tetap dipantau.
              </p>
            </div>

            {sokList
              .filter(
                (s) =>
                  s.status === 'Ditolak' ||
                  s.status === 'Dialihkan ke HC/Vendor'
              )
              .map((sok) => (
                <div
                  key={sok.id}
                  className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-extrabold text-indigo-800">
                        {sok.nomor_sok}
                      </span>
                      <h4 className="font-extrabold text-slate-900 text-sm">
                        {sok.judul_pekerjaan}
                      </h4>
                      <div className="text-[11px] text-slate-600">
                        Alasan Ditolak IRGA:{' '}
                        <strong className="uppercase text-red-700">
                          {sok.alasan_penolakan_kategori}
                        </strong>{' '}
                        — {sok.alasan_penolakan_detail}
                      </div>
                      <div className="text-[11px] text-indigo-900 font-semibold mt-0.5">
                        Alternatif IRGA: {sok.alternatif_solusi_wajib}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-900 font-extrabold text-[10px] shrink-0">
                      {sok.status}
                    </span>
                  </div>

                  {/* Bagian 1: Tombol Pemohon Mengajukan ke HC */}
                  <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-2">
                    <div className="font-extrabold text-slate-800">
                      Langkah 1 (Pemohon): Ajukan Tambahan Tenaga / Vendor ke HC
                    </div>
                    {sok.hc_vendor_handover?.diajukan_oleh_pemohon_ke_hc ? (
                      <div className="text-[11px] text-emerald-800 font-bold">
                        Sudah diajukan ke HC pada{' '}
                        {sok.hc_vendor_handover.waktu_pengajuan_ke_hc}: &quot;
                        {sok.hc_vendor_handover.catatan_permintaan_pemohon}&quot;
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={hcRequestNotes[sok.id] || ''}
                          onChange={(e) =>
                            setHcRequestNotes({
                              ...hcRequestNotes,
                              [sok.id]: e.target.value,
                            })
                          }
                          placeholder="Catatan pengajuan Pemohon ke HC..."
                          className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => handlePemohonRequestToHc(sok)}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold cursor-pointer shrink-0"
                        >
                          Ajukan ke HC
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bagian 2: Form HC Memproses Outsourcing / Vendor */}
                  <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-800">
                        Langkah 2 (HC): Proses Outsourcing / Penunjukan Vendor
                      </span>
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-bold text-[10px]">
                        {sok.hc_vendor_handover?.status_pantauan_hc ||
                          'MENUNGGU_HC'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={hcProcessForm.mitra_vendor}
                        onChange={(e) =>
                          setHcProcessForm({
                            ...hcProcessForm,
                            mitra_vendor: e.target.value,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-bold"
                      >
                        {suppliers.map((sup) => (
                          <option
                            key={sup.supplier_code}
                            value={`${sup.supplier_code} — ${sup.supplier_name}`}
                          >
                            SBU I-CREW: {sup.supplier_code} —{' '}
                            {sup.supplier_name}
                          </option>
                        ))}
                        <option value="VENDOR EKSTERNAL — PT Karya Konstruksi Mandiri">
                          VENDOR EKSTERNAL — PT Karya Konstruksi Mandiri
                        </option>
                      </select>

                      <input
                        type="text"
                        value={hcProcessForm.nomor_spk}
                        onChange={(e) =>
                          setHcProcessForm({
                            ...hcProcessForm,
                            nomor_spk: e.target.value,
                          })
                        }
                        placeholder="Nomor SPK / Tiket HC"
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-mono font-bold"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={hcProcessForm.catatan_hc}
                        onChange={(e) =>
                          setHcProcessForm({
                            ...hcProcessForm,
                            catatan_hc: e.target.value,
                          })
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200"
                        placeholder="Catatan tindak lanjut HC..."
                      />
                      <button
                        type="button"
                        onClick={() => handleHcProcessVendor(sok)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold cursor-pointer shrink-0"
                      >
                        Simpan Proses HC
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: M0 DATA MASTER & PENGATURAN AMBANG KEBIJAKAN
         ===================================================================== */}
      {activeTab === 'M0_MASTER_KEBIJAKAN' && (
        <div className="space-y-6">
          {/* Ringkasan Reuse Master Data I-CREW */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-3xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">
                Master Pekerja I-CREW (Dipakai Ulang)
              </div>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {manpowerList.length} Pekerja HL
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold">
                Lengkap dengan Skill Tags &amp; Shift
              </div>
            </div>
            <div className="bg-white rounded-3xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">
                Master Jobdesk I-CREW (Dilindungi)
              </div>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {jobdesks.length} Jobdesk Baku
              </div>
              <div className="text-[11px] text-blue-700 font-semibold">
                SOK hanya memakai sisa kapasitas
              </div>
            </div>
            <div className="bg-white rounded-3xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">
                Master Area / Site I-CREW
              </div>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {sites.length} Site Aktif
              </div>
              <div className="text-[11px] text-slate-600">
                OFC-IMLI, PLN-2, PRJ-G32, dll.
              </div>
            </div>
            <div className="bg-white rounded-3xl p-4 border border-slate-200/80">
              <div className="text-[11px] font-bold text-slate-500">
                Katalog Pekerjaan SOK (M0 Baru)
              </div>
              <div className="text-xl font-extrabold text-[#1D4ED8] mt-1">
                {katalogPekerjaan.length} Standar Kerja
              </div>
              <div className="text-[11px] text-slate-600">
                Jam-orang standar &amp; kompetensi
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pengaturan Ambang Kebijakan (Jalur Cepat & Anggaran Berjenjang) */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200/80 space-y-4 text-xs">
              <div className="border-b border-slate-100 pb-3">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-[10px] font-extrabold">
                  M0 · AMBANG KEBIJAKAN SOK (CONFIGURABLE)
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                  Pengaturan Batas Jam-Orang Jalur Cepat &amp; Ambang Anggaran
                  Berjenjang
                </h3>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Batas Maksimum Jam-Orang Jalur Cepat (Fast-Track)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={kebijakanConfig.fast_track_max_man_hours}
                    onChange={(e) =>
                      setKebijakanConfig({
                        ...kebijakanConfig,
                        fast_track_max_man_hours: Math.max(
                          0.5,
                          Number(e.target.value)
                        ),
                        updated_at: nowTimeLabel,
                        updated_by: userName,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                  <span className="text-[10px] text-slate-500">
                    Pekerjaan sangat kecil (&le; batas ini dan tidak berisiko
                    SHE) dapat langsung disetujui lewat Jalur Cepat.
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Batas Maksimum RAB Jalur Cepat (Rp)
                  </label>
                  <input
                    type="number"
                    min={100000}
                    step={100000}
                    value={kebijakanConfig.fast_track_max_rab_rp}
                    onChange={(e) =>
                      setKebijakanConfig({
                        ...kebijakanConfig,
                        fast_track_max_rab_rp: Number(e.target.value),
                        updated_at: nowTimeLabel,
                        updated_by: userName,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Ambang Anggaran Tier 1 (Rp)
                    </label>
                    <input
                      type="number"
                      step={500000}
                      value={kebijakanConfig.budget_tier1_max_rp}
                      onChange={(e) =>
                        setKebijakanConfig({
                          ...kebijakanConfig,
                          budget_tier1_max_rp: Number(e.target.value),
                          updated_at: nowTimeLabel,
                          updated_by: userName,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-500">
                      &le; Tier 1: Koordinator/Asman GA
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Ambang Anggaran Tier 2 (Rp)
                    </label>
                    <input
                      type="number"
                      step={1000000}
                      value={kebijakanConfig.budget_tier2_max_rp}
                      onChange={(e) =>
                        setKebijakanConfig({
                          ...kebijakanConfig,
                          budget_tier2_max_rp: Number(e.target.value),
                          updated_at: nowTimeLabel,
                          updated_by: userName,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-500">
                      &le; Tier 2: Manajer IRGA (&gt; Tier 2: Top Mgmt)
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAppendAudit(
                      'sigap_kebijakan_config',
                      'CFG-SIGAP-M0',
                      `Memperbarui ambang kebijakan SIGAP: Jalur Cepat <= ${
                        kebijakanConfig.fast_track_max_man_hours
                      } jam-orang, Tier 1 <= Rp ${formatRp(
                        kebijakanConfig.budget_tier1_max_rp
                      )}, Tier 2 <= Rp ${formatRp(
                        kebijakanConfig.budget_tier2_max_rp
                      )}.`
                    );
                    onShowToast(
                      'Pengaturan Ambang Kebijakan M0 berhasil disimpan.'
                    );
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold cursor-pointer"
                >
                  Simpan Ambang Kebijakan M0
                </button>
              </div>
            </div>

            {/* Katalog Pekerjaan & Waktu Standar M0 */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-slate-200/80 space-y-4 text-xs">
              <div className="border-b border-slate-100 pb-3">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-extrabold">
                  M0 · KATALOG PEKERJAAN &amp; WAKTU STANDAR
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                  Daftar Katalog Pekerjaan Standar SOK &amp; Tambah Katalog Baru
                </h3>
              </div>

              <form
                onSubmit={handleAddKatalogPekerjaan}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              >
                <input
                  type="text"
                  value={newKatalogDraft.kode_katalog}
                  onChange={(e) =>
                    setNewKatalogDraft({
                      ...newKatalogDraft,
                      kode_katalog: e.target.value,
                    })
                  }
                  placeholder="Kode (KAT-MT-09)"
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 font-mono font-bold"
                />
                <input
                  type="text"
                  value={newKatalogDraft.nama_pekerjaan}
                  onChange={(e) =>
                    setNewKatalogDraft({
                      ...newKatalogDraft,
                      nama_pekerjaan: e.target.value,
                    })
                  }
                  placeholder="Nama pekerjaan standar..."
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 font-bold"
                />
                <select
                  value={newKatalogDraft.kategori}
                  onChange={(e) =>
                    setNewKatalogDraft({
                      ...newKatalogDraft,
                      kategori: e.target.value as JobCategory,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 font-bold"
                >
                  {ACTIVE_JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step={0.5}
                  min={0.5}
                  value={newKatalogDraft.waktu_standar_jam_orang}
                  onChange={(e) =>
                    setNewKatalogDraft({
                      ...newKatalogDraft,
                      waktu_standar_jam_orang: Number(e.target.value),
                    })
                  }
                  placeholder="Jam-orang std"
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 font-mono font-bold"
                  title="Waktu Standar (Jam-Orang)"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold cursor-pointer"
                >
                  + Tambah Katalog M0
                </button>
              </form>

              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2 px-2.5 font-bold">Kode</th>
                      <th className="py-2 px-2.5 font-bold">
                        Pekerjaan &amp; Kompetensi
                      </th>
                      <th className="py-2 px-2.5 font-bold text-right">
                        Waktu Standar
                      </th>
                      <th className="py-2 px-2.5 font-bold text-right">
                        Tarif / Jam-Org
                      </th>
                      <th className="py-2 px-2.5 font-bold text-center">SHE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {katalogPekerjaan.map((kat) => (
                      <tr key={kat.id}>
                        <td className="py-2 px-2.5 font-mono font-extrabold text-[#1D4ED8]">
                          {kat.kode_katalog}
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-bold text-slate-900">
                            {kat.nama_pekerjaan}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Jobdesk I-CREW: {kat.linked_jobdesk_code || '-'} ·
                            Skill: {kat.kompetensi_wajib.join(', ')}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold">
                          {kat.waktu_standar_jam_orang} j/o per{' '}
                          {kat.satuan_output}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono">
                          Rp {formatRp(kat.tarif_jam_orang_standar)}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          {kat.wajib_izin_she ? (
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-extrabold text-[9px]">
                              Wajib SHE
                            </span>
                          ) : (
                            <span className="text-slate-400">Standar</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB FASE 2: WLA-FTE, ALOKASI SISA KAPASITAS & PERINGATAN DINI HARI KERJA HL
          ===================================================================== */}
      {activeTab === 'FASE2_WLA_FTE' && (
        <SigapFase2WlaFte
          manpowerList={manpowerList}
          jobdesks={jobdesks}
          sites={sites}
          suppliers={suppliers}
          sokList={sokList}
          sigapActorRole={sigapActorRole}
          userName={userName}
          evalDate={evalDate}
          nowTimeLabel={nowTimeLabel}
          onUpdateSok={(updatedSok, auditSummary, toastMsg) => {
            setSokList((prev) =>
              prev.map((s) => (s.id === updatedSok.id ? updatedSok : s))
            );
            onAppendAudit('sigap_wla_fte', updatedSok.nomor_sok, auditSummary);
            onShowToast(toastMsg);
          }}
          onShowToast={onShowToast}
        />
      )}

      {/* =====================================================================
          TAB FASE 3: PERINTAH KERJA, MANDOR, PRESENSI QR, LOG HARIAN, FOTO & PROGRES BERBOBOT
          ===================================================================== */}
      {activeTab === 'FASE3_EKSEKUSI_PROGRES' && (
        <SigapFase3Eksekusi
          sokList={sokList}
          manpowerList={manpowerList}
          sites={sites}
          sigapActorRole={sigapActorRole}
          userName={userName}
          evalDate={evalDate}
          nowTimeLabel={nowTimeLabel}
          onUpdateSok={(updatedSok, auditSummary, toastMsg) => {
            setSokList((prev) =>
              prev.map((s) => (s.id === updatedSok.id ? updatedSok : s))
            );
            onAppendAudit('sigap_fase3_eksekusi', updatedSok.nomor_sok, auditSummary);
            onShowToast(toastMsg);
          }}
          onShowToast={onShowToast}
        />
      )}

      {/* =====================================================================
          TAB FASE 4: ANALITIK PEKERJAAN BERULANG PER AREA, AKURASI ESTIMASI VS REALISASI & SATU OTAK JOBDESK
          ===================================================================== */}
      {activeTab === 'FASE4_ANALITIK' && (
        <SigapFase4Analitik
          sokList={sokList}
          sites={sites}
          manpowerList={manpowerList}
          jobdesks={jobdesks}
          sigapActorRole={sigapActorRole}
          userLevelLabel={
            userJobLevelLabel ||
            'Level 3 — Staf / Officer / Koordinator GA'
          }
        />
      )}
    </div>
  );
};

