// =============================================================================
// I-CREW (Integrated Crew & Workforce Management) — Kamus Data Baku (PART 1 & 2)
// =============================================================================

export type EmploymentType = 'VENDOR' | 'DIRECT' | 'BORONGAN';

export type PayScheme = 'VENDOR_INVOICE' | 'DIRECT_WAGE' | 'BORONGAN_OUTPUT';

export type JobCategory =
  | 'CLEANING'
  | 'MAINTENANCE'
  | 'PROJECT'
  | 'OFFICE_ENV'
  | 'POS'
  | 'KANTIN'
  | 'DRIVER'
  | 'SATPAM';

export type FreqType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ADHOC' | 'PROJECT_UNIT';

export type TaskStatus =
  | 'DRAFT'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'DONE'
  | 'VERIFIED'
  | 'REJECTED';

export type UtilizationClass = 'OVERLOAD' | 'OPTIMAL' | 'UNDERUTILIZED';

export type ShiftCode = 'SH1' | 'SH2' | 'REG';

export type ICrewRole =
  | 'ICREW_ADMIN'
  | 'ICREW_STAFF'
  | 'ICREW_WORKER'
  | 'ICREW_VIEWER'
  | 'ICREW_REQUESTER';

export type ICrewMenuId =
  | 'beranda'
  | 'sigap'
  | 'perbantuan_hl'
  | 'kpi_penilaian'
  | 'biaya_rekonsiliasi'
  | 'monitoring_hari_ini'
  | 'penugasan_kerja'
  | 'laporan_kerja'
  | 'wla_analysis'
  | 'wla_perorang'
  | 'supplier'
  | 'site_shift'
  | 'manpower'
  | 'jobdesk'
  | 'jobdesk_site'
  | 'sop_library'
  | 'form_builder'
  | 'cakupan_standar'
  | 'rbac_config'
  | 'erd_schema'
  | 'audit_log';

export type ICrewAction =
  | 'view'
  | 'create'
  | 'update'
  | 'delete'
  | 'import_export'
  | 'view_unmasked_nik'
  | 'submit_form'
  | 'submit_as_korlap'
  | 'execute_task'
  | 'verify_task'
  | 'verify_report'
  | 'approve_report'
  | 'manage_wla'
  | 'manage_kpi'
  | 'manage_cost_invoice'
  | 'approve_cost_admin'
  | 'approve_cost_hr'
  | 'view_sensitive_cost'
  | 'request_help_hl'
  | 'approve_help_hl'
  | 'approve_help_ga'
  | 'approve_help_admin'
  | 'assign_help_hl'
  | 'scan_help_qr'
  | 'feedback_help_hl'
  | 'rate_help_feedback'
  | 'manage_rbac';

export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  deleted_at: string | null;
}

// 1. icrew_supplier
export interface ICrewSupplier extends BaseEntity {
  supplier_code: string; // SPD, GMN, PUT, TKB
  supplier_name: string;
  employment_type: EmploymentType;
  pay_scheme: PayScheme;
  contract_number: string;
  contract_start: string; // YYYY-MM-DD
  contract_end: string | null; // YYYY-MM-DD (null for internal PUT)
  scope_of_work: string;
  billing_cycle: string; // Bulanan / Mingguan / Harian
  management_fee_pct: number; // e.g., 10 for 10%
  payment_term_days: number; // e.g., 30
  bpjs_status: 'TERDAFTAR_LENGKAP' | 'SEBAGIAN' | 'TIDAK_TERCAKUP';
  base_rate_monthly: number; // Tarif dasar Rupiah
  pic_name: string;
  pic_phone: string;
  status: 'AKTIF' | 'EVALUASI' | 'NONAKTIF';
}

// 2. icrew_site
export interface ICrewSite extends BaseEntity {
  site_code: string; // OFC-IMLI, KTN-GOR, PRJ-PAV, POS-TGH, PLN-2, EPI, OFC-BRT, UMUM, PRJ-G32, OFC-DPN
  site_name: string;
  area_group: string;
  location_detail: string;
  pic_area: string;
  area_m2: number;
  status: 'AKTIF' | 'NONAKTIF';
}

// 3. icrew_shift
export interface ICrewShift extends BaseEntity {
  shift_code: ShiftCode; // SH1, SH2, REG
  shift_name: string;
  start_time: string; // 06:00
  end_time: string; // 14:00
  break_minutes: number;
  effective_minutes: number; // 420
  status: 'AKTIF' | 'NONAKTIF';
}

// Riwayat penempatan manpower
export interface ManpowerPlacementHistory {
  id: string;
  effective_date: string; // YYYY-MM-DD
  from_site_code: string;
  to_site_code: string;
  from_category: JobCategory;
  to_category: JobCategory;
  from_supplier_code: string;
  to_supplier_code: string;
  from_shift_code: ShiftCode;
  to_shift_code: ShiftCode;
  reason: string;
  recorded_by: string;
  recorded_at: string;
}

// 4. icrew_manpower
export interface ICrewManpower extends BaseEntity {
  manpower_code: string; // HL-001 .. HL-029
  full_name: string;
  nik_ktp: string; // 16 digit fiktif, disamarkan kecuali role berwenang
  employee_ref_id: string | null; // Tautan opsional ke master karyawan MY IPG (mis. IPG-26-0412)
  supplier_code: string; // SPD, GMN, PUT, TKB
  employment_type: EmploymentType;
  pay_scheme: PayScheme;
  site_code: string;
  job_category: JobCategory;
  shift_code: ShiftCode;
  join_date: string; // YYYY-MM-DD
  phone: string;
  has_smartphone: boolean; // Banyak pekerja HL tidak memakai HP sendiri
  daily_or_monthly_rate: number; // Rupiah
  status: 'AKTIF' | 'CUTI' | 'NONAKTIF';
  skill_tags: string[];
  placement_history: ManpowerPlacementHistory[];
}

// 5. icrew_jobdesk (PART 2)
export type JobdeskUnit = 'EXEC' | 'M2' | 'PACKAGE';
export type JobdeskPriority = 'TINGGI' | 'SEDANG' | 'RENDAH';

export interface ICrewJobdesk extends BaseEntity {
  jobdesk_code: string; // CS-01, MT-01, PR-01, OF-01, PS-01, KT-01...
  job_category: JobCategory;
  jobdesk_name: string;
  description: string;
  default_std_minutes: number;
  unit: JobdeskUnit;
  priority: JobdeskPriority;
  status: 'AKTIF' | 'NONAKTIF';
}

