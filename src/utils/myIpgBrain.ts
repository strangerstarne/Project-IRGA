import { UserRole, UserProfile } from '../types';
import {
  canAccessIrgaPortal,
  canAccessIrgaSubDivision,
  canAccessICrewByJobLevel,
  canAccessPettyCashInMyIpg,
  authorizeIMoveEntry,
  authorizeLProAction,
  authorizePettyCashEntry,
  getIMoveScopeForRole,
  getLProScopeForRole,
  getAllowedICrewRolesForAccount,
  isAdminGaProfile,
  isNonGaAdminProfile,
  IrgaSubDivisionId,
} from './rbac';
import { resolveUserProfile } from '../data/mockData';
import { PettyCashRole } from '../modules/petty-cash/types';

export interface MyIpgAccountPreset {
  id: string;
  username: string;
  email: string;
  nik: string;
  password: string;
  role: UserRole;
  positionTitle: string;
  divisionLabel: string;
  levelBadge: string;
  personName: string;
  category:
    | 'TOP_EXECUTIVE_HQ'
    | 'MANAGERIAL_FINANCE_HQ'
    | 'GA_OPERATIONAL'
    | 'IR_LEGAL'
    | 'GENERAL_STAFF_AND_DRIVER';
  pettyCashRole: PettyCashRole | null;
  moduleSummary: {
    imove: string;
    icrew: string;
    lpro: string;
    pettyCash: string | null; // null = TIDAK ADA MENU & TIDAK BISA AKSES
  };
}

/**
 * Daftar Akun Terintegrasi SSO MY IPG (Single Source of Truth dari Login hingga Seluruh Modul)
 */
