import React, { useState, useMemo } from 'react';
import {
  COMPANY_CONFIG,
  PLANT_UNITS,
  PlantUnit,
  formatRupiah,
  ddmmyyyyToISO,
  isoToDDMMYYYY,
} from './pettyCashConfig';
import {
  PettyCashState,
  PettyCashUser,
  calculateUnitDailyLedger,
  getCurrentWaitingOfficialForTransaction,
} from './pettyCashData';
import {
  Printer,
  Search,
  Calendar,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
  Building2,
  Filter,
} from 'lucide-react';

interface PettyCashReportsProps {
  state: PettyCashState;
  currentUser: PettyCashUser;
  selectedUnit: PlantUnit;
  onSelectUnit: (unit: PlantUnit) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  canSwitchUnit: boolean;
  onCloseDailyBook?: (unit: PlantUnit, date: string) => void;
}

export const IndoprimaLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  return (
    <div
      className={`${dim} rounded-lg flex items-center justify-center shrink-0 border border-blue-400/30 shadow-sm`}
      style={{
        background: `linear-gradient(135deg, ${COMPANY_CONFIG.colors.primary} 0%, ${COMPANY_CONFIG.colors.secondary} 100%)`,
      }}
      title={COMPANY_CONFIG.name}
    >
      <svg
        viewBox="0 0 40 40"
        className="w-3/4 h-3/4 text-white"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M20 4L34 12V28L20 36L6 28V12L20 4Z"
          stroke="currentColor"
          strokeWidth="2.5"
          fill="rgba(255,255,255,0.12)"
        />
        <path
          d="M13 24V16H16.5V24H13ZM18.5 24V16H24C25.6569 16 27 17.3431 27 19C27 20.6569 25.6569 22 24 22H21.5V24H18.5ZM21.5 19.5H23.5C24.0523 19.5 24.5 19.0523 24.5 18.5C24.5 17.9477 24.0523 17.5 23.5 17.5H21.5V19.5Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
};