// Riwayat perubahan standar beban kerja jobdesk_site
export interface JobdeskSiteRevision {
  version: number;
  changed_at: string;
  changed_by: string;
  reason: string;
  prev_freq_type: FreqType;
  prev_freq_count: number;
  prev_std_minutes: number;
  prev_qty: number;
  prev_monthly_minutes: number;
  new_monthly_minutes: number;
}

// 6. icrew_jobdesk_site (PART 2 — Standar Beban Kerja)
export interface ICrewJobdeskSite extends BaseEntity {
  site_code: string;
  job_category: JobCategory;
  jobdesk_code: string;
  freq_type: FreqType; // DAILY | WEEKLY | MONTHLY | ADHOC | PROJECT_UNIT
  freq_count: number;
  std_minutes: number;
  qty: number;
  unit: JobdeskUnit;
  monthly_minutes: number; // Turunan rumus WLA
  version: number;
  last_change_reason: string;
  revisions: JobdeskSiteRevision[];
}

// 7. icrew_sop_document (PART 2)
export type SopDocType = 'SOP' | 'WI' | 'FORM';
export type SopDocStatus = 'Draft' | 'Aktif' | 'Kadaluarsa';

export interface SopVersionItem {
  version: string;
  effective_date: string;
  file_name: string;
  uploaded_by: string;
  notes: string;
}

export interface ICrewSopDocument extends BaseEntity {
  doc_number: string; // SOP-GA-CS-001
  doc_type: SopDocType;
  title: string;
  job_category: JobCategory;
  version: string;
  effective_date: string; // YYYY-MM-DD
  review_due_date: string; // YYYY-MM-DD
  status: SopDocStatus;
  file_name: string;
  file_size_label: string;
  linked_jobdesk_codes: string[];
  version_history: SopVersionItem[];
}

// 8. icrew_form_template & icrew_form_field & icrew_form_submission (PART 2)
export type FormFieldType =
  | 'TEXT'
  | 'NUMBER'
  | 'SELECT'
  | 'CHECKLIST'
  | 'DATETIME'
  | 'PHOTO'
  | 'SIGNATURE';

export interface ICrewFormField extends BaseEntity {
  template_id: string;
  field_key: string;
  label: string;
  field_type: FormFieldType;
  required: boolean;
  options: string[]; // Untuk SELECT / CHECKLIST
  placeholder?: string;
  order_index: number;
}

export interface ICrewFormTemplate extends BaseEntity {
  template_code: string; // FRM-GA-001
  title: string;
  job_category: JobCategory;
  description: string;
  linked_jobdesk_codes: string[];
  status: 'AKTIF' | 'NONAKTIF';
  fields: ICrewFormField[];
}

export interface ICrewFormSubmission extends BaseEntity {
  template_id: string;
  template_code: string;
  template_title: string;
  jobdesk_code: string;
  site_code: string;
  worker_manpower_code: string; // Pekerja HL yang melaksanakan
  worker_name: string;
  input_mode: 'SELF' | 'KORLAP'; // Mode input oleh Kepala Manpower (korlap)
  submitted_by_actor: string; // Nama/NIK yang menginput
  submitted_at: string;
  values_json: Record<string, any>;
  notes?: string;
}

// 9. icrew_task_assignment & icrew_task_log (PART 3 — Penugasan Digital & Monitoring)
export type TaskAssignmentSource = 'ROUTINE' | 'ADHOC_MANUAL' | 'HELP_REQUEST';

export type TaskSourceType =
  | 'RECURRING_DAILY'
  | 'RECURRING_WEEKLY'
  | 'RECURRING_MONTHLY'
  | 'MANUAL_ADHOC'
  | 'MANUAL_PROJECT_UNIT'
  | 'HELP_REQUEST';

export type TaskLogActionType =
  | 'CREATE_DRAFT'
  | 'ASSIGN'
  | 'CHECK_IN'
  | 'CHECK_OUT'
  | 'FILL_FORM'
  | 'MARK_DONE'
  | 'VERIFY'
  | 'REJECT'
  | 'REVISE';

export interface ICrewTaskLog extends BaseEntity {
  task_id: string;
  task_code: string;
  action_type: TaskLogActionType;
  from_status: TaskStatus | null;
  to_status: TaskStatus;
  timestamp: string; // YYYY-MM-DD HH:mm
  photo_proof_url: string | null;
  geotag: string | null;
  acted_by: string; // Siapa yang menginput (Pekerja sendiri atau Korlap/Admin)
  acted_for: string; // Pekerja HL yang diwakili (mis. HL-004 - Karno Wijoyo)
  input_mode: 'SELF' | 'KORLAP' | 'SYSTEM';
  notes: string;
}

export interface ICrewTaskAssignment extends BaseEntity {
  task_code: string; // TSK-20261026-OFCIMLI-CS01-1
  schedule_dedup_key: string; // task_date::site_code::jobdesk_code::occ_idx::manpower_code
  task_date: string; // YYYY-MM-DD
  manpower_code: string;
  manpower_name: string;
  supplier_code: string;
  has_smartphone: boolean;
  site_code: string;
  job_category: JobCategory;
  jobdesk_code: string;
  jobdesk_name: string;
  shift_code: ShiftCode;
  target_start_time: string; // HH:mm
  target_end_time: string; // HH:mm
  check_in_at: string | null; // YYYY-MM-DD HH:mm
  check_out_at: string | null; // YYYY-MM-DD HH:mm
  std_duration_minutes: number;
  actual_duration_minutes: number | null;
  volume_qty: number;
  unit: JobdeskUnit;
  priority: JobdeskPriority;
  source?: TaskAssignmentSource; // ROUTINE | ADHOC_MANUAL | HELP_REQUEST (ADDENDUM v2)
  help_request_id?: string | null; // Nullable FK ke icrew_help_request (ADDENDUM v2)
  source_type: TaskSourceType;
  adhoc_reason: string | null; // Wajib untuk ADHOC & PROJECT_UNIT & HELP_REQUEST
  notes: string;
  task_status: TaskStatus; // DRAFT > ASSIGNED > IN_PROGRESS > DONE > VERIFIED / REJECTED
  required_form_template_code: string | null;
  form_submission_id: string | null;
  is_late: boolean;
  is_absent: boolean;
  rejection_reason: string | null;
  revision_notes: string | null;
  revision_count: number;
  acted_by: string; // Terakhir diinput oleh
  acted_for: string; // Atas nama pekerja
  input_mode: 'SELF' | 'KORLAP' | 'SYSTEM';
  photo_proof_url: string | null;
  geotag: string | null;
}

// 10. icrew_daily_report & icrew_report_verification (PART 4 — Laporan Kerja Terstandar)
export type ReportPeriodType = 'HARIAN' | 'MINGGUAN' | 'BULANAN';

