import {
  UserRole,
  UserProfile,
  JobLevelNumeric,
  JobLevelCode,
  JobLevelGroup,
} from '../types';
import { LProActorRole } from '../types/lpro';
import { EMPLOYEE_DIRECTORY_BY_NIK } from '../data/mockData';


export type IrgaSubDivisionId =
  | 'IR-LEGAL'
  | 'PAYROLL & PERSONNEL'
  | 'INSURANCE & SERVICE'
  | 'GA OPERATIONAL';

export type LProScopeType =
  | 'FULL_OPERATOR'
  | 'MANAGERIAL_REVIEW'
  | 'STRATEGIC_OVERSIGHT'
  | 'EMPLOYMENT_AGREEMENT_OVERVIEW'
  | 'NONE';

export type IMoveScopeType =
  | 'FULL_GA_DECISION'
  | 'GA_ADMIN_MONITORING'
  | 'EXECUTIVE_SUMMARY_ONLY'
  | 'MANAGERIAL_OVERSIGHT'
  | 'VEHICLE_BOOKING_ONLY'
  | 'DRIVER_DUTIES_ONLY'
  | 'NONE';

export type InsuranceServiceScopeType =
  | 'MANAGERIAL_AND_EMPLOYEE'
  | 'EMPLOYEE_WORKSPACE'
  | 'NONE';

export type LProActionType =
  | 'VIEW_LPRO'
  | 'VIEW_EMPLOYMENT_AGREEMENT_PKWT'
  | 'MANAGE_CONTRACTS_INVENTORY'
  | 'INPUT_PERMIT'
  | 'VALIDATE_AND_UPLOAD_DOC'
  | 'UPDATE_RENEWAL_FOLLOWUP'
  | 'SET_PRIORITY_AND_APPROVAL'
  | 'RECORD_STRATEGIC_DECISION'
  | 'CONFIGURE_WARNING_POLICY';

export type IMoveActionType =
  | 'CREATE_VEHICLE_BOOKING'
  | 'VIEW_OWN_BOOKINGS'
  | 'VIEW_ALL_ORDERS'
  | 'APPROVE_ORDER_TIER_1'
  | 'APPROVE_ORDER_TIER_2'
  | 'REJECT_ORDER'
  | 'ASSIGN_VEHICLE_DRIVER'
  | 'MANAGE_VEHICLES_MASTER'
  | 'MANAGE_DRIVERS_MASTER'
  | 'MANAGE_MAINTENANCE_WO'
  | 'MANAGE_SYSTEM_SETTINGS';

export interface IrgaPersonalizedProgramItem {
  subDivisionId: IrgaSubDivisionId;
  subDivisionTitle: string;
  programCode: string;
  programTitle: string;
  scopeBadgeLabel: string;
  scopeDescription: string;
  allowedFeatures: string[];
}

export interface RbacPermissionMatrix {
  role: UserRole;
  staffLevel: 'STAFF_AND_ABOVE' | 'NON_STAFF_OPERATIONAL';
  canAccessMyIpgEmployeeFeatures: boolean;
  canAccessIrgaModule: boolean;
  allowedSubDivisions: IrgaSubDivisionId[];
  lproActorRole: LProActorRole | null;
  lproScope: LProScopeType;
  allowedLProActions: LProActionType[];
  canAccessIMoveWorkspace: boolean;
  imoveAccessLevel: IMoveScopeType;
  allowedIMoveMenus: string[];
  allowedIMoveActions: IMoveActionType[];
  insuranceServiceScope: InsuranceServiceScopeType;
  canAccessPayrollPersonnelAdmin: boolean;
}

