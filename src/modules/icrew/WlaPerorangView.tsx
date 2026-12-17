import React, { useState, useMemo } from 'react';
import {
  Users,
  Sliders,
  Lock,
  Download,
  Printer,
  Search,
  Shield,
  UserCheck,
  Eye,
  X,
  Clock,
  CheckSquare,
  BarChart3,
  ArrowUpDown,
} from 'lucide-react';
import {
  ICrewRole,
  ICrewMenuId,
  JobCategory,
  ICrewManpower,
  ICrewSite,
  ICrewJobdesk,
  ICrewJobdeskSite,
  ICrewTaskAssignment,
  ICrewHelpAssignment,
  WlaPerorangConfig,
  WlaPerorangRow,
} from './types';
import { calculateIndividualWlaRows } from './seeder';
import { UserProfile } from '../../types';
import {
  evaluateICrewJobLevelAccess,
  ICrewLevelExceptionRule,
} from '../../utils/rbac';

export interface WlaPerorangViewProps {
  activeRole: ICrewRole;
  activeWorkerCode: string;
  userName: string;
  userProfile?: UserProfile;
  levelExceptions?: ICrewLevelExceptionRule[];
  evalDate: string;
  wibTimeStr?: string;
  manpowerList: ICrewManpower[];
  sites: ICrewSite[];
  jobdesks: ICrewJobdesk[];
  jobdeskSites: ICrewJobdeskSite[];
  taskAssignments: ICrewTaskAssignment[];
  helpAssignments: ICrewHelpAssignment[];
  wlaPersonConfig: WlaPerorangConfig;
  onUpdateWlaPersonConfig: (updatedConfig: WlaPerorangConfig) => void;
  onNavigateMenu: (menuId: ICrewMenuId) => void;
  onProposeHelpFromWlaPerson: (row: WlaPerorangRow) => void;
  onShowToast: (msg: string) => void;
}


type SortField =
  | 'manpower_code'
  | 'full_name'
  | 'hours_present'
  | 'workload_hours'
  | 'fte_contribution'
  | 'fte_workload'
  | 'utilization_pct'
  | 'fte_gap';