export type ReportVerificationStatus =
  | 'SUBMITTED'
  | 'STAFF_VERIFIED'
  | 'ADMIN_APPROVED'
  | 'REVISION_OPEN';

export interface ICrewReportVerification extends BaseEntity {
  report_id: string;
  report_code: string;
  step_action:
    | 'SUBMIT_REPORT'
    | 'STAFF_VERIFY'
    | 'ADMIN_APPROVE'
    | 'UNLOCK_REVISION';
  actor_name: string;
  actor_role: ICrewRole;
  acted_for_worker?: string | null;
  status_after: ReportVerificationStatus;
  revision_number: number;
  notes_or_reason: string;
  verified_at: string;
}

export interface ICrewDailyReport extends BaseEntity {
  report_code: string; // RPT-HARIAN-20261026-OFCIMLI-CLEANING
  period_type: ReportPeriodType;
  period_label: string; // e.g. "2026-10-26" | "Minggu IV Okt 2026 (19-26 Okt)" | "Oktober 2026 (2026-10)"
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  site_code: string;
  site_name: string;
  job_category: JobCategory;
  supplier_code: string; // SPD, GMN, PUT, TKB atau MULTI
  manpower_code: string | null; // null jika rekap site/kategori, atau kode pekerja spesifik
  manpower_name: string;
  // Rencana vs Realisasi otomatis dari task_assignment & task_log
  planned_tasks: number;
  completed_tasks: number; // DONE + VERIFIED
  verified_tasks: number;
  rejected_tasks: number;
  completion_pct: number;
  // Durasi Aktual vs Standar otomatis dari task_log
  std_duration_minutes: number;
  actual_duration_minutes: number;
  duration_variance_minutes: number; // actual - std
  duration_ratio: number; // actual / std
  // Kehadiran otomatis
  work_days_scheduled: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  attendance_pct: number;
  // Qty Proyek (m2) & Form Submission otomatis
  project_target_m2: number;
  project_actual_m2: number;
  form_submissions_count: number;
  constraints_list: string[]; // Kendala dari form_submission & task_log
  photo_proofs: string[]; // Tautan bukti foto dari task_log & form_submission
  // Status Verifikasi & Penguncian
  verification_status: ReportVerificationStatus;
  is_locked: boolean; // True jika STAFF_VERIFIED atau ADMIN_APPROVED
  revision_number: number;
  last_revision_reason: string | null;
  submitted_by: string;
  staff_verified_by: string | null;
  staff_verified_at: string | null;
  admin_approved_by: string | null;
  admin_approved_at: string | null;
}

// 11. icrew_wla_config & icrew_wla_result (PART 4 — Workload Analysis)
export type WlaCalculationMode = 'STANDARD' | 'ACTUAL';

export interface WlaConfigRevision {
  version: number;
  changed_at: string;
  changed_by: string;
  reason: string;
  prev_hours_per_day: number;
  prev_work_days_per_month: number;
  prev_effectiveness_pct: number;
  prev_underutilized_threshold_pct: number;
  prev_overload_threshold_pct: number;
  new_effective_minutes_per_fte: number;
}

export interface ICrewWlaConfig extends BaseEntity {
  config_code: string; // WLA-CFG-DEFAULT
  hours_per_day: number; // Default: 7 jam/hari (420 menit)
  work_days_per_month: number; // Default: 25 hari kerja/bulan (10.500 menit kotor)
  effectiveness_pct: number; // Default: 80% -> 8.400 menit efektif/orang/bulan
  underutilized_threshold_pct: number; // Default: 80% (< 80% = UNDERUTILIZED)
  overload_threshold_pct: number; // Default: 100% (> 100% = OVERLOAD, 80-100% = OPTIMAL)
  effective_minutes_per_fte: number; // 7 * 60 * 25 * 0.80 = 8400
  version: number;
  last_change_reason: string;
  revisions: WlaConfigRevision[];
}

export interface WlaBreakdownItem {
  jobdesk_code: string;
  jobdesk_name: string;
  freq_type: FreqType | 'ADHOC_LOG';
  freq_count: number;
  std_minutes: number;
  qty: number;
  unit: JobdeskUnit;
  formula_text: string;
  std_monthly_minutes: number;
  actual_monthly_minutes: number;
  task_count_in_period: number;
}

export interface ICrewWlaResult extends BaseEntity {
  period_month: string; // YYYY-MM (contoh: "2026-10")
  calc_mode: WlaCalculationMode; // STANDARD | ACTUAL
  site_code: string;
  site_name: string;
  job_category: JobCategory;
  supplier_codes: string[];
  current_headcount: number; // Jumlah pekerja saat ini
  effective_minutes_per_fte: number; // 8.400 mnt/orang/bln
  capacity_minutes: number; // current_headcount * effective_minutes_per_fte
  std_workload_minutes: number; // Beban mode Standar (jobdesk_site)
  actual_workload_minutes: number; // Beban mode Aktual (task_log + ADHOC)
  adhoc_workload_minutes: number; // Porsi beban ADHOC di dalam periode
  workload_minutes: number; // Beban yang dipakai sesuai calc_mode
  delta_actual_vs_std_minutes: number; // actual_workload_minutes - std_workload_minutes
  delta_actual_vs_std_pct: number;
  utilization_pct: number; // (workload_minutes / capacity_minutes) * 100
  utilization_class: UtilizationClass; // OVERLOAD | OPTIMAL | UNDERUTILIZED
  fte_needed: number; // workload_minutes / effective_minutes_per_fte
  fte_gap: number; // fte_needed - current_headcount (+ kurang / - kelebihan)
  recommendation_id: string; // Rekomendasi otomatis berbahasa Indonesia
  breakdown_items: WlaBreakdownItem[];
}

// 11B. WLA Perorang (Analisis Beban Kerja Individual Pekerja HL)
export type WlaPerorangStatus =
  | 'KAPASITAS_MENGANGGUR'
  | 'OPTIMAL'
  | 'OVERLOAD';

export interface WlaPerorangConfig {
  base_fte_hours: number; // Default: 173 jam/bulan
  allowance_pct: number; // Default: 15 (%)
  under_threshold_pct: number; // Default: 70 (%) -> <70% = Kapasitas Menganggur
  overload_threshold_pct: number; // Default: 90 (%) -> >90% = Overload, 70-90% = Optimal
  version: number;
  last_change_reason: string;
  updated_at: string;
  updated_by: string;
}