export const PettyCashReports: React.FC<PettyCashReportsProps> = ({
  state,
  currentUser,
  selectedUnit,
  onSelectUnit,
  selectedDate,
  onChangeDate,
  canSwitchUnit,
  onCloseDailyBook,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'tabel1' | 'tabel2' | 'cetak'>('tabel1');
  const [searchQuery, setSearchQuery] = useState('');
  const [tabel2PlantFilter, setTabel2PlantFilter] = useState<PlantUnit | 'SEMUA'>(
    canSwitchUnit ? 'SEMUA' : selectedUnit
  );
  const [tabel2DateFilter, setTabel2DateFilter] = useState<string>('');

  // Hitung Buku Kas Harian (Tabel 1) untuk Unit & Tanggal terpilih
  const ledger = useMemo(
    () => calculateUnitDailyLedger(state, selectedUnit, selectedDate),
    [state, selectedUnit, selectedDate]
  );

  // Filter baris Tabel 1 dengan pencarian
  const filteredLedgerRows = useMemo(() => {
    if (!searchQuery.trim()) return ledger.rows;
    const q = searchQuery.toLowerCase();
    return ledger.rows.filter(
      (r) =>
        r.keterangan.toLowerCase().includes(q) ||
        r.ref.toLowerCase().includes(q) ||
        r.penandaTahap.toLowerCase().includes(q)
    );
  }, [ledger.rows, searchQuery]);

  // Baris Tabel 2 (Detail Persetujuan — 1 baris per KK/KB)
  const tabel2Rows = useMemo(() => {
    const effectivePlantFilter = canSwitchUnit ? tabel2PlantFilter : selectedUnit;
    return state.transactions
      .filter((t) => {
        if (t.jenis !== 'KK' && t.jenis !== 'KB') return false;
        if (effectivePlantFilter !== 'SEMUA' && t.unit !== effectivePlantFilter) {
          return false;
        }
        if (tabel2DateFilter && t.tanggal_transaksi !== tabel2DateFilter) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchNo = t.no_bukti.toLowerCase().includes(q);
          const matchKet = t.keterangan.toLowerCase().includes(q);
          const matchUnit = t.unit.toLowerCase().includes(q);
          const matchStatus = t.status.toLowerCase().includes(q);
          if (!matchNo && !matchKet && !matchUnit && !matchStatus) return false;
        }
        return true;
      })
      .map((t, index) => {
        const trxApprovals = state.approvals.filter((a) => a.transaksi_id === t.id);
        const getStepInfo = (
          jabatan: 'Admin GA' | 'AM' | 'M' | 'GM' | 'Kasi Keu' | 'Dir. Finance'
        ) => {
          const rec = trxApprovals.find((a) => a.jabatan === jabatan);
          return {
            keputusan: rec?.keputusan || 'Menunggu',
            tanggal: rec?.tanggal_persetujuan || '',
            catatan: rec?.catatan || '',
          };
        };

        const waitingRole = getCurrentWaitingOfficialForTransaction(
          t,
          state.approvals,
          state.tierConfig
        );

        const tanggalDibuatDateOnly = t.waktu_dibuat.split(' ')[0] || t.tanggal_transaksi;

        return {
          no: index + 1,
          trx: t,
          tanggalDibuat: tanggalDibuatDateOnly,
          admin: getStepInfo('Admin GA'),
          am: getStepInfo('AM'),
          m: getStepInfo('M'),
          gm: getStepInfo('GM'),
          kasiKeu: getStepInfo('Kasi Keu'),
          dirFinance: getStepInfo('Dir. Finance'),
          waitingRole,
        };
      });
  }, [
    state.transactions,
    state.approvals,
    state.tierConfig,
    canSwitchUnit,
    tabel2PlantFilter,
    selectedUnit,
    tabel2DateFilter,
    searchQuery,
  ]);

  const handlePrintA4 = () => {
    window.print();
  };

  // Render sel tanggal di Tabel 2 (kosong jika belum; sel kosong pertama = yang ditunggu)
  const renderApprovalDateCell = (
    step: { keputusan: string; tanggal: string; catatan?: string },
    roleName: string,
    waitingRole: string | null,
    trxStatus: string
  ) => {
    if (step.keputusan === 'Setuju' && step.tanggal) {
      return (
        <div className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 tabular-nums">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>{step.tanggal}</span>
        </div>
      );
    }
    if (step.keputusan === 'Tolak') {
      return (
        <div
          className="inline-flex flex-col items-center font-mono text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200 tabular-nums"
          title={step.catatan || 'Ditolak'}
        >
          <span className="flex items-center gap-1">
            <XCircle className="w-3 h-3 shrink-0" />
            {step.tanggal || 'Ditolak'}
          </span>
          <span className="text-[10px] font-sans text-red-600 max-w-[110px] truncate">
            Ditolak
          </span>
        </div>
      );
    }

    // Jika sel kosong pertama adalah yang sedang ditunggu saat ini
    const isFirstEmptyWaiting =
      waitingRole === roleName && trxStatus !== 'Ditolak';

    if (isFirstEmptyWaiting) {
      return (
        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50/90 border border-dashed border-amber-400 px-2 py-0.5 rounded">
          <Clock className="w-3 h-3 shrink-0 text-amber-600" />
          <span>Ditunggu</span>
        </div>
      );
    }

    return <span className="text-slate-300 font-mono text-xs">—</span>;
  };

  return (
    <div className="space-y-5">
      {/* Navigasi Sub-Tab Laporan & Kontrol Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab('tabel1')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'tabel1'
                  ? 'bg-[#0F2942] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Tabel 1: Laporan Kas Harian</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('tabel2')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'tabel2'
                  ? 'bg-[#0F2942] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Tabel 2: Detail Persetujuan (KK/KB)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('cetak')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
                activeSubTab === 'cetak'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>Pratinjau & Cetak A4 (Kolom TTD ①②③)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Pemilih Unit Plant (jika HQ atau Admin Sistem) */}
            {canSwitchUnit ? (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[11px] font-semibold text-slate-500">
                  Buku Kas:
                </span>
                <select
                  value={selectedUnit}
                  onChange={(e) => {
                    const u = e.target.value as PlantUnit;
                    onSelectUnit(u);
                    if (tabel2PlantFilter !== 'SEMUA') {
                      setTabel2PlantFilter(u);
                    }
                  }}
                  className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  {PLANT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-700" />
                <span className="text-xs font-bold text-blue-900">
                  {selectedUnit}
                </span>
              </div>
            )}

            {/* Filter Tanggal Buku Kas (Tabel 1 & Cetak) */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold text-slate-500">
                Tanggal:
              </span>
              <input
                type="date"
                value={ddmmyyyyToISO(selectedDate)}
                onChange={(e) => {
                  if (e.target.value) {
                    onChangeDate(isoToDDMMYYYY(e.target.value));
                  }
                }}
                className="text-xs font-mono font-semibold text-slate-800 bg-transparent focus:outline-none"
              />
              <span className="text-[11px] font-mono text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                {selectedDate}
              </span>
            </div>

            {/* Pencarian */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari keterangan / No. bukti..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 w-52"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          TABEL 1: LAPORAN KAS HARIAN
         ==================================================================== */}
      {activeSubTab === 'tabel1' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-tight">
                  Tabel 1 — Laporan Kas Harian ({selectedUnit})
                </h2>
                {ledger.isClosed ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-white">
                    <Lock className="w-3 h-3" />
                    Pembukuan Ditutup
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Buku Kas Terbuka
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Tanggal Buku Kas: <strong className="font-mono">{selectedDate}</strong> •
                KK &amp; KB hanya memotong saldo setelah berstatus{' '}
                <strong className="text-slate-700">Dana Dikeluarkan</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {currentUser.peran === 'Admin GA' &&
                currentUser.unit === selectedUnit &&
                !ledger.isClosed &&
                onCloseDailyBook && (
                  <button
                    type="button"
                    onClick={() => onCloseDailyBook(selectedUnit, selectedDate)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Tutup Pembukuan ({selectedDate})</span>
                  </button>
                )}
              <button
                type="button"
                onClick={() => setActiveSubTab('cetak')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak A4</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0F2942] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-4 w-12 text-center border-r border-slate-700">
                    No
                  </th>
                  <th className="py-3 px-4 border-r border-slate-700">
                    Transaksi / Keterangan
                  </th>
                  <th className="py-3 px-4 w-28 text-center border-r border-slate-700">
                    REF
                  </th>
                  <th className="py-3 px-4 w-40 text-right border-r border-slate-700">
                    Debit
                  </th>
                  <th className="py-3 px-4 w-40 text-right border-r border-slate-700">
                    Kredit
                  </th>
                  <th className="py-3 px-4 w-44 text-right border-r border-slate-700">
                    Saldo
                  </th>
                  <th className="py-3 px-4 w-44 text-center">
                    Keterangan (Jenjang ①②③)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {/* Baris 1: Saldo Awal Harian */}
                <tr className="bg-blue-50/60 font-semibold text-slate-900">
                  <td className="py-2.5 px-4 text-center font-mono text-slate-500">
                    —
                  </td>
                  <td className="py-2.5 px-4">
                    Saldo Awal Harian ({selectedDate})
                  </td>
                  <td className="py-2.5 px-4 text-center font-mono text-slate-500">
                    SALDO-AWAL
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-400">
                    —
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-400">
                    —
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                    {formatRupiah(ledger.saldoAwal)}
                  </td>
                  <td className="py-2.5 px-4 text-center text-[11px] text-slate-600">
                    Saldo Akhir Kemarin
                  </td>
                </tr>

                {/* Baris Transaksi Harian */}
                {filteredLedgerRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-slate-500 text-xs"
                    >
                      Tidak ada mutasi transaksi kas masuk atau dana dikeluarkan pada
                      tanggal <span className="font-mono font-semibold">{selectedDate}</span>
                      {searchQuery ? ` dengan kata kunci "${searchQuery}"` : ''}.
                    </td>
                  </tr>
                ) : (
                  filteredLedgerRows.map((row) => (
                    <tr
                      key={row.transaksiId}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-600">
                        {row.no}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {row.keterangan}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {row.ref}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                        {row.debit > 0 ? formatRupiah(row.debit) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-red-700">
                        {row.kredit > 0 ? formatRupiah(row.kredit) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {formatRupiah(row.saldoBerjalan)}
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                          {row.penandaTahap}
                        </span>
                      </td>
                    </tr>
                  ))
                )}

                {/* Baris Total Pergerakan Hari Ini */}
                <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                  <td className="py-2.5 px-4 text-center">—</td>
                  <td className="py-2.5 px-4 uppercase tracking-wide text-[11px]">
                    Total Pergerakan Hari Ini
                  </td>
                  <td className="py-2.5 px-4 text-center font-mono text-slate-500">
                    MUTASI
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {formatRupiah(ledger.totalDebit)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700">
                    {formatRupiah(ledger.totalKredit)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {formatRupiah(ledger.totalDebit - ledger.totalKredit)}
                  </td>
                  <td className="py-2.5 px-4 text-center text-[11px] text-slate-600">
                    Debit − Kredit
                  </td>
                </tr>

                {/* Baris Sisa Saldo Akhir (Positif / Minus) */}
                <tr className="bg-[#0F2942]/5 font-bold text-slate-900 border-t border-slate-300">
                  <td className="py-3 px-4 text-center">—</td>
                  <td className="py-3 px-4 uppercase tracking-wide text-xs">
                    Sisa Saldo Akhir ({selectedDate})
                  </td>
                  <td className="py-3 px-4 text-center font-mono text-slate-600">
                    SALDO-AKHIR
                  </td>
                  <td colSpan={2} className="py-3 px-4 text-right text-slate-500">
                    Saldo Awal + Total Debit − Total Kredit:
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-sm font-extrabold tabular-nums text-slate-900">
                    {formatRupiah(ledger.saldoAkhir)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold border ${
                        ledger.statusSaldo === 'Positif'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-red-100 text-red-800 border-red-300'
                      }`}
                    >
                      {ledger.statusSaldo}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          TABEL 2: DETAIL PERSETUJUAN (KK / KB)
         ==================================================================== */}
      {activeSubTab === 'tabel2' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-tight">
                Tabel 2 — Detail Persetujuan Kas Keluar (KK) &amp; Kasbon (KB)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Satu baris per transaksi KK/KB • Kolom tanggal otomatis terisi dari
                keputusan pejabat; sel kosong pertama bertanda{' '}
                <strong className="text-amber-700">Ditunggu</strong> adalah giliran
                pejabat saat ini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canSwitchUnit && (
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-[11px] font-semibold text-slate-500">
                    Filter Plant:
                  </span>
                  <select
                    value={tabel2PlantFilter}
                    onChange={(e) =>
                      setTabel2PlantFilter(e.target.value as PlantUnit | 'SEMUA')
                    }
                    className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option value="SEMUA">Semua 5 Plant</option>
                    {PLANT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <input
                  type="date"
                  value={tabel2DateFilter ? ddmmyyyyToISO(tabel2DateFilter) : ''}
                  onChange={(e) =>
                    setTabel2DateFilter(
                      e.target.value ? isoToDDMMYYYY(e.target.value) : ''
                    )
                  }
                  className="text-xs font-mono text-slate-700 bg-transparent focus:outline-none"
                />
                {tabel2DateFilter && (
                  <button
                    type="button"
                    onClick={() => setTabel2DateFilter('')}
                    className="text-[11px] text-red-600 hover:underline font-semibold ml-1 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0F2942] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3 px-3 text-center border-r border-slate-700 w-10">
                    No
                  </th>
                  <th className="py-3 px-3 border-r border-slate-700">Plant</th>
                  <th className="py-3 px-3 text-center border-r border-slate-700">
                    Tanggal Dibuat
                  </th>
                  <th className="py-3 px-3 text-center border-r border-slate-700">
                    No. KK / KB
                  </th>
                  <th className="py-3 px-3 border-r border-slate-700">
                    Transaksi
                  </th>
                  <th className="py-3 px-3 text-right border-r border-slate-700">
                    Nominal
                  </th>
                  <th className="py-3 px-2.5 text-center border-r border-slate-700 bg-blue-950/60">
                    Admin ①
                  </th>
                  <th className="py-3 px-2.5 text-center border-r border-slate-700 bg-amber-950/40">
                    AM ②
                  </th>
                  <th className="py-3 px-2.5 text-center border-r border-slate-700 bg-amber-950/40">
                    M ②
                  </th>
                  <th className="py-3 px-2.5 text-center border-r border-slate-700 bg-amber-950/40">
                    GM ②
                  </th>
                  <th className="py-3 px-2.5 text-center border-r border-slate-700 bg-emerald-950/40">
                    Kasi Keu ③
                  </th>
                  <th className="py-3 px-2.5 text-center border-r border-slate-700 bg-emerald-950/40">
                    Dir. Finance ③
                  </th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {tabel2Rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={13}
                      className="py-8 text-center text-slate-500 text-xs"
                    >
                      Tidak ada data transaksi KK/KB yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  tabel2Rows.map((row) => (
                    <tr
                      key={row.trx.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-600">
                        {row.no}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                        {row.trx.unit.replace('Plant ', '')}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-700">
                        {row.tanggalDibuat}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {row.trx.no_bukti}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 max-w-xs">
                        <div className="font-medium">{row.trx.keterangan}</div>
                        {row.trx.jenis === 'KB' && (
                          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                            Peminjam: {row.trx.peminjam} | Uang:{' '}
                            {formatRupiah(row.trx.rincian_uang || 0)} + Bon:{' '}
                            {formatRupiah(row.trx.rincian_bon || 0)}
                          </div>
                        )}
                        {row.trx.status === 'Ditolak' && row.trx.alasan_tolak && (
                          <div className="text-[11px] text-red-600 font-semibold mt-0.5">
                            Alasan Tolak: &ldquo;{row.trx.alasan_tolak}&rdquo;
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatRupiah(row.trx.nominal)}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {renderApprovalDateCell(
                          row.admin,
                          'Admin GA',
                          row.waitingRole,
                          row.trx.status
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {renderApprovalDateCell(
                          row.am,
                          'AM',
                          row.waitingRole,
                          row.trx.status
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {renderApprovalDateCell(
                          row.m,
                          'M',
                          row.waitingRole,
                          row.trx.status
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {renderApprovalDateCell(
                          row.gm,
                          'GM',
                          row.waitingRole,
                          row.trx.status
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {renderApprovalDateCell(
                          row.kasiKeu,
                          'Kasi Keu',
                          row.waitingRole,
                          row.trx.status
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        {renderApprovalDateCell(
                          row.dirFinance,
                          'Dir. Finance',
                          row.waitingRole,
                          row.trx.status
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold border ${
                            row.trx.status === 'Dana Dikeluarkan'
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : row.trx.status === 'Disetujui'
                              ? 'bg-blue-100 text-blue-900 border-blue-300'
                              : row.trx.status === 'Ditolak'
                              ? 'bg-red-100 text-red-900 border-red-300'
                              : row.trx.status === 'Draft'
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-amber-100 text-amber-900 border-amber-300'
                          }`}
                        >
                          {row.trx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====================================================================
          CETAK A4 DENGAN LOGO PERUSAHAAN DAN KOLOM TTD BASAH ①②③
         ==================================================================== */}
      {activeSubTab === 'cetak' && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
            <div>
              <h3 className="text-xs font-bold text-blue-950 uppercase">
                Lembar Cetak A4 Resmi — Laporan Kas Kecil &amp; Detail Persetujuan
              </h3>
              <p className="text-xs text-blue-800 mt-0.5">
                Dokumen ini memuat Tabel 1, Tabel 2, serta Kolom Tanda Tangan Basah
                (Offline) Tahap ① Dibuat, Tahap ② Diperiksa, dan Tahap ③ Disahkan.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintA4}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#0F2942] hover:bg-[#163A5F] text-white flex items-center gap-2 shadow-xs cursor-pointer shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Lembar A4 Sekarang</span>
            </button>
          </div>

          {/* Kertas A4 */}
          <div className="bg-white border border-slate-300 rounded-xl p-8 max-w-5xl mx-auto shadow-sm print:shadow-none print:border-none print:p-0">
            {/* Kop Surat PT Indoprima Gemilang */}
            <div className="border-b-2 border-slate-900 pb-4 mb-5 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <IndoprimaLogo size="lg" />
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900 tracking-tight uppercase">
                    {COMPANY_CONFIG.name}
                  </h1>
                  <p className="text-xs font-semibold text-slate-700">
                    DIVISI GENERAL AFFAIRS (GA) &amp; CORPORATE FINANCE — SISTEM KAS KECIL (PETTY CASH)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {COMPANY_CONFIG.address}
                  </p>
                </div>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="font-bold text-slate-900">
                  UNIT: {selectedUnit.toUpperCase()}
                </div>
                <div className="text-slate-600">
                  TANGGAL BUKU: {selectedDate}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  NO. DOK: LKK/{selectedUnit.replace(/\s+/g, '-').toUpperCase()}/{selectedDate}
                </div>
              </div>
            </div>

            {/* Bagian 1: Tabel 1 di A4 */}
            <div className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                I. Tabel 1 — Laporan Kas Harian ({selectedUnit} — {selectedDate})
              </h2>
              <table className="w-full text-left border-collapse border border-slate-400 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 font-bold">
                    <th className="border border-slate-400 py-1.5 px-2 text-center w-8">
                      No
                    </th>
                    <th className="border border-slate-400 py-1.5 px-2">
                      Transaksi / Keterangan
                    </th>
                    <th className="border border-slate-400 py-1.5 px-2 text-center w-20">
                      REF
                    </th>
                    <th className="border border-slate-400 py-1.5 px-2 text-right w-28">
                      Debit
                    </th>
                    <th className="border border-slate-400 py-1.5 px-2 text-right w-28">
                      Kredit
                    </th>
                    <th className="border border-slate-400 py-1.5 px-2 text-right w-32">
                      Saldo
                    </th>
                    <th className="border border-slate-400 py-1.5 px-2 text-center w-28">
                      Keterangan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-semibold bg-slate-50">
                    <td className="border border-slate-400 py-1.5 px-2 text-center">
                      —
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2">
                      Saldo Awal ({selectedDate})
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-center font-mono">
                      AWAL
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono">
                      —
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono">
                      —
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono font-bold tabular-nums">
                      {formatRupiah(ledger.saldoAwal)}
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-center">
                      Saldo Kemarin
                    </td>
                  </tr>
                  {ledger.rows.map((r) => (
                    <tr key={r.transaksiId}>
                      <td className="border border-slate-400 py-1.5 px-2 text-center font-mono">
                        {r.no}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2">
                        {r.keterangan}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 text-center font-mono font-bold">
                        {r.ref}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
                        {r.debit > 0 ? formatRupiah(r.debit) : '—'}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
                        {r.kredit > 0 ? formatRupiah(r.kredit) : '—'}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 text-right font-mono font-bold tabular-nums">
                        {formatRupiah(r.saldoBerjalan)}
                      </td>
                      <td className="border border-slate-400 py-1.5 px-2 text-center font-semibold">
                        {r.penandaTahap}
                      </td>
                    </tr>
                  ))}
                  <tr className="font-bold bg-slate-100">
                    <td className="border border-slate-400 py-1.5 px-2 text-center">
                      —
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2">
                      Total Pergerakan Hari Ini
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-center font-mono">
                      TOTAL
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(ledger.totalDebit)}
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(ledger.totalKredit)}
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(ledger.totalDebit - ledger.totalKredit)}
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-center">
                      Mutasi Harian
                    </td>
                  </tr>
                  <tr className="font-extrabold bg-slate-200/70">
                    <td className="border border-slate-400 py-1.5 px-2 text-center">
                      —
                    </td>
                    <td
                      colSpan={4}
                      className="border border-slate-400 py-1.5 px-2 uppercase"
                    >
                      Sisa Saldo Akhir ({selectedDate})
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(ledger.saldoAkhir)}
                    </td>
                    <td className="border border-slate-400 py-1.5 px-2 text-center">
                      {ledger.statusSaldo}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bagian 2: Tabel 2 di A4 (Untuk Unit Terpilih) */}
            <div className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                II. Tabel 2 — Detail Persetujuan Kas Keluar &amp; Kasbon ({selectedUnit})
              </h2>
              <table className="w-full text-left border-collapse border border-slate-400 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 font-bold">
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      No
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      Tgl Dibuat
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      No. KK
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5">
                      Transaksi
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-right">
                      Nominal
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      Admin ①
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      AM ②
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      M ②
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      GM ②
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      Kasi Keu ③
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      Dir. Fin ③
                    </th>
                    <th className="border border-slate-400 py-1 px-1.5 text-center">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {state.transactions
                    .filter(
                      (t) =>
                        t.unit === selectedUnit &&
                        (t.jenis === 'KK' || t.jenis === 'KB')
                    )
                    .map((t, idx) => {
                      const app = state.approvals.filter(
                        (a) => a.transaksi_id === t.id
                      );
                      const getDate = (jab: string) => {
                        const r = app.find((x) => x.jabatan === jab);
                        if (!r) return '';
                        if (r.keputusan === 'Setuju') return r.tanggal_persetujuan;
                        if (r.keputusan === 'Tolak') return 'DITOLAK';
                        return '';
                      };
                      return (
                        <tr key={t.id}>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {t.waktu_dibuat.split(' ')[0]}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono font-bold">
                            {t.no_bukti}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5">
                            {t.keterangan}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-right font-mono tabular-nums font-semibold">
                            {formatRupiah(t.nominal)}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {getDate('Admin GA')}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {getDate('AM')}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {getDate('M')}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {getDate('GM')}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {getDate('Kasi Keu')}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-mono">
                            {getDate('Dir. Finance')}
                          </td>
                          <td className="border border-slate-400 py-1 px-1.5 text-center font-semibold">
                            {t.status}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Bagian 3: Kolom TTD Basah Offline ① ② ③ */}
            <div className="mt-8 pt-2">
              <div className="text-[11px] font-bold text-slate-700 uppercase mb-2">
                III. Pengesahan &amp; Tanda Tangan Basah (Offline)
              </div>
              <div className="grid grid-cols-3 gap-4 border border-slate-400 p-4 text-center text-xs">
                <div className="border-r border-slate-300 pr-3 flex flex-col justify-between min-h-[120px]">
                  <div>
                    <div className="font-bold text-slate-900">
                      TAHAP ① — DIBUAT OLEH
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Admin GA Operational ({selectedUnit.replace('Plant ', '')})
                    </div>
                  </div>
                  <div className="pt-12">
                    <div className="border-b border-slate-400 w-4/5 mx-auto mb-1" />
                    <div className="font-semibold text-slate-800 text-[11px]">
                      TTD Basah &amp; Stempel Plant
                    </div>
                  </div>
                </div>

                <div className="border-r border-slate-300 px-3 flex flex-col justify-between min-h-[120px]">
                  <div>
                    <div className="font-bold text-slate-900">
                      TAHAP ② — DIPERIKSA OLEH
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Pejabat Headquarter (AM / M / GM)
                    </div>
                  </div>
                  <div className="pt-12">
                    <div className="border-b border-slate-400 w-4/5 mx-auto mb-1" />
                    <div className="font-semibold text-slate-800 text-[11px]">
                      Budi Santoso / Hendra W. / Ratna D.
                    </div>
                  </div>
                </div>

                <div className="pl-3 flex flex-col justify-between min-h-[120px]">
                  <div>
                    <div className="font-bold text-slate-900">
                      TAHAP ③ — DISAHKAN OLEH
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Finance Headquarter (Kasi Keu / Dir. Finance)
                    </div>
                  </div>
                  <div className="pt-12">
                    <div className="border-b border-slate-400 w-4/5 mx-auto mb-1" />
                    <div className="font-semibold text-slate-800 text-[11px]">
                      Yusuf Maulana / Anton Gunawan
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 mt-2 italic">
                Catatan Sistem: Tanda tangan dilakukan secara basah (offline) pada
                lembar cetak A4 ini. Sistem Kas Kecil PT Indoprima Gemilang mencatat
                tanggal persetujuan setiap jenjang secara elektronik.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
