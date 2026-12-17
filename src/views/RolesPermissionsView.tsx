import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  UserPlus,
  Users,
  Crown,
  Search,
  X,
  Save,
} from 'lucide-react';
import { UserRole } from '../types';
import { ExportButton } from '../components/common/ExportButton';

interface RolesPermissionsViewProps {
  currentRole: UserRole;
  onAddAuditLog?: (action: string, module: string, details: string) => void;
}

interface PermissionMatrixRow {
  id: string;
  category: string;
  feature: string;
  manajerialIrgaUp: boolean; // Selalu true & terkunci
  adminGa: boolean;
  stafGa: boolean;
  driver: boolean;
  pemesan: boolean;
  isExclusiveManajerial?: boolean; // Khusus Manajerial IRGA Up (Master Data, Role & Hak Akses, Aturan Sistem, Audit Log)
}

type RoleLabelOption =
  | 'Manajerial IRGA Up'
  | 'Admin GA'
  | 'Staf GA'
  | 'Driver'
  | 'Pemesan';

interface SystemUserItem {
  id: string;
  nik: string;
  name: string;
  email: string;
  department: string;
  location: string;
  roleLabel: RoleLabelOption;
  status: 'Aktif' | 'Nonaktif';
  lastLogin: string;
}

export const RolesPermissionsView: React.FC<RolesPermissionsViewProps> = ({
  currentRole,
  onAddAuditLog,
}) => {
  const isManajerial = currentRole === 'MANAJERIAL_IRGA_UP';
  const [gmUpDashboardEnabled, setGmUpDashboardEnabled] = useState(true);
  const [gmUpCostAccess, setGmUpCostAccess] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchUser, setSearchUser] = useState('');
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);

  // New User Form State
  const [newNik, setNewNik] = useState('IPG-5910');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState('Industrial Relations & GA');
  const [newLocation, setNewLocation] = useState('Headquarter Surabaya');
  const [newRole, setNewRole] = useState<RoleLabelOption>('Staf GA');

  const [permissions, setPermissions] = useState<PermissionMatrixRow[]>([
    {
      id: 'perm-1',
      category: 'Analisa Eksekutif & Utama',
      feature: 'Analisa Utama Eksekutif (Full Data 4 Pilar + Rekap Lengkap Order, Armada, Driver & Checksheet)',
      manajerialIrgaUp: true,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-2',
      category: 'Utama & Operasional',
      feature: 'Buat Order Baru & Ajukan Pemesanan Kendaraan (Tanpa Pasangkan Otomatis untuk Pemesan)',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: true,
    },
    {
      id: 'perm-3',
      category: 'Utama & Operasional',
      feature: 'Order Masuk / Order Saya / Tugas Saya',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: true,
      pemesan: true,
    },
    {
      id: 'perm-3b',
      category: 'Utama & Operasional',
      feature: 'Cek Kesediaan Armada & Driver (Tidak Tersedia untuk Pemesan)',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-4',
      category: 'Utama & Operasional',
      feature: 'Approval Tingkat 1 & Pengambilan Keputusan Operasional (Khusus Level Staf GA)',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-5',
      category: 'Utama & Operasional',
      feature: 'Approval Tingkat 2 (Otorisasi Akhir Order VIP / Luar Kota — Level Staf GA)',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-6',
      category: 'Utama & Operasional',
      feature: 'Smart Assignment, Peta Jadwal Per Jam & Live Tracking',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-6b',
      category: 'Tugas Tak Terduga',
      feature: 'Catat Tugas Tak Terduga',
      manajerialIrgaUp: true,
      adminGa: true,
      stafGa: true,
      driver: true,
      pemesan: false,
    },
    {
      id: 'perm-6c',
      category: 'Tugas Tak Terduga',
      feature: 'Setujui HIJAU',
      manajerialIrgaUp: true,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-6d',
      category: 'Tugas Tak Terduga',
      feature: 'Setujui KUNING',
      manajerialIrgaUp: true,
      adminGa: true,
      stafGa: false,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-6e',
      category: 'Tugas Tak Terduga',
      feature: 'Setujui MERAH dan Jalur Darurat',
      manajerialIrgaUp: true,
      adminGa: false,
      stafGa: false,
      driver: false,
      pemesan: false,
      isExclusiveManajerial: true,
    },
    {
      id: 'perm-7',
      category: 'Armada & Perawatan',
      feature: 'Data Kendaraan (Lihat Inventaris) & Data Driver',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-8',
      category: 'Armada & Perawatan',
      feature: 'Data Kendaraan (Edit Spesifikasi & Dokumen Unit — Level Staf GA)',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-9',
      category: 'Armada & Perawatan',
      feature: 'Checksheet Kendaraan (Driver: Menu Pengisian Checksheet yang Belum Diisi)',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: true,
      pemesan: false,
    },
    {
      id: 'perm-10',
      category: 'Armada & Perawatan',
      feature: 'Checksheet Kendaraan (Edit Template Item Checksheet — Level Staf GA)',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-11',
      category: 'Armada & Perawatan',
      feature: 'Defect Ticket (Buat Laporan & Pantau Tiket Kerusakan)',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: true,
      pemesan: false,
    },
    {
      id: 'perm-12',
      category: 'Armada & Perawatan',
      feature: 'Pengingat Preventif & Buat Work Order (SPK)',
      manajerialIrgaUp: false,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-13',
      category: 'Armada & Perawatan',
      feature: 'Work Order & Service (Tombol Setujui Anggaran SPK — Level Staf GA)',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-14',
      category: 'Analisis',
      feature: 'Laporan & Analitik serta Kepuasan & Keluhan',
      manajerialIrgaUp: true,
      adminGa: true,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-15',
      category: 'Pengaturan',
      feature: 'Master Data',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-16',
      category: 'Pengaturan',
      feature: 'Role & Hak Akses',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-17',
      category: 'Pengaturan',
      feature: 'Aturan Sistem',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
    {
      id: 'perm-18',
      category: 'Pengaturan',
      feature: 'Audit Log',
      manajerialIrgaUp: false,
      adminGa: false,
      stafGa: true,
      driver: false,
      pemesan: false,
    },
  ]);

  const [usersList, setUsersList] = useState<SystemUserItem[]>([
    {
      id: 'usr-1',
      nik: 'IPG-0108',
      name: 'Ir. Hendro Wibowo, M.M.',
      email: 'manager@indoprima.co.id',
      department: 'General Manager Administration & IRGA',
      location: 'Headquarter Surabaya',
      roleLabel: 'Manajerial IRGA Up',
      status: 'Aktif',
      lastLogin: '21 Okt 2026, 08:15',
    },
    {
      id: 'usr-2',
      nik: 'IPG-0452',
      name: 'Budi Santoso, S.T.',
      email: 'admin.ga@indoprima.co.id',
      department: 'Industrial Relations & GA',
      location: 'Headquarter Surabaya',
      roleLabel: 'Admin GA',
      status: 'Aktif',
      lastLogin: '21 Okt 2026, 08:02',
    },
    {
      id: 'usr-3',
      nik: 'IPG-1890',
      name: 'Eko Prasetyo, A.Md.',
      email: 'staf.ga@indoprima.co.id',
      department: 'General Affairs - Fleet Dispatcher',
      location: 'Plant 2 Breaklining Surabaya',
      roleLabel: 'Staf GA',
      status: 'Aktif',
      lastLogin: '21 Okt 2026, 07:40',
    },
    {
      id: 'usr-4',
      nik: 'DRV-0891',
      name: 'Agus Setiawan',
      email: 'driver@indoprima.co.id',
      department: 'Pool Operasional Armada',
      location: 'Headquarter Surabaya',
      roleLabel: 'Driver',
      status: 'Aktif',
      lastLogin: '21 Okt 2026, 06:45',
    },
    {
      id: 'usr-5',
      nik: 'IPG-3829',
      name: 'Dimas Wicaksono, S.T.',
      email: 'pemesan@indoprima.co.id',
      department: 'Quality Assurance & Kalibrasi',
      location: 'Plant 2 Breaklining Surabaya',
      roleLabel: 'Pemesan',
      status: 'Aktif',
      lastLogin: '21 Okt 2026, 08:30',
    },
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const colNamesMap: Record<'adminGa' | 'stafGa' | 'driver' | 'pemesan', string> = {
    adminGa: 'Admin GA',
    stafGa: 'Staf GA',
    driver: 'Driver',
    pemesan: 'Pemesan',
  };

  const handleTogglePermission = (
    row: PermissionMatrixRow,
    col: 'adminGa' | 'stafGa' | 'driver' | 'pemesan'
  ) => {
    if (!isManajerial) return;
    if (row.isExclusiveManajerial) {
      showToast(
        `Baris "${row.feature}" terkunci: Khusus Manajerial IRGA Up.`
      );
      return;
    }

    const nextValue = !row[col];
    setPermissions((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, [col]: nextValue } : r))
    );

    const roleColLabel = colNamesMap[col];
    const logDetail = `Mengubah matriks hak akses fitur "${row.feature}" pada kolom ${roleColLabel} menjadi ${
      nextValue ? 'Aktif (Dicentang)' : 'Nonaktif (Tidak Dicentang)'
    }`;

    if (onAddAuditLog) {
      onAddAuditLog('UPDATE_ROLE_MATRIX', 'Role & Hak Akses', logDetail);
    }
    showToast(`${logDetail} (Tercatat di Audit Log)`);
  };

  const handleSaveMatrix = () => {
    if (onAddAuditLog) {
      onAddAuditLog(
        'SAVE_ROLE_MATRIX',
        'Role & Hak Akses',
        'Menyimpan konfigurasi matriks centang hak akses 5 role (Manajerial IRGA Up, Admin GA, Staf GA, Driver, Pemesan)'
      );
    }
    showToast('Perubahan matriks centang Role & Hak Akses disimpan dan tercatat di Audit Log!');
  };

  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;

    const created: SystemUserItem = {
      id: `usr-${Date.now()}`,
      nik: newNik,
      name: newName.trim(),
      email: newEmail.trim(),
      department: newDept,
      location: newLocation,
      roleLabel: newRole,
      status: 'Aktif',
      lastLogin: 'Baru ditambahkan',
    };

    setUsersList((prev) => [created, ...prev]);
    setIsAddUserOpen(false);
    setNewName('');
    setNewEmail('');
    if (onAddAuditLog) {
      onAddAuditLog(
        'ADD_USER_ROLE',
        'Role & Hak Akses',
        `Menambahkan pengguna baru ${created.name} (${created.nik}) dengan role ${created.roleLabel}`
      );
    }
    showToast(`Pengguna baru "${created.name}" (${created.roleLabel}) berhasil ditambahkan!`);
  };

  const getRoleBadgeClass = (roleLabel: RoleLabelOption) => {
    if (roleLabel === 'Manajerial IRGA Up') return 'bg-[#013684] text-white border border-[#013684]';
    if (roleLabel === 'Admin GA') return 'bg-sky-100 text-sky-800 border border-sky-300';
    if (roleLabel === 'Staf GA') return 'bg-slate-200 text-slate-700 border border-slate-300';
    return 'bg-emerald-600 text-white border border-emerald-600';
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1B33] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#EE020E]" />
            <span>Matriks Otorisasi &amp; Manajemen Akun (RBAC) — Khusus Manajerial IRGA Up</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Role &amp; Hak Akses
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Matriks centang hak akses untuk Manajerial IRGA Up, Admin GA, Staf GA, Driver, dan Pemesan. Setiap perubahan matriks tercatat otomatis di Audit Log.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ExportButton
            filename="matriks-role-hak-akses-indoprima"
            dataTitle="Matriks Role & Daftar Pengguna Sistem Kendaraan PT Indoprima Gemilang"
          />
          <button
            onClick={handleSaveMatrix}
            className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Matriks</span>
          </button>
        </div>
      </div>

      {/* =======================================================================
          SECTION 1: AKSES DASHBOARD EKSEKUTIF MANAJERIAL IRGA UP (GM ADMINISTRATION KE ATAS)
         ======================================================================= */}
      <div className="bg-white rounded-2xl p-5 border border-[#E3E8F0] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#E6EEFB] text-[#013684] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-extrabold text-[#0F1B33]">
                Otoritas Penuh Manajerial IRGA Up (GM Administration ke Atas)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#013684] text-white">
                Manajerial IRGA Up
              </span>
            </div>
            <p className="text-xs text-[#5B6B85] mt-0.5">
              Mengizinkan jajaran GM Administration ke atas mengakses seluruh modul operasional, analitik biaya, fitur simulasi <b>Lihat sebagai</b>, serta seluruh grup <b>PENGATURAN</b>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E3E8F0]">
          <label className="flex items-center gap-2 text-xs font-bold text-[#0F1B33] cursor-pointer">
            <input
              type="checkbox"
              checked={gmUpCostAccess}
              onChange={(e) => {
                setGmUpCostAccess(e.target.checked);
                if (onAddAuditLog) {
                  onAddAuditLog(
                    'UPDATE_ROLE_MATRIX',
                    'Role & Hak Akses',
                    `Mengubah rincian biaya BBM & SPK eksekutif menjadi ${
                      e.target.checked ? 'Aktif' : 'Nonaktif'
                    }`
                  );
                }
              }}
              disabled={!gmUpDashboardEnabled}
              className="rounded text-[#013684]"
            />
            <span>Sertakan Rincian Biaya BBM &amp; SPK</span>
          </label>

          <button
            type="button"
            onClick={() => {
              const nextVal = !gmUpDashboardEnabled;
              setGmUpDashboardEnabled(nextVal);
              if (onAddAuditLog) {
                onAddAuditLog(
                  'UPDATE_ROLE_MATRIX',
                  'Role & Hak Akses',
                  `Mengubah status Ringkasan Eksekutif Manajerial IRGA Up menjadi ${
                    nextVal ? 'AKTIF' : 'NONAKTIF'
                  }`
                );
              }
              showToast(
                `Ringkasan Eksekutif diubah menjadi: ${nextVal ? 'AKTIF' : 'NONAKTIF'}`
              );
            }}
            className={`relative inline-flex h-7 w-13 items-center rounded-full transition-colors cursor-pointer ${
              gmUpDashboardEnabled ? 'bg-[#013684]' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-xs ${
                gmUpDashboardEnabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* =======================================================================
          SECTION 2: MATRIKS CENTANG 5 KOLOM ROLE
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#F8FAFC]">
          <div>
            <h2 className="text-sm font-extrabold text-[#0F1B33]">
              Matriks Centang Hak Akses Fitur (5 Role)
            </h2>
            <p className="text-[11px] text-[#5B6B85]">
              Kolom <b>Manajerial IRGA Up</b> tercentang penuh dan terkunci. Baris <b>Master Data</b>, <b>Role &amp; Hak Akses</b>, <b>Aturan Sistem</b>, dan <b>Audit Log</b> hanya tercentang di kolom Manajerial IRGA Up.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#E6EEFB] text-[#013684] border border-[#013684]/20 text-[11px] font-extrabold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Perubahan Tercatat Otomatis di Audit Log
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#0F1B33] bg-[#F8FAFC]">
                <th className="py-3.5 px-4 font-extrabold min-w-[260px]">
                  Fitur &amp; Modul Sistem
                </th>
                <th className="py-3.5 px-3 font-extrabold text-center bg-[#013684]/10 text-[#013684] w-36 border-l border-[#E3E8F0]">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#013684] text-white text-[10px]">
                    Manajerial IRGA Up
                  </span>
                  <span className="block text-[10px] font-semibold text-[#013684] mt-1 flex items-center justify-center gap-1">
                    <Lock className="w-3 h-3" /> Terkunci (Penuh)
                  </span>
                </th>
                <th className="py-3.5 px-3 font-extrabold text-center bg-sky-50/60 text-sky-900 w-32 border-l border-[#E3E8F0]">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300 text-[10px]">
                    Admin GA
                  </span>
                  <span className="block text-[10px] font-normal text-[#5B6B85] mt-1">
                    Dapat Diubah
                  </span>
                </th>
                <th className="py-3.5 px-3 font-extrabold text-center bg-slate-50 text-slate-800 w-32 border-l border-[#E3E8F0]">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 border border-slate-300 text-[10px]">
                    Staf GA
                  </span>
                  <span className="block text-[10px] font-normal text-[#5B6B85] mt-1">
                    Dapat Diubah
                  </span>
                </th>
                <th className="py-3.5 px-3 font-extrabold text-center bg-emerald-50/40 text-emerald-900 w-32 border-l border-[#E3E8F0]">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px]">
                    Driver
                  </span>
                  <span className="block text-[10px] font-normal text-[#5B6B85] mt-1">
                    Dapat Diubah
                  </span>
                </th>
                <th className="py-3.5 px-3 font-extrabold text-center bg-emerald-50/40 text-emerald-900 w-32 border-l border-[#E3E8F0]">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px]">
                    Pemesan
                  </span>
                  <span className="block text-[10px] font-normal text-[#5B6B85] mt-1">
                    Dapat Diubah
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {permissions.map((row) => (
                <tr
                  key={row.id}
                  className={`hover:bg-[#F8FAFC] ${
                    row.isExclusiveManajerial ? 'bg-[#F8FAFC]/90' : ''
                  }`}
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#013684]">
                        {row.category}
                      </span>
                      {row.isExclusiveManajerial && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#013684] text-white text-[10px] font-extrabold">
                          <Lock className="w-2.5 h-2.5" />
                          Khusus Manajerial IRGA Up
                        </span>
                      )}
                    </div>
                    <span className="font-bold text-[#0F1B33] block mt-0.5">{row.feature}</span>
                  </td>

                  {/* Column 1: Manajerial IRGA Up (Always checked and locked) */}
                  <td className="py-3.5 px-3 text-center bg-[#013684]/5 border-l border-[#E3E8F0]">
                    <input
                      type="checkbox"
                      checked={true}
                      disabled
                      title="Kolom Manajerial IRGA Up terkunci (akses penuh)"
                      className="w-4 h-4 rounded accent-[#013684] cursor-not-allowed opacity-90"
                    />
                  </td>

                  {/* Column 2: Admin GA */}
                  <td className="py-3.5 px-3 text-center border-l border-[#E3E8F0]">
                    <input
                      type="checkbox"
                      checked={row.isExclusiveManajerial ? false : row.adminGa}
                      disabled={Boolean(row.isExclusiveManajerial)}
                      onChange={() => handleTogglePermission(row, 'adminGa')}
                      className={`w-4 h-4 rounded accent-[#013684] ${
                        row.isExclusiveManajerial
                          ? 'opacity-40 cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    />
                  </td>

                  {/* Column 3: Staf GA */}
                  <td className="py-3.5 px-3 text-center border-l border-[#E3E8F0]">
                    <input
                      type="checkbox"
                      checked={row.isExclusiveManajerial ? false : row.stafGa}
                      disabled={Boolean(row.isExclusiveManajerial)}
                      onChange={() => handleTogglePermission(row, 'stafGa')}
                      className={`w-4 h-4 rounded accent-[#013684] ${
                        row.isExclusiveManajerial
                          ? 'opacity-40 cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    />
                  </td>

                  {/* Column 4: Driver */}
                  <td className="py-3.5 px-3 text-center border-l border-[#E3E8F0]">
                    <input
                      type="checkbox"
                      checked={row.isExclusiveManajerial ? false : row.driver}
                      disabled={Boolean(row.isExclusiveManajerial)}
                      onChange={() => handleTogglePermission(row, 'driver')}
                      className={`w-4 h-4 rounded accent-[#013684] ${
                        row.isExclusiveManajerial
                          ? 'opacity-40 cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    />
                  </td>

                  {/* Column 5: Pemesan */}
                  <td className="py-3.5 px-3 text-center border-l border-[#E3E8F0]">
                    <input
                      type="checkbox"
                      checked={row.isExclusiveManajerial ? false : row.pemesan}
                      disabled={Boolean(row.isExclusiveManajerial)}
                      onChange={() => handleTogglePermission(row, 'pemesan')}
                      className={`w-4 h-4 rounded accent-[#013684] ${
                        row.isExclusiveManajerial
                          ? 'opacity-40 cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =======================================================================
          SECTION 3: DAFTAR PENGGUNA DENGAN 5 ROLE & TOMBOL "TAMBAH PENGGUNA"
         ======================================================================= */}
      <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]">
          <div>
            <h2 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#013684]" />
              <span>Daftar Pengguna Terdaftar &amp; Penugasan Role ({usersList.length})</span>
            </h2>
            <p className="text-[11px] text-[#5B6B85]">
              Kelola akun personel yang memiliki akses ke I-MOVE beserta 5 role resmi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                placeholder="Cari nama, NIK, atau role..."
                className="w-full text-xs pl-8 pr-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-white"
              />
            </div>

            <button
              onClick={() => setIsAddUserOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tambah Pengguna</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                <th className="py-3 px-4 font-semibold">NIK &amp; Nama Pengguna</th>
                <th className="py-3 px-4 font-semibold">Email Korporat</th>
                <th className="py-3 px-4 font-semibold">Departemen &amp; Lokasi</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Login Terakhir</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E8F0]">
              {usersList
                .filter(
                  (u) =>
                    !searchUser ||
                    u.name.toLowerCase().includes(searchUser.toLowerCase()) ||
                    u.nik.toLowerCase().includes(searchUser.toLowerCase()) ||
                    u.roleLabel.toLowerCase().includes(searchUser.toLowerCase())
                )
                .map((u) => (
                  <tr key={u.id} className="hover:bg-[#F4F6FA]">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-[#0F1B33] block">{u.name}</span>
                      <span className="font-mono text-[11px] text-[#5B6B85]">{u.nik}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#013684]">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#0F1B33] block">{u.department}</span>
                      <span className="text-[11px] text-[#5B6B85]">{u.location}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${getRoleBadgeClass(
                          u.roleLabel
                        )}`}
                      >
                        {u.roleLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#5B6B85]">{u.lastLogin}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {u.status}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH PENGGUNA BARU */}
      {isAddUserOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAddUserOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">Tambah Pengguna Baru &amp; Tetapkan Role</h3>
              </div>
              <button
                onClick={() => setIsAddUserOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddUserSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">NIK Karyawan</label>
                  <input
                    type="text"
                    required
                    value={newNik}
                    onChange={(e) => setNewNik(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono font-bold text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Role Sistem</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as RoleLabelOption)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-bold text-[#013684]"
                  >
                    <option value="Manajerial IRGA Up">Manajerial IRGA Up</option>
                    <option value="Admin GA">Admin GA</option>
                    <option value="Staf GA">Staf GA</option>
                    <option value="Driver">Driver</option>
                    <option value="Pemesan">Pemesan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Adi Nugroho, S.T."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Email Korporat</label>
                <input
                  type="email"
                  required
                  placeholder="adi.nugroho@indoprima.co.id"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] font-mono text-[#0F1B33]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Departemen</label>
                  <input
                    type="text"
                    required
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Lokasi Basis</label>
                  <select
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33]"
                  >
                    <option value="Headquarter Surabaya">Headquarter Surabaya</option>
                    <option value="Plant 2 Breaklining Surabaya">Plant 2 Breaklining Surabaya</option>
                    <option value="Plant 1 Breaklining dan Rubber Nganjuk">
                      Plant 1 Breaklining dan Rubber Nganjuk
                    </option>
                    <option value="Plant 5 Rubber Gresik">Plant 5 Rubber Gresik</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] text-white font-bold cursor-pointer"
                >
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