export interface WlaPerorangTaskItem {
  task_source_type: 'ROUTINE_JOBDESK' | 'ADHOC_PROJECT' | 'HELP_ASSIGNMENT';
  code: string;
  title: string;
  freq_label: string;
  cycle_time_minutes: number; // Cycle time per kejadian (menit)
  freq_per_month: number; // Frekuensi per bulan
  monthly_minutes: number; // cycle_time_minutes * freq_per_month
  monthly_hours: number; // monthly_minutes / 60
}

export interface WlaPerorangTrendPoint {
  period_label: string; // Contoh: "2026-09", "Mgg 1 Okt", "Mgg 2 Okt", "Mgg 3 Okt", "Mgg 4 Okt", "2026-10"
  hours_present: number;
  workload_hours: number;
  utilization_pct: number;
}

export interface WlaPerorangRow {
  manpower_id: string;
  manpower_code: string;
  full_name: string;
  supplier_code: string; // SPD | GMN | PUT | TKB
  site_code: string;
  site_name: string;
  job_category: JobCategory; // CLEANING | MAINTENANCE | PROJECT | OFFICE_ENV | POS | KANTIN
  shift_code: string;
  period_month: string; // "2026-10" | "2026-09"
  present_days: number;
  absent_days: number;
  late_days: number;
  hours_present: number; // Jam hadir aktual bulan tersebut
  workload_hours: number; // Beban kerja (jam/bulan) = sum(cycle time * frekuensi per bulan)
  workload_minutes: number;
  base_fte_hours: number; // 173
  allowance_pct: number; // 15
  effective_fte_hours: number; // 173 * (1 - 0.15) = 147.05 jam
  effective_present_hours: number; // jam hadir * (1 - allowance)
  fte_contribution: number; // jam hadir / 173
  fte_workload: number; // beban kerja / jam efektif 1 FTE
  utilization_pct: number; // [beban kerja / (jam hadir * (1 - allowance))] * 100
  fte_gap: number; // FTE Kontribusi - FTE Beban (+ surplus kapasitas / - kekurangan kapasitas)
  status: WlaPerorangStatus; // <70% KAPASITAS_MENGANGGUR | 70-90% OPTIMAL | >90% OVERLOAD
  status_label: 'Kapasitas Menganggur' | 'Optimal' | 'Overload';
  completed_tasks_count: number;
  help_assignments_count: number;
  task_items: WlaPerorangTaskItem[];
  trend_points: WlaPerorangTrendPoint[];
}

// 12. icrew_kpi_template & icrew_kpi_score (PART 5 — Penilaian Kinerja / KPI)
export type KpiGrade = 'SANGAT_BAIK' | 'BAIK' | 'CUKUP' | 'PERLU_PEMBINAAN';

export interface ICrewKpiTemplate extends BaseEntity {
  template_code: string; // KPI-TPL-CLEANING
  job_category: JobCategory;
  title: string;
  // Default: Ketepatan Waktu 30%, Penyelesaian Tugas 25%, Kualitas 20%, Kehadiran 15%, Kepatuhan SOP/Form 10% (Total 100%)
  weight_punctuality_pct: number; // Default 30
  weight_completion_pct: number; // Default 25
  weight_quality_pct: number; // Default 20
  weight_attendance_pct: number; // Default 15
  weight_compliance_pct: number; // Default 10
  version: number;
  last_change_reason: string;
}

export interface ICrewKpiScore extends BaseEntity {
  score_code: string; // KPI-202610-HL001
  period_month: string; // "2026-09" | "2026-10"
  manpower_code: string;
  manpower_name: string;
  supplier_code: string;
  employment_type: EmploymentType;
  pay_scheme: PayScheme;
  site_code: string;
  site_name: string;
  job_category: JobCategory;
  template_code: string;
  // Data dasar dari PART 3 & PART 4
  tasks_assigned: number;
  tasks_completed: number;
  tasks_on_time: number;
  tasks_verified: number;
  tasks_rejected: number;
  days_scheduled: number;
  days_present: number;
  days_absent: number;
  days_late: number;
  forms_required: number;
  forms_submitted: number;
  // Skor mentah (0-100) per indikator
  punctuality_raw: number;
  completion_raw: number;
  quality_raw: number;
  attendance_raw: number;
  compliance_raw: number;
  // Skor terbobot sesuai kpi_template
  punctuality_weighted: number;
  completion_weighted: number;
  quality_weighted: number;
  attendance_weighted: number;
  compliance_weighted: number;
  total_kpi_score: number; // 0 - 100
  kpi_grade: KpiGrade;
  rank_in_site: number;
  total_peers_in_site: number;
  rank_in_category: number;
  total_peers_in_category: number;
  wla_site_utilization_pct: number;
  wla_site_class: UtilizationClass;
}

// Aturan Band Skor KPI -> Persentase Penyesuaian Upah/Insentif (DIRECT_WAGE)
export interface KpiWageBandRule {
  band_code: string; // BAND-A, BAND-B, BAND-C, BAND-D
  label: string;
  min_score: number;
  max_score: number;
  base_adjustment_pct: number; // mis. 6.0%, 3.5%, 1.5%, 0%
  overload_bonus_pct: number; // tambahan insentif jika site OVERLOAD (>100% utilisasi), mis. +1.5%
  recommendation_note: string;
}

// 13. icrew_vendor_invoice_check (PART 5 — Rekonsiliasi Tagihan Vendor SPD & GMN)
export type VendorInvoiceStatus = 'SESUAI' | 'PERLU_KLARIFIKASI' | 'DISETUJUI';

export interface VendorInvoiceWorkerLine {
  manpower_code: string;
  full_name: string;
  site_code: string;
  job_category: JobCategory;
  contract_monthly_rate: number;
  days_scheduled: number;
  days_present: number;
  days_absent: number;
  billed_by_vendor_rate: number; // Nominal yang ditagihkan vendor untuk pekerja ini
  system_prorated_rate: number; // Nominal perhitungan sistem (dikurangi hari absen tanpa pengganti)
  discrepancy_rate: number; // billed - system
  absence_dates: string[];
  note: string;
}