export const RBAC_POLICY_MATRIX: Record<UserRole, RbacPermissionMatrix> = {
  TOP_MANAGEMENT: {
    role: 'TOP_MANAGEMENT',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    allowedSubDivisions: [
      'IR-LEGAL',
      'PAYROLL & PERSONNEL',
      'INSURANCE & SERVICE',
      'GA OPERATIONAL',
    ],
    lproActorRole: 'TOP_MANAGEMENT',
    lproScope: 'STRATEGIC_OVERSIGHT',
    allowedLProActions: [
      'VIEW_LPRO',
      'VIEW_EMPLOYMENT_AGREEMENT_PKWT',
      'RECORD_STRATEGIC_DECISION',
    ],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'EXECUTIVE_SUMMARY_ONLY',
    allowedIMoveMenus: ['Dashboard'],
    allowedIMoveActions: ['VIEW_ALL_ORDERS'],
    insuranceServiceScope: 'MANAGERIAL_AND_EMPLOYEE',
    canAccessPayrollPersonnelAdmin: true,
  },
  MANAJERIAL_IRGA_UP: {
    role: 'MANAJERIAL_IRGA_UP',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    allowedSubDivisions: [
      'IR-LEGAL',
      'PAYROLL & PERSONNEL',
      'INSURANCE & SERVICE',
      'GA OPERATIONAL',
    ],
    lproActorRole: 'IRGA_MANAGERIAL',
    lproScope: 'MANAGERIAL_REVIEW',
    allowedLProActions: [
      'VIEW_LPRO',
      'VIEW_EMPLOYMENT_AGREEMENT_PKWT',
      'MANAGE_CONTRACTS_INVENTORY',
      'SET_PRIORITY_AND_APPROVAL',
      'CONFIGURE_WARNING_POLICY',
    ],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'MANAGERIAL_OVERSIGHT',
    allowedIMoveMenus: [
      'Dashboard',
      'Tugas Tak Terduga',
      'Aturan Sistem',
      'Role & Hak Akses',
      'Audit Log',
    ],
    allowedIMoveActions: [
      'CREATE_VEHICLE_BOOKING',
      'VIEW_OWN_BOOKINGS',
      'VIEW_ALL_ORDERS',
      'APPROVE_ORDER_TIER_1',
      'APPROVE_ORDER_TIER_2',
      'REJECT_ORDER',
      'ASSIGN_VEHICLE_DRIVER',
      'MANAGE_MAINTENANCE_WO',
      'MANAGE_SYSTEM_SETTINGS',
    ],
    insuranceServiceScope: 'MANAGERIAL_AND_EMPLOYEE',
    canAccessPayrollPersonnelAdmin: true,
  },
  IR_LEGAL_STAFF: {
    role: 'IR_LEGAL_STAFF',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    // IR-Legal Staff: Full operator on IR-LEGAL (L-PRO), employee Insurance & Service workspace,
    // and general staff-level Vehicle Booking in GA OPERATIONAL (I-MOVE) without fleet admin access.
    allowedSubDivisions: ['IR-LEGAL', 'INSURANCE & SERVICE', 'GA OPERATIONAL'],
    lproActorRole: 'IR_LEGAL_STAFF',
    lproScope: 'FULL_OPERATOR',
    allowedLProActions: [
      'VIEW_LPRO',
      'VIEW_EMPLOYMENT_AGREEMENT_PKWT',
      'MANAGE_CONTRACTS_INVENTORY',
      'INPUT_PERMIT',
      'VALIDATE_AND_UPLOAD_DOC',
      'UPDATE_RENEWAL_FOLLOWUP',
      'CONFIGURE_WARNING_POLICY',
    ],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'VEHICLE_BOOKING_ONLY',
    allowedIMoveMenus: ['Buat Order Baru', 'Order Masuk'],
    allowedIMoveActions: ['CREATE_VEHICLE_BOOKING', 'VIEW_OWN_BOOKINGS'],
    insuranceServiceScope: 'EMPLOYEE_WORKSPACE',
    canAccessPayrollPersonnelAdmin: false,
  },
  STAF_GA: {
    role: 'STAF_GA',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    // Staf GA (Siti Aminah / Eko Prasetyo): Kontrol Operasional & Dispatcher di GA OPERATIONAL (I-MOVE & I-CREW),
    // employee workspace di INSURANCE & SERVICE, dan Kontrak Saya di IR-LEGAL (tanpa konfigurasi Master Sistem/RBAC).
    allowedSubDivisions: ['GA OPERATIONAL', 'INSURANCE & SERVICE', 'IR-LEGAL'],
    lproActorRole: null,
    lproScope: 'EMPLOYMENT_AGREEMENT_OVERVIEW',
    allowedLProActions: ['VIEW_EMPLOYMENT_AGREEMENT_PKWT'],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'FULL_GA_DECISION',
    allowedIMoveMenus: [
      'Dashboard',
      'Buat Order Baru',
      'Order Masuk',
      'Smart Assignment',
      'Peta Jadwal Per Jam',
      'Cek Kesediaan',
      'Multi-Trip & Rute',
      'Live Tracking',
      'Tugas Tak Terduga',
      'Data Kendaraan',
      'Data Driver',
      'Checksheet Kendaraan',
      'Defect Ticket',
      'Pengingat Preventif',
      'Work Order & Service',
      'Laporan & Analitik',
      'Kepuasan & Keluhan',
      'Audit Log',
    ],
    allowedIMoveActions: [
      'CREATE_VEHICLE_BOOKING',
      'VIEW_OWN_BOOKINGS',
      'VIEW_ALL_ORDERS',
      'APPROVE_ORDER_TIER_1',
      'REJECT_ORDER',
      'ASSIGN_VEHICLE_DRIVER',
      'MANAGE_MAINTENANCE_WO',
    ],
    insuranceServiceScope: 'EMPLOYEE_WORKSPACE',
    canAccessPayrollPersonnelAdmin: false,
  },
  ADMIN_GA: {
    role: 'ADMIN_GA',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    // Admin GA (Budi Santoso, S.T.): Full Admin access across GA OPERATIONAL (I-MOVE & I-CREW),
    // INSURANCE & SERVICE, and IR-LEGAL (L-PRO).
    allowedSubDivisions: ['GA OPERATIONAL', 'INSURANCE & SERVICE', 'IR-LEGAL'],
    lproActorRole: null,
    lproScope: 'EMPLOYMENT_AGREEMENT_OVERVIEW',
    allowedLProActions: ['VIEW_EMPLOYMENT_AGREEMENT_PKWT'],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'FULL_GA_DECISION',
    allowedIMoveMenus: [
      'Dashboard',
      'Buat Order Baru',
      'Order Masuk',
      'Smart Assignment',
      'Peta Jadwal Per Jam',
      'Cek Kesediaan',
      'Multi-Trip & Rute',
      'Live Tracking',
      'Tugas Tak Terduga',
      'Data Kendaraan',
      'Data Driver',
      'Checksheet Kendaraan',
      'Defect Ticket',
      'Pengingat Preventif',
      'Work Order & Service',
      'Laporan & Analitik',
      'Kepuasan & Keluhan',
      'Master Data',
      'Role & Hak Akses',
      'Aturan Sistem',
      'Audit Log',
    ],
    allowedIMoveActions: [
      'CREATE_VEHICLE_BOOKING',
      'VIEW_OWN_BOOKINGS',
      'VIEW_ALL_ORDERS',
      'APPROVE_ORDER_TIER_1',
      'APPROVE_ORDER_TIER_2',
      'REJECT_ORDER',
      'ASSIGN_VEHICLE_DRIVER',
      'MANAGE_VEHICLES_MASTER',
      'MANAGE_DRIVERS_MASTER',
      'MANAGE_MAINTENANCE_WO',
      'MANAGE_SYSTEM_SETTINGS',
    ],
    insuranceServiceScope: 'MANAGERIAL_AND_EMPLOYEE',
    canAccessPayrollPersonnelAdmin: false,
  },
  PEMESAN: {
    role: 'PEMESAN',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    allowedSubDivisions: ['GA OPERATIONAL', 'INSURANCE & SERVICE', 'IR-LEGAL'],
    lproActorRole: null,
    lproScope: 'EMPLOYMENT_AGREEMENT_OVERVIEW',
    allowedLProActions: ['VIEW_EMPLOYMENT_AGREEMENT_PKWT'],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'VEHICLE_BOOKING_ONLY',
    allowedIMoveMenus: ['Buat Order Baru', 'Order Masuk'],
    allowedIMoveActions: ['CREATE_VEHICLE_BOOKING', 'VIEW_OWN_BOOKINGS'],
    insuranceServiceScope: 'EMPLOYEE_WORKSPACE',
    canAccessPayrollPersonnelAdmin: false,
  },
  DRIVER: {
    role: 'DRIVER',
    staffLevel: 'NON_STAFF_OPERATIONAL',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    allowedSubDivisions: ['GA OPERATIONAL', 'INSURANCE & SERVICE', 'IR-LEGAL'],
    lproActorRole: null,
    lproScope: 'EMPLOYMENT_AGREEMENT_OVERVIEW',
    allowedLProActions: ['VIEW_EMPLOYMENT_AGREEMENT_PKWT'],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'DRIVER_DUTIES_ONLY',
    allowedIMoveMenus: ['Order Masuk', 'Checksheet Kendaraan', 'Defect Ticket'],
    allowedIMoveActions: ['VIEW_OWN_BOOKINGS'],
    insuranceServiceScope: 'EMPLOYEE_WORKSPACE',
    canAccessPayrollPersonnelAdmin: false,
  },
};

