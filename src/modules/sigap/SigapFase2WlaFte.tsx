import React, { useState, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Shield,
  Sliders,
  UserCheck,
  Users,
  XCircle,
  Zap,
  Award,
  Search,
} from 'lucide-react';
import {
  ICrewManpower,
  ICrewJobdesk,
  ICrewSite,
  ICrewSupplier,
  JOB_CATEGORY_LABELS,
} from '../icrew/types';
import { seedJobdeskSitesFromCsv } from '../icrew/seeder';
import {
  SigapSok,
  SigapActorRole,
  SigapAlokasiSumberDaya,
  SigapLogPersetujuan,
  SigapSokStatus,
} from '../icrew/sigapTypes';

export type SigapWlaIndicator = 'HIJAU' | 'KUNING' | 'MERAH';
export type SigapWorkdayWarningLevel = 'AMAN' | 'PERINGATAN_DINI' | 'BATAS_TERCAPAI';

export interface SigapWlaFteConfig {
  jam_standar_bulanan: number; // mis. 175 jam/bulan (7 jam x 25 hari)
  allowance_jam_bulanan: number; // mis. 28 jam/bulan (~16% allowance kelelahan/istirahat/pribadi)
  batas_hari_kerja_pkhl_bulanan: number; // mis. 20 hari kerja maksimal PKHL per bulan (PP 35/2021)
  batas_hari_kerja_vendor_bulanan: number; // mis. 25 hari kerja reguler bulanan
  ambang_peringatan_dini_hari: number; // Peringatan dini H-3 hari sebelum batas maksimal
}

export interface WorkerJobdeskContribution {
  jobdesk_code: string;
  jobdesk_name: string;
  freq_type: string;
  freq_monthly_equivalent: number;
  std_hours_per_exec: number;
  worker_share_hours: number;
}

export interface SigapWorkerWlaFteRow {
  manpower: ICrewManpower;
  site_name: string;
  supplier_name: string;
  // Rumus WLA-FTE Fase 2
  kapasitas_efektif_jam: number;
  beban_jobdesk_jam: number;
  fte_baseline: number; // Σ(frekuensi × waktu standar jobdesk) ÷ kapasitas efektif
  beban_sok_aktif_jam: number;
  fte_sok_aktif: number;
  sisa_kapasitas_fte: number; // 1 - FTE baseline - FTE SOK aktif
  sisa_kapasitas_jam: number;
  total_fte_load: number;
  indikator: SigapWlaIndicator;
  jobdesk_rincian: WorkerJobdeskContribution[];
  sok_aktif_nomor_list: string[];
  // Penghitung Hari Kerja HL & Peringatan Dini
  hari_kerja_berjalan: number;
  batas_hari_kerja: number;
  sisa_hari_kerja_aman: number;
  hari_kerja_beruntun: number;
  status_peringatan_hl: SigapWorkdayWarningLevel;
  catatan_peringatan_hl: string;
}

export interface SigapFase2WlaFteProps {
  manpowerList: ICrewManpower[];
  jobdesks: ICrewJobdesk[];
  sites: ICrewSite[];
  suppliers: ICrewSupplier[];
  sokList: SigapSok[];
  sigapActorRole: SigapActorRole;
  userName: string;
  evalDate: string;
  nowTimeLabel: string;
  onUpdateSok: (updatedSok: SigapSok, auditSummary: string, toastMsg: string) => void;
  onShowToast: (msg: string) => void;
}

// Simulasi deterministik akumulasi hari kerja HL pada bulan berjalan (Oktober 2026)
function computeWorkerActiveWorkdays(mp: ICrewManpower, activeSokCount: number): {
  hariKerjaBulanIni: number;
  hariKerjaBeruntun: number;
} {
  const numPart = parseInt(mp.manpower_code.replace(/\D/g, ''), 10) || 1;
  // Pekerja Direct (PUT) & Borongan (TKB) tunduk pada batas ketat PKHL (maks 20 hari/bulan)
  if (mp.employment_type === 'DIRECT' || mp.employment_type === 'BORONGAN') {
    const baseDays = 14 + (numPart % 7); // 14..20 hari
    const total = Math.min(21, baseDays + (activeSokCount > 0 ? 1 : 0));
    const streak = 4 + (numPart % 4);
    return { hariKerjaBulanIni: total, hariKerjaBeruntun: streak };
  }
  // Pekerja Vendor (SPD / GMN) batas 25 hari kerja reguler
  const baseVendorDays = 18 + (numPart % 8); // 18..25 hari
  const totalVendor = Math.min(26, baseVendorDays + (activeSokCount > 1 ? 1 : 0));
  const streakVendor = 5 + (numPart % 3);
  return { hariKerjaBulanIni: totalVendor, hariKerjaBeruntun: streakVendor };
}