export interface ICrewVendorInvoiceCheck extends BaseEntity {
  reconcile_code: string; // INV-CHK-202610-SPD
  period_month: string; // "2026-10"
  supplier_code: string; // HANYA VENDOR: SPD atau GMN (PUT & TKB dieksklusi)
  supplier_name: string;
  pay_scheme: 'VENDOR_INVOICE';
  invoice_number: string;
  invoice_date: string;
  active_worker_count: number; // SPD = 14, GMN = 3
  management_fee_pct: number; // SPD = 7.5%, GMN = 8%
  // Perhitungan Kontrak Penuh (Sum Tarif Pekerja x (1 + Fee%))
  contract_base_total: number; // SPD: 14 * 4.950.000 = 69.300.000
  contract_fee_amount: number; // SPD: 69.300.000 * 7.5% = 5.197.500
  contract_gross_total: number; // SPD: 74.497.500
  // Perhitungan Sistem Terkoreksi Kehadiran Aktual (Potongan Absen Tanpa Pengganti)
  system_adjusted_base: number;
  system_adjusted_fee: number;
  system_expected_total: number;
  // Tagihan Aktual dari Invoice Vendor yang Masuk
  vendor_billed_amount: number;
  discrepancy_amount: number; // vendor_billed_amount - system_expected_total
  absent_billed_worker_count: number;
  absent_but_billed_workers: VendorInvoiceWorkerLine[];
  worker_breakdown: VendorInvoiceWorkerLine[];
  reconcile_status: VendorInvoiceStatus; // SESUAI | PERLU_KLARIFIKASI | DISETUJUI
  clarification_notes: string;
  verified_by_staff: string | null;
  approved_by_admin: string | null;
}

// 14. icrew_cost_proposal & icrew_cost_proposal_approval (PART 5 — Usulan Biaya & Approval Berjenjang)
export type CostProposalStatus =
  | 'DRAFT_STAFF'
  | 'SUBMITTED_TO_ADMIN'
  | 'APPROVED_BY_ADMIN'
  | 'FINAL_APPROVED_HR'
  | 'REVISION_REQUIRED';

export interface ICrewCostProposalApproval extends BaseEntity {
  proposal_id: string;
  proposal_code: string;
  version: number;
  step_stage: 'STAFF_SUBMIT' | 'ADMIN_APPROVE' | 'HR_MANAJEMEN_APPROVE' | 'NEW_VERSION_REVISION';
  actor_name: string;
  actor_role: ICrewRole;
  status_after: CostProposalStatus;
  comments: string;
  approved_at: string;
}

export interface ICrewCostProposal extends BaseEntity {
  proposal_code: string; // CST-202610-PUT-HL011
  version: number;
  period_month: string; // "2026-10"
  pay_scheme: PayScheme; // VENDOR_INVOICE | DIRECT_WAGE | BORONGAN_OUTPUT
  supplier_code: string; // SPD, GMN, PUT, TKB
  site_code: string;
  job_category: JobCategory;
  manpower_code: string | null; // Spesifik pekerja (untuk DIRECT_WAGE / BORONGAN_OUTPUT) atau null untuk agregat vendor
  manpower_name: string;
  // Bukti Dasar Perhitungan (Skor KPI, Utilisasi WLA, Kehadiran, Output)
  evidence_kpi_score: number;
  evidence_kpi_grade: KpiGrade;
  evidence_wla_utilization_pct: number;
  evidence_wla_class: UtilizationClass;
  evidence_days_present: number;
  evidence_days_scheduled: number;
  evidence_project_m2?: number;
  applied_band_code: string; // mis. BAND-A, VENDOR-FEE-7.5%, BORONGAN-HARIAN
  // Angka Biaya (Rupiah)
  current_base_amount: number; // Gaji/tarif dasar saat ini
  adjustment_or_fee_pct: number; // % penyesuaian (DIRECT_WAGE) atau % fee (VENDOR_INVOICE)
  adjustment_or_fee_amount: number; // Rupiah penyesuaian / insentif / fee
  proposed_total_amount: number; // Total rekomendasi biaya
  formula_explanation: string;
  justification_notes: string;
  // Status Approval Berjenjang (STAFF > ADMIN > HR/Manajemen) & Kunci
  approval_status: CostProposalStatus;
  is_locked: boolean; // Terkunci setelah FINAL_APPROVED_HR; revisi wajib lewat versi baru (version + 1)
  staff_proposer: string;
  admin_reviewer: string | null;
  hr_approver: string | null;
}

// Ringkasan Analisis Efisiensi Biaya Berbasis Gap FTE WLA (PART 4 -> PART 5)
export interface WlaCostEfficiencyRow {
  site_code: string;
  site_name: string;
  job_category: JobCategory;
  supplier_code: string;
  pay_scheme: PayScheme;
  current_headcount: number;
  fte_needed: number;
  fte_gap: number; // + kurang / - kelebihan
  utilization_pct: number;
  utilization_class: UtilizationClass;
  unit_monthly_cost_with_fee: number; // Biaya efektif per 1 FTE/bulan (termasuk fee jika vendor)
  current_monthly_cost: number;
  optimal_fte_monthly_cost: number;
  estimated_monthly_saving: number; // Positif jika UNDERUTILIZED (kelebihan FTE)
  estimated_monthly_addition: number; // Positif jika OVERLOAD (kekurangan FTE jika ditambah orang)
  action_recommendation: string;
}

// 15. icrew_audit_log
export interface ICrewAuditLog extends BaseEntity {
  actor_name: string;
  actor_role: ICrewRole;
  action:
    | 'CREATE'
    | 'UPDATE'
    | 'DELETE'
    | 'IMPORT'
    | 'SUBMIT_FORM'
    | 'TASK_STATUS'
    | 'SCHEDULE_GENERATE'
    | 'REPORT_VERIFY'
    | 'REPORT_REVISE'
    | 'WLA_CONFIG_UPDATE'
    | 'WLA_CALCULATE'
    | 'KPI_CONFIG_UPDATE'
    | 'KPI_CALCULATE'
    | 'INVOICE_RECONCILE'
    | 'COST_PROPOSAL_WORKFLOW'
    | 'HELP_REQUEST_WORKFLOW'
    | 'HELP_QR_SCAN'
    | 'RBAC_CHANGE'
    | 'SEED';
  entity_table: string;
  entity_key: string;
  summary: string;
  before_snapshot?: string | null;
  after_snapshot?: string | null;
}

// 16. icrew_notification
export type NotificationEventType =
  | 'CONTRACT_WARNING'
  | 'SOP_REVIEW'
  | 'TASK_NEW'
  | 'TASK_DUE_SOON'
  | 'TASK_LATE'
  | 'TASK_REJECTED'
  | 'REPORT_VERIFIED'
  | 'WLA_OVERLOAD_ALERT'
  | 'INVOICE_DISCREPANCY'
  | 'COST_PROPOSAL_APPROVED'
  | 'HELP_REQUEST_SUBMITTED'
  | 'HELP_REQUEST_APPROVED'
  | 'HELP_REQUEST_ASSIGNED'
  | 'HELP_OVERTIME_FLAG';