export const MY_IPG_INTEGRATED_ACCOUNTS: MyIpgAccountPreset[] = [
  // ===========================================================================
  // 1. DIREKSI & TOP MANAGEMENT (HQ)
  // ===========================================================================
  {
    id: 'dir_finance',
    username: 'dir.finance',
    email: 'dir.finance@indoprima.co.id',
    nik: 'IPG-0005',
    password: 'top12345',
    role: 'TOP_MANAGEMENT',
    positionTitle: 'Direktur Finansial (Dir. Finansial)',
    divisionLabel: 'Headquarter — Directorate of Finance',
    levelBadge: 'Level 5 — Direktur',
    personName: 'Anton Gunawan, S.E., M.B.A.',
    category: 'TOP_EXECUTIVE_HQ',
    pettyCashRole: 'DIR_FINANCE',
    moduleSummary: {
      imove: 'Ringkasan Eksekutif Armada (Dashboard View-Only)',
      icrew: 'Executive Viewer (Monitoring WLA, KPI & SOK)',
      lpro: 'Strategic Oversight (Keputusan Strategis Perizinan & Kontrak)',
      pettyCash: 'Approval Tahap ③ (Pengesahan Akhir) & Monitoring Dashboard 5 Plant',
    },
  },
  {
    id: 'gm_corporate',
    username: 'gm',
    email: 'gm@indoprima.co.id',
    nik: 'IPG-0015',
    password: 'gm12345',
    role: 'TOP_MANAGEMENT',
    positionTitle: 'General Manager (GM)',
    divisionLabel: 'Headquarter — General Management',
    levelBadge: 'Level 4 — General Manajer',
    personName: 'Ir. Suryo Pranoto, M.B.A.',
    category: 'TOP_EXECUTIVE_HQ',
    pettyCashRole: 'GM',
    moduleSummary: {
      imove: 'Ringkasan Eksekutif Armada (Dashboard View-Only)',
      icrew: 'Executive Viewer (Monitoring WLA, KPI & SOK)',
      lpro: 'Strategic Oversight (Monitoring & Keputusan Perizinan)',
      pettyCash: 'Approval Tahap ② (Pemeriksaan GM) & Monitoring Dashboard 5 Plant',
    },
  },

  // ===========================================================================
  // 2. MANAJERIAL IRGA & KASI KEUANGAN (HQ)
  // ===========================================================================
  {
    id: 'kasi_keu',
    username: 'kasi.keu',
    email: 'kasi.keu@indoprima.co.id',
    nik: 'IPG-0312',
    password: 'keu12345',
    role: 'MANAJERIAL_IRGA_UP',
    positionTitle: 'Kasi Keuangan / AR-Keu',
    divisionLabel: 'Headquarter — Finance & Accounting',
    levelBadge: 'Level 3 — Kasi Keuangan',
    personName: 'Yusuf Maulana, S.E.',
    category: 'MANAGERIAL_FINANCE_HQ',
    pettyCashRole: 'KASI_KEU',
    moduleSummary: {
      imove: 'Monitoring & Pemesanan Kendaraan Operasional',
      icrew: 'Monitoring Biaya Rekonsiliasi & Pemesanan SOK',
      lpro: 'Monitoring Kepatuhan & Kontrak Kerja Saya',
      pettyCash: 'Approval Tahap ③ (Pengesahan Kasi Keuangan) & Monitoring Dashboard 5 Plant',
    },
  },
  {
    id: 'manager_irga',
    username: 'manager',
    email: 'manager@indoprima.co.id',
    nik: 'IPG-0108',
    password: 'mgr12345',
    role: 'MANAJERIAL_IRGA_UP',
    positionTitle: 'Manajer IRGA (M)',
    divisionLabel: 'Headquarter — Divisi IRGA',
    levelBadge: 'Level 3 — Manajer',
    personName: 'Ir. Hendro Wibowo, M.M.',
    category: 'MANAGERIAL_FINANCE_HQ',
    pettyCashRole: 'M',
    moduleSummary: {
      imove: 'Managerial Oversight (Approval Order, Tugas Tak Terduga & Audit)',
      icrew: 'Managerial Admin & Viewer (Approval SOK, WLA & KPI)',
      lpro: 'Managerial Review (Prioritas & Approval Perizinan L-PRO)',
      pettyCash: 'Approval Tahap ② (Pemeriksaan Manajer) & Monitoring Dashboard 5 Plant',
    },
  },
  {
    id: 'asman_ga',
    username: 'asman',
    email: 'asman.ga@indoprima.co.id',
    nik: 'IPG-0214',
    password: 'asm12345',
    role: 'MANAJERIAL_IRGA_UP',
    positionTitle: 'Asisten Manajer GA Operational (AM)',
    divisionLabel: 'Divisi IRGA — Sub-Divisi GA Operational',
    levelBadge: 'Level 2 — Asisten Manajer',
    personName: 'Hendra Wijaya, S.T., M.M.',
    category: 'MANAGERIAL_FINANCE_HQ',
    pettyCashRole: 'AM',
    moduleSummary: {
      imove: 'Managerial Oversight (Approval Order, Tugas Tak Terduga & Audit)',
      icrew: 'Managerial Admin & Viewer (Supervisi WLA & SOK GA Operational)',
      lpro: 'Managerial Review (Review Perizinan L-PRO & Kontrak Saya)',
      pettyCash: 'Approval Tahap ② (Pemeriksaan Asisten Manajer) & Monitoring Dashboard 5 Plant',
    },
  },

  // ===========================================================================
  // 3. SUB-DIVISI GA OPERATIONAL (ADMIN GA & STAFF GA)
  // ===========================================================================
  {
    id: 'admin_ga',
    username: 'Admin GA',
    email: 'admin.ga@indoprima.co.id',
    nik: 'IPG-0452',
    password: 'admin12345',
    role: 'ADMIN_GA',
    positionTitle: 'Admin GA Operational (Koordinator GA)',
    divisionLabel: 'IRGA — Sub-Divisi GA Operational',
    levelBadge: 'Level 1 — Admin GA',
    personName: 'Budi Santoso, S.T.',
    category: 'GA_OPERATIONAL',
    pettyCashRole: 'ADMIN_GA',
    moduleSummary: {
      imove: 'Full GA Admin (Seluruh 21 Menu Operasional, Approval Tier 1/2, Master Armada & Aturan Sistem)',
      icrew:
        'Admin GA Operational — Menerima Order & Mengolah Data SOK, Manpower 29 HL & WLA (Tanpa Akses Pemesanan SOK)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi — Tanpa Akses Perizinan L-PRO)',
      pettyCash:
        'Full Operator Admin GA Plant (Input KM/KK/KB, Pengajuan Tahap ①, Pencairan Dana, Pembalik, Tutup Buku & Cetak A4)',
    },
  },
  {
    id: 'admin_ga_bl',
    username: 'dedi.pratama',
    email: 'dedi.pratama@indoprima.co.id',
    nik: 'IPG-0455',
    password: 'admin12345',
    role: 'ADMIN_GA',
    positionTitle: 'Admin GA Operational — Plant Brake Lining',
    divisionLabel: 'IRGA — Sub-Divisi GA Operational (Plant Brake Lining)',
    levelBadge: 'Level 1 — Admin GA Plant',
    personName: 'Dedi Pratama, S.T.',
    category: 'GA_OPERATIONAL',
    pettyCashRole: 'ADMIN_GA',
    moduleSummary: {
      imove: 'Full GA Admin (Seluruh 21 Menu Operasional, Approval Tier 1/2, Master Armada & Aturan Sistem)',
      icrew:
        'Admin GA Operational — Menerima Order & Mengolah Data SOK, Manpower 29 HL & WLA (Tanpa Akses Pemesanan SOK)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi — Tanpa Akses Perizinan L-PRO)',
      pettyCash:
        'Admin GA Plant Brake Lining (Input KM/KK/KB, Pengajuan Tahap ①, Pencairan Dana, Pembalik, Tutup Buku & Cetak A4)',
    },
  },
  {
    id: 'staf_ga_siti',
    username: 'siti.aminah',
    email: 'siti.aminah@indoprima.co.id',
    nik: 'IPG-1890',
    password: 'ga123',
    role: 'STAF_GA',
    positionTitle: 'Staff GA Operational — Plant Brake Lining',
    divisionLabel: 'IRGA — Sub-Divisi GA Operational (Plant Brake Lining)',
    levelBadge: 'Level 1 — Staff GA',
    personName: 'Siti Aminah, A.Md.',
    category: 'GA_OPERATIONAL',
    pettyCashRole: 'STAFF_GA',
    moduleSummary: {
      imove: 'Staff GA Dispatcher (18 Menu Operasional, Approval Tier 1, Smart Assignment, Checksheet & WO — Tanpa Master Sistem)',
      icrew: 'Staff GA Operational (Penugasan Harian HL, Triase & Asesmen M2, WLA-FTE Fase 2 & Eksekusi Mandor Fase 3)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi — Tanpa Akses Perizinan L-PRO)',
      pettyCash:
        'Staff GA Plant Brake Lining (Input KM/KK/KB & Simpan Draft — Tanpa Hak Pengajuan TTD ①, Pencairan, Pembalik & Tutup Buku)',
    },
  },
  {
    id: 'staf_ga_eko',
    username: 'eko.prasetyo',
    email: 'eko.prasetyo@indoprima.co.id',
    nik: 'IPG-1892',
    password: 'ga123',
    role: 'STAF_GA',
    positionTitle: 'Staff GA Operational — Plant Red Brass',
    divisionLabel: 'IRGA — Sub-Divisi GA Operational (Plant Red Brass)',
    levelBadge: 'Level 1 — Staff GA',
    personName: 'Eko Prasetyo, A.Md.',
    category: 'GA_OPERATIONAL',
    pettyCashRole: 'STAFF_GA',
    moduleSummary: {
      imove: 'Staff GA Dispatcher (18 Menu Operasional, Approval Tier 1, Smart Assignment, Checksheet & WO — Tanpa Master Sistem)',
      icrew: 'Staff GA Operational (Penugasan Harian HL, Triase & Asesmen M2, WLA-FTE Fase 2 & Eksekusi Mandor Fase 3)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi — Tanpa Akses Perizinan L-PRO)',
      pettyCash:
        'Staff GA Plant Red Brass (Input KM/KK/KB & Simpan Draft — Tanpa Hak Pengajuan TTD ①, Pencairan, Pembalik & Tutup Buku)',
    },
  },

  // ===========================================================================
  // 4. SUB-DIVISI IR-LEGAL (ADMIN & STAFF IR-LEGAL — TANPA PETTY CASH)
  // ===========================================================================
  {
    id: 'admin_irlegal',
    username: 'admin.irlegal',
    email: 'admin.irlegal@indoprima.co.id',
    nik: 'IPG-21-0058',
    password: 'lgl12345',
    role: 'IR_LEGAL_STAFF',
    positionTitle: 'Admin IR-Legal (Koordinator L-PRO)',
    divisionLabel: 'IRGA — Sub-Divisi IR-LEGAL',
    levelBadge: 'Level 1 — Admin IR-Legal',
    personName: 'Maya Anggraini, S.H.',
    category: 'IR_LEGAL',
    pettyCashRole: null,
    moduleSummary: {
      imove: 'Vehicle Booking Only (Hanya Buat Order Baru & Order Masuk)',
      icrew: 'Tidak Tersedia (Fitur SOK Dihapus untuk Jabatan Admin Non-GA)',
      lpro: 'Full Operator L-PRO (Perizinan Korporat, LKPM/WLKP/SIINAS & Manajemen Kontrak)',
      pettyCash: null,
    },
  },
  {
    id: 'staff_irlegal',
    username: 'irlegal',
    email: 'ir.legal@indoprima.co.id',
    nik: 'IPG-1420',
    password: 'lgl12345',
    role: 'IR_LEGAL_STAFF',
    positionTitle: 'Staff IR-Legal (Operator L-PRO)',
    divisionLabel: 'IRGA — Sub-Divisi IR-LEGAL',
    levelBadge: 'Level 1 — Staff IR-Legal',
    personName: 'Rina Kusumawardhani, S.H.',
    category: 'IR_LEGAL',
    pettyCashRole: null,
    moduleSummary: {
      imove: 'Vehicle Booking Only (Hanya Buat Order Baru & Order Masuk)',
      icrew: 'Pemohon SOK (Hanya Pengajuan Surat Order Kerja SIGAP)',
      lpro: 'Full Operator L-PRO (Input Perizinan, Validasi Dokumen & Tindak Lanjut)',
      pettyCash: null,
    },
  },

  // ===========================================================================
  // 5. STAF UMUM PEMESAN, DRIVER & PEKERJA HL (TANPA PETTY CASH)
  // ===========================================================================
  {
    id: 'purchasing_staff',
    username: 'purchasing',
    email: 'purchasing@indoprima.co.id',
    nik: 'IPG-2104',
    password: 'prc12345',
    role: 'PEMESAN',
    positionTitle: 'Purchasing Staff (Pemesan Umum)',
    divisionLabel: 'Purchasing & Procurement',
    levelBadge: 'Level 1 — Staf Umum',
    personName: 'Indra Gunawan, S.E.',
    category: 'GENERAL_STAFF_AND_DRIVER',
    pettyCashRole: null,
    moduleSummary: {
      imove: 'Vehicle Booking Only (Hanya Pemesanan Kendaraan Dinas)',
      icrew: 'Pemohon SOK (Hanya Pengajuan Surat Order Kerja ke GA Operational)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi — Tanpa Akses Perizinan L-PRO)',
      pettyCash: null,
    },
  },
  {
    id: 'qa_staff',
    username: 'pemesan',
    email: 'pemesan@indoprima.co.id',
    nik: 'IPG-3829',
    password: 'psn12345',
    role: 'PEMESAN',
    positionTitle: 'QA Staff (Pemesan Umum)',
    divisionLabel: 'Quality Assurance (QA/QC)',
    levelBadge: 'Level 1 — Staf Umum',
    personName: 'Dimas Wicaksono, S.T.',
    category: 'GENERAL_STAFF_AND_DRIVER',
    pettyCashRole: null,
    moduleSummary: {
      imove: 'Vehicle Booking Only (Hanya Pemesanan Kendaraan Dinas)',
      icrew: 'Pemohon SOK (Hanya Pengajuan Surat Order Kerja ke GA Operational)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi — Tanpa Akses Perizinan L-PRO)',
      pettyCash: null,
    },
  },
  {
    id: 'driver_armada',
    username: 'driver',
    email: 'driver@indoprima.co.id',
    nik: 'DRV-0891',
    password: 'drv12345',
    role: 'DRIVER',
    positionTitle: 'Driver Operasional Armada',
    divisionLabel: 'Pool Operasional Armada Surabaya',
    levelBadge: 'Di Bawah Staf — Driver',
    personName: 'Agus Setiawan',
    category: 'GENERAL_STAFF_AND_DRIVER',
    pettyCashRole: null,
    moduleSummary: {
      imove: 'Driver Duties Only (Order Masuk, Checksheet Kendaraan & Defect Ticket Pribadi)',
      icrew: 'Ditolak (Khusus Pekerja HL Terdaftar & Level Staf ke Atas)',
      lpro: 'Kontrak Saya (PKWT/PKWTT Pribadi)',
      pettyCash: null,
    },
  },
  {
    id: 'pekerja_hl_slamet',
    username: 'hl.slamet',
    email: 'hl.slamet@indoprima.co.id',
    nik: 'IPG-9041',
    password: 'hl12345',
    role: 'DRIVER',
    positionTitle: 'Pekerja Harian Lepas (HL-001)',
    divisionLabel: 'GA Operational — Cleaning & Operasional Umum (Plant 2)',
    levelBadge: 'Di Bawah Staf — Pekerja HL',
    personName: 'Slamet Riyadi (Pekerja HL — HL-001)',
    category: 'GENERAL_STAFF_AND_DRIVER',
    pettyCashRole: null,
    moduleSummary: {
      imove: 'Ditolak (Bukan Driver Armada)',
      icrew: 'Pekerja HL (Hanya Tugas Harian HL-001, Check-in/Out QR, Form Kerja Wajib & Progres SOK Fase 3)',
      lpro: 'Kontrak Saya (PKWT Pribadi HL-001)',
      pettyCash: null,
    },
  },
];

