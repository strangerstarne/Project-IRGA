import React, { useState, useMemo } from 'react';
import {
  History,
  Search,
  Filter,
  ArrowRight,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  ShieldCheck,
  User,
  Clock,
} from 'lucide-react';
import { AuditLogItem, UserRole } from '../types';

interface AuditLogViewProps {
  logs: AuditLogItem[];
  currentRole: UserRole;
}

interface EnrichedAuditRow {
  id: string;
  timestamp: string;
  userName: string;
  userRole: string;
  ipAddress: string;
  action: string;
  module: string;
  entityRef: string;
  beforeValue: string;
  afterValue: string;
  details: string;
}

const DEFAULT_ENRICHED_LOGS: EnrichedAuditRow[] = [
  {
    id: 'aud-101',
    timestamp: '2026-10-21 08:42:15',
    userName: 'Eko Prasetyo, A.Md.',
    userRole: 'Staf GA',
    ipAddress: '192.168.10.12',
    action: 'APPROVE_WORK_ORDER',
    module: 'Work Order & Service',
    entityRef: 'WO/2026/10/0090 (L 1024 IG)',
    beforeValue: 'Status: Dibuat | Anggaran: Belum Disetujui',
    afterValue: 'Status: Disetujui | Anggaran: Rp 2.150.000 (Auto2000)',
    details: 'Menyetujui anggaran servis berkala 30.000 KM Toyota Innova Zenix L 1024 IG',
  },
  {
    id: 'aud-102',
    timestamp: '2026-10-21 08:15:09',
    userName: 'Budi Santoso, S.T.',
    userRole: 'Admin GA',
    ipAddress: '192.168.10.45',
    action: 'SMART_ASSIGNMENT',
    module: 'Smart Assignment',
    entityRef: 'ORD-2610-0044 (VIP Denso)',
    beforeValue: 'Status: Siap Ditugaskan | Unit: - | Driver: -',
    afterValue: 'Status: Ditugaskan | Unit: L 1026 EV (Jaecoo J5 EV) | Driver: Dwi Kurniawan',
    details: 'Memasangkan rekomendasi otomatis skor 98/100 untuk penjemputan VIP Bandara Juanda T2',
  },
  {
    id: 'aud-103',
    timestamp: '2026-10-21 07:38:40',
    userName: 'Agus Setiawan',
    userRole: 'Driver',
    ipAddress: '10.24.88.102',
    action: 'BLOCK_VEHICLE_DEFECT',
    module: 'Defect Ticket',
    entityRef: 'DEF/2026/10/0044 (L 9804 IG)',
    beforeValue: 'Status Unit: Tersedia | Tiket Defect: -',
    afterValue: 'Status Unit: Diblokir (Stop Operasi) | Tiket: Kritis (SLA 1 Jam)',
    details: 'Melaporkan kebocoran selang hidrolik master rem belakang saat checksheet P2H pagi',
  },
  {
    id: 'aud-104',
    timestamp: '2026-10-20 17:15:22',
    userName: 'Ir. Hendra Kusuma, M.M.',
    userRole: 'Manajerial IRGA Up',
    ipAddress: '192.168.10.10',
    action: 'UPDATE_SYSTEM_RULES',
    module: 'Aturan Sistem',
    entityRef: 'Bobot Smart Assignment',
    beforeValue: 'Kapasitas: 25% | Lokasi: 25% | Beban: 20% | BBM: 15% | Rating: 15%',
    afterValue: 'Kapasitas: 30% | Lokasi: 25% | Beban: 20% | BBM: 15% | Rating: 10%',
    details: 'Menyesuaikan bobot prioritas kesesuaian kapasitas muatan pada algoritma Smart Assignment',
  },
  {
    id: 'aud-105',
    timestamp: '2026-10-20 15:10:04',
    userName: 'Eko Prasetyo, A.Md.',
    userRole: 'Staf GA',
    ipAddress: '192.168.10.45',
    action: 'RESCHEDULE_TIMELINE',
    module: 'Peta Jadwal Per Jam',
    entityRef: 'ORD-2610-0042 (L 1953 PG)',
    beforeValue: 'Jam Berangkat: 09:00 - 12:00 | Unit: L 1492 IG',
    afterValue: 'Jam Berangkat: 10:00 - 13:00 | Unit: L 1953 PG (Avanza)',
    details: 'Memindahkan slot jadwal via drag-and-drop untuk menghindari bentrok servis rutin',
  },
  {
    id: 'aud-106',
    timestamp: '2026-10-20 11:25:50',
    userName: 'Ir. Hendra Kusuma, M.M.',
    userRole: 'Manajerial IRGA Up',
    ipAddress: '192.168.10.10',
    action: 'UPDATE_ROLE_MATRIX',
    module: 'Role & Hak Akses',
    entityRef: 'Matriks Hak Akses 5 Role',
    beforeValue: 'Admin GA: Edit Kendaraan Aktif',
    afterValue: 'Admin GA: Hanya Lihat Data Kendaraan (Tanpa Edit)',
    details: 'Memperbarui matriks hak akses untuk Manajerial IRGA Up, Admin GA, Staf GA, Driver, dan Pemesan',
  },
];

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('Semua Modul');
  const [roleFilter, setRoleFilter] = useState('Semua Peran');
  const [actionFilter, setActionFilter] = useState('Semua Aksi');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Combine dynamic session logs from App.tsx with rich before/after audit records
  const combinedLogs: EnrichedAuditRow[] = useMemo(() => {
    const mappedDynamic: EnrichedAuditRow[] = logs.map((l, idx) => {
      let beforeVal = 'Status Sebelumnya: Draft / Menunggu Verifikasi';
      let afterVal = `Status Baru: ${l.action.replace(/_/g, ' ')} (Tersimpan)`;

      if (l.action.includes('APPROVAL')) {
        beforeVal = 'Status Order: Menunggu Persetujuan';
        afterVal = 'Status Order: Disetujui & Siap Penugasan';
      } else if (l.action.includes('PENUGASAN')) {
        beforeVal = 'Armada: Belum Dipasangkan | Driver: -';
        afterVal = l.details;
      } else if (l.action.includes('WORK_ORDER') || l.action.includes('WO')) {
        beforeVal = 'Status SPK: Belum Terbit / Dibuat';
        afterVal = `SPK Terbit / Diperbarui (${l.details.slice(0, 48)}...)`;
      } else if (l.action.includes('REJECT')) {
        beforeVal = 'Status Order: Diajukan';
        afterVal = 'Status Order: Ditolak (Melanggar Kebijakan)';
      }

      return {
        id: l.id || `dyn-${idx}`,
        timestamp: l.timestamp,
        userName: l.userName,
        userRole: l.userRole,
        ipAddress: l.ipAddress || '192.168.10.45',
        action: l.action,
        module: l.module,
        entityRef: l.module,
        beforeValue: beforeVal,
        afterValue: afterVal,
        details: l.details,
      };
    });

    return [...DEFAULT_ENRICHED_LOGS, ...mappedDynamic];
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return combinedLogs.filter((log) => {
      if (moduleFilter !== 'Semua Modul' && log.module !== moduleFilter) return false;
      if (roleFilter !== 'Semua Peran' && !log.userRole.toLowerCase().includes(roleFilter.toLowerCase()))
        return false;
      if (actionFilter !== 'Semua Aksi' && !log.action.toLowerCase().includes(actionFilter.toLowerCase()))
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchUser = log.userName.toLowerCase().includes(q);
        const matchAction = log.action.toLowerCase().includes(q);
        const matchBefore = log.beforeValue.toLowerCase().includes(q);
        const matchAfter = log.afterValue.toLowerCase().includes(q);
        const matchDetails = log.details.toLowerCase().includes(q);
        if (!matchUser && !matchAction && !matchBefore && !matchAfter && !matchDetails) {
          return false;
        }
      }
      return true;
    });
  }, [combinedLogs, moduleFilter, roleFilter, actionFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1B33] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <History className="w-4 h-4 text-[#EE020E]" />
            <span>Rekam Jejak Keamanan &amp; Transparansi Perubahan Data</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Audit Log
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Catatan lengkap siapa, kapan, aksi yang dilakukan, serta perbandingan nilai sebelum dan sesudah perubahan
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              showToast(
                `Berhasil mengekspor ${filteredLogs.length} baris Audit Log (Beserta Nilai Sebelum & Sesudah) ke Excel (.xlsx)`
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Excel</span>
          </button>

          <button
            onClick={() =>
              showToast(
                `Berhasil mengunduh Dokumen Jejak Audit Resmi PDF (${filteredLogs.length} Rekaman)`
              )
            }
            className="px-3.5 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <FileText className="w-4 h-4 text-amber-300" />
            <span>Ekspor PDF Audit</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari siapa (nama), aksi, nilai sebelum/sesudah..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33]"
            />
          </div>

          {/* Filter Modul */}
          <div className="lg:col-span-3">
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
            >
              <option value="Semua Modul">Semua Modul Sistem</option>
              <option value="Smart Assignment">Modul: Smart Assignment</option>
              <option value="Order Masuk">Modul: Order Masuk</option>
              <option value="Peta Jadwal Per Jam">Modul: Peta Jadwal Per Jam</option>
              <option value="Defect Ticket">Modul: Defect Ticket</option>
              <option value="Work Order & Service">Modul: Work Order &amp; Service</option>
              <option value="Aturan Sistem">Modul: Aturan Sistem</option>
              <option value="Role & Hak Akses">Modul: Role &amp; Hak Akses</option>
            </select>
          </div>

          {/* Filter Peran (Siapa) */}
          <div className="lg:col-span-3">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
            >
              <option value="Semua Peran">Semua Peran Pelaku</option>
              <option value="Manajerial IRGA Up">Peran: Manajerial IRGA Up</option>
              <option value="Admin GA">Peran: Admin GA</option>
              <option value="Staf GA">Peran: Staf GA</option>
              <option value="Driver">Peran: Driver</option>
              <option value="Pemesan">Peran: Pemesan</option>
            </select>
          </div>

          {/* Filter Jenis Aksi */}
          <div className="lg:col-span-2">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
            >
              <option value="Semua Aksi">Semua Aksi</option>
              <option value="APPROVE">Persetujuan (Approve)</option>
              <option value="ASSIGN">Penugasan (Assign)</option>
              <option value="UPDATE">Perubahan (Update)</option>
              <option value="BLOCK">Blokir / Defect</option>
              <option value="REJECT">Penolakan (Reject)</option>
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-between text-[11px] text-[#5B6B85]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Seluruh log bersifat <b>Immutable (Tidak Dapat Dihapus)</b> sesuai standar audit kepatuhan internal PT Indoprima Gemilang.
          </span>
          <span className="font-bold text-[#0F1B33]">
            Menampilkan {filteredLogs.length} Rekaman Audit
          </span>
        </div>
      </div>

      {/* Audit Log Table: Siapa, Kapan, Aksi, Nilai Sebelum, Nilai Sesudah */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                <th className="py-3.5 px-4 font-semibold">Siapa (Pengguna &amp; Peran)</th>
                <th className="py-3.5 px-4 font-semibold">Kapan (Waktu &amp; IP)</th>
                <th className="py-3.5 px-4 font-semibold">Aksi &amp; Modul</th>
                <th className="py-3.5 px-4 font-semibold min-w-[220px]">
                  Nilai Sebelum (Before)
                </th>
                <th className="py-3.5 px-4 font-semibold min-w-[240px]">
                  Nilai Sesudah (After)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F8FAFC] transition-colors">
                  {/* Siapa */}
                  <td className="py-4 px-4">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center font-extrabold text-[11px] shrink-0">
                        {log.userName
                          .split(' ')
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join('')}
                      </div>
                      <div>
                        <span className="font-bold text-[#0F1B33] block">{log.userName}</span>
                        <span className="px-2 py-0.2 rounded bg-blue-50 text-[#013684] text-[10px] font-extrabold inline-block mt-0.5">
                          {log.userRole}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Kapan */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 font-mono font-bold text-[#0F1B33]">
                      <Clock className="w-3.5 h-3.5 text-[#013684]" />
                      <span>{log.timestamp}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#5B6B85] block mt-0.5">
                      IP: {log.ipAddress}
                    </span>
                  </td>

                  {/* Aksi */}
                  <td className="py-4 px-4">
                    <span className="px-2.5 py-0.5 rounded-md font-mono text-[10px] font-extrabold bg-[#013684] text-white inline-block">
                      {log.action}
                    </span>
                    <span className="text-[11px] font-bold text-[#0F1B33] block mt-1">
                      Modul: {log.module}
                    </span>
                    <span className="text-[11px] text-[#5B6B85] block mt-0.5 max-w-xs">
                      {log.details}
                    </span>
                  </td>

                  {/* Nilai Sebelum (Before) */}
                  <td className="py-4 px-4">
                    <div className="p-2.5 rounded-xl bg-red-50/60 border border-red-200 font-mono text-[11px] text-red-900 leading-relaxed">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-red-600 block mb-0.5">
                        Sebelum Perubahan:
                      </span>
                      {log.beforeValue}
                    </div>
                  </td>

                  {/* Nilai Sesudah (After) */}
                  <td className="py-4 px-4">
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 font-mono text-[11px] text-emerald-950 leading-relaxed">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-700 flex items-center gap-1 mb-0.5">
                        <ArrowRight className="w-3 h-3" />
                        Sesudah Perubahan:
                      </span>
                      {log.afterValue}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