export interface ICrewNotification extends BaseEntity {
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  event_type?: NotificationEventType;
  target_roles: ICrewRole[];
  worker_manpower_code?: string | null;
  routed_to_korlap?: boolean; // True jika pekerja tidak punya HP/akun sehingga diarahkan ke Korlap
  related_entity_key?: string;
  is_read: boolean;
}

// 17. icrew_role_permission (Konfigurasi RBAC)
export interface ICrewRolePermissionMatrix {
  role: ICrewRole;
  label: string;
  description: string;
  allowed_menus: ICrewMenuId[];
  allowed_actions: ICrewAction[];
}

// =============================================================================
// ADDENDUM v2 — FITUR PERBANTUAN HL (6 TABEL TAMBAHAN PREFIX icrew_)
// =============================================================================

export type HelpRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'APPROVED_PARTIAL'
  | 'RESCHEDULE_PROPOSED'
  | 'REJECTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CLOSED'
  | 'CANCELLED';

export type HelpUrgency = 'NORMAL' | 'URGENT';

export type HelpAssignmentStatus =
  | 'ASSIGNED'
  | 'STARTED'
  | 'FINISHED'
  | 'NO_SHOW'
  | 'REPLACED';

export type HelpScanType = 'START' | 'FINISH';

export type HelpScanMethod =
  | 'DYNAMIC_QR'
  | 'ID_CARD_QR'
  | 'MANUAL_CODE'
  | 'KORLAP_OVERRIDE';

export type HelpResultType = 'OK' | 'OK_WITH_NOTE' | 'ISSUE';

// Referensi Divisi SSO MY IPG (Tanpa membuat master divisi baru, hanya referensi)
export interface MyIpgDivisionRequesterRef {
  division_code: string; // mis. DIV-LOG, DIV-PRD, DIV-MKT, DIV-FIN
  division_name: string;
  requester_employee_id: string;
  requester_name: string;
  requester_phone: string;
  default_field_pic_id: string;
  default_field_pic_name: string;
  default_field_pic_phone: string;
}

// Konfigurasi Aturan Perbantuan HL (Lead Time H-1 15:00, Maks 10 Orang Normal, SLA Respons 4 Jam, Jendela QR, Toggle Alokasi Biaya)
export interface ICrewHelpConfig {
  min_lead_time_cutoff_time: string; // Default "15:00" (H-1 sebelum pukul 15:00)
  max_workers_per_normal_request: number; // Default 10 orang (>10 wajib persetujuan ICREW_ADMIN)
  sla_response_hours?: number; // Default 4 jam kerja (SLA respons GA)
  qr_rotation_seconds?: number; // Default 45 detik (berotasi tiap 30-60 detik)
  qr_window_before_start_minutes?: number; // Default 60 menit sebelum mulai
  qr_window_after_end_hours?: number; // Default 6 jam setelah selesai
  kpi_help_rating_weight_pct?: number; // Default 10% sub-indikator kualitas KPI dari rating peminta
  enable_cost_allocation: boolean; // Toggle opsional rekap alokasi biaya internal (7B)
  allow_manual_qr_fallback: boolean;
}

// Payload Token QR Dinamis Bertanda Tangan HMAC (PART 7B)
export interface SignedHelpQrTokenPayload {
  assignment_id: string;
  help_request_code: string;
  manpower_code: string;
  nonce: string;
  issued_at_epoch_sec: number;
  expires_at_epoch_sec: number;
  hmac_signature: string;
  serialized_token: string;
}

export type HelpQrScanErrorCode =
  | 'EXPIRED_TOKEN'
  | 'REPLAY_NONCE_USED'
  | 'WRONG_REQUEST_WORKER'
  | 'ALREADY_SCANNED_IDEMPOTENT'
  | 'OUTSIDE_TIME_WINDOW'
  | 'UNAUTHORIZED_PIC'
  | 'SELF_SCAN_FORBIDDEN'
  | 'APD_NOT_CONFIRMED'
  | 'REVOKED_ID_CARD'
  | 'KORLAP_REASON_REQUIRED';

export interface HelpQrScanValidationResult {
  valid: boolean;
  idempotentDuplicate?: boolean;
  errorCode?: HelpQrScanErrorCode;
  errorMessage?: string;
}

// 18. icrew_help_work_type (Katalog Jenis Pekerjaan Perbantuan HW-01..HW-11)
export interface ICrewHelpWorkType extends BaseEntity {
  help_work_type_code: string; // HW-01 .. HW-11
  work_type_name: string;
  icon_name?: string; // Nama ikon katalog (mis. Package, Truck, Warehouse, Calendar, Sparkles, Hammer, Trees, Tag, HelpCircle)
  description: string;
  recommended_category: string;
  suggested_workers_count?: number; // Jumlah orang saran default dari katalog
  default_duration_minutes: number;
  requires_apd: boolean; // Pekerjaan bertanda APD/berat -> wajib konfirmasi checklist K3/APD sebelum START pertama
  is_heavy_work?: boolean; // Flag pekerjaan berat
  default_apd_items: string[];
  requires_custom_description: boolean; // True untuk HW-11 (Pekerjaan lain, wajib deskripsi & direview GA)
  is_active: boolean;
}

// 19. icrew_help_request (Permintaan Perbantuan HL oleh Divisi Lain)
export interface ICrewHelpRequest extends BaseEntity {
  help_request_code: string; // HLP-YYYYMM-NNNN (contoh: HLP-202610-0001)
  division_code: string; // Referensi SSO MY IPG
  division_name: string;
  requester_employee_id: string;
  requester_name: string;
  requester_phone: string;
  field_pic_employee_id: string;
  field_pic_name: string;
  field_pic_phone: string;
  delegated_pic_employee_id?: string | null;
  delegated_pic_name?: string | null;
  help_work_type_code: string; // HW-01 .. HW-11
  help_work_type_name: string;
  custom_work_description: string; // Wajib jika HW-11
  location_detail: string;
  target_site_code: string;
  work_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  estimated_duration_minutes: number;
  requested_qty: number;
  approved_qty: number | null; // <= requested_qty (setujui penuh / sebagian)
  urgency: HelpUrgency; // NORMAL | URGENT
  urgent_reason: string | null; // Wajib jika URGENT atau < H-1 15:00
  requires_admin_approval: boolean; // True jika requested_qty > max_workers_per_normal_request (10) atau HW-11
  // Checklist K3 / APD sebelum START pertama
  requires_apd: boolean;
  apd_checklist_items: string[];
  apd_confirmed_by_pic: boolean;
  apd_confirmed_at: string | null;
  equipment_notes: string;
  photo_attachment_url?: string | null;
  status: HelpRequestStatus;
  ga_approver_name: string | null;
  ga_Approver_role: ICrewRole | null;
  ga_decision_at: string | null;
  ga_decision_notes: string | null;
  rejection_reason: string | null;
  proposed_reschedule_date: string | null;
  proposed_reschedule_start: string | null;
  proposed_reschedule_end: string | null;
  closed_without_confirmation?: boolean;
  closed_by_ga_reason?: string | null;
  closed_at?: string | null;
  cost_allocation_enabled: boolean;
}