export const SigapFase2WlaFte: React.FC<SigapFase2WlaFteProps> = ({
  manpowerList,
  jobdesks,
  sites,
  suppliers,
  sokList,
  sigapActorRole,
  userName,
  evalDate,
  nowTimeLabel,
  onUpdateSok,
  onShowToast,
}) => {
  // Ambil standar beban kerja jobdesk_site I-CREW (44 baris master)
  const jobdeskSites = useMemo(() => seedJobdeskSitesFromCsv([]), []);

  // State Konfigurasi Parameter WLA-FTE & Batas Hari Kerja HL
  const [wlaConfig, setWlaConfig] = useState<SigapWlaFteConfig>({
    jam_standar_bulanan: 175, // 7 jam/hari x 25 hari kerja
    allowance_jam_bulanan: 28, // Allowance 16% (28 jam) -> Kapasitas Efektif = 147 jam
    batas_hari_kerja_pkhl_bulanan: 20, // Batas regulasi PKHL < 21 hari kerja/bulan
    batas_hari_kerja_vendor_bulanan: 25, // Hari kerja kalender operasional bulanan
    ambang_peringatan_dini_hari: 3, // Peringatan dini mulai H-3 sebelum batas
  });

  // Kapasitas Efektif = Jam Standar - Allowance
  const kapasitasEfektifJam = useMemo(
    () => Math.max(40, wlaConfig.jam_standar_bulanan - wlaConfig.allowance_jam_bulanan),
    [wlaConfig.jam_standar_bulanan, wlaConfig.allowance_jam_bulanan]
  );

  // Filter & Pencarian Tabel Pekerja
  const [filterIndikator, setFilterIndikator] = useState<'ALL' | SigapWlaIndicator>('ALL');
  const [filterWarningHl, setFilterWarningHl] = useState<'ALL' | 'WARNING_ONLY'>('ALL');
  const [searchWorker, setSearchWorker] = useState<string>('');
  const [selectedInspectWorkerCode, setSelectedInspectWorkerCode] = useState<string>('HL-006');

  // Kalkulasi WLA-FTE untuk seluruh 29 Pekerja I-CREW
  const workerWlaRows = useMemo<SigapWorkerWlaFteRow[]>(() => {
    // Hitung jumlah pekerja aktif per (site_code + job_category) untuk membagi beban jobdesk site secara proporsional
    const groupHeadcount: Record<string, number> = {};
    for (const mp of manpowerList) {
      if (mp.status === 'NONAKTIF') continue;
      const key = `${mp.site_code}__${mp.job_category}`;
      groupHeadcount[key] = (groupHeadcount[key] || 0) + 1;
    }

    // SOK yang sedang mengonsumsi kapasitas aktif (Diterima, Terjadwal, Berjalan)
    const activeSoks = sokList.filter(
      (s) =>
        s.status === 'Diterima' ||
        s.status === 'Terjadwal' ||
        s.status === 'Berjalan'
    );

    return manpowerList.map((mp) => {
      const siteObj = sites.find((s) => s.site_code === mp.site_code);
      const supObj = suppliers.find((sp) => sp.supplier_code === mp.supplier_code);
      const groupKey = `${mp.site_code}__${mp.job_category}`;
      const headcountInGroup = Math.max(1, groupHeadcount[groupKey] || 1);

      // Cari seluruh jobdesk rutin pada site & kategori pekerja
      const matchingJobdeskSites = jobdeskSites.filter(
        (jds) =>
          jds.site_code === mp.site_code && jds.job_category === mp.job_category
      );

      const rincian: WorkerJobdeskContribution[] = [];
      let totalBebanJobdeskJam = 0;

      for (const jds of matchingJobdeskSites) {
        const jdMaster = jobdesks.find((j) => j.jobdesk_code === jds.jobdesk_code);
        // Frekuensi bulanan ekuivalen: DAILY = 25x, WEEKLY = 4x, MONTHLY/ADHOC/PROJECT_UNIT = 1x * freq_count
        const freqMultiplier =
          jds.freq_type === 'DAILY'
            ? 25 * jds.freq_count
            : jds.freq_type === 'WEEKLY'
            ? 4 * jds.freq_count
            : jds.freq_count;
        const stdHoursPerExec = (jds.std_minutes * jds.qty) / 60;
        // Rumus: (frekuensi × waktu standar jobdesk) dibagi jumlah personil di pos yang sama
        const totalSiteJobdeskHours = freqMultiplier * stdHoursPerExec;
        const workerShareHours = Number(
          (totalSiteJobdeskHours / headcountInGroup).toFixed(2)
        );
        totalBebanJobdeskJam += workerShareHours;

        rincian.push({
          jobdesk_code: jds.jobdesk_code,
          jobdesk_name: jdMaster?.jobdesk_name || jds.jobdesk_code,
          freq_type: `${jds.freq_type} (${freqMultiplier}x/bln)`,
          freq_monthly_equivalent: freqMultiplier,
          std_hours_per_exec: Number(stdHoursPerExec.toFixed(2)),
          worker_share_hours: workerShareHours,
        });
      }

      // Jika pekerja berada di kategori yang belum memiliki baris di site_code spesifik (fallback baseline jobdesk kategori)
      if (rincian.length === 0) {
        const fallbackHours = Number((kapasitasEfektifJam * 0.68).toFixed(2));
        totalBebanJobdeskJam = fallbackHours;
        rincian.push({
          jobdesk_code: `${mp.job_category.slice(0, 2)}-STD`,
          jobdesk_name: `Rutin Operasional ${JOB_CATEGORY_LABELS[mp.job_category]}`,
          freq_type: 'DAILY (25x/bln)',
          freq_monthly_equivalent: 25,
          std_hours_per_exec: Number((fallbackHours / 25).toFixed(2)),
          worker_share_hours: fallbackHours,
        });
      }

      // FTE Baseline = Σ(frekuensi × waktu standar jobdesk) ÷ kapasitas efektif
      const fteBaseline = Number(
        (totalBebanJobdeskJam / kapasitasEfektifJam).toFixed(3)
      );

      // Hitung beban jam-orang SOK aktif untuk pekerja ini
      let bebanSokJam = 0;
      const sokNomorList: string[] = [];
      for (const sok of activeSoks) {
        for (const alok of sok.alokasi_sumber_daya) {
          if (alok.manpower_code === mp.manpower_code) {
            bebanSokJam += alok.jam_orang_dialokasikan;
            if (!sokNomorList.includes(sok.nomor_sok)) {
              sokNomorList.push(sok.nomor_sok);
            }
          }
        }
      }

      const fteSokAktif = Number(
        (bebanSokJam / kapasitasEfektifJam).toFixed(3)
      );

      // Sisa Kapasitas = 1 - FTE Baseline - FTE SOK Aktif
      const sisaKapasitasFte = Number(
        (1 - fteBaseline - fteSokAktif).toFixed(3)
      );
      const sisaKapasitasJam = Number(
        (sisaKapasitasFte * kapasitasEfektifJam).toFixed(1)
      );
      const totalFteLoad = Number((fteBaseline + fteSokAktif).toFixed(3));

      // Indikator Hijau / Kuning / Merah
      let indikator: SigapWlaIndicator = 'HIJAU';
      if (totalFteLoad > 1.0 || sisaKapasitasFte < 0) {
        indikator = 'MERAH';
      } else if (totalFteLoad > 0.85) {
        indikator = 'KUNING';
      }

      // Penghitung Hari Kerja HL & Peringatan Dini
      const { hariKerjaBulanIni, hariKerjaBeruntun } = computeWorkerActiveWorkdays(
        mp,
        sokNomorList.length
      );
      const batasHariKerja =
        mp.employment_type === 'DIRECT' || mp.employment_type === 'BORONGAN'
          ? wlaConfig.batas_hari_kerja_pkhl_bulanan
          : wlaConfig.batas_hari_kerja_vendor_bulanan;
      const sisaHariAman = batasHariKerja - hariKerjaBulanIni;

      let statusPeringatanHl: SigapWorkdayWarningLevel = 'AMAN';
      let catatanPeringatanHl = `Hari kerja aman (${hariKerjaBulanIni}/${batasHariKerja} hari).`;

      if (sisaHariAman <= 0 || hariKerjaBeruntun >= 7) {
        statusPeringatanHl = 'BATAS_TERCAPAI';
        catatanPeringatanHl =
          sisaHariAman <= 0
            ? `BATAS MAKSIMUM TERCAPAI (${hariKerjaBulanIni}/${batasHariKerja} hari) — Dilarang tambah hari kerja baru!`
            : ` sudah bekerja ${hariKerjaBeruntun} hari beruntun — Wajib istirahat mingguan!`;
      } else if (sisaHariAman <= wlaConfig.ambang_peringatan_dini_hari) {
        statusPeringatanHl = 'PERINGATAN_DINI';
        catatanPeringatanHl = `PERINGATAN DINI (H-${sisaHariAman}): Mendekati batas maksimal ${batasHariKerja} hari kerja/bulan.`;
      }

      return {
        manpower: mp,
        site_name: siteObj?.site_name || mp.site_code,
        supplier_name: supObj?.supplier_name || mp.supplier_code,
        kapasitas_efektif_jam: kapasitasEfektifJam,
        beban_jobdesk_jam: Number(totalBebanJobdeskJam.toFixed(1)),
        fte_baseline: fteBaseline,
        beban_sok_aktif_jam: Number(bebanSokJam.toFixed(1)),
        fte_sok_aktif: fteSokAktif,
        sisa_kapasitas_fte: sisaKapasitasFte,
        sisa_kapasitas_jam: sisaKapasitasJam,
        total_fte_load: totalFteLoad,
        indikator,
        jobdesk_rincian: rincian,
        sok_aktif_nomor_list: sokNomorList,
        hari_kerja_berjalan: hariKerjaBulanIni,
        batas_hari_kerja: batasHariKerja,
        sisa_hari_kerja_aman: sisaHariAman,
        hari_kerja_beruntun: hariKerjaBeruntun,
        status_peringatan_hl: statusPeringatanHl,
        catatan_peringatan_hl: catatanPeringatanHl,
      };
    });
  }, [manpowerList, sites, suppliers, jobdeskSites, jobdesks, sokList, kapasitasEfektifJam, wlaConfig]);

  // Statistik Ringkas Fase 2
  const summaryStats = useMemo(() => {
    const totalWorkers = workerWlaRows.length || 1;
    const countHijau = workerWlaRows.filter((r) => r.indikator === 'HIJAU').length;
    const countKuning = workerWlaRows.filter((r) => r.indikator === 'KUNING').length;
    const countMerah = workerWlaRows.filter((r) => r.indikator === 'MERAH').length;
    const countEarlyWarning = workerWlaRows.filter(
      (r) =>
        r.status_peringatan_hl === 'PERINGATAN_DINI' ||
        r.status_peringatan_hl === 'BATAS_TERCAPAI'
    ).length;

    const avgFteBaseline =
      workerWlaRows.reduce((acc, r) => acc + r.fte_baseline, 0) / totalWorkers;
    const avgSisaFte =
      workerWlaRows.reduce((acc, r) => acc + Math.max(0, r.sisa_kapasitas_fte), 0) /
      totalWorkers;
    const totalSpareHours = workerWlaRows.reduce(
      (acc, r) => acc + Math.max(0, r.sisa_kapasitas_jam),
      0
    );

    return {
      countHijau,
      countKuning,
      countMerah,
      countEarlyWarning,
      avgFteBaseline: Number(avgFteBaseline.toFixed(2)),
      avgSisaFte: Number(avgSisaFte.toFixed(2)),
      totalSpareHours: Number(totalSpareHours.toFixed(1)),
    };
  }, [workerWlaRows]);

  const filteredWorkerRows = useMemo(() => {
    return workerWlaRows.filter((row) => {
      if (filterIndikator !== 'ALL' && row.indikator !== filterIndikator) {
        return false;
      }
      if (
        filterWarningHl === 'WARNING_ONLY' &&
        row.status_peringatan_hl === 'AMAN'
      ) {
        return false;
      }
      if (searchWorker.trim()) {
        const q = searchWorker.toLowerCase();
        const match =
          row.manpower.manpower_code.toLowerCase().includes(q) ||
          row.manpower.full_name.toLowerCase().includes(q) ||
          row.manpower.site_code.toLowerCase().includes(q) ||
          row.manpower.skill_tags.some((sk) => sk.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [workerWlaRows, filterIndikator, filterWarningHl, searchWorker]);

  const inspectedWorkerRow = useMemo(
    () =>
      workerWlaRows.find(
        (r) => r.manpower.manpower_code === selectedInspectWorkerCode
      ) || workerWlaRows[0],
    [workerWlaRows, selectedInspectWorkerCode]
  );

  // ===========================================================================
  // PANEL PENUGASAN SOK BERBASIS SISA KAPASITAS & KESESUAIAN KOMPETENSI
  // ===========================================================================
  const assignableSoks = useMemo(
    () =>
      sokList.filter(
        (s) =>
          s.status === 'Diterima' ||
          s.status === 'Terjadwal' ||
          s.status === 'Berjalan'
      ),
    [sokList]
  );

  const [selectedSokId, setSelectedSokId] = useState<string>(
    () => assignableSoks[0]?.id || ''
  );

  const activeSokForAssignment = useMemo(
    () =>
      assignableSoks.find((s) => s.id === selectedSokId) ||
      assignableSoks[0] ||
      null,
    [assignableSoks, selectedSokId]
  );

  const [selectedMandorCode, setSelectedMandorCode] = useState<string>('HL-006');
  const [selectedPelaksanaCode, setSelectedPelaksanaCode] =
    useState<string>('HL-011');
  const [jamDialokasikanInput, setJamDialokasikanInput] = useState<number>(6);

  // Hitung syarat penugasan untuk Pekerja Pelaksana yang dipilih pada SOK aktif
  const assignmentEvaluation = useMemo(() => {
    if (!activeSokForAssignment) return null;
    const workerRow = workerWlaRows.find(
      (r) => r.manpower.manpower_code === selectedPelaksanaCode
    );
    const mandorRow = workerWlaRows.find(
      (r) => r.manpower.manpower_code === selectedMandorCode
    );
    if (!workerRow || !mandorRow) return null;

    const requiredSkills =
      activeSokForAssignment.asesmen_rab?.checklist_kompetensi || [];
    const workerSkills = workerRow.manpower.skill_tags || [];

    // Cek kecocokan kompetensi (minimal 1 kompetensi cocok atau semua kompetensi bila tersedia)
    const matchedSkills = requiredSkills.filter((req) =>
      workerSkills.some(
        (ws) =>
          ws.toLowerCase().includes(req.toLowerCase()) ||
          req.toLowerCase().includes(ws.toLowerCase())
      )
    );
    const isKompetensiSesuai =
      requiredSkills.length === 0 || matchedSkills.length > 0;

    // Hitung kebutuhan FTE SOK untuk penugasan ini
    const fteKebutuhanSok = Number(
      (jamDialokasikanInput / kapasitasEfektifJam).toFixed(3)
    );

    // Kurangi beban SOK ini bila pekerja sudah teralokasi sebelumnya pada SOK yang sama
    const existingAllocHoursOnThisSok = activeSokForAssignment.alokasi_sumber_daya
      .filter((a) => a.manpower_code === workerRow.manpower.manpower_code)
      .reduce((acc, a) => acc + a.jam_orang_dialokasikan, 0);
    const existingFteOnThisSok = Number(
      (existingAllocHoursOnThisSok / kapasitasEfektifJam).toFixed(3)
    );

    const sisaKapasitasTersedia = Number(
      (workerRow.sisa_kapasitas_fte + existingFteOnThisSok).toFixed(3)
    );
    const isKapasitasCukup = sisaKapasitasTersedia >= fteKebutuhanSok;

    // Cek aturan keselamatan SHE untuk pekerjaan berisiko
    const isBerisiko =
      activeSokForAssignment.asesmen_rab?.is_pekerjaan_berisiko || false;
    const statusIzinShe =
      activeSokForAssignment.asesmen_rab?.status_izin_she || 'TIDAK_PERLU';
    const isSheValid = !isBerisiko || statusIzinShe === 'TERBIT';

    // Cek batas hari kerja HL
    const isWorkdayAllowed =
      workerRow.status_peringatan_hl !== 'BATAS_TERCAPAI';

    const canAssign =
      isKapasitasCukup && isKompetensiSesuai && isSheValid && isWorkdayAllowed;

    return {
      workerRow,
      mandorRow,
      requiredSkills,
      matchedSkills,
      isKompetensiSesuai,
      fteKebutuhanSok,
      sisaKapasitasTersedia,
      sisaKapasitasSetelahAlokasi: Number(
        (sisaKapasitasTersedia - fteKebutuhanSok).toFixed(3)
      ),
      isKapasitasCukup,
      isSheValid,
      isWorkdayAllowed,
      canAssign,
    };
  }, [
    activeSokForAssignment,
    workerWlaRows,
    selectedPelaksanaCode,
    selectedMandorCode,
    jamDialokasikanInput,
    kapasitasEfektifJam,
  ]);

  const handleAssignWorkerToSok = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSokForAssignment || !assignmentEvaluation) return;

    if (!assignmentEvaluation.isKapasitasCukup) {
      onShowToast(
        `DITOLAK WLA-FTE: Sisa kapasitas ${assignmentEvaluation.workerRow.manpower.full_name} (${assignmentEvaluation.sisaKapasitasTersedia} FTE) kurang dari kebutuhan SOK (${assignmentEvaluation.fteKebutuhanSok} FTE). Jobdesk rutin dilindungi!`
      );
      return;
    }

    if (!assignmentEvaluation.isKompetensiSesuai) {
      onShowToast(
        `DITOLAK KOMPETENSI: Kompetensi ${assignmentEvaluation.workerRow.manpower.full_name} tidak sesuai dengan syarat SOK (${assignmentEvaluation.requiredSkills.join(', ')}).`
      );
      return;
    }

    if (!assignmentEvaluation.isWorkdayAllowed) {
      onShowToast(
        `DITOLAK HARI KERJA HL: ${assignmentEvaluation.workerRow.manpower.full_name} telah mencapai batas maksimum hari kerja bulanan (${assignmentEvaluation.workerRow.hari_kerja_berjalan}/${assignmentEvaluation.workerRow.batas_hari_kerja} hari).`
      );
      return;
    }

    if (!assignmentEvaluation.isSheValid) {
      onShowToast(
        'ATURAN KESELAMATAN SHE: Pekerjaan berisiko tidak boleh dijadwalkan/dimulai sebelum Izin Kerja SHE terbit!'
      );
      return;
    }

    const mandorMp = assignmentEvaluation.mandorRow.manpower;
    const workerMp = assignmentEvaluation.workerRow.manpower;

    const filteredExisting = activeSokForAssignment.alokasi_sumber_daya.filter(
      (a) =>
        a.manpower_code !== workerMp.manpower_code &&
        a.peran_penugasan !== 'MANDOR_PENANGGUNG_JAWAB'
    );

    const newMandorAlloc: SigapAlokasiSumberDaya = {
      id: `alok-mandor-${Date.now()}`,
      sok_id: activeSokForAssignment.id,
      manpower_code: mandorMp.manpower_code,
      manpower_name: `${mandorMp.full_name} (Mandor Lapangan — Setara Admin)`,
      supplier_code: mandorMp.supplier_code,
      origin_site_code: mandorMp.site_code,
      peran_penugasan: 'MANDOR_PENANGGUNG_JAWAB',
      jam_orang_dialokasikan: 2,
      fte_load_sok: Number((2 / kapasitasEfektifJam).toFixed(3)),
      sisa_kapasitas_fte_saat_alokasi:
        assignmentEvaluation.mandorRow.sisa_kapasitas_fte,
      assigned_by: userName,
      assigned_at: nowTimeLabel,
    };

    const newWorkerAlloc: SigapAlokasiSumberDaya = {
      id: `alok-worker-${Date.now() + 1}`,
      sok_id: activeSokForAssignment.id,
      manpower_code: workerMp.manpower_code,
      manpower_name: workerMp.full_name,
      supplier_code: workerMp.supplier_code,
      origin_site_code: workerMp.site_code,
      peran_penugasan: 'PEKERJA_PELAKSANA',
      jam_orang_dialokasikan: jamDialokasikanInput,
      fte_load_sok: assignmentEvaluation.fteKebutuhanSok,
      sisa_kapasitas_fte_saat_alokasi:
        assignmentEvaluation.sisaKapasitasSetelahAlokasi,
      assigned_by: userName,
      assigned_at: nowTimeLabel,
    };

    const nextStatus: SigapSokStatus =
      activeSokForAssignment.status === 'Diterima'
        ? 'Terjadwal'
        : activeSokForAssignment.status;

    const newLog: SigapLogPersetujuan = {
      id: `log-f2-${Date.now()}`,
      sok_id: activeSokForAssignment.id,
      nomor_sok: activeSokForAssignment.nomor_sok,
      tahap: 'Fase 2: Alokasi Sisa Kapasitas WLA-FTE',
      status_sebelum: activeSokForAssignment.status,
      status_sesudah: nextStatus,
      pelaku_nama: userName,
      pelaku_peran: sigapActorRole,
      keputusan: `Penugasan WLA-FTE Terverifikasi (${workerMp.manpower_code} · ${jamDialokasikanInput} Jam-Orang / ${assignmentEvaluation.fteKebutuhanSok} FTE)`,
      alasan: `Sisa kapasitas awal ${assignmentEvaluation.sisaKapasitasTersedia} FTE >= kebutuhan ${assignmentEvaluation.fteKebutuhanSok} FTE (Sisa akhir: ${assignmentEvaluation.sisaKapasitasSetelahAlokasi} FTE). Kompetensi cocok: ${assignmentEvaluation.matchedSkills.join(', ') || 'Umum'}. Mandor: ${mandorMp.full_name}.`,
      waktu: nowTimeLabel,
    };

    const updatedSok: SigapSok = {
      ...activeSokForAssignment,
      status: nextStatus,
      alokasi_sumber_daya: [...filteredExisting, newMandorAlloc, newWorkerAlloc],
      log_persetujuan: [...activeSokForAssignment.log_persetujuan, newLog],
      updated_at: nowTimeLabel,
    };

    onUpdateSok(
      updatedSok,
      `Fase 2 WLA-FTE: Menugaskan ${workerMp.manpower_code} (${workerMp.full_name}) sebesar ${jamDialokasikanInput} jam-orang (${assignmentEvaluation.fteKebutuhanSok} FTE) dan Mandor ${mandorMp.manpower_code} pada ${activeSokForAssignment.nomor_sok}.`,
      `Penugasan WLA-FTE berhasil disimpan untuk ${activeSokForAssignment.nomor_sok} (Status: ${nextStatus}).`
    );
  };

  const getIndikatorBadge = (ind: SigapWlaIndicator) => {
    if (ind === 'HIJAU') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-extrabold text-[10px] inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
          HIJAU · AMAN
        </span>
      );
    }
    if (ind === 'KUNING') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-[10px] inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          KUNING · WASPADA
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300 font-extrabold text-[10px] inline-flex items-center gap-1">
        <span className="w-2 h-2 rounded-full bg-red-600" />
        MERAH · OVERLOAD
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* BANNER FASE 2: RUMUS BAKU WLA-FTE & PROTEKSI JOBDESK */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-[10px] font-extrabold tracking-wide">
                SIGAP · FASE 2 (WLA-FTE &amp; SISA KAPASITAS)
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold">
                Jobdesk Utama Dilindungi · SOK Hanya Memakai Sisa Kapasitas
              </span>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">
              Kalkulator WLA-FTE, Alokasi Sisa Kapasitas SOK &amp; Peringatan Dini Hari Kerja HL
            </h3>
            <p className="text-xs text-slate-600">
              Menghitung kapasitas efektif dan beban jobdesk rutin seluruh{' '}
              <strong>{manpowerList.length} Pekerja I-CREW</strong> secara real-time. Penugasan SOK hanya diizinkan apabila{' '}
              <strong>Sisa Kapasitas &ge; Kebutuhan FTE SOK</strong> dan{' '}
              <strong>kompetensi pekerja sesuai</strong>.
            </p>
          </div>

          {/* Editor Ringkas Parameter Kapasitas Efektif */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 grid grid-cols-3 gap-2.5 text-xs min-w-[320px]">
            <div>
              <label className="block text-[10px] font-bold text-slate-500">
                Jam Standar / Bln
              </label>
              <input
                type="number"
                min={120}
                max={220}
                value={wlaConfig.jam_standar_bulanan}
                onChange={(e) =>
                  setWlaConfig({
                    ...wlaConfig,
                    jam_standar_bulanan: Number(e.target.value || 175),
                  })
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 font-mono font-extrabold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">
                Allowance (Jam)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={wlaConfig.allowance_jam_bulanan}
                onChange={(e) =>
                  setWlaConfig({
                    ...wlaConfig,
                    allowance_jam_bulanan: Number(e.target.value || 28),
                  })
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 font-mono font-extrabold text-amber-700"
              />
            </div>
            <div className="bg-blue-50/90 border border-blue-200 rounded-xl px-2.5 py-1.5 flex flex-col justify-center">
              <span className="text-[10px] font-bold text-blue-700">
                Kapasitas Efektif
              </span>
              <span className="font-mono font-extrabold text-sm text-[#1D4ED8]">
                {kapasitasEfektifJam} Jam
              </span>
            </div>
          </div>
        </div>

        {/* 3 Kotak Rumus Baku WLA-FTE Fase 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
              1. Rumus Kapasitas Efektif
            </div>
            <div className="font-mono font-extrabold text-slate-900 text-xs">
              Kapasitas Efektif = Jam Standar &minus; Allowance
            </div>
            <div className="text-[11px] text-slate-600">
              {wlaConfig.jam_standar_bulanan} jam &minus; {wlaConfig.allowance_jam_bulanan} jam ={' '}
              <strong className="text-[#1D4ED8]">{kapasitasEfektifJam} jam/orang/bulan</strong>{' '}
              (setara 1,00 FTE).
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
              2. Rumus FTE Baseline (Jobdesk Rutin)
            </div>
            <div className="font-mono font-extrabold text-slate-900 text-xs">
              FTE Baseline = &Sigma;(Frek &times; Waktu Std) &divide; Kap. Efektif
            </div>
            <div className="text-[11px] text-slate-600">
              Rata-rata FTE Baseline saat ini:{' '}
              <strong className="text-slate-900">{summaryStats.avgFteBaseline} FTE</strong>{' '}
              (Dilindungi penuh dari gangguan SOK).
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
              3. Rumus Sisa Kapasitas SOK
            </div>
            <div className="font-mono font-extrabold text-slate-900 text-xs">
              Sisa = 1 &minus; FTE Baseline &minus; FTE SOK Aktif
            </div>
            <div className="text-[11px] text-slate-600">
              Total cadangan waktu luang tim:{' '}
              <strong className="text-emerald-700">
                {summaryStats.totalSpareHours} jam-orang
              </strong>{' '}
              (Rata-rata {summaryStats.avgSisaFte} FTE).
            </div>
          </div>
        </div>

        {/* Kartu Indikator Hijau / Kuning / Merah & Peringatan Dini Hari Kerja HL */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              setFilterIndikator(filterIndikator === 'HIJAU' ? 'ALL' : 'HIJAU')
            }
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              filterIndikator === 'HIJAU'
                ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-500/30'
                : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-emerald-800">
                INDIKATOR HIJAU (AMAN)
              </span>
              <span className="w-3 h-3 rounded-full bg-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-900 mt-1">
              {summaryStats.countHijau}{' '}
              <span className="text-xs font-bold">Pekerja</span>
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">
              Beban Total &le; 0.85 FTE (Siap ditugaskan SOK)
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilterIndikator(
                filterIndikator === 'KUNING' ? 'ALL' : 'KUNING'
              )
            }
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              filterIndikator === 'KUNING'
                ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-500/30'
                : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-amber-900">
                INDIKATOR KUNING (WASPADA)
              </span>
              <span className="w-3 h-3 rounded-full bg-amber-500" />
            </div>
            <div className="text-2xl font-extrabold text-amber-900 mt-1">
              {summaryStats.countKuning}{' '}
              <span className="text-xs font-bold">Pekerja</span>
            </div>
            <div className="text-[11px] text-amber-800 mt-0.5">
              Beban 0.86 &ndash; 1.00 FTE (Sisa kapasitas tipis)
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilterIndikator(filterIndikator === 'MERAH' ? 'ALL' : 'MERAH')
            }
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              filterIndikator === 'MERAH'
                ? 'bg-red-100 border-red-400 ring-2 ring-red-500/30'
                : 'bg-red-50/70 border-red-200 hover:bg-red-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-red-800">
                INDIKATOR MERAH (OVERLOAD)
              </span>
              <span className="w-3 h-3 rounded-full bg-red-600" />
            </div>
            <div className="text-2xl font-extrabold text-red-900 mt-1">
              {summaryStats.countMerah}{' '}
              <span className="text-xs font-bold">Pekerja</span>
            </div>
            <div className="text-[11px] text-red-700 mt-0.5">
              Beban &gt; 1.00 FTE (Terkunci demi proteksi jobdesk)
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setFilterWarningHl(
                filterWarningHl === 'WARNING_ONLY' ? 'ALL' : 'WARNING_ONLY'
              )
            }
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              filterWarningHl === 'WARNING_ONLY'
                ? 'bg-purple-100 border-purple-400 ring-2 ring-purple-500/30'
                : 'bg-purple-50/70 border-purple-200 hover:bg-purple-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-purple-900">
                PERINGATAN DINI HARI KERJA HL
              </span>
              <AlertTriangle className="w-4 h-4 text-purple-700" />
            </div>
            <div className="text-2xl font-extrabold text-purple-900 mt-1">
              {summaryStats.countEarlyWarning}{' '}
              <span className="text-xs font-bold">Pekerja HL</span>
            </div>
            <div className="text-[11px] text-purple-800 mt-0.5">
              Mendekati/mencapai batas hari kerja PKHL (H-{wlaConfig.ambang_peringatan_dini_hari})
            </div>
          </button>
        </div>
      </div>

      {/* PANEL UTAMA: PENUGASAN SOK BERBASIS SISA KAPASITAS & TABEL WLA-FTE 29 PEKERJA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* KOLOM KIRI (5 KOLOM): SIMULATOR & EKSEKUSI PENUGASAN SOK */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-[10px] font-extrabold">
              VALIDATOR PENUGASAN SOK (FASE 2)
            </span>
            <h3 className="text-sm font-extrabold text-slate-900 mt-1">
              Alokasi Pekerja ke SOK Berdasarkan Sisa Kapasitas &amp; Kompetensi
            </h3>
            <p className="text-xs text-slate-500">
              Sistem memblokir otomatis penugasan apabila sisa kapasitas FTE tidak mencukupi atau kompetensi tidak sesuai.
            </p>
          </div>

          {assignableSoks.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
              Belum ada SOK berstatus Diterima / Terjadwal / Berjalan.
            </div>
          ) : (
            <form onSubmit={handleAssignWorkerToSok} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  1. Pilih SOK (Status: Diterima / Terjadwal / Berjalan)
                </label>
                <select
                  value={activeSokForAssignment?.id || ''}
                  onChange={(e) => {
                    const nextSok = assignableSoks.find(
                      (s) => s.id === e.target.value
                    );
                    setSelectedSokId(e.target.value);
                    if (nextSok?.asesmen_rab?.total_jam_orang_standar) {
                      setJamDialokasikanInput(
                        nextSok.asesmen_rab.total_jam_orang_standar
                      );
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-extrabold text-slate-900"
                >
                  {assignableSoks.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nomor_sok} [{s.status}] — {s.judul_pekerjaan}
                    </option>
                  ))}
                </select>
              </div>

              {activeSokForAssignment && (
                <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-[#1D4ED8]">
                      {activeSokForAssignment.nomor_sok}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 font-extrabold text-[10px] text-slate-700">
                      Area: {activeSokForAssignment.site_code} · {activeSokForAssignment.kategori}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900">
                    {activeSokForAssignment.judul_pekerjaan}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>Total Jam-Orang WBS:</strong>{' '}
                    {activeSokForAssignment.asesmen_rab?.total_jam_orang_standar || 4} jam-orang ·{' '}
                    <strong>Kompetensi Wajib:</strong>{' '}
                    {(
                      activeSokForAssignment.asesmen_rab?.checklist_kompetensi || []
                    ).join(', ') || 'Umum'}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    2. Leader Lapangan / Mandor (Setara Admin)
                  </label>
                  <select
                    value={selectedMandorCode}
                    onChange={(e) => setSelectedMandorCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-bold text-slate-900"
                  >
                    {workerWlaRows.map((r) => (
                      <option
                        key={r.manpower.manpower_code}
                        value={r.manpower.manpower_code}
                      >
                        {r.manpower.manpower_code} — {r.manpower.full_name} (Sisa:{' '}
                        {r.sisa_kapasitas_fte} FTE)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    3. Jam-Orang Dialokasikan ke SOK Ini
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={120}
                    step={0.5}
                    value={jamDialokasikanInput}
                    onChange={(e) =>
                      setJamDialokasikanInput(Number(e.target.value || 1))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-mono font-extrabold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  4. Pilih Pekerja Pelaksana SOK (Kandidat I-CREW)
                </label>
                <select
                  value={selectedPelaksanaCode}
                  onChange={(e) => {
                    setSelectedPelaksanaCode(e.target.value);
                    setSelectedInspectWorkerCode(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 font-extrabold text-slate-900"
                >
                  {workerWlaRows.map((r) => (
                    <option
                      key={r.manpower.manpower_code}
                      value={r.manpower.manpower_code}
                    >
                      [{r.indikator}] {r.manpower.manpower_code} —{' '}
                      {r.manpower.full_name} · Sisa {r.sisa_kapasitas_fte} FTE (
                      {r.sisa_kapasitas_jam} jam) · Skill:{' '}
                      {r.manpower.skill_tags.slice(0, 2).join(', ')}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hasil Evaluasi 3 Syarat Wajib Fase 2 */}
              {assignmentEvaluation && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider">
                    Hasil Pemeriksaan Aturan Penugasan Fase 2:
                  </div>

                  {/* Syarat 1: Sisa Kapasitas >= Kebutuhan */}
                  <div className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <div>
                      <div className="font-bold text-slate-900">
                        Syarat 1: Sisa Kapasitas &ge; Kebutuhan FTE SOK
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Sisa Kapasitas: <strong>{assignmentEvaluation.sisaKapasitasTersedia} FTE</strong>{' '}
                        vs Kebutuhan SOK: <strong>{assignmentEvaluation.fteKebutuhanSok} FTE</strong>{' '}
                        ({jamDialokasikanInput} jam &divide; {kapasitasEfektifJam} jam)
                      </div>
                    </div>
                    {assignmentEvaluation.isKapasitasCukup ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px] shrink-0">
                        MEMENUHI
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-extrabold text-[10px] shrink-0">
                        OVERLOAD
                      </span>
                    )}
                  </div>

                  {/* Syarat 2: Kesesuaian Kompetensi */}
                  <div className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <div>
                      <div className="font-bold text-slate-900">
                        Syarat 2: Kesesuaian Kompetensi Pekerja
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Skill Pekerja:{' '}
                        <strong>
                          {assignmentEvaluation.workerRow.manpower.skill_tags.join(
                            ', '
                          )}
                        </strong>
                      </div>
                    </div>
                    {assignmentEvaluation.isKompetensiSesuai ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px] shrink-0">
                        SESUAI
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-extrabold text-[10px] shrink-0">
                        TIDAK SESUAI
                      </span>
                    )}
                  </div>

                  {/* Syarat 3: Penghitung Hari Kerja HL & Izin SHE */}
                  <div className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <div>
                      <div className="font-bold text-slate-900">
                        Syarat 3: Hari Kerja HL &amp; Izin Kerja SHE
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Akumulasi: <strong>{assignmentEvaluation.workerRow.hari_kerja_berjalan}/{assignmentEvaluation.workerRow.batas_hari_kerja} hari</strong>{' '}
                        ({assignmentEvaluation.workerRow.catatan_peringatan_hl})
                      </div>
                    </div>
                    {assignmentEvaluation.isWorkdayAllowed &&
                    assignmentEvaluation.isSheValid ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px] shrink-0">
                        AMAN
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-extrabold text-[10px] shrink-0">
                        TERKUNCI
                      </span>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!assignmentEvaluation?.canAssign}
                className={`w-full py-2.5 px-4 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                  assignmentEvaluation?.canAssign
                    ? 'bg-[#1D4ED8] hover:bg-blue-800 text-white cursor-pointer shadow-xs'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  {assignmentEvaluation?.canAssign
                    ? 'Tetapkan Penugasan WLA-FTE & Jadwalkan SOK'
                    : 'Penugasan Diblokir (Cek Kapasitas / Kompetensi / Hari Kerja HL)'}
                </span>
              </button>
            </form>
          )}

          {/* Daftar Alokasi Sumber Daya Saat Ini pada SOK Terpilih */}
          {activeSokForAssignment && (
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="font-extrabold text-slate-800">
                Personil Teralokasi pada {activeSokForAssignment.nomor_sok} (
                {activeSokForAssignment.alokasi_sumber_daya.length}):
              </div>
              {activeSokForAssignment.alokasi_sumber_daya.length === 0 ? (
                <div className="text-[11px] text-slate-400 italic">
                  Belum ada alokasi sumber daya pada SOK ini.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {activeSokForAssignment.alokasi_sumber_daya.map((alok) => (
                    <div
                      key={alok.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-mono font-extrabold text-[#1D4ED8]">
                          {alok.manpower_code}
                        </span>{' '}
                        <span className="font-bold text-slate-900">
                          {alok.manpower_name}
                        </span>
                        <div className="text-[10px] text-slate-500">
                          Peran: {alok.peran_penugasan} · Dialokasikan:{' '}
                          <strong>{alok.jam_orang_dialokasikan} jam-orang</strong> (
                          {alok.fte_load_sok} FTE)
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold text-[10px]">
                        Sisa: {alok.sisa_kapasitas_fte_saat_alokasi} FTE
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* KOLOM KANAN (7 KOLOM): TABEL MATRIKS WLA-FTE & PENGHITUNG HARI KERJA HL */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-extrabold">
                MATRIKS WLA-FTE &amp; EARLY WARNING HARI KERJA HL
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                Daftar Kapasitas Pekerja I-CREW ({filteredWorkerRows.length} dari{' '}
                {workerWlaRows.length} Pekerja)
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchWorker}
                  onChange={(e) => setSearchWorker(e.target.value)}
                  placeholder="Cari nama, kode HL, skill..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                />
              </div>
              {(filterIndikator !== 'ALL' || filterWarningHl !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterIndikator('ALL');
                    setFilterWarningHl('ALL');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl max-h-[460px]">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 z-10">
                <tr>
                  <th className="py-2.5 px-3 font-bold">Pekerja &amp; Site</th>
                  <th className="py-2.5 px-2.5 font-bold text-right">
                    FTE Baseline
                  </th>
                  <th className="py-2.5 px-2.5 font-bold text-right">
                    FTE SOK Aktif
                  </th>
                  <th className="py-2.5 px-2.5 font-bold text-right">
                    Sisa Kapasitas
                  </th>
                  <th className="py-2.5 px-2.5 font-bold text-center">
                    Indikator WLA
                  </th>
                  <th className="py-2.5 px-3 font-bold">
                    Hari Kerja HL &amp; Peringatan Dini
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWorkerRows.map((row) => {
                  const isSelected =
                    row.manpower.manpower_code === selectedInspectWorkerCode;
                  return (
                    <tr
                      key={row.manpower.manpower_code}
                      onClick={() => {
                        setSelectedInspectWorkerCode(row.manpower.manpower_code);
                        setSelectedPelaksanaCode(row.manpower.manpower_code);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-[#1D4ED8]">
                            {row.manpower.manpower_code}
                          </span>
                          <span className="font-bold text-slate-900">
                            {row.manpower.full_name}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {row.manpower.site_code} · {row.manpower.job_category} ·{' '}
                          {row.manpower.supplier_code} ({row.manpower.employment_type})
                        </div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[210px]">
                          Skill: {row.manpower.skill_tags.join(', ')}
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-right font-mono">
                        <div className="font-extrabold text-slate-800">
                          {row.fte_baseline.toFixed(2)} FTE
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {row.beban_jobdesk_jam} jam
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-right font-mono">
                        <div className="font-extrabold text-blue-700">
                          {row.fte_sok_aktif.toFixed(2)} FTE
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {row.beban_sok_aktif_jam} jam
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-right font-mono">
                        <div
                          className={`font-extrabold ${
                            row.sisa_kapasitas_fte < 0
                              ? 'text-red-700'
                              : row.sisa_kapasitas_fte <= 0.15
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {row.sisa_kapasitas_fte.toFixed(2)} FTE
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {row.sisa_kapasitas_jam} jam
                        </div>
                      </td>

                      <td className="py-2.5 px-2.5 text-center">
                        {getIndikatorBadge(row.indikator)}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-slate-900">
                            {row.hari_kerja_berjalan}/{row.batas_hari_kerja} hr
                          </span>
                          {row.status_peringatan_hl === 'BATAS_TERCAPAI' && (
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-extrabold text-[9px]">
                              BATAS MAKS
                            </span>
                          )}
                          {row.status_peringatan_hl === 'PERINGATAN_DINI' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-extrabold text-[9px]">
                              H-{row.sisa_hari_kerja_aman} WARNING
                            </span>
                          )}
                          {row.status_peringatan_hl === 'AMAN' && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[9px]">
                              AMAN
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Beruntun: {row.hari_kerja_beruntun} hr · Sisa:{' '}
                          {Math.max(0, row.sisa_hari_kerja_aman)} hr
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Rincian Perhitungan FTE Baseline Pekerja Terpilih */}
          {inspectedWorkerRow && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold text-[#1D4ED8] uppercase">
                    RINCIAN PROTEKSI JOBDESK RUTIN (FTE BASELINE)
                  </span>
                  <h4 className="font-extrabold text-slate-900">
                    {inspectedWorkerRow.manpower.manpower_code} —{' '}
                    {inspectedWorkerRow.manpower.full_name} ({inspectedWorkerRow.site_name})
                  </h4>
                </div>
                {getIndikatorBadge(inspectedWorkerRow.indikator)}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500">FTE Baseline Jobdesk:</span>
                  <div className="font-mono font-extrabold text-slate-900">
                    {inspectedWorkerRow.beban_jobdesk_jam} jam &divide;{' '}
                    {inspectedWorkerRow.kapasitas_efektif_jam} jam ={' '}
                    {inspectedWorkerRow.fte_baseline} FTE
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500">FTE SOK Aktif:</span>
                  <div className="font-mono font-extrabold text-[#1D4ED8]">
                    {inspectedWorkerRow.beban_sok_aktif_jam} jam ={' '}
                    {inspectedWorkerRow.fte_sok_aktif} FTE
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500">Sisa Kapasitas Murni:</span>
                  <div className="font-mono font-extrabold text-emerald-700">
                    1 &minus; {inspectedWorkerRow.fte_baseline} &minus;{' '}
                    {inspectedWorkerRow.fte_sok_aktif} ={' '}
                    {inspectedWorkerRow.sisa_kapasitas_fte} FTE
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {inspectedWorkerRow.jobdesk_rincian.map((jd, idx) => (
                  <span
                    key={`${jd.jobdesk_code}-${idx}`}
                    className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[10px] text-slate-700"
                  >
                    <strong>{jd.jobdesk_code}</strong> {jd.jobdesk_name} ({jd.freq_type}) &rarr;{' '}
                    <strong className="text-[#1D4ED8]">{jd.worker_share_hours} jam/bln</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