export function canAccessIrgaPortal(role: UserRole): boolean {
  return RBAC_POLICY_MATRIX[role]?.canAccessIrgaModule ?? false;
}

export function canAccessIrgaSubDivision(
  role: UserRole,
  subDivisionId: IrgaSubDivisionId
): boolean {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy || !policy.canAccessIrgaModule) return false;
  return policy.allowedSubDivisions.includes(subDivisionId);
}

export function getLProActorForRole(role: UserRole): LProActorRole | null {
  return RBAC_POLICY_MATRIX[role]?.lproActorRole ?? null;
}

export function getLProScopeForRole(role: UserRole): LProScopeType {
  return RBAC_POLICY_MATRIX[role]?.lproScope ?? 'NONE';
}

export function getIMoveScopeForRole(role: UserRole): IMoveScopeType {
  return RBAC_POLICY_MATRIX[role]?.imoveAccessLevel ?? 'NONE';
}

export function getInsuranceServiceScopeForRole(
  role: UserRole
): InsuranceServiceScopeType {
  return RBAC_POLICY_MATRIX[role]?.insuranceServiceScope ?? 'NONE';
}

export function isIMoveMenuAllowedForRole(menu: string, role: UserRole): boolean {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy || !policy.canAccessIMoveWorkspace) return false;
  if (
    ['L-PRO', 'Pelaporan Perusahaan', 'LKPM', 'WLKP', 'SIINAS'].includes(menu)
  ) {
    return ['TOP_MANAGEMENT', 'MANAJERIAL_IRGA_UP', 'IR_LEGAL_STAFF'].includes(
      role
    );
  }
  return policy.allowedIMoveMenus.includes(menu);
}

export function getDefaultIMoveMenuForRole(role: UserRole): string {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy) return 'Dashboard';
  if (policy.imoveAccessLevel === 'VEHICLE_BOOKING_ONLY') {
    return 'Buat Order Baru';
  }
  if (policy.imoveAccessLevel === 'DRIVER_DUTIES_ONLY') {
    return 'Order Masuk';
  }
  return 'Dashboard';
}

export function authorizeLProAction(
  role: UserRole,
  action: LProActionType
): { allowed: boolean; reason?: string } {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy || !policy.canAccessIrgaModule) {
    return {
      allowed: false,
      reason: 'Akses ditolak: Role Anda tidak memiliki otorisasi ke modul Divisi IRGA.',
    };
  }
  if (!policy.allowedSubDivisions.includes('IR-LEGAL')) {
    return {
      allowed: false,
      reason:
        'Akses ditolak: Role Anda tidak memiliki otorisasi pada sub-divisi IR-LEGAL (L-PRO).',
    };
  }
  if (!policy.allowedLProActions.includes(action)) {
    return {
      allowed: false,
      reason:
        policy.lproScope === 'EMPLOYMENT_AGREEMENT_OVERVIEW'
          ? 'Akses dibatasi (RBAC): Sebagai karyawan staf umum, akses L-PRO Anda dibatasi hanya pada Employment Agreement Overview (PKWT / PKWTT). Manajemen perizinan korporat hanya untuk personel IR-Legal & Manajerial.'
          : `Akses ditolak: Fungsi "${action}" tidak diizinkan untuk role ${role}.`,
    };
  }
  return { allowed: true };
}

export function authorizeIMoveEntry(
  role: UserRole,
  entrySource: 'IRGA_GA_OPERATIONAL' | 'EMPLOYEE_SERVICE_SHORTCUT'
): { allowed: boolean; reason?: string } {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy || !policy.canAccessIMoveWorkspace) {
    return {
      allowed: false,
      reason:
        'Akses ditolak: Role Anda tidak memiliki hak akses ke layanan kendaraan I-MOVE.',
    };
  }
  if (entrySource === 'IRGA_GA_OPERATIONAL') {
    if (
      !policy.canAccessIrgaModule ||
      !policy.allowedSubDivisions.includes('GA OPERATIONAL')
    ) {
      return {
        allowed: false,
        reason:
          'Akses ditolak: Anda tidak memiliki otorisasi untuk membuka sub-divisi GA OPERATIONAL melalui portal IRGA.',
      };
    }
  }
  return { allowed: true };
}

/**
 * Otorisasi Buku Kas Kecil (Petty Cash) di dalam MY IPG -> IRGA -> GA OPERATIONAL:
 * HANYA boleh dilihat dan diakses oleh:
 * 1. GA Operational: Admin GA ('ADMIN_GA') & Staff GA ('STAF_GA')
 * 2. Pejabat Approval & Pemantauan HQ: AM, M, GM, Kasi Keuangan, Dir. Finansial
 *    ('MANAJERIAL_IRGA_UP' & 'TOP_MANAGEMENT')
 *
 * Role selain mereka (seperti 'IR_LEGAL_STAFF', 'PEMESAN' / Staf Umum, 'DRIVER' / Non-Staf)
 * TIDAK memiliki menu Petty Cash dan TIDAK BISA mengaksesnya di fitur MY IPG.
 */
export function canAccessPettyCashInMyIpg(
  role: UserRole,
  _userProfile?: UserProfile | null
): boolean {
  return (
    role === 'ADMIN_GA' ||
    role === 'STAF_GA' ||
    role === 'MANAJERIAL_IRGA_UP' ||
    role === 'TOP_MANAGEMENT'
  );
}

export function authorizePettyCashEntry(
  role: UserRole,
  userProfile?: UserProfile | null
): { allowed: boolean; reason?: string } {
  if (!canAccessPettyCashInMyIpg(role, userProfile)) {
    return {
      allowed: false,
      reason:
        'Akses Ditolak (RBAC): Fitur Buku Kas Kecil (Petty Cash) hanya ada pada GA Operational (Admin/Staff GA) serta AM, M, GM, Kasi Keuangan, dan Dir. Finansial.',
    };
  }
  return { allowed: true };
}

