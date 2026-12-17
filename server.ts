import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PolicyEntry {
  role: string;
  staffLevel: string;
  canAccessMyIpgEmployeeFeatures: boolean;
  canAccessIrgaModule: boolean;
  allowedSubDivisions: string[];
  lproActorRole: string | null;
  lproScope: string;
  allowedLProActions: string[];
  canAccessIMoveWorkspace: boolean;
  imoveAccessLevel: string;
  allowedIMoveMenus: string[];
  allowedIMoveActions: string[];
  insuranceServiceScope: string;
  canAccessPayrollPersonnelAdmin: boolean;
}

const RBAC_POLICY_MATRIX: Record<string, PolicyEntry> = {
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
    allowedSubDivisions: ['IR-LEGAL', 'INSURANCE & SERVICE', 'GA OPERATIONAL'],
    lproActorRole: 'IR_LEGAL_STAFF',
    lproScope: 'FULL_OPERATOR',
    allowedLProActions: [
      'VIEW_LPRO',
      'VIEW_EMPLOYMENT_AGREEMENT_PKWT',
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
  ADMIN_GA: {
    role: 'ADMIN_GA',
    staffLevel: 'STAFF_AND_ABOVE',
    canAccessMyIpgEmployeeFeatures: true,
    canAccessIrgaModule: true,
    allowedSubDivisions: ['GA OPERATIONAL', 'INSURANCE & SERVICE', 'IR-LEGAL'],
    lproActorRole: null,
    lproScope: 'EMPLOYMENT_AGREEMENT_OVERVIEW',
    allowedLProActions: ['VIEW_EMPLOYMENT_AGREEMENT_PKWT'],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'GA_ADMIN_MONITORING',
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
    ],
    allowedIMoveActions: [
      'CREATE_VEHICLE_BOOKING',
      'VIEW_OWN_BOOKINGS',
      'VIEW_ALL_ORDERS',
      'MANAGE_VEHICLES_MASTER',
      'MANAGE_DRIVERS_MASTER',
      'MANAGE_MAINTENANCE_WO',
    ],
    insuranceServiceScope: 'EMPLOYEE_WORKSPACE',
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
    canAccessIrgaModule: false,
    allowedSubDivisions: [],
    lproActorRole: null,
    lproScope: 'NONE',
    allowedLProActions: [],
    canAccessIMoveWorkspace: true,
    imoveAccessLevel: 'DRIVER_DUTIES_ONLY',
    allowedIMoveMenus: ['Order Masuk', 'Checksheet Kendaraan', 'Defect Ticket'],
    allowedIMoveActions: ['VIEW_OWN_BOOKINGS'],
    insuranceServiceScope: 'EMPLOYEE_WORKSPACE',
    canAccessPayrollPersonnelAdmin: false,
  },
};

function getPolicyByRole(role?: string): PolicyEntry | null {
  if (!role || !Object.prototype.hasOwnProperty.call(RBAC_POLICY_MATRIX, role)) {
    return null;
  }
  return RBAC_POLICY_MATRIX[role];
}

function canAccessIrgaSubDivision(role: string, subDivisionId: string): boolean {
  const policy = getPolicyByRole(role);
  if (!policy || !policy.canAccessIrgaModule) return false;
  return policy.allowedSubDivisions.includes(subDivisionId);
}