export interface MyIpgSmartBrainDecision {
  role: UserRole;
  userProfile: UserProfile;
  matchedPreset: MyIpgAccountPreset;
  allowedSubDivisions: IrgaSubDivisionId[];
  modules: {
    imove: {
      allowed: boolean;
      scope: string;
      badgeLabel: string;
      description: string;
    };
    icrew: {
      allowed: boolean;
      allowedRoles: string[];
      badgeLabel: string;
      description: string;
    };
    lpro: {
      allowedCorporateLicensing: boolean;
      allowedOwnContract: boolean;
      scope: string;
      badgeLabel: string;
      description: string;
    };
    pettyCash: {
      allowed: boolean;
      pettyCashRole: PettyCashRole | null;
      badgeLabel: string;
      description: string;
      denyReason?: string;
    };
  };
}

/**
 * Otak Terpadu MY IPG (Smart Identity & Access Brain):
 * Mengevaluasi secara sinkron posisi, jabatan, level, sub-divisi, serta hak akses
 * ke 4 modul utama (I-MOVE, I-CREW & SIGAP, L-PRO, dan PETTY CASH) sejak awal login.
 */
export function evaluateMyIpgSmartBrain(
  role: UserRole,
  usernameHint?: string,
  profileOverride?: UserProfile | null
): MyIpgSmartBrainDecision {
  const userProfile = profileOverride || resolveUserProfile(role, usernameHint || '');
  const hintLower = (usernameHint || userProfile.email || userProfile.name || '').toLowerCase();

  // Cari preset yang paling cocok dengan sesi login saat ini
  let matchedPreset =
    MY_IPG_INTEGRATED_ACCOUNTS.find(
      (acc) =>
        acc.nik.toLowerCase() === (userProfile.nik || '').toLowerCase() ||
        acc.username.toLowerCase() === hintLower ||
        acc.email.toLowerCase() === hintLower
    ) ||
    MY_IPG_INTEGRATED_ACCOUNTS.find((acc) => {
      if (role === 'TOP_MANAGEMENT') {
        if (hintLower.includes('gm') || hintLower.includes('suryo') || hintLower.includes('ratna')) {
          return acc.id === 'gm_corporate';
        }
        return acc.id === 'dir_finance';
      }
      if (role === 'MANAJERIAL_IRGA_UP') {
        if (hintLower.includes('kasi') || hintLower.includes('keu') || hintLower.includes('yusuf')) {
          return acc.id === 'kasi_keu';
        }
        if (hintLower.includes('asman') || hintLower.includes('hendra')) {
          return acc.id === 'asman_ga';
        }
        return acc.id === 'manager_irga';
      }
      if (role === 'ADMIN_GA') {
        if (hintLower.includes('dedi')) {
          return acc.id === 'admin_ga_bl';
        }
        return acc.id === 'admin_ga';
      }
      if (role === 'STAF_GA') {
        if (hintLower.includes('eko')) {
          return acc.id === 'staf_ga_eko';
        }
        return acc.id === 'staf_ga_siti';
      }
      if (role === 'DRIVER') {
        if (
          hintLower.includes('hl') ||
          hintLower.includes('slamet') ||
          hintLower.includes('9041') ||
          hintLower.includes('operator')
        ) {
          return acc.id === 'pekerja_hl_slamet';
        }
        return acc.id === 'driver_armada';
      }
      return acc.role === role;
    }) ||
    MY_IPG_INTEGRATED_ACCOUNTS[0];

  const allSubs: IrgaSubDivisionId[] = [
    'GA OPERATIONAL',
    'INSURANCE & SERVICE',
    'IR-LEGAL',
    'PAYROLL & PERSONNEL',
  ];
  const allowedSubDivisions = allSubs.filter((sub) =>
    canAccessIrgaSubDivision(role, sub)
  );

  // 1. Evaluasi I-MOVE
  const imoveAuth = authorizeIMoveEntry(role, 'EMPLOYEE_SERVICE_SHORTCUT');
  const imoveScope = getIMoveScopeForRole(role);

  // 2. Evaluasi I-CREW & SIGAP
  const icrewAllowed = canAccessICrewByJobLevel(userProfile);
  const icrewRoles = getAllowedICrewRolesForAccount(userProfile);

  // 3. Evaluasi L-PRO
  const lproCorpAuth = authorizeLProAction(role, 'VIEW_LPRO');
  const lproScope = getLProScopeForRole(role);

  // 4. Evaluasi PETTY CASH (Hanya Admin GA, Staff GA, AM, M, GM, Kasi Keuangan, Dir. Finansial)
  const pettyCashAllowed = canAccessPettyCashInMyIpg(role, userProfile);
  const pettyCashAuth = authorizePettyCashEntry(role, userProfile);

  return {
    role,
    userProfile,
    matchedPreset,
    allowedSubDivisions,
    modules: {
      imove: {
        allowed: imoveAuth.allowed,
        scope: imoveScope,
        badgeLabel:
          imoveScope === 'FULL_GA_DECISION'
            ? 'Full Operator GA (21 Menu)'
            : imoveScope === 'MANAGERIAL_OVERSIGHT'
            ? 'Managerial Approval & Oversight'
            : imoveScope === 'EXECUTIVE_SUMMARY_ONLY'
            ? 'Executive Summary'
            : imoveScope === 'VEHICLE_BOOKING_ONLY'
            ? 'Vehicle Booking Only'
            : 'Driver Duties Only',
        description: matchedPreset.moduleSummary.imove,
      },
      icrew: {
        allowed: icrewAllowed,
        allowedRoles: icrewRoles,
        badgeLabel: isNonGaAdminProfile(userProfile, role)
          ? 'Fitur SOK Dihapus (Admin Non-GA)'
          : !icrewAllowed
          ? 'Akses Ditolak (< Level Staf)'
          : isAdminGaProfile(userProfile, role)
          ? 'Admin GA — Penerimaan & Pengolahan Data SOK (Tanpa Pemesanan)'
          : icrewRoles.includes('ICREW_ADMIN')
          ? 'Admin / Managerial WLA & SIGAP'
          : icrewRoles.includes('ICREW_STAFF')
          ? 'Staff Operasional WLA & SIGAP'
          : icrewRoles.includes('ICREW_VIEWER')
          ? 'Executive Viewer WLA & SIGAP'
          : 'Pemohon SOK (SIGAP Requester)',
        description: matchedPreset.moduleSummary.icrew,
      },
      lpro: {
        allowedCorporateLicensing: lproCorpAuth.allowed,
        allowedOwnContract: canAccessIrgaPortal(role),
        scope: lproScope,
        badgeLabel: lproCorpAuth.allowed
          ? lproScope === 'FULL_OPERATOR'
            ? 'Full Operator L-PRO'
            : lproScope === 'MANAGERIAL_REVIEW'
            ? 'Managerial Review L-PRO'
            : 'Strategic Oversight L-PRO'
          : 'Hanya Kontrak Saya (PKWT)',
        description: matchedPreset.moduleSummary.lpro,
      },
      pettyCash: {
        allowed: pettyCashAllowed,
        pettyCashRole: pettyCashAllowed ? matchedPreset.pettyCashRole : null,
        badgeLabel: !pettyCashAllowed
          ? 'Tidak Ada Menu & Akses Ditolak'
          : matchedPreset.pettyCashRole === 'ADMIN_GA'
          ? 'Admin GA Plant (Input, Ajukan ① & Cairkan)'
          : matchedPreset.pettyCashRole === 'STAFF_GA'
          ? 'Staff GA Plant (Input & Draft)'
          : matchedPreset.pettyCashRole === 'AM'
          ? 'AM — Approval Tahap ② & Monitoring'
          : matchedPreset.pettyCashRole === 'M'
          ? 'Manajer — Approval Tahap ② & Monitoring'
          : matchedPreset.pettyCashRole === 'GM'
          ? 'GM — Approval Tahap ② & Monitoring'
          : matchedPreset.pettyCashRole === 'KASI_KEU'
          ? 'Kasi Keuangan — Approval Tahap ③ & Monitoring'
          : 'Dir. Finansial — Approval Tahap ③ & Monitoring',
        description:
          matchedPreset.moduleSummary.pettyCash ||
          'Jabatan ini tidak memiliki menu Petty Cash dan tidak diizinkan mengakses Buku Kas Kecil di MY IPG.',
        denyReason: pettyCashAuth.reason,
      },
    },
  };
}