export function authorizeIMoveAction(
  role: UserRole,
  action: IMoveActionType
): { allowed: boolean; reason?: string } {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy || !policy.canAccessIMoveWorkspace) {
    return {
      allowed: false,
      reason: 'Akses ditolak (RBAC): Anda tidak memiliki akses ke modul I-MOVE.',
    };
  }
  if (!policy.allowedIMoveActions.includes(action)) {
    return {
      allowed: false,
      reason:
        policy.imoveAccessLevel === 'VEHICLE_BOOKING_ONLY'
          ? 'Akses Ditolak (RBAC): Hak akses I-MOVE Anda hanya mencakup Pemesanan Kendaraan (Vehicle Booking Only). Fungsi administrasi armada, master data, pemeliharaan, dan persetujuan dikhususkan bagi personel GA & Manajerial.'
          : `Akses Ditolak (RBAC): Tindakan "${action}" tidak diizinkan untuk role ${role}.`,
    };
  }
  return { allowed: true };
}

export function getIrgaPersonalizedMenuForRole(
  role: UserRole,
  department?: string
): IrgaPersonalizedProgramItem[] {
  const policy = RBAC_POLICY_MATRIX[role];
  if (!policy || !policy.canAccessIrgaModule) return [];

  const items: IrgaPersonalizedProgramItem[] = [];

  if (policy.allowedSubDivisions.includes('GA OPERATIONAL')) {
    const isBookingOnly = policy.imoveAccessLevel === 'VEHICLE_BOOKING_ONLY';
    const isExecOnly = policy.imoveAccessLevel === 'EXECUTIVE_SUMMARY_ONLY';
    items.push({
      subDivisionId: 'GA OPERATIONAL',
      subDivisionTitle: 'GA OPERATIONAL',
      programCode: 'I-MOVE',
      programTitle: isBookingOnly
        ? 'I-MOVE — Vehicle Booking Only (Pemesanan Kendaraan Dinas)'
        : isExecOnly
        ? 'I-MOVE — Executive Fleet Summary (View-Only)'
        : 'I-MOVE — Vehicle Management & Monitoring Service',
      scopeBadgeLabel: isBookingOnly
        ? 'Vehicle Booking Only'
        : isExecOnly
        ? 'Ringkasan Eksekutif'
        : 'Full Operational & Fleet Management',
      scopeDescription: isBookingOnly
        ? `Akses pemesanan kendaraan operasional & pemantauan status Order Saya untuk ${
            department || 'Staf Departemen'
          } (tanpa akses master kendaraan, administrasi driver, monitoring armada, maintenance, atau approval GA).`
        : 'Manajemen pemesanan kendaraan operasional, Smart Assignment, Peta Jadwal Per Jam, Live Tracking, Tugas Tak Terduga, Checksheet, dan Pemeliharaan Armada.',
      allowedFeatures: isBookingOnly
        ? ['Buat Order Baru (Vehicle Booking)', 'Order Saya (Status Pengajuan & SPJ)']
        : policy.allowedIMoveMenus,
    });
  }

  if (policy.allowedSubDivisions.includes('INSURANCE & SERVICE')) {
    const isManagerial = policy.insuranceServiceScope === 'MANAGERIAL_AND_EMPLOYEE';
    items.push({
      subDivisionId: 'INSURANCE & SERVICE',
      subDivisionTitle: 'INSURANCE & SERVICE',
      programCode: 'INS-SRV',
      programTitle: isManagerial
        ? 'Employee Insurance, BPJS & Corporate Facility Governance'
        : 'Employee Insurance, BPJS & General Facility Workspace',
      scopeBadgeLabel: isManagerial
        ? 'Monitoring & Layanan Kepesertaan'
        : 'Workspace Sesuai Hak Akses Staf',
      scopeDescription: isManagerial
        ? 'Monitoring kepesertaan BPJS Kesehatan, BPJS Ketenagakerjaan, asuransi kesehatan korporat, serta pengelolaan fasilitas layanan karyawan.'
        : `Workspace layanan asuransi karyawan (BPJS Kesehatan & Ketenagakerjaan, Inhealth Korporat) dan fasilitas umum sesuai hak akses ${
            department || 'Karyawan'
          }.`,
      allowedFeatures: isManagerial
        ? [
            'Rekap Kepesertaan BPJS & Inhealth Divisi',
            'Monitoring Klaim & Layanan Fasilitas',
            'Kartu Kepesertaan & Klaim Mandiri',
          ]
        : [
            'Status Kepesertaan BPJS Kesehatan & Ketenagakerjaan',
            'Manfaat Asuransi Kesehatan & Fasilitas Staf',
            'Pengajuan Layanan Fasilitas Karyawan',
          ],
    });
  }

  if (policy.allowedSubDivisions.includes('IR-LEGAL')) {
    const isPkwtOnly = policy.lproScope === 'EMPLOYMENT_AGREEMENT_OVERVIEW';
    const canManageKontrak = policy.allowedLProActions.includes(
      'MANAGE_CONTRACTS_INVENTORY'
    );
    if (!isPkwtOnly) {
      items.push({
        subDivisionId: 'IR-LEGAL',
        subDivisionTitle: 'IR-LEGAL',
        programCode: 'L-PRO',
        programTitle: 'L-PRO — Licensing & Permit Early Warning System',
        scopeBadgeLabel:
          policy.lproScope === 'FULL_OPERATOR'
            ? 'Operator Perizinan L-PRO'
            : 'Oversight Perizinan & Kepatuhan Legal',
        scopeDescription:
          'Sistem peringatan dini perizinan operasional, K3, lingkungan, perjanjian korporat, hubungan industrial, dan evaluasi risiko kepatuhan.',
        allowedFeatures: [
          'Dashboard & Monitoring Perizinan Korporat',
          'Early Warning System & Tindak Lanjut Pembaruan',
        ],
      });
    }
    items.push({
      subDivisionId: 'IR-LEGAL',
      subDivisionTitle: 'IR-LEGAL',
      programCode: 'Kontrak saya',
      programTitle: 'Kontrak saya',
      scopeBadgeLabel: canManageKontrak
        ? 'Kontrak saya & Inventory (Manajemen Kontrak)'
        : 'Kontrak saya & Riwayat Kontrak',
      scopeDescription:
        'Menu Kontrak saya tersendiri di dalam fitur IR-LEGAL untuk seluruh level karyawan.',
      allowedFeatures: canManageKontrak
        ? [
            'Kontrak saya',
            'Riwayat Kontrak',
            'Inventory (Manajemen Kontrak)',
          ]
        : ['Kontrak saya', 'Riwayat Kontrak'],
    });
  }

  if (policy.allowedSubDivisions.includes('PAYROLL & PERSONNEL')) {
    items.push({
      subDivisionId: 'PAYROLL & PERSONNEL',
      subDivisionTitle: 'PAYROLL & PERSONNEL',
      programCode: 'PAY-PERS',
      programTitle: 'Compensation, Benefits & Personnel Administration',
      scopeBadgeLabel: 'Feature Development in Progress',
      scopeDescription:
        'Administrasi kepersonaliaan terpusat dan manajemen kompensasi divisi IRGA (sedang dalam tahap pengembangan).',
      allowedFeatures: ['Feature Development in Progress'],
    });
  }

  return items;
}