// 20. icrew_help_assignment (Penugasan Pekerja HL pada Perbantuan)
export interface ICrewHelpAssignment extends BaseEntity {
  help_request_id: string;
  help_request_code: string;
  manpower_code: string;
  worker_name: string;
  worker_photo_initials: string; // Inisial / URL avatar aman untuk ICREW_REQUESTER
  supplier_code: string; // SPD, GMN, PUT, TKB (Tanpa menampilkan tarif/gaji/KPI ke ICREW_REQUESTER!)
  origin_site_code: string;
  origin_job_category: JobCategory;
  // Prioritas WLA saat pemilihan pekerja
  origin_wla_class: UtilizationClass; // UNDERUTILIZED diprioritaskan; OVERLOAD tidak ditawarkan kecuali override
  origin_wla_utilization_pct: number;
  overload_override_reason: string | null; // Wajib jika memilih pekerja dari site OVERLOAD
  shift_code: ShiftCode;
  is_overtime: boolean; // Ditandai flag OVERTIME jika perbantuan di luar jam shift pekerja
  overtime_minutes: number;
  overtime_note: string | null;
  dynamic_qr_token: string; // mis. "QR-HLP2026100001-HL018"
  id_card_qr_code: string; // mis. "IDQR-IPG-HL018"
  id_card_qr_version?: number; // Versi kartu ID QR statis (dapat dicabut & diterbitkan ulang)
  id_card_revoked_at?: string | null;
  manual_6digit_code?: string; // Kode manual 6 digit per penugasan untuk pekerja tanpa HP (mis. "849201")
  assignment_status: HelpAssignmentStatus; // ASSIGNED | STARTED | FINISHED | NO_SHOW | REPLACED
  replaced_by_manpower_code?: string | null;
  actual_start_time: string | null; // Waktu server HH:mm
  actual_finish_time: string | null; // Waktu server HH:mm (Wajib untuk COMPLETED)
  actual_duration_minutes: number | null; // FINISH - START
  synced_task_assignment_id: string | null; // Tautan ke icrew_task_assignment (source='HELP_REQUEST')
}

// 21. icrew_help_scan_log (Log Presensi Scan QR oleh PIC Lapangan)
export interface ICrewHelpScanLog extends BaseEntity {
  help_request_id: string;
  help_request_code: string;
  help_assignment_id: string;
  manpower_code: string;
  worker_name: string;
  scan_type: HelpScanType; // START | FINISH
  scan_method: HelpScanMethod; // DYNAMIC_QR | ID_CARD_QR | MANUAL_CODE | KORLAP_OVERRIDE
  scanned_by_pic_id: string;
  scanned_by_pic_name: string; // Nama PIC Lapangan / Korlap
  scanned_by_role: ICrewRole;
  server_timestamp: string; // YYYY-MM-DD HH:mm WIB
  location_gps: string;
  photo_proof_url: string | null;
  notes: string;
  nonce?: string;
  hmac_signature?: string;
  device_info?: string;
  ip_address?: string;
  distance_meters?: number;
  within_geofence?: boolean;
  korlap_override_reason?: string | null;
}

// 22. icrew_help_feedback (Rating & Evaluasi Hasil Perbantuan oleh Peminta/PIC)
export interface ICrewHelpFeedback extends BaseEntity {
  help_request_id: string;
  help_request_code: string;
  division_code: string;
  division_name: string;
  submitted_by_name: string;
  submitted_by_role: ICrewRole;
  help_result: HelpResultType; // OK | OK_WITH_NOTE | ISSUE
  rating: number; // 1 .. 5
  comment: string;
  issue_detail: string | null;
  photo_proof_url: string | null;
}

// 23. icrew_help_cost_allocation (Opsional 7B — Rekap Alokasi Biaya Internal ke Divisi Peminta)
export interface ICrewHelpCostAllocation extends BaseEntity {
  allocation_code: string; // ALC-HLP-202610-0001
  help_request_id: string;
  help_request_code: string;
  period_month: string; // "2026-10"
  requesting_division_code: string;
  requesting_division_name: string;
  worker_count: number;
  total_actual_minutes: number;
  total_actual_hours?: number;
  total_overtime_minutes: number;
  estimated_rate_per_minute: number;
  hourly_rate_formula_summary?: string;
  recommended_allocation_amount: number; // Rekomendasi rekap internal (bukan penagihan otomatis)
  is_enabled: boolean;
  allocation_status: 'RECOMMENDED_INTERNAL' | 'REVIEWED' | 'ARCHIVED';
  notes: string;
}

// Baris Kandidat Pekerja Terurut untuk Pemilihan Perbantuan (Aturan 4 & 6)
export interface HelpCandidateRankedRow {
  manpower_code: string;
  full_name: string;
  photo_initials: string;
  supplier_code: string;
  origin_site_code: string;
  origin_job_category: JobCategory;
  shift_code: ShiftCode;
  shift_hours_label: string;
  has_smartphone: boolean;
  skill_tags: string[];
  origin_wla_utilization_pct: number;
  origin_wla_class: UtilizationClass;
  has_schedule_conflict: boolean;
  conflict_detail: string | null;
  is_overtime: boolean;
  overtime_minutes: number;
  priority_rank: number;
  selection_badge: string;
  requires_override_reason: boolean;
}

export const JOB_CATEGORY_LABELS: Record<JobCategory, string> = {
  CLEANING: 'Cleaning Service',
  MAINTENANCE: 'Maintenance & Teknik',
  PROJECT: 'Project Sipil / Infrastruktur',
  OFFICE_ENV: 'Office Environment',
  POS: 'Pos Jaga & Akses',
  KANTIN: 'Kantin & Konsumsi',
  DRIVER: 'Driver (Cadangan)',
  SATPAM: 'Satpam (Cadangan)',
};

export const ACTIVE_JOB_CATEGORIES: JobCategory[] = [
  'CLEANING',
  'MAINTENANCE',
  'PROJECT',
  'OFFICE_ENV',
  'POS',
  'KANTIN',
];