export const WlaPerorangView: React.FC<WlaPerorangViewProps> = ({
  activeRole,
  activeWorkerCode,
  userName,
  userProfile,
  levelExceptions,
  evalDate,
  wibTimeStr,
  manpowerList,
  sites,
  jobdesks,
  jobdeskSites,
  taskAssignments,
  helpAssignments,
  wlaPersonConfig,
  onUpdateWlaPersonConfig,
  onNavigateMenu,
  onProposeHelpFromWlaPerson,
  onShowToast,
}) => {
  const [wlaPersonPeriod, setWlaPersonPeriod] = useState<string>('2026-10');
  const [wlaPersonSupplier, setWlaPersonSupplier] = useState<string>('ALL');
  const [wlaPersonCategory, setWlaPersonCategory] = useState<string>('ALL');
  const [wlaPersonStatus, setWlaPersonStatus] = useState<string>('ALL');
  const [wlaPersonSearch, setWlaPersonSearch] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('manpower_code');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [selectedWlaPersonRow, setSelectedWlaPersonRow] =
    useState<WlaPerorangRow | null>(null);
  const [isWlaPersonConfigModalOpen, setIsWlaPersonConfigModalOpen] =
    useState<boolean>(false);
  const [wlaPersonConfigDraft, setWlaPersonConfigDraft] = useState<{
    base_fte_hours: number;
    allowance_pct: number;
    under_threshold_pct: number;
    overload_threshold_pct: number;
    reason: string;
  }>({
    base_fte_hours: wlaPersonConfig.base_fte_hours,
    allowance_pct: wlaPersonConfig.allowance_pct,
    under_threshold_pct: wlaPersonConfig.under_threshold_pct,
    overload_threshold_pct: wlaPersonConfig.overload_threshold_pct,
    reason: '',
  });

  const jobLevelGate = useMemo(
    () =>
      userProfile
        ? evaluateICrewJobLevelAccess(
            userProfile,
            'PART4_LAPORAN_WLA',
            levelExceptions
          )
        : { allowed: true, denyReason: undefined },
    [userProfile, levelExceptions]
  );

  // Komputasi data WLA Perorang langsung dari sumber data penugasan (PART 3), presensi/absensi, cycle time jobdesk_site, & perbantuan HL
  const wlaPerorangAllRows = useMemo(() => {
    if (!jobLevelGate.allowed) return [];
    return calculateIndividualWlaRows({
      periodMonth: wlaPersonPeriod,
      config: wlaPersonConfig,
      manpowerList,
      sites,
      jobdesks,
      jobdeskSites,
      taskAssignments,
      helpAssignments,
    });
  }, [
    jobLevelGate.allowed,
    wlaPersonPeriod,
    wlaPersonConfig,
    manpowerList,
    sites,
    jobdesks,
    jobdeskSites,
    taskAssignments,
    helpAssignments,
  ]);

  // Filter & Sortir baris WLA Perorang
  const filteredWlaPerorangRows = useMemo(() => {
    const q = wlaPersonSearch.trim().toLowerCase();
    const filtered = wlaPerorangAllRows.filter((row) => {
      // RBAC: WORKER hanya melihat miliknya sendiri (sinkron dengan akun login)
      if (activeRole === 'ICREW_WORKER') {
        if (row.manpower_code !== activeWorkerCode) return false;
      }
      if (
        wlaPersonSupplier !== 'ALL' &&
        row.supplier_code !== wlaPersonSupplier
      ) {
        return false;
      }
      if (
        wlaPersonCategory !== 'ALL' &&
        row.job_category !== wlaPersonCategory
      ) {
        return false;
      }
      if (wlaPersonStatus !== 'ALL' && row.status !== wlaPersonStatus) {
        return false;
      }
      if (q) {
        const hay =
          `${row.manpower_code} ${row.full_name} ${row.site_code} ${row.site_name} ${row.supplier_code} ${row.job_category} ${row.status_label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'manpower_code' || sortField === 'full_name') {
        return a[sortField].localeCompare(b[sortField]) * mul;
      }
      return ((a[sortField] as number) - (b[sortField] as number)) * mul;
    });
  }, [
    wlaPerorangAllRows,
    activeRole,
    activeWorkerCode,
    wlaPersonSupplier,
    wlaPersonCategory,
    wlaPersonStatus,
    wlaPersonSearch,
    sortField,
    sortDir,
  ]);

  // Ringkasan WLA Perorang (mengikuti filter aktif)
  const wlaPerorangSummary = useMemo(() => {
    const rows = filteredWlaPerorangRows;
    const totalHl = rows.length;
    const totalHoursPresent = Number(
      rows.reduce((s, r) => s + r.hours_present, 0).toFixed(1)
    );
    const totalWorkloadHours = Number(
      rows.reduce((s, r) => s + r.workload_hours, 0).toFixed(1)
    );
    const totalFteContribution = Number(
      rows.reduce((s, r) => s + r.fte_contribution, 0).toFixed(2)
    );
    const totalFteWorkload = Number(
      rows.reduce((s, r) => s + r.fte_workload, 0).toFixed(2)
    );
    const totalFteGap = Number(
      (totalFteContribution - totalFteWorkload).toFixed(2)
    );
    const avgUtilization =
      totalHl > 0
        ? Number(
            (
              rows.reduce((s, r) => s + r.utilization_pct, 0) / totalHl
            ).toFixed(1)
          )
        : 0;
    const idleCount = rows.filter(
      (r) => r.status === 'KAPASITAS_MENGANGGUR'
    ).length;
    const optimalCount = rows.filter((r) => r.status === 'OPTIMAL').length;
    const overloadCount = rows.filter((r) => r.status === 'OVERLOAD').length;

    return {
      totalHl,
      totalHoursPresent,
      totalWorkloadHours,
      totalFteContribution,
      totalFteWorkload,
      totalFteGap,
      avgUtilization,
      idleCount,
      optimalCount,
      overloadCount,
    };
  }, [filteredWlaPerorangRows]);

  // Kebutuhan HL per Fungsi (CLEANING, MAINTENANCE, PROJECT, OFFICE_ENV, POS, KANTIN)
  const wlaPerorangByCategory = useMemo(() => {
    const categories: JobCategory[] = [
      'CLEANING',
      'MAINTENANCE',
      'PROJECT',
      'OFFICE_ENV',
      'POS',
      'KANTIN',
    ];
    return categories
      .map((cat) => {
        const catRows = filteredWlaPerorangRows.filter(
          (r) => r.job_category === cat
        );
        const currentHl = catRows.length;
        const fteContribution = Number(
          catRows.reduce((s, r) => s + r.fte_contribution, 0).toFixed(2)
        );
        const fteWorkload = Number(
          catRows.reduce((s, r) => s + r.fte_workload, 0).toFixed(2)
        );
        const neededHlRounded = Math.max(0, Math.round(fteWorkload));
        const gapFte = Number((fteContribution - fteWorkload).toFixed(2));
        const avgUtil =
          currentHl > 0
            ? Number(
                (
                  catRows.reduce((s, r) => s + r.utilization_pct, 0) / currentHl
                ).toFixed(1)
              )
            : 0;
        return {
          job_category: cat,
          current_hl: currentHl,
          fte_contribution: fteContribution,
          fte_workload: fteWorkload,
          needed_hl_rounded: neededHlRounded,
          gap_fte: gapFte,
          avg_util: avgUtil,
        };
      })
      .filter((c) => c.current_hl > 0 || wlaPersonCategory === 'ALL');
  }, [filteredWlaPerorangRows, wlaPersonCategory]);

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(
        field === 'manpower_code' || field === 'full_name' ? 'asc' : 'desc'
      );
    }
  };

  const handleSaveConfigSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole !== 'ICREW_ADMIN') {
      onShowToast(
        'Akses Ditolak: Hanya ICREW_ADMIN yang dapat mengubah parameter rumus WLA Perorang.'
      );
      return;
    }
    const baseHours = Number(wlaPersonConfigDraft.base_fte_hours);
    const allowPct = Number(wlaPersonConfigDraft.allowance_pct);
    const underPct = Number(wlaPersonConfigDraft.under_threshold_pct);
    const overPct = Number(wlaPersonConfigDraft.overload_threshold_pct);
    if (
      baseHours <= 0 ||
      allowPct < 0 ||
      allowPct >= 80 ||
      underPct >= overPct
    ) {
      onShowToast(
        'Parameter tidak valid: pastikan Basis FTE > 0, Allowance 0-79%, dan batas bawah < batas atas.'
      );
      return;
    }
    const nowStr = `${evalDate} ${wibTimeStr || '10:15'} WIB`;
    const nextVer = wlaPersonConfig.version + 1;
    const updated: WlaPerorangConfig = {
      base_fte_hours: baseHours,
      allowance_pct: allowPct,
      under_threshold_pct: underPct,
      overload_threshold_pct: overPct,
      version: nextVer,
      last_change_reason:
        wlaPersonConfigDraft.reason.trim() ||
        `Penyesuaian parameter WLA Perorang v${nextVer} oleh ${userName}`,
      updated_at: nowStr,
      updated_by: `${userName} (${activeRole})`,
    };
    onUpdateWlaPersonConfig(updated);
    setIsWlaPersonConfigModalOpen(false);
  };

  // Handler: Ekspor Excel WLA Perorang (.xls)
  const handleExportWlaPerorangExcel = () => {
    if (!jobLevelGate.allowed) {
      onShowToast(
        jobLevelGate.denyReason ||
          'Akses Ditolak: fitur I-CREW hanya untuk level Staf ke atas'
      );
      return;
    }
    const effHours = (
      wlaPersonConfig.base_fte_hours *
      (1 - wlaPersonConfig.allowance_pct / 100)
    ).toFixed(2);
    const metaRows = [
      ['PT INDOPRIMA GEMILANG — DIVISI IRGA (GA OPERATIONAL)'],
      [
        'MODUL I-CREW: WORKLOAD ANALYSIS (WLA) PERORANG PEKERJA HARIAN LEPAS (HL)',
      ],
      [
        `Periode: ${wlaPersonPeriod}`,
        `Sumber (SBU): ${wlaPersonSupplier}`,
        `Fungsi: ${wlaPersonCategory}`,
        `Basis 1 FTE: ${wlaPersonConfig.base_fte_hours} jam/bln`,
        `Allowance: ${wlaPersonConfig.allowance_pct}%`,
        `Jam Efektif 1 FTE: ${effHours} jam/bln`,
      ],
      [
        `Total HL: ${wlaPerorangSummary.totalHl} orang`,
        `Total FTE Kontribusi: ${wlaPerorangSummary.totalFteContribution} FTE`,
        `Total FTE Beban: ${wlaPerorangSummary.totalFteWorkload} FTE`,
        `Gap FTE: ${wlaPerorangSummary.totalFteGap >= 0 ? '+' : ''}${wlaPerorangSummary.totalFteGap} FTE`,
        `Rata-rata Utilisasi: ${wlaPerorangSummary.avgUtilization}%`,
      ],
      [],
    ];

    const headers = [
      'Kode Pekerja',
      'Nama Lengkap',
      'Sumber (SBU)',
      'Site',
      'Fungsi',
      'Shift',
      'Hari Hadir',
      'Jam Hadir (Jam/Bln)',
      'Beban Kerja (Jam/Bln)',
      'FTE Kontribusi',
      'FTE Beban',
      'Utilisasi (%)',
      'Gap FTE',
      'Status WLA',
      'Rincian Tugas (Cycle Time x Frekuensi/Bln)',
    ];

    const dataRows = filteredWlaPerorangRows.map((r) => [
      r.manpower_code,
      r.full_name,
      r.supplier_code,
      `${r.site_code} - ${r.site_name}`,
      r.job_category,
      r.shift_code,
      `${r.present_days} hr`,
      r.hours_present,
      r.workload_hours,
      r.fte_contribution.toFixed(2),
      r.fte_workload.toFixed(2),
      `${r.utilization_pct}%`,
      `${r.fte_gap >= 0 ? '+' : ''}${r.fte_gap.toFixed(2)}`,
      r.status_label,
      r.task_items
        .map(
          (t) =>
            `${t.code} ${t.title} (${t.cycle_time_minutes} mnt x ${t.freq_per_month}/bln = ${t.monthly_hours} jam)`
        )
        .join(' | '),
    ]);

    const lines = [
      ...metaRows.map((m) => m.join('\t')),
      headers.join('\t'),
      ...dataRows.map((d) => d.join('\t')),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\t\n')], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ICREW_WLA_Perorang_${wlaPersonPeriod}_${evalDate}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(
      `Ekspor Excel WLA Perorang (${filteredWlaPerorangRows.length} baris) berhasil diunduh.`
    );
  };

  // Handler: Ekspor PDF (Dokumen HTML Siap Cetak / PDF Standar Korporat MY IPG)
  const handleExportWlaPerorangPdf = () => {
    if (!jobLevelGate.allowed) {
      onShowToast(
        jobLevelGate.denyReason ||
          'Akses Ditolak: fitur I-CREW hanya untuk level Staf ke atas'
      );
      return;
    }
    const effHours = (
      wlaPersonConfig.base_fte_hours *
      (1 - wlaPersonConfig.allowance_pct / 100)
    ).toFixed(2);
    const htmlDoc = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>WLA Perorang I-CREW (${wlaPersonPeriod}) - MY IPG</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; margin: 24px; font-size: 11px; }
  .header { display: flex; justify-content: space-between; border-bottom: 3px solid #1d4ed8; padding-bottom: 10px; margin-bottom: 14px; }
  .title { font-size: 15px; font-weight: 800; color: #1d4ed8; }
  .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; background: #f8fafc; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #eff6ff; color: #1e3a8a; font-weight: bold; }
  .num { text-align: right; font-family: monospace; }
  .badge-idle { background: #fef3c7; color: #92400e; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
  .badge-opt { background: #d1fae5; color: #065f46; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
  .badge-ovr { background: #ffe4e6; color: #9f1239; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">MY IPG — PT INDOPRIMA GEMILANG</div>
      <div>DIVISI IRGA · GA OPERATIONAL · MODUL I-CREW</div>
      <div style="margin-top:4px;font-weight:bold;">LAPORAN WORKLOAD ANALYSIS (WLA) PERORANG PEKERJA HL</div>
    </div>
    <div style="text-align:right;">
      <div>Periode: <strong>${wlaPersonPeriod}</strong></div>
      <div>Basis 1 FTE: <strong>${wlaPersonConfig.base_fte_hours} jam/bln</strong> | Allowance: <strong>${wlaPersonConfig.allowance_pct}%</strong></div>
      <div>Jam Efektif 1 FTE: <strong>${effHours} jam/bln</strong></div>
    </div>
  </div>
  <div class="cards">
    <div class="card"><div>Total FTE Terpakai (Beban)</div><div style="font-size:15px;font-weight:bold;">${wlaPerorangSummary.totalFteWorkload} FTE</div><div>Kontribusi: ${wlaPerorangSummary.totalFteContribution} FTE</div></div>
    <div class="card"><div>Jumlah Pekerja HL</div><div style="font-size:15px;font-weight:bold;">${wlaPerorangSummary.totalHl} Orang</div><div>Rata-rata Utilisasi: ${wlaPerorangSummary.avgUtilization}%</div></div>
    <div class="card"><div>Distribusi Status</div><div>Menganggur: <strong>${wlaPerorangSummary.idleCount}</strong> | Optimal: <strong>${wlaPerorangSummary.optimalCount}</strong> | Overload: <strong>${wlaPerorangSummary.overloadCount}</strong></div></div>
    <div class="card"><div>Total Gap FTE</div><div style="font-size:15px;font-weight:bold;">${wlaPerorangSummary.totalFteGap >= 0 ? '+' : ''}${wlaPerorangSummary.totalFteGap} FTE</div><div>(+ Kapasitas Tersedia / - Kurang)</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Kode</th>
        <th>Nama Pekerja</th>
        <th>Sumber</th>
        <th>Site & Fungsi</th>
        <th class="num">Jam Hadir</th>
        <th class="num">Beban Kerja</th>
        <th class="num">FTE Kontribusi</th>
        <th class="num">FTE Beban</th>
        <th class="num">Utilisasi</th>
        <th class="num">Gap FTE</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${filteredWlaPerorangRows
        .map(
          (r) => `<tr>
        <td><strong>${r.manpower_code}</strong></td>
        <td>${r.full_name}</td>
        <td>${r.supplier_code}</td>
        <td>${r.site_code} · ${r.job_category}</td>
        <td class="num">${r.hours_present} jam</td>
        <td class="num">${r.workload_hours} jam</td>
        <td class="num">${r.fte_contribution.toFixed(2)}</td>
        <td class="num">${r.fte_workload.toFixed(2)}</td>
        <td class="num"><strong>${r.utilization_pct}%</strong></td>
        <td class="num">${r.fte_gap >= 0 ? '+' : ''}${r.fte_gap.toFixed(2)}</td>
        <td><span class="${
          r.status === 'KAPASITAS_MENGANGGUR'
            ? 'badge-idle'
            : r.status === 'OVERLOAD'
            ? 'badge-ovr'
            : 'badge-opt'
        }">${r.status_label}</span></td>
      </tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ICREW_WLA_Perorang_${wlaPersonPeriod}_Cetak_PDF.html`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(
      'Dokumen Cetak PDF WLA Perorang berhasil diunduh & siap dicetak.'
    );
  };

  const effectiveFteHours = Number(
    (
      wlaPersonConfig.base_fte_hours *
      (1 - wlaPersonConfig.allowance_pct / 100)
    ).toFixed(2)
  );

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Bar: Laporan & WLA */}
      <div className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 px-2">
          <Users className="w-4 h-4 text-[#1D4ED8]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Bagian Laporan &amp; WLA:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onNavigateMenu('wla_analysis')}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8] text-xs font-extrabold cursor-pointer transition-colors"
          >
            Workload Analysis (WLA Site)
          </button>
          <button
            type="button"
            onClick={() => onNavigateMenu('wla_perorang')}
            className="px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer shadow-2xs"
          >
            WLA Perorang ({manpowerList.length} Pekerja HL)
          </button>
          <button
            type="button"
            onClick={() => onNavigateMenu('laporan_kerja')}
            className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8] text-xs font-extrabold cursor-pointer transition-colors"
          >
            Laporan Kerja Terstandar
          </button>
        </div>
      </div>

      {/* Header & Parameter Rumus Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-xs font-extrabold">
              LAPORAN &amp; WLA · WLA PERORANG
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold">
              Terintegrasi Data HL, Penugasan (PART 3), Absensi &amp; Cycle Time
            </span>
            {activeRole === 'ICREW_WORKER' && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
                Sinkron Akun Login: Hanya Menampilkan Data Anda (
                {activeWorkerCode})
              </span>
            )}
            {activeRole === 'ICREW_VIEWER' && (
              <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-xs font-extrabold">
                Mode Manajerial / Viewer: Tampilan Ringkasan Eksekutif
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1.5">
            Workload Analysis (WLA) Perorang — Pekerja Harian Lepas (HL)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Perhitungan otomatis Jam Hadir, Beban Kerja, FTE Kontribusi, FTE
            Beban, Utilisasi, dan Gap FTE per individu dari data absensi,
            penugasan, serta akumulasi{' '}
            <span className="font-mono font-bold text-slate-700">
              (Cycle Time Tugas &times; Frekuensi/Bulan)
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeRole === 'ICREW_ADMIN' ? (
            <button
              type="button"
              onClick={() => {
                setWlaPersonConfigDraft({
                  base_fte_hours: wlaPersonConfig.base_fte_hours,
                  allowance_pct: wlaPersonConfig.allowance_pct,
                  under_threshold_pct: wlaPersonConfig.under_threshold_pct,
                  overload_threshold_pct:
                    wlaPersonConfig.overload_threshold_pct,
                  reason: '',
                });
                setIsWlaPersonConfigModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              Pengaturan Rumus FTE (Admin)
            </button>
          ) : (
            <span
              title="Hanya ICREW_ADMIN yang dapat mengubah parameter rumus WLA"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold border border-slate-200"
            >
              <Lock className="w-3.5 h-3.5" />
              Parameter Rumus (Khusus Admin)
            </span>
          )}

          <button
            type="button"
            onClick={handleExportWlaPerorangExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={handleExportWlaPerorangPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Ekspor PDF
          </button>
        </div>
      </div>

      {/* Kotak Rumus Baku & Parameter Aktif */}
      <div className="bg-gradient-to-r from-slate-900 via-[#1E3A8A] to-[#1D4ED8] rounded-3xl p-5 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-200">
                PARAMETER &amp; RUMUS BAKU WLA PERORANG (v
                {wlaPersonConfig.version})
              </div>
              <div className="text-[11px] text-blue-200">
                Terakhir diperbarui: <strong>{wlaPersonConfig.updated_at}</strong>{' '}
                oleh <strong>{wlaPersonConfig.updated_by}</strong>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-2.5">
              <div className="bg-white/10 rounded-2xl p-3 border border-white/15">
                <div className="text-[11px] text-blue-200">
                  Basis 1 FTE &amp; Allowance
                </div>
                <div className="text-base font-extrabold mt-0.5">
                  {wlaPersonConfig.base_fte_hours} Jam/Bln · Allowance{' '}
                  {wlaPersonConfig.allowance_pct}%
                </div>
                <div className="text-[11px] text-blue-100 mt-0.5 font-mono">
                  Jam Efektif 1 FTE = {wlaPersonConfig.base_fte_hours} &times; (1
                  - {(wlaPersonConfig.allowance_pct / 100).toFixed(2)}) ={' '}
                  <strong>{effectiveFteHours.toFixed(2)} jam</strong>
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-3 border border-white/15">
                <div className="text-[11px] text-blue-200">
                  FTE Kontribusi &amp; FTE Beban
                </div>
                <div className="text-xs font-mono font-bold mt-1">
                  FTE Kontribusi = Jam Hadir / {wlaPersonConfig.base_fte_hours}
                </div>
                <div className="text-xs font-mono font-bold mt-1 text-emerald-300">
                  FTE Beban = Beban Kerja / {effectiveFteHours.toFixed(2)}
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-3 border border-white/15">
                <div className="text-[11px] text-blue-200">
                  Utilisasi &amp; Gap FTE
                </div>
                <div className="text-xs font-mono font-bold mt-1">
                  Utilisasi = Beban / (Jam Hadir &times;{' '}
                  {(1 - wlaPersonConfig.allowance_pct / 100).toFixed(2)})
                </div>
                <div className="text-xs font-mono font-bold mt-1 text-amber-200">
                  Gap FTE = FTE Kontribusi - FTE Beban
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-3 border border-white/15">
                <div className="text-[11px] text-blue-200">
                  Ambang Status Utilisasi Berwarna
                </div>
                <div className="flex flex-col gap-1 mt-1 text-[11px] font-bold">
                  <span className="text-amber-300">
                    &lt; {wlaPersonConfig.under_threshold_pct}% : Kapasitas
                    Menganggur
                  </span>
                  <span className="text-emerald-300">
                    {wlaPersonConfig.under_threshold_pct}% –{' '}
                    {wlaPersonConfig.overload_threshold_pct}% : Optimal
                  </span>
                  <span className="text-rose-300">
                    &gt; {wlaPersonConfig.overload_threshold_pct}% : Overload
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar (Periode, Sumber SPD/GMN/PUT/TKB, Fungsi, Status, Cari Nama/Kode) */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1">
              Periode Bulan
            </label>
            <select
              value={wlaPersonPeriod}
              onChange={(e) => setWlaPersonPeriod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50/70"
            >
              <option value="2026-10">Oktober 2026 (2026-10)</option>
              <option value="2026-09">September 2026 (2026-09)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1">
              Sumber Pekerja (SBU)
            </label>
            <select
              value={wlaPersonSupplier}
              onChange={(e) => setWlaPersonSupplier(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50/70"
            >
              <option value="ALL">Semua Sumber (SPD / GMN / PUT / TKB)</option>
              <option value="SPD">SPD — PT Sekar Putra Daerah</option>
              <option value="GMN">GMN — PT Gentong Mas Nusantara</option>
              <option value="PUT">PUT — Pekerja Upah Tetap</option>
              <option value="TKB">TKB — Tenaga Kerja Borongan</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1">
              Fungsi Pekerjaan
            </label>
            <select
              value={wlaPersonCategory}
              onChange={(e) => setWlaPersonCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50/70"
            >
              <option value="ALL">Semua Fungsi (6 Fungsi)</option>
              <option value="CLEANING">CLEANING (Kebersihan)</option>
              <option value="MAINTENANCE">MAINTENANCE (Pemeliharaan)</option>
              <option value="PROJECT">PROJECT (Proyek Sipil/Paving)</option>
              <option value="OFFICE_ENV">
                OFFICE_ENV (Lingkungan Kantor)
              </option>
              <option value="POS">POS (Pos Keamanan/Gerbang)</option>
              <option value="KANTIN">KANTIN (Layanan Kantin/GOR)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1">
              Filter Status WLA
            </label>
            <select
              value={wlaPersonStatus}
              onChange={(e) => setWlaPersonStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50/70"
            >
              <option value="ALL">Semua Status</option>
              <option value="KAPASITAS_MENGANGGUR">
                Kapasitas Menganggur (&lt;{wlaPersonConfig.under_threshold_pct}
                %)
              </option>
              <option value="OPTIMAL">
                Optimal ({wlaPersonConfig.under_threshold_pct}%-
                {wlaPersonConfig.overload_threshold_pct}%)
              </option>
              <option value="OVERLOAD">
                Overload (&gt;{wlaPersonConfig.overload_threshold_pct}%)
              </option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 uppercase mb-1">
              Cari Nama / Kode Pekerja
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={wlaPersonSearch}
                onChange={(e) => setWlaPersonSearch(e.target.value)}
                placeholder="Ketik nama / HL-001 / site..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-slate-50/70"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Kartu Ringkasan (Total FTE Terpakai, Jumlah HL, Kebutuhan HL per Fungsi) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Kartu 1: Total FTE Terpakai */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                TOTAL FTE TERPAKAI (BEBAN KERJA)
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-[11px] font-extrabold">
                Periode {wlaPersonPeriod}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 font-mono">
                {wlaPerorangSummary.totalFteWorkload.toFixed(2)}
              </span>
              <span className="text-sm font-bold text-slate-500">
                FTE Beban
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500">FTE Kontribusi (Hadir):</span>
                <div className="font-mono font-extrabold text-slate-800">
                  {wlaPerorangSummary.totalFteContribution.toFixed(2)} FTE (
                  {wlaPerorangSummary.totalHoursPresent.toLocaleString('id-ID')}{' '}
                  jam)
                </div>
              </div>
              <div>
                <span className="text-slate-500">Total Gap FTE:</span>
                <div
                  className={`font-mono font-extrabold ${
                    wlaPerorangSummary.totalFteGap >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {wlaPerorangSummary.totalFteGap >= 0 ? '+' : ''}
                  {wlaPerorangSummary.totalFteGap.toFixed(2)} FTE
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Total Beban Jam Kerja:</span>
            <span className="font-mono font-bold text-slate-800">
              {wlaPerorangSummary.totalWorkloadHours.toLocaleString('id-ID')}{' '}
              jam/bln
            </span>
          </div>
        </div>

        {/* Kartu 2: Jumlah HL & Distribusi Status Utilisasi */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                JUMLAH PEKERJA HL &amp; STATUS UTILISASI
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-extrabold">
                Rata-rata {wlaPerorangSummary.avgUtilization}%
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900 font-mono">
                {wlaPerorangSummary.totalHl}
              </span>
              <span className="text-sm font-bold text-slate-500">
                Pekerja HL Aktif
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <button
                type="button"
                onClick={() =>
                  setWlaPersonStatus((prev) =>
                    prev === 'KAPASITAS_MENGANGGUR'
                      ? 'ALL'
                      : 'KAPASITAS_MENGANGGUR'
                  )
                }
                className={`p-2 rounded-2xl border transition-all cursor-pointer ${
                  wlaPersonStatus === 'KAPASITAS_MENGANGGUR'
                    ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-300'
                    : 'bg-amber-50/80 border-amber-200 hover:bg-amber-100/70'
                }`}
              >
                <div className="text-lg font-extrabold text-amber-800 font-mono">
                  {wlaPerorangSummary.idleCount}
                </div>
                <div className="text-[10px] font-bold text-amber-700">
                  Kapasitas Menganggur
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  setWlaPersonStatus((prev) =>
                    prev === 'OPTIMAL' ? 'ALL' : 'OPTIMAL'
                  )
                }
                className={`p-2 rounded-2xl border transition-all cursor-pointer ${
                  wlaPersonStatus === 'OPTIMAL'
                    ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-300'
                    : 'bg-emerald-50/80 border-emerald-200 hover:bg-emerald-100/70'
                }`}
              >
                <div className="text-lg font-extrabold text-emerald-800 font-mono">
                  {wlaPerorangSummary.optimalCount}
                </div>
                <div className="text-[10px] font-bold text-emerald-700">
                  Optimal ({wlaPersonConfig.under_threshold_pct}–
                  {wlaPersonConfig.overload_threshold_pct}%)
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  setWlaPersonStatus((prev) =>
                    prev === 'OVERLOAD' ? 'ALL' : 'OVERLOAD'
                  )
                }
                className={`p-2 rounded-2xl border transition-all cursor-pointer ${
                  wlaPersonStatus === 'OVERLOAD'
                    ? 'bg-rose-100 border-rose-400 ring-2 ring-rose-300'
                    : 'bg-rose-50/80 border-rose-200 hover:bg-rose-100/70'
                }`}
              >
                <div className="text-lg font-extrabold text-rose-800 font-mono">
                  {wlaPerorangSummary.overloadCount}
                </div>
                <div className="text-[10px] font-bold text-rose-700">
                  Overload (&gt;{wlaPersonConfig.overload_threshold_pct}%)
                </div>
              </button>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            Pekerja berstatus{' '}
            <span className="font-bold text-amber-700">
              Kapasitas Menganggur
            </span>{' '}
            direkomendasikan untuk penugasan Perbantuan HL lintas divisi.
          </div>
        </div>

        {/* Kartu 3: Kebutuhan HL per Fungsi */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              KEBUTUHAN HL PER FUNGSI
            </span>
            <span className="text-[11px] font-bold text-[#1D4ED8]">
              Aktual vs Kebutuhan FTE
            </span>
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 scrollbar-thin">
            {wlaPerorangByCategory.map((item) => (
              <div
                key={item.job_category}
                className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
              >
                <div>
                  <span className="font-extrabold text-slate-800">
                    {item.job_category}
                  </span>
                  <span className="ml-2 text-[11px] text-slate-500">
                    (Utilisasi {item.avg_util}%)
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-slate-600 text-[11px]">
                    HL: <strong>{item.current_hl}</strong>
                  </span>
                  <span className="text-[#1D4ED8] font-extrabold text-[11px]">
                    Butuh: {item.fte_workload.toFixed(2)} FTE (
                    {item.needed_hl_rounded} org)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Akses RBAC: VIEWER & Manajerial hanya melihat Ringkasan; ADMIN, STAFF, dan WORKER melihat Tabel Perorang */}
      {activeRole === 'ICREW_VIEWER' ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-purple-50/70 border border-purple-200 text-purple-900">
            <Shield className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-extrabold">
                Tampilan Ringkasan Manajerial / Viewer (Sesuai Matriks Akses MY
                IPG)
              </div>
              <p className="text-xs text-purple-800 mt-1">
                Role <strong>ICREW_VIEWER</strong> dan manajerial menampilkan
                kartu ringkasan eksekutif serta rekapitulasi kebutuhan HL per
                fungsi di atas. Rincian tabel perorang dan penugasan individu
                dikelola oleh <strong>ICREW_ADMIN</strong> dan{' '}
                <strong>ICREW_STAFF</strong>.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                Tabel WLA Perorang ({filteredWlaPerorangRows.length} Pekerja HL)
              </h3>
              <p className="text-xs text-slate-500">
                Data dihitung langsung dari <strong>Absensi/Presensi</strong> (
                <code>task_assignment</code>),{' '}
                <strong>Penugasan Rutin &amp; Ad-Hoc</strong>, serta{' '}
                <span className="font-mono font-bold">
                  (Cycle Time &times; Frekuensi/Bulan)
                </span>
                . Klik pada baris pekerja untuk membuka detail tugas &amp; tren
                utilisasi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Kapasitas Menganggur (&lt;{wlaPersonConfig.under_threshold_pct}
                %): {wlaPerorangSummary.idleCount}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Optimal ({wlaPersonConfig.under_threshold_pct}–
                {wlaPersonConfig.overload_threshold_pct}%):{' '}
                {wlaPerorangSummary.optimalCount}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Overload (&gt;{wlaPersonConfig.overload_threshold_pct}%):{' '}
                {wlaPerorangSummary.overloadCount}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px] font-extrabold uppercase">
                  <th className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('manpower_code')}
                      className="inline-flex items-center gap-1 hover:text-[#1D4ED8] cursor-pointer"
                    >
                      <span>Pekerja HL</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">Sumber &amp; Site</th>
                  <th className="py-3 px-3">Fungsi</th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('hours_present')}
                      className="inline-flex items-center justify-end gap-1 hover:text-[#1D4ED8] cursor-pointer ml-auto"
                    >
                      <span>Jam Hadir</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('workload_hours')}
                      className="inline-flex items-center justify-end gap-1 hover:text-[#1D4ED8] cursor-pointer ml-auto"
                    >
                      <span>Beban Kerja</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('fte_contribution')}
                      className="inline-flex items-center justify-end gap-1 hover:text-[#1D4ED8] cursor-pointer ml-auto"
                    >
                      <span>FTE Kontribusi</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('fte_workload')}
                      className="inline-flex items-center justify-end gap-1 hover:text-[#1D4ED8] cursor-pointer ml-auto"
                    >
                      <span>FTE Beban</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('utilization_pct')}
                      className="inline-flex items-center justify-end gap-1 hover:text-[#1D4ED8] cursor-pointer ml-auto"
                    >
                      <span>Utilisasi</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleSort('fte_gap')}
                      className="inline-flex items-center justify-end gap-1 hover:text-[#1D4ED8] cursor-pointer ml-auto"
                    >
                      <span>Gap FTE</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-xs">
                {filteredWlaPerorangRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="py-8 text-center text-slate-400 font-semibold"
                    >
                      Tidak ada data pekerja HL yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredWlaPerorangRows.map((row) => {
                    const isIdle = row.status === 'KAPASITAS_MENGANGGUR';
                    const isOverload = row.status === 'OVERLOAD';
                    return (
                      <tr
                        key={row.manpower_code}
                        onClick={() => setSelectedWlaPersonRow(row)}
                        className="hover:bg-blue-50/40 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-3">
                          <div className="font-extrabold text-slate-900">
                            {row.full_name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {row.manpower_code} · Shift {row.shift_code}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-mono font-bold text-[11px]">
                            {row.supplier_code}
                          </span>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {row.site_code} ({row.site_name})
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-[#1D4ED8] font-bold text-[11px]">
                            {row.job_category}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-800">
                          <div>{row.hours_present.toFixed(1)} jam</div>
                          <div className="text-[10px] font-normal text-slate-400">
                            {row.present_days} hr hadir
                            {row.absent_days > 0
                              ? ` · ${row.absent_days} absen`
                              : ''}
                            {row.late_days > 0
                              ? ` · ${row.late_days} telat`
                              : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          <div>{row.workload_hours.toFixed(1)} jam</div>
                          <div className="text-[10px] font-normal text-slate-400">
                            {row.workload_minutes.toLocaleString('id-ID')} mnt (
                            {row.task_items.length} jenis tugas)
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-700">
                          <div>{row.fte_contribution.toFixed(2)}</div>
                          <div className="text-[10px] font-normal text-slate-400">
                            /{row.base_fte_hours}j
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-[#1D4ED8]">
                          <div>{row.fte_workload.toFixed(2)}</div>
                          <div className="text-[10px] font-normal text-slate-400">
                            /{row.effective_fte_hours}j
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold">
                          <div
                            className={
                              isIdle
                                ? 'text-amber-700'
                                : isOverload
                                ? 'text-rose-700'
                                : 'text-emerald-700'
                            }
                          >
                            {row.utilization_pct.toFixed(1)}%
                          </div>
                          <div className="w-16 h-1.5 rounded-full bg-slate-100 ml-auto mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isIdle
                                  ? 'bg-amber-500'
                                  : isOverload
                                  ? 'bg-rose-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{
                                width: `${Math.min(100, row.utilization_pct)}%`,
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold">
                          <span
                            className={
                              row.fte_gap >= 0
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }
                          >
                            {row.fte_gap >= 0 ? '+' : ''}
                            {row.fte_gap.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                              isIdle
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : isOverload
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            }`}
                          >
                            {row.status_label}
                          </span>
                        </td>
                        <td
                          className="py-3 px-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            {isIdle && (
                              <button
                                type="button"
                                onClick={() => onProposeHelpFromWlaPerson(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 text-white text-[11px] font-extrabold hover:bg-amber-600 transition-colors cursor-pointer shadow-2xs"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                Usulkan Perbantuan
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedWlaPersonRow(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Detail
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredWlaPerorangRows.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-50/90 border-t-2 border-slate-200 text-xs font-extrabold text-slate-900">
                    <td colSpan={3} className="py-3 px-3">
                      TOTAL / RATA-RATA ({wlaPerorangSummary.totalHl} Pekerja HL)
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {wlaPerorangSummary.totalHoursPresent.toFixed(1)} jam
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {wlaPerorangSummary.totalWorkloadHours.toFixed(1)} jam
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {wlaPerorangSummary.totalFteContribution.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#1D4ED8]">
                      {wlaPerorangSummary.totalFteWorkload.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {wlaPerorangSummary.avgUtilization.toFixed(1)}%
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono ${
                        wlaPerorangSummary.totalFteGap >= 0
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {wlaPerorangSummary.totalFteGap >= 0 ? '+' : ''}
                      {wlaPerorangSummary.totalFteGap.toFixed(2)}
                    </td>
                    <td colSpan={2} className="py-3 px-3 text-center text-[11px]">
                      {wlaPerorangSummary.idleCount} Menganggur ·{' '}
                      {wlaPerorangSummary.optimalCount} Optimal ·{' '}
                      {wlaPerorangSummary.overloadCount} Overload
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Modal Detail Tugas (Cycle Time x Frekuensi/Bulan), Absensi & Tren Utilisasi Pekerja */}
      {selectedWlaPersonRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] text-xs font-extrabold font-mono">
                    {selectedWlaPersonRow.manpower_code}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                    {selectedWlaPersonRow.supplier_code} ·{' '}
                    {selectedWlaPersonRow.site_code} (
                    {selectedWlaPersonRow.site_name})
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                      selectedWlaPersonRow.status === 'KAPASITAS_MENGANGGUR'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : selectedWlaPersonRow.status === 'OVERLOAD'
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    }`}
                  >
                    {selectedWlaPersonRow.status_label} (
                    {selectedWlaPersonRow.utilization_pct}%)
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                  {selectedWlaPersonRow.full_name} — Fungsi{' '}
                  {selectedWlaPersonRow.job_category}
                </h3>
                <p className="text-xs text-slate-500">
                  Rincian Beban Kerja Individu (Cycle Time &times;
                  Frekuensi/Bulan), Presensi &amp; Tren Utilisasi Periode{' '}
                  {selectedWlaPersonRow.period_month}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWlaPersonRow(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Ringkasan Angka Rumus Individu */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>Jam Hadir</span>
                </div>
                <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5">
                  {selectedWlaPersonRow.hours_present} jam
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedWlaPersonRow.present_days} hr hadir · Efektif:{' '}
                  {selectedWlaPersonRow.effective_present_hours}j
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <CheckSquare className="w-3 h-3 text-[#1D4ED8]" />
                  <span>Beban Kerja</span>
                </div>
                <div className="text-base font-extrabold font-mono text-[#1D4ED8] mt-0.5">
                  {selectedWlaPersonRow.workload_hours} jam
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedWlaPersonRow.workload_minutes.toLocaleString(
                    'id-ID'
                  )}{' '}
                  menit/bln
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">FTE Kontribusi</div>
                <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5">
                  {selectedWlaPersonRow.fte_contribution.toFixed(2)} FTE
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedWlaPersonRow.hours_present} /{' '}
                  {selectedWlaPersonRow.base_fte_hours}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">FTE Beban</div>
                <div className="text-base font-extrabold font-mono text-[#1D4ED8] mt-0.5">
                  {selectedWlaPersonRow.fte_workload.toFixed(2)} FTE
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedWlaPersonRow.workload_hours} /{' '}
                  {selectedWlaPersonRow.effective_fte_hours}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <BarChart3 className="w-3 h-3 text-emerald-600" />
                  <span>Utilisasi</span>
                </div>
                <div
                  className={`text-base font-extrabold font-mono mt-0.5 ${
                    selectedWlaPersonRow.status === 'KAPASITAS_MENGANGGUR'
                      ? 'text-amber-700'
                      : selectedWlaPersonRow.status === 'OVERLOAD'
                      ? 'text-rose-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {selectedWlaPersonRow.utilization_pct.toFixed(1)}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedWlaPersonRow.status_label}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Gap FTE</div>
                <div
                  className={`text-base font-extrabold font-mono mt-0.5 ${
                    selectedWlaPersonRow.fte_gap >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {selectedWlaPersonRow.fte_gap >= 0 ? '+' : ''}
                  {selectedWlaPersonRow.fte_gap.toFixed(2)} FTE
                </div>
                <div className="text-[10px] text-slate-500">
                  FTE Kontribusi - FTE Beban
                </div>
              </div>
            </div>

            {/* Tabel Rincian Tugas (Cycle Time x Frekuensi per Bulan) */}
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 mb-2">
                Rincian Tugas Penyusun Beban Kerja (Cycle Time &times; Frekuensi
                per Bulan)
              </h4>
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px] font-extrabold uppercase">
                      <th className="py-2.5 px-3">Kode</th>
                      <th className="py-2.5 px-3">Nama Tugas / Jobdesk</th>
                      <th className="py-2.5 px-3">Sumber / Frekuensi</th>
                      <th className="py-2.5 px-3 text-right">
                        Cycle Time (Menit)
                      </th>
                      <th className="py-2.5 px-3 text-right">Frek / Bulan</th>
                      <th className="py-2.5 px-3 text-right">
                        Beban (Menit/Bln)
                      </th>
                      <th className="py-2.5 px-3 text-right">
                        Beban (Jam/Bln)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {selectedWlaPersonRow.task_items.map((item, idx) => (
                      <tr key={`${item.code}-${idx}`}>
                        <td className="py-2 px-3 font-mono font-bold text-[#1D4ED8]">
                          {item.code}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {item.title}
                        </td>
                        <td className="py-2 px-3 text-slate-500">
                          {item.freq_label}
                        </td>
                        <td className="py-2 px-3 text-right font-mono">
                          {item.cycle_time_minutes} mnt
                        </td>
                        <td className="py-2 px-3 text-right font-mono">
                          {item.freq_per_month}x
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          {item.monthly_minutes.toLocaleString('id-ID')} mnt
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-extrabold text-slate-900">
                          {item.monthly_hours.toFixed(2)} jam
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tren Utilisasi Pekerja */}
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 mb-2">
                Tren Utilisasi Pekerja (Perbandingan Historis &amp; Mingguan)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {selectedWlaPersonRow.trend_points.map((tp) => (
                  <div
                    key={tp.period_label}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between"
                  >
                    <div className="text-[11px] font-bold text-slate-600">
                      {tp.period_label}
                    </div>
                    <div className="mt-2">
                      <div className="text-lg font-extrabold font-mono text-[#1D4ED8]">
                        {tp.utilization_pct}%
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 mt-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            tp.utilization_pct <
                            wlaPersonConfig.under_threshold_pct
                              ? 'bg-amber-500'
                              : tp.utilization_pct >
                                wlaPersonConfig.overload_threshold_pct
                              ? 'bg-rose-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{
                            width: `${Math.min(100, tp.utilization_pct)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1 font-mono">
                        Beban {tp.workload_hours}j / Hadir {tp.hours_present}j
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <div className="text-xs text-slate-500">
                Total tugas terealisasi (PART 3):{' '}
                <strong>
                  {selectedWlaPersonRow.completed_tasks_count} tugas
                </strong>{' '}
                · Penugasan Perbantuan HL:{' '}
                <strong>
                  {selectedWlaPersonRow.help_assignments_count} kali
                </strong>
              </div>
              <div className="flex items-center gap-2">
                {selectedWlaPersonRow.status === 'KAPASITAS_MENGANGGUR' && (
                  <button
                    type="button"
                    onClick={() => {
                      const rowToPropose = selectedWlaPersonRow;
                      setSelectedWlaPersonRow(null);
                      onProposeHelpFromWlaPerson(rowToPropose);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-extrabold hover:bg-amber-600 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    Usulkan Perbantuan HL Sekarang
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedWlaPersonRow(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-300 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pengaturan Parameter Rumus WLA Perorang (Hanya ICREW_ADMIN) */}
      {isWlaPersonConfigModalOpen && activeRole === 'ICREW_ADMIN' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveConfigSubmit}
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-[#1D4ED8]">
                  PENGATURAN RUMUS WLA PERORANG (KHUSUS ICREW_ADMIN)
                </span>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Parameter FTE &amp; Allowance
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWlaPersonConfigModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Basis 1 FTE (Jam/Bulan)
                </label>
                <input
                  type="number"
                  step="1"
                  value={wlaPersonConfigDraft.base_fte_hours}
                  onChange={(e) =>
                    setWlaPersonConfigDraft((prev) => ({
                      ...prev,
                      base_fte_hours: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Allowance (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={wlaPersonConfigDraft.allowance_pct}
                  onChange={(e) =>
                    setWlaPersonConfigDraft((prev) => ({
                      ...prev,
                      allowance_pct: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Batas Kapasitas Menganggur (&lt; %)
                </label>
                <input
                  type="number"
                  step="1"
                  value={wlaPersonConfigDraft.under_threshold_pct}
                  onChange={(e) =>
                    setWlaPersonConfigDraft((prev) => ({
                      ...prev,
                      under_threshold_pct: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Batas Overload (&gt; %)
                </label>
                <input
                  type="number"
                  step="1"
                  value={wlaPersonConfigDraft.overload_threshold_pct}
                  onChange={(e) =>
                    setWlaPersonConfigDraft((prev) => ({
                      ...prev,
                      overload_threshold_pct: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold"
                />
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 font-mono">
              Jam Efektif 1 FTE = {wlaPersonConfigDraft.base_fte_hours} &times;
              (1 - {(wlaPersonConfigDraft.allowance_pct / 100).toFixed(2)}) ={' '}
              <strong>
                {(
                  wlaPersonConfigDraft.base_fte_hours *
                  (1 - wlaPersonConfigDraft.allowance_pct / 100)
                ).toFixed(2)}{' '}
                jam/bulan
              </strong>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alasan Perubahan Parameter (Audit Log)
              </label>
              <input
                type="text"
                value={wlaPersonConfigDraft.reason}
                onChange={(e) =>
                  setWlaPersonConfigDraft((prev) => ({
                    ...prev,
                    reason: e.target.value,
                  }))
                }
                placeholder="Contoh: Penyesuaian standar jam efektif tahunan..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsWlaPersonConfigModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-extrabold hover:bg-blue-800 cursor-pointer"
              >
                Simpan Parameter Rumus
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