/**
 * Verifies authorization against both the local policy engine and the backend API (`/api/rbac/authorize`).
 * Ensures hiding a menu in the frontend is backed by server-side & service-level validation.
 */
export async function verifyBackendAuthorization(params: {
  role: UserRole;
  department?: string;
  nik?: string;
  resource: 'IRGA_SUBDIVISION' | 'IMOVE_ACTION' | 'LPRO_ACTION';
  target: string;
}): Promise<{ allowed: boolean; reason?: string }> {
  try {
    const res = await fetch('/api/rbac/authorize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': params.role,
        'x-user-department': params.department || '',
        'x-user-nik': params.nik || '',
      },
      body: JSON.stringify(params),
    });
    if (res.ok || res.status === 403) {
      const data = await res.json();
      return { allowed: Boolean(data.allowed), reason: data.reason };
    }
  } catch {
    // Fallback to deterministic policy matrix if backend endpoint is unreachable
  }

  if (params.resource === 'IRGA_SUBDIVISION') {
    const ok = canAccessIrgaSubDivision(params.role, params.target as IrgaSubDivisionId);
    return {
      allowed: ok,
      reason: ok
        ? undefined
        : `Akses ke sub-divisi ${params.target} ditolak untuk role ${params.role}.`,
    };
  }
  if (params.resource === 'IMOVE_ACTION') {
    return authorizeIMoveAction(params.role, params.target as IMoveActionType);
  }
  if (params.resource === 'LPRO_ACTION') {
    return authorizeLProAction(params.role, params.target as LProActionType);
  }
  return { allowed: false, reason: 'Resource tidak dikenali.' };
}

// =============================================================================
// KENDALI AKSES BERDASARKAN LEVEL JABATAN — MODUL I-CREW (LAPISAN TAMBAHAN)
// Sumber Kebenaran Tunggal: Akun Login > Identitas > Level > Role > Menu > Data
// =============================================================================

export type ICrewFeatureGateKey =
  | 'BERANDA_WLA'
  | 'PART1_MASTER_DATA'
  | 'PART2_JOBDESK_SOP_FORM'
  | 'PART3_PENUGASAN_DIGITAL'
  | 'PART4_LAPORAN_WLA'
  | 'PART5_BIAYA_KPI'
  | 'PART6_DASHBOARD_IMOVE'
  | 'ADDENDUM_V2_PERBANTUAN_HL'
  | 'PART7_PRESENSI_QR_RATING';

export interface ICrewFeatureGateRow {
  key: ICrewFeatureGateKey;
  label: string;
  staf: boolean; // Level 1 (Staf)
  topManagerialDivisi: boolean; // Level 2 (Asisten Manajer) & Level 3 (Manajer)
  topManagement: boolean; // Level 4 (General Manajer) & Level 5 (Direktur)
  belowStaf: boolean; // Di bawah Staf (Operator, Pekerja HL, Satpam, Driver, Cleaning, dsb.)
}