function authorizeLProAction(role: string, action: string) {
  const policy = getPolicyByRole(role);
  if (!policy || !policy.canAccessIrgaModule) {
    return {
      allowed: false,
      reason: 'Akses ditolak: Role Anda tidak memiliki otorisasi ke modul Divisi IRGA.',
    };
  }
  if (!policy.allowedSubDivisions.includes('IR-LEGAL')) {
    return {
      allowed: false,
      reason: 'Akses ditolak: Role Anda tidak memiliki otorisasi pada sub-divisi IR-LEGAL (L-PRO).',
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

function authorizeIMoveAction(role: string, action: string) {
  const policy = getPolicyByRole(role);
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

function getIrgaPersonalizedMenuForRole(role: string, department?: string) {
  const policy = getPolicyByRole(role);
  if (!policy || !policy.canAccessIrgaModule) return [];

  const items = [];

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
    items.push({
      subDivisionId: 'IR-LEGAL',
      subDivisionTitle: 'IR-LEGAL',
      programCode: 'L-PRO',
      programTitle: isPkwtOnly
        ? 'L-PRO — Employment Agreement Overview (PKWT / PKWTT)'
        : 'L-PRO — Licensing, Permit Early Warning & Employment Agreement (PKWT / PKWTT)',
      scopeBadgeLabel: isPkwtOnly
        ? 'Employment Agreement Overview (PKWT / PKWTT)'
        : policy.lproScope === 'FULL_OPERATOR'
        ? 'Operator Perizinan & PKWT/PKWTT'
        : 'Oversight Perizinan & Kepatuhan Legal',
      scopeDescription: isPkwtOnly
        ? 'Ringkasan status perjanjian kerja karyawan (PKWT / PKWTT), masa berlaku kontrak/pengangkatan, serta ketentuan hubungan industrial tanpa mengekspos dokumen perizinan pabrik korporat.'
        : 'Sistem peringatan dini perizinan operasional, K3, lingkungan, evaluasi risiko kepatuhan, serta ikhtisar perjanjian kerja (PKWT / PKWTT).',
      allowedFeatures: isPkwtOnly
        ? [
            'Employment Agreement Overview (PKWT / PKWTT)',
            'Rincian Masa Berlaku & Status Perjanjian Kerja',
            'Ketentuan Hubungan Industrial & PKB PT Indoprima Gemilang',
          ]
        : [
            'Dashboard & Monitoring Perizinan Korporat',
            'Early Warning System & Tindak Lanjut Pembaruan',
            'Employment Agreement Overview (PKWT / PKWTT)',
          ],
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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // =========================================================================
  // BACKEND RBAC AUTHORIZATION ENDPOINTS (MY IPG — DIVISI IRGA)
  // Enforces authorization on the server in addition to frontend UI guards
  // =========================================================================
  app.post('/api/rbac/authorize', (req, res) => {
    const body = req.body || {};
    const role = body.role;
    const resource = body.resource;
    const actionTarget = body.target || body.action;

    const policy = getPolicyByRole(role);
    if (!role || !policy) {
      return res.status(403).json({
        allowed: false,
        reason: 'Sesi atau role pengguna tidak valid.',
      });
    }

    if ((resource === 'IRGA_SUBDIVISION' || resource === 'IRGA_SUB_DIVISION') && actionTarget) {
      const allowed = canAccessIrgaSubDivision(role, actionTarget);
      return res.status(allowed ? 200 : 403).json({
        allowed,
        role,
        resource,
        target: actionTarget,
        reason: allowed
          ? undefined
          : `Akses ditolak oleh server: Role ${role} tidak memiliki otorisasi pada sub-divisi ${actionTarget}.`,
      });
    }

    if (resource === 'LPRO_ACTION' && actionTarget) {
      const result = authorizeLProAction(role, actionTarget);
      return res.status(result.allowed ? 200 : 403).json({
        ...result,
        role,
        resource,
        target: actionTarget,
      });
    }

    if (resource === 'IMOVE_ACTION' && actionTarget) {
      const result = authorizeIMoveAction(role, actionTarget);
      return res.status(result.allowed ? 200 : 403).json({
        ...result,
        role,
        resource,
        target: actionTarget,
      });
    }

    return res.status(400).json({
      allowed: false,
      reason: 'Parameter resource atau target tidak lengkap.',
    });
  });

  app.get('/api/rbac/profile-permissions', (req, res) => {
    const role = typeof req.query.role === 'string' ? req.query.role : 'PEMESAN';
    const department = typeof req.query.department === 'string' ? req.query.department : undefined;
    const policy = getPolicyByRole(role);
    if (!policy) {
      return res.status(404).json({ error: 'Role tidak ditemukan pada matriks RBAC.' });
    }
    return res.json({
      role,
      policy,
      personalizedIrgaMenu: getIrgaPersonalizedMenuForRole(role, department),
    });
  });

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send('User-agent: *\nAllow: /\n');
  });

  const distPath = path.join(__dirname, 'dist');
  const indexHtmlPath = path.join(distPath, 'index.html');

  const isDevLifecycle = process.env.npm_lifecycle_event === 'dev';
  const isProduction =
    !isDevLifecycle &&
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start');

  if (isProduction && fs.existsSync(indexHtmlPath)) {
    process.env.NODE_ENV = 'production';
    app.use(express.static(distPath));
    app.use((_req, res) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath, (err) => {
          if (err && !res.headersSent) {
            res.status(200).type('html').send('<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="1"></head><body>Memuat aplikasi...</body></html>');
          }
        });
      } else {
        res.status(200).type('html').send('<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="1"></head><body>Memuat aplikasi...</body></html>');
      }
    });
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`MY IPG — IRGA Server running on http://0.0.0.0:${PORT}`);
    });
  } else {
    let viteMiddlewares: express.RequestHandler | null = null;
    const viteReadyPromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: null,
        },
        appType: 'spa',
      });
      viteMiddlewares = vite.middlewares;
      return viteMiddlewares;
    })();

    app.use(async (req, res, next) => {
      try {
        const mw = viteMiddlewares || (await viteReadyPromise);
        return mw(req, res, next);
      } catch (err) {
        next(err);
      }
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`MY IPG — IRGA Server running on http://0.0.0.0:${PORT}`);
    });

    await viteReadyPromise;
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});