export const ALL_JOB_CATEGORIES: JobCategory[] = [
  'CLEANING',
  'MAINTENANCE',
  'PROJECT',
  'OFFICE_ENV',
  'POS',
  'KANTIN',
  'DRIVER',
  'SATPAM',
];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  VENDOR: 'Vendor Alih Daya (SBU)',
  DIRECT: 'Pekerja Umum Tetap (Langsung GA)',
  BORONGAN: 'Tenaga Kerja Borongan Harian',
};

export const PAY_SCHEME_LABELS: Record<PayScheme, string> = {
  VENDOR_INVOICE: 'VENDOR_INVOICE (Tagihan Vendor + Fee)',
  DIRECT_WAGE: 'DIRECT_WAGE (Upah Langsung GA/HR)',
  BORONGAN_OUTPUT: 'BORONGAN_OUTPUT (Harian / Output)',
};

export const COMPLETE_ICREW_MERMAID_ERD = `erDiagram
  icrew_supplier ||--o{ icrew_manpower : "menyediakan (supplier_code)"
  icrew_supplier ||--o{ icrew_vendor_invoice_check : "rekonsiliasi_tagihan"
  icrew_site ||--o{ icrew_manpower : "penempatan (site_code)"
  icrew_site ||--o{ icrew_jobdesk_site : "standar_beban (site_code)"
  icrew_site ||--o{ icrew_wla_result : "analisis_wla (site_code)"
  icrew_shift ||--o{ icrew_manpower : "jadwal_shift (shift_code)"
  icrew_jobdesk ||--o{ icrew_jobdesk_site : "acuan_tugas (jobdesk_code)"
  icrew_jobdesk ||--o{ icrew_sop_document : "panduan_sop"
  icrew_jobdesk ||--o{ icrew_form_template : "form_kerja"
  icrew_jobdesk ||--o{ icrew_task_assignment : "penugasan_harian"
  icrew_form_template ||--|{ icrew_form_field : "memiliki_field"
  icrew_form_template ||--o{ icrew_form_submission : "isian_form"
  icrew_manpower ||--o{ icrew_task_assignment : "ditugaskan_ke (manpower_code)"
  icrew_manpower ||--o{ icrew_form_submission : "pelaksana (manpower_code)"
  icrew_manpower ||--o{ icrew_daily_report : "laporan_harian"
  icrew_manpower ||--o{ icrew_kpi_score : "penilaian_kpi"
  icrew_manpower ||--o{ icrew_cost_proposal : "usulan_upah_insentif"
  icrew_manpower ||--o{ icrew_help_assignment : "perbantuan_hl (manpower_code)"
  icrew_task_assignment ||--o{ icrew_task_log : "log_check_in_out"
  icrew_daily_report ||--o| icrew_report_verification : "verifikasi_korlap"
  icrew_wla_config ||--o{ icrew_wla_result : "parameter_kapasitas"
  icrew_kpi_template ||--o{ icrew_kpi_score : "bobot_indikator"
  icrew_cost_proposal ||--o{ icrew_cost_proposal_approval : "persetujuan_berjenjang"
  icrew_help_work_type ||--o{ icrew_help_request : "katalog_pekerjaan (HW-01..HW-11)"
  icrew_help_request ||--o{ icrew_help_assignment : "alokasi_pekerja_hl"
  icrew_help_request ||--o{ icrew_task_assignment : "sinkron_wla_adhoc (help_request_id)"
  icrew_help_assignment ||--o{ icrew_help_scan_log : "scan_qr_start_finish"
  icrew_help_request ||--o| icrew_help_feedback : "evaluasi_pic_divisi"
  icrew_help_request ||--o| icrew_help_cost_allocation : "alokasi_biaya_internal_opsional"
`;

// =============================================================================
// PART 6 — DASHBOARD EKSEKUTIF, INTEGRASI I-MOVE (READ-ONLY), OPENAPI & HARDENING
// =============================================================================

export interface IMoveVehicleUsageRecord {
  imove_trip_id: string; // mis. "IMV-TRP-20261026-01"
  imove_booking_code: string; // mis. "BK-IMOVE-202610-088"
  trip_date: string; // YYYY-MM-DD (WIB)
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  duration_minutes: number;
  vehicle_code: string; // mis. "UNIT-PU-01", "UNIT-BOX-02", "UNIT-OPR-04"
  vehicle_plate: string; // mis. "L 8821 PG"
  vehicle_type: 'PICKUP_LOGISTIK' | 'BLINDVAN_MAINTENANCE' | 'TRUCK_MATERIAL' | 'OPERASIONAL_GA';
  manpower_code: string; // Kode pekerja I-CREW yang memakai / mendampingi kendaraan
  worker_name: string;
  worker_category: JobCategory; // MAINTENANCE | PROJECT | DRIVER
  origin_site_code: string;
  destination_label: string;
  purpose: string;
  linked_task_code: string | null; // Tautan otomatis ke tugas I-CREW tanpa input ganda
  odometer_start_km: number;
  odometer_end_km: number;
  distance_km: number;
  imove_status: 'COMPLETED' | 'IN_TRANSIT' | 'SCHEDULED';
  synced_at_wib: string;
}

export interface IMoveDriverWorkloadStubRow {
  driver_code: string;
  driver_name: string;
  job_category: 'DRIVER';
  vehicle_assigned: string;
  monthly_trip_count: number;
  total_driving_minutes: number;
  pre_post_check_minutes: number; // Inspeksi P2H kendaraan
  total_wla_minutes: number;
  effective_capacity_minutes: number;
  projected_utilization_pct: number;
  projected_wla_class: UtilizationClass;
}

export interface ICrewExecutiveInsight {
  id: string;
  category: 'REALOKASI_WLA' | 'SURPLUS_KAPASITAS' | 'AUDIT_BIAYA_VENDOR' | 'KONTRAK_SUPPLIER' | 'INTEGRASI_IMOVE';
  severity: 'HIGH' | 'MEDIUM' | 'INFO';
  title: string;
  narrative_id: string; // Narasi Bahasa Indonesia otomatis
  metric_highlight: string;
  recommended_action: string;
  target_menu: ICrewMenuId;
}

export interface ICrewOpenApiEndpointSpec {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  path: string;
  domain: 'MANPOWER' | 'PENUGASAN' | 'LAPORAN' | 'WLA' | 'BIAYA' | 'PERBANTUAN_HL' | 'INTEGRASI_IMOVE';
  summary: string;
  auth_scope: string; // mis. "Bearer SSO_MY_IPG_JWT (ICREW_ADMIN | ICREW_STAFF | ICREW_VIEWER)"
  allowed_roles: ICrewRole[];
  query_or_body_schema: string;
  sample_response_json: string;
}