export const ICREW_FEATURE_GATE_MATRIX: ICrewFeatureGateRow[] = [
  {
    key: 'BERANDA_WLA',
    label: 'Beranda & WLA',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART1_MASTER_DATA',
    label: 'PART 1 Master data & fondasi',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART2_JOBDESK_SOP_FORM',
    label: 'PART 2 Jobdesk, SOP, Form Kerja & Korlap Input',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART3_PENUGASAN_DIGITAL',
    label: 'PART 3 Penugasan digital',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART4_LAPORAN_WLA',
    label: 'PART 4 Laporan & WLA (termasuk WLA Perorang)',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART5_BIAYA_KPI',
    label: 'PART 5 Biaya, Rekonsiliasi & Usulan, Penilaian KPI',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART6_DASHBOARD_IMOVE',
    label: 'PART 6 Dashboard eksekutif & integrasi I-MOVE',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'ADDENDUM_V2_PERBANTUAN_HL',
    label: 'Addendum v2 Perbantuan HL',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
  {
    key: 'PART7_PRESENSI_QR_RATING',
    label: 'PART 7A-7B Presensi QR, rating, integrasi',
    staf: true,
    topManagerialDivisi: true,
    topManagement: true,
    belowStaf: false,
  },
];

export interface ICrewLevelExceptionRule {
  id: string;
  nik: string;
  employee_name: string;
  job_title: string;
  allowed_icrew_roles: string[];
  allowed_features: ICrewFeatureGateKey[] | 'ALL';
  reason: string;
  active: boolean;
  created_at: string;
  created_by: string;
}

const ICREW_LEVEL_EXCEPTIONS_STORAGE_KEY = 'my_ipg_icrew_level_exceptions_v1';

export function getStoredICrewLevelExceptions(): ICrewLevelExceptionRule[] {
  try {
    const raw = localStorage.getItem(ICREW_LEVEL_EXCEPTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredICrewLevelExceptions(
  rules: ICrewLevelExceptionRule[]
): void {
  try {
    localStorage.setItem(
      ICREW_LEVEL_EXCEPTIONS_STORAGE_KEY,
      JSON.stringify(rules)
    );
  } catch {
    // Ignore storage write errors
  }
}

export function mapICrewMenuToFeatureGate(menuId: string): ICrewFeatureGateKey {
  switch (menuId) {
    case 'beranda':
      return 'BERANDA_WLA';
    case 'supplier':
    case 'site_shift':
    case 'manpower':
      return 'PART1_MASTER_DATA';
    case 'jobdesk':
    case 'jobdesk_site':
    case 'sop_wi':
    case 'form_kerja':
    case 'coverage_matrix':
      return 'PART2_JOBDESK_SOP_FORM';
    case 'penugasan_kerja':
    case 'monitoring_hari_ini':
      return 'PART3_PENUGASAN_DIGITAL';
    case 'wla_analysis':
    case 'wla_perorang':
    case 'laporan_kerja':
      return 'PART4_LAPORAN_WLA';
    case 'kpi_penilaian':
    case 'biaya_rekonsiliasi':
      return 'PART5_BIAYA_KPI';
    case 'perbantuan_hl':
      return 'ADDENDUM_V2_PERBANTUAN_HL';
    case 'rbac_config':
    case 'erd_schema':
    case 'audit_log':
    default:
      return 'BERANDA_WLA';
  }
}

export interface SynchronizedJobLevelIdentity {
  validIdentity: boolean;
  nik: string;
  jobLevel: JobLevelNumeric | null;
  jobLevelCode: JobLevelCode;
  jobLevelLabel: string;
  jobLevelGroup: JobLevelGroup;
  jobLevelGroupLabel: string;
}

/**
 * Mengambil sumber level jabatan dari identitas SSO MY IPG (NIK format IPG-xxxx -> profil karyawan -> jabatan/level).
 * Jika level tidak terbaca atau kosong, tolak akses (default deny).
 */
export function resolveSynchronizedJobLevel(
  userProfile?: UserProfile | null
): SynchronizedJobLevelIdentity {
  if (!userProfile || !userProfile.nik || !userProfile.nik.trim()) {
    return {
      validIdentity: false,
      nik: '',
      jobLevel: null,
      jobLevelCode: 'DI_BAWAH_STAF',
      jobLevelLabel: 'Tidak Terbaca / Kosong (Default Deny)',
      jobLevelGroup: 'DI_BAWAH_STAF',
      jobLevelGroupLabel: 'Identitas Level Kosong (Default Deny)',
    };
  }

  const normalizedNik = userProfile.nik.trim().toUpperCase();
  const directoryEntry = EMPLOYEE_DIRECTORY_BY_NIK[normalizedNik];

  // Utamakan data direktori SSO berdasarkan NIK IPG-xxxx, fallback ke field userProfile bila valid
  const levelNum =
    typeof directoryEntry?.jobLevel === 'number'
      ? directoryEntry.jobLevel
      : typeof userProfile.jobLevel === 'number'
      ? userProfile.jobLevel
      : null;

  const isIpgNikFormat = /^IPG-\d{4}$/i.test(normalizedNik);

  if (levelNum === null || levelNum === undefined) {
    return {
      validIdentity: false,
      nik: normalizedNik,
      jobLevel: null,
      jobLevelCode: 'DI_BAWAH_STAF',
      jobLevelLabel: 'Tidak Terbaca / Kosong (Default Deny)',
      jobLevelGroup: 'DI_BAWAH_STAF',
      jobLevelGroupLabel: 'Identitas Level Kosong (Default Deny)',
    };
  }

  // Non-IPG-xxxx NIK (seperti DRV-0891) atau level < 1 dikategorikan Di bawah Staf
  if (!isIpgNikFormat || levelNum < 1) {
    return {
      validIdentity: true,
      nik: normalizedNik,
      jobLevel: 0,
      jobLevelCode: 'DI_BAWAH_STAF',
      jobLevelLabel:
        directoryEntry?.jobLevelLabel ||
        userProfile.jobLevelLabel ||
        'Di bawah Staf (Operator / Pekerja HL / Driver / Non-Staf)',
      jobLevelGroup: 'DI_BAWAH_STAF',
      jobLevelGroupLabel:
        directoryEntry?.jobLevelGroupLabel ||
        userProfile.jobLevelGroupLabel ||
        'Di bawah Staf (Non-Staf Operasional)',
    };
  }

  const code: JobLevelCode =
    directoryEntry?.jobLevelCode ||
    userProfile.jobLevelCode ||
    (levelNum === 5
      ? 'DIREKTUR'
      : levelNum === 4
      ? 'GENERAL_MANAJER'
      : levelNum === 3
      ? 'MANAJER'
      : levelNum === 2
      ? 'ASISTEN_MANAJER'
      : 'STAF');

  const group: JobLevelGroup =
    directoryEntry?.jobLevelGroup ||
    userProfile.jobLevelGroup ||
    (levelNum >= 4
      ? 'TOP_MANAGEMENT'
      : levelNum >= 2
      ? 'TOP_MANAGERIAL_DIVISI'
      : 'STAF');

  const label =
    directoryEntry?.jobLevelLabel ||
    userProfile.jobLevelLabel ||
    (levelNum === 5
      ? 'Level 5 — Direktur'
      : levelNum === 4
      ? 'Level 4 — General Manajer'
      : levelNum === 3
      ? 'Level 3 — Manajer'
      : levelNum === 2
      ? 'Level 2 — Asisten Manajer'
      : 'Level 1 — Staf');

  const groupLabel =
    directoryEntry?.jobLevelGroupLabel ||
    userProfile.jobLevelGroupLabel ||
    (group === 'TOP_MANAGEMENT'
      ? 'Top Management (GM & Direktur)'
      : group === 'TOP_MANAGERIAL_DIVISI'
      ? 'Top Managerial Divisi (Asman & Manajer)'
      : 'Staf');

  return {
    validIdentity: true,
    nik: normalizedNik,
    jobLevel: levelNum as JobLevelNumeric,
    jobLevelCode: code,
    jobLevelLabel: label,
    jobLevelGroup: group,
    jobLevelGroupLabel: groupLabel,
  };
}

export interface ICrewJobLevelEvaluation {
  allowed: boolean;
  identity: SynchronizedJobLevelIdentity;
  featureKey: ICrewFeatureGateKey;
  featureLabel: string;
  matchedException: ICrewLevelExceptionRule | null;
  denyReason?: string;
}

export function isPekerjaHLProfile(userProfile?: UserProfile | null): boolean {
  if (!userProfile) return false;
  const nik = (userProfile.nik || '').trim().toUpperCase();
  const name = (userProfile.name || '').toLowerCase();
  const email = (userProfile.email || '').toLowerCase();
  const title = (userProfile.roleTitle || '').toLowerCase();
  return (
    nik === 'IPG-9041' ||
    nik.startsWith('HL-') ||
    name.includes('pekerja hl') ||
    name.includes('hl-0') ||
    name.includes('slamet riyadi') ||
    email.startsWith('hl.') ||
    email.includes('operator.hl') ||
    title.includes('pekerja harian lepas') ||
    title.includes('pekerja hl')
  );
}

/**
 * Mengecek apakah profil pengguna adalah jabatan Admin GA (Sub-Divisi GA Operational).
 * Admin GA diperbolehkan mengakses SOK/SIGAP khusus untuk menerima order & mengolah data,
 * namun TIDAK diperbolehkan melakukan pemesanan/pembuatan order SOK.
 */
export function isAdminGaProfile(
  userProfile?: UserProfile | null,
  role?: UserRole
): boolean {
  if (role === 'ADMIN_GA' || userProfile?.role === 'ADMIN_GA') {
    return true;
  }
  if (!userProfile) return false;
  const nik = (userProfile.nik || '').trim().toUpperCase();
  const title = (userProfile.roleTitle || '').toLowerCase();
  const levelLabel = (userProfile.jobLevelLabel || '').toLowerCase();
  const email = (userProfile.email || '').toLowerCase();
  return (
    nik === 'IPG-0452' ||
    nik === 'IPG-0455' ||
    email === 'admin.ga@indoprima.co.id' ||
    email === 'dedi.pratama@indoprima.co.id' ||
    title.includes('admin ga') ||
    title.includes('admin general affairs') ||
    levelLabel.includes('admin ga')
  );
}

/**
 * Mengecek apakah profil pengguna adalah jabatan ADMIN (seluruh jabatan Admin:
 * baik Admin GA, Admin IR-Legal, maupun jabatan Admin lainnya).
 */
export function isAdminPositionProfile(
  userProfile?: UserProfile | null,
  role?: UserRole
): boolean {
  if (isAdminGaProfile(userProfile, role)) {
    return true;
  }
  if (!userProfile) return false;
  const nik = (userProfile.nik || '').trim().toUpperCase();
  const title = (userProfile.roleTitle || '').toLowerCase();
  const levelLabel = (userProfile.jobLevelLabel || '').toLowerCase();
  const email = (userProfile.email || '').toLowerCase();
  const name = (userProfile.name || '').toLowerCase();

  return (
    nik === 'IPG-21-0058' ||
    /\badmin\b/i.test(title) ||
    /\badmin\b/i.test(levelLabel) ||
    /\badmin\b/i.test(name) ||
    email.startsWith('admin.') ||
    email.includes('.admin@')
  );
}

/**
 * Mengecek apakah profil pengguna adalah jabatan Admin NON-GA (misal Admin IR-Legal, dsb.).
 * Seluruh jabatan Admin selain Admin GA dihapus akses fitur SOK-nya secara penuh.
 */
export function isNonGaAdminProfile(
  userProfile?: UserProfile | null,
  role?: UserRole
): boolean {
  return (
    isAdminPositionProfile(userProfile, role) &&
    !isAdminGaProfile(userProfile, role)
  );
}

/**
 * Mengecek apakah pengguna berhak melakukan pemesanan / pembuatan order SOK baru.
 * ATURAN MUTLAK:
 * - Seluruh jabatan ADMIN (termasuk Admin GA dan Admin Non-GA) TIDAK DIBERIKAN AKSES
 *   untuk melakukan pemesanan/order SOK.
 * - Admin GA hanya bertugas menerima order masuk dan mengolah data SOK.
 */
export function canCreateSokOrder(
  userProfile?: UserProfile | null,
  role?: UserRole
): boolean {
  if (isAdminPositionProfile(userProfile, role)) {
    return false;
  }
  const effectiveRole = role || userProfile?.role;
  if (
    effectiveRole === 'ADMIN_GA' ||
    effectiveRole === 'DRIVER' ||
    effectiveRole === 'TOP_MANAGEMENT'
  ) {
    return false;
  }
  if (isPekerjaHLProfile(userProfile)) {
    return false;
  }
  return canAccessICrewByJobLevel(userProfile);
}

/**
 * Mengevaluasi gerbang level jabatan sebelum role I-CREW dinilai:
 * Akses efektif = (level jabatan >= Staf ATAU Pekerja HL untuk eksekusi tugas pribadinya ATAU masuk daftar pengecualian khusus aktif)
 * DAN BUKAN jabatan Admin Non-GA.
 */
export function evaluateICrewJobLevelAccess(
  userProfile?: UserProfile | null,
  featureKey: ICrewFeatureGateKey = 'BERANDA_WLA',
  exceptions?: ICrewLevelExceptionRule[]
): ICrewJobLevelEvaluation {
  const identity = resolveSynchronizedJobLevel(userProfile);
  const gateRow =
    ICREW_FEATURE_GATE_MATRIX.find((r) => r.key === featureKey) ||
    ICREW_FEATURE_GATE_MATRIX[0];

  // ATURAN RBAC SOK ADMIN: Hapus fitur SOK untuk seluruh jabatan Admin kecuali Admin GA
  if (isNonGaAdminProfile(userProfile)) {
    return {
      allowed: false,
      identity,
      featureKey,
      featureLabel: gateRow.label,
      matchedException: null,
      denyReason:
        'Akses Ditolak (RBAC): Fitur SOK / SIGAP dihapus untuk seluruh jabatan Admin selain Admin GA.',
    };
  }

  const activeExceptions = (exceptions ?? getStoredICrewLevelExceptions()).filter(
    (ex) => ex.active && ex.nik.trim().toUpperCase() === identity.nik
  );

  const matchedException =
    activeExceptions.find(
      (ex) =>
        ex.allowed_features === 'ALL' ||
        (Array.isArray(ex.allowed_features) &&
          ex.allowed_features.includes(featureKey))
    ) || null;

  if (!identity.validIdentity || identity.jobLevel === null) {
    return {
      allowed: false,
      identity,
      featureKey,
      featureLabel: gateRow.label,
      matchedException: null,
      denyReason:
        'Akses Ditolak: Identitas atau level jabatan SSO tidak terbaca/kosong (Default Deny).',
    };
  }

  if (matchedException) {
    return {
      allowed: true,
      identity,
      featureKey,
      featureLabel: gateRow.label,
      matchedException,
    };
  }

  // Khusus Pekerja HL (misal Slamet Riyadi HL-001 / IPG-9041):
  // Diizinkan masuk ke I-CREW HANYA untuk menjalankan kewajiban eksekusi pekerjaannya sendiri
  // (Penugasan Harian, Check-in/Out QR, Form Kerja Wajib & Eksekusi SOK Fase 3).
  if (identity.jobLevelGroup === 'DI_BAWAH_STAF' && isPekerjaHLProfile(userProfile)) {
    const hlAllowedFeatures: ICrewFeatureGateKey[] = [
      'BERANDA_WLA',
      'PART2_JOBDESK_SOP_FORM',
      'PART3_PENUGASAN_DIGITAL',
      'PART7_PRESENSI_QR_RATING',
    ];
    if (hlAllowedFeatures.includes(featureKey)) {
      return {
        allowed: true,
        identity,
        featureKey,
        featureLabel: gateRow.label,
        matchedException: null,
      };
    }
    return {
      allowed: false,
      identity,
      featureKey,
      featureLabel: gateRow.label,
      matchedException: null,
      denyReason:
        'Akses Ditolak (RBAC Pekerja HL): Anda hanya berhak mengakses Tugas Harian HL, Check-in/Out QR, Form Kerja Wajib, dan Eksekusi SOK milik Anda sendiri.',
    };
  }

  let allowedByMatrix = false;
  if (identity.jobLevelGroup === 'TOP_MANAGEMENT') {
    allowedByMatrix = gateRow.topManagement;
  } else if (identity.jobLevelGroup === 'TOP_MANAGERIAL_DIVISI') {
    allowedByMatrix = gateRow.topManagerialDivisi;
  } else if (identity.jobLevelGroup === 'STAF' && identity.jobLevel >= 1) {
    allowedByMatrix = gateRow.staf;
  } else {
    allowedByMatrix = gateRow.belowStaf;
  }

  if (!allowedByMatrix) {
    return {
      allowed: false,
      identity,
      featureKey,
      featureLabel: gateRow.label,
      matchedException: null,
      denyReason:
        'Akses Ditolak: fitur I-CREW hanya untuk Pekerja HL Terdaftar & level Staf ke atas',
    };
  }

  return {
    allowed: true,
    identity,
    featureKey,
    featureLabel: gateRow.label,
    matchedException: null,
  };
}

export function canAccessICrewByJobLevel(
  userProfile?: UserProfile | null,
  featureKey: ICrewFeatureGateKey = 'BERANDA_WLA',
  exceptions?: ICrewLevelExceptionRule[]
): boolean {
  return evaluateICrewJobLevelAccess(userProfile, featureKey, exceptions).allowed;
}

/**
 * Menentukan daftar Role I-CREW yang sesuai dengan level & jabatan akun yang sedang login.
 * Dikunci ketat 1:1 sesuai peran personel dari Top Management hingga Pekerja HL.
 */
export function getAllowedICrewRolesForAccount(
  userProfile?: UserProfile | null,
  exceptions?: ICrewLevelExceptionRule[]
): ('ICREW_ADMIN' | 'ICREW_STAFF' | 'ICREW_WORKER' | 'ICREW_VIEWER' | 'ICREW_REQUESTER')[] {
  // Jabatan Admin Non-GA tidak memiliki akses fitur SOK / I-CREW sama sekali
  if (isNonGaAdminProfile(userProfile)) {
    return [];
  }

  const evalResult = evaluateICrewJobLevelAccess(
    userProfile,
    'BERANDA_WLA',
    exceptions
  );
  if (!evalResult.allowed) {
    return [];
  }

  if (evalResult.matchedException && evalResult.matchedException.allowed_icrew_roles.length > 0) {
    return evalResult.matchedException.allowed_icrew_roles as (
      | 'ICREW_ADMIN'
      | 'ICREW_STAFF'
      | 'ICREW_WORKER'
      | 'ICREW_VIEWER'
      | 'ICREW_REQUESTER'
    )[];
  }

  const { identity } = evalResult;
  const role = userProfile?.role;

  // Pekerja Harian Lepas (HL-001 Slamet Riyadi dsb.) -> Dikunci pada ICREW_WORKER
  if (identity.jobLevelGroup === 'DI_BAWAH_STAF' && isPekerjaHLProfile(userProfile)) {
    return ['ICREW_WORKER'];
  }

  // Level 4 & 5: Top Management (General Manajer & Direktur) -> Dikunci pada ICREW_VIEWER
  if (identity.jobLevelGroup === 'TOP_MANAGEMENT') {
    return ['ICREW_VIEWER'];
  }

  // Admin GA (Budi Santoso / Dedi Pratama): hanya ICREW_ADMIN untuk menerima order & mengolah data (tanpa ICREW_REQUESTER)
  if (isAdminGaProfile(userProfile, role)) {
    return ['ICREW_ADMIN'];
  }

  // Level 2 & 3: Manajerial Divisi (Manajer IRGA, Asman GA, Kasi Keuangan)
  if (identity.jobLevelGroup === 'TOP_MANAGERIAL_DIVISI') {
    if (role === 'MANAJERIAL_IRGA_UP') {
      const nik = (userProfile?.nik || '').toUpperCase();
      // Kasi Keuangan fokus pada monitoring biaya & pemohon SOK
      if (nik === 'IPG-0312' || (userProfile?.name || '').toLowerCase().includes('yusuf')) {
        return ['ICREW_VIEWER', 'ICREW_REQUESTER'];
      }
      return ['ICREW_ADMIN', 'ICREW_VIEWER'];
    }
    if (role === 'STAF_GA') {
      return ['ICREW_STAFF'];
    }
    return ['ICREW_REQUESTER'];
  }

  // Staff GA (Siti Aminah / Eko Prasetyo) -> Dikunci pada ICREW_STAFF (Operasional, Triase, Penugasan Harian, Mandor)
  if (role === 'STAF_GA') {
    return ['ICREW_STAFF'];
  }

  // Sub-Divisi IR-Legal (Staff Non-Admin) & Divisi Lain (PEMESAN: Purchasing, QA, Produksi, dsb.)
  // Hanya berhak mengakses pemesanan pekerjaan SOK (ICREW_REQUESTER)
  return ['ICREW_REQUESTER'];
}

