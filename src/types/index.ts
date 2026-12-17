export type UserRole =
  | 'TOP_MANAGEMENT'
  | 'MANAJERIAL_IRGA_UP'
  | 'IR_LEGAL_STAFF'
  | 'STAF_GA'
  | 'ADMIN_GA'
  | 'DRIVER'
  | 'PEMESAN';

export const ROLE_LABELS: Record<UserRole, string> = {
  TOP_MANAGEMENT: 'Top Management',
  MANAJERIAL_IRGA_UP: 'Manajerial IRGA Up',
  IR_LEGAL_STAFF: 'IR-Legal Staff',
  ADMIN_GA: 'Admin GA',
  STAF_GA: 'Staf GA',
  DRIVER: 'Driver',
  PEMESAN: 'Pemesan',
};

export const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  TOP_MANAGEMENT: 'bg-[#1E3A8A] text-white border border-[#1E3A8A]',
  MANAJERIAL_IRGA_UP: 'bg-[#1D4ED8] text-white border border-[#1D4ED8]',
  IR_LEGAL_STAFF: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]',
  ADMIN_GA: 'bg-sky-100 text-sky-800 border border-sky-300',
  STAF_GA: 'bg-blue-100 text-blue-800 border border-blue-300',
  DRIVER: 'bg-[#0284C7] text-white border border-[#0284C7]',
  PEMESAN: 'bg-[#2563EB] text-white border border-[#2563EB]',
};

export type JobLevelNumeric = 0 | 1 | 2 | 3 | 4 | 5;

export type JobLevelCode =
  | 'DI_BAWAH_STAF'
  | 'STAF'
  | 'ASISTEN_MANAJER'
  | 'MANAJER'
  | 'GENERAL_MANAJER'
  | 'DIREKTUR';

export type JobLevelGroup =
  | 'DI_BAWAH_STAF'
  | 'STAF'
  | 'TOP_MANAGERIAL_DIVISI'
  | 'TOP_MANAGEMENT';

export interface UserProfile {
  name: string;
  role: UserRole;
  roleTitle: string;
  email: string;
  avatar: string;
  department: string;
  nik: string;
  gender?: 'male' | 'female';
  jobLevel?: JobLevelNumeric;
  jobLevelCode?: JobLevelCode;
  jobLevelLabel?: string;
  jobLevelGroup?: JobLevelGroup;
  jobLevelGroupLabel?: string;
}


export type OrderStatus =
  | 'diajukan'            // Baru diajukan oleh pemohon
  | 'direview'            // Sedang diperiksa oleh Staf GA / Admin GA
  | 'menunggu_approval_1' // Approval Tingkat 1
  | 'menunggu_approval_2' // Menunggu Approval Tingkat 2
  | 'siap_penugasan'      // Telah disetujui, siap dipasangkan armada
  | 'dijadwalkan'         // Telah dipasangkan armada & driver
  | 'dalam_perjalanan'    // Sedang berjalan on-trip
  | 'selesai'             // Selesai
  | 'ditolak'             // Ditolak
  | 'dibatalkan';         // Dibatalkan oleh pemohon / sistem

export type VehicleCategory =
  | 'MPV Operasional'
  | 'Sedan Direksi'
  | 'Blind Van Logistik'
  | 'Minibus / HiAce'
  | 'Pick Up / Utility'
  | 'Sepeda Motor Dinas';

export type VehicleGroup =
  | 'Mobil Operasional Umum'
  | 'Mobil Operasional Tamu'
  | 'Truk'
  | 'Sepeda Motor';

export type VehicleStatus = 'tersedia' | 'dipakai' | 'perawatan' | 'diblokir' | 'nonaktif';

export interface Vehicle {
  id: string;
  nopol: string;
  model: string;
  brand: string;
  category: VehicleCategory;
  group?: VehicleGroup;
  vehicleGroup?: VehicleGroup;
  year: number;
  capacity: number; // jumlah kursi penumpang
  maxLoadKg?: number; // muatan maksimum (kg)
  fuelType: string;
  fuelPercent: number;
  isEV?: boolean;
  evRangeKm?: number; // jangkauan km untuk EV
  batteryKwh?: number;
  odometerKm: number;
  poolLocation: string; // e.g. Plant 1 Margomulyo, Plant 2 Karangpilang, Head Office
  status: VehicleStatus;
  currentDriverId?: string;
  image: string;
  lastServiceDate: string;
  nextServiceKm: number;
  nextServiceDate?: string;
  taxExpiryDate: string;
  kirExpiryDate: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  insuranceExpiryDate?: string;
  vinNumber?: string;
  engineNumber?: string;
  color?: string;
  transmission?: string;
  avgKmPerLiter?: number;
  lat?: number;
  lng?: number;
  speedKmH?: number;
  blockedReason?: string;
  blockedChecksheetId?: string;
  baseLocation?: string;
  defaultDriverName?: string;
  fuelLevelPercent?: number;
}

export type DriverStatus =
  | 'tersedia'
  | 'bertugas'
  | 'istirahat'
  | 'cuti'
  | 'izin'
  | 'sakit'
  | 'libur'
  | 'lembur_penuh';

export interface MorningChecksheetItem {
  id: string;
  date: string;
  submitTime: string;
  vehicleNopol: string;
  vehicleModel: string;
  engineFluidOk: boolean;
  brakesTiresOk: boolean;
  lightsElectricalOk: boolean;
  cabinCleanlinessOk: boolean;
  documentsStnkKirOk: boolean;
  status: 'tepat_waktu' | 'terlambat' | 'tidak_isi';
  notes: string;
}

export interface Driver {
  id: string;
  nik: string;
  name: string;
  phone: string;
  licenseType: string; // SIM A, SIM B1 Umum, SIM B2 Umum, SIM C
  licenseExpiry: string;
  status: DriverStatus;
  rating: number;
  totalTrips: number;
  totalTripsMonth?: number;
  monthlyTrips?: number;
  hoursToday?: number;
  maxHoursDay?: number;
  weeklyHours?: number;
  maxWeeklyHours?: number;
  allowedVehicleTypes?: string[];
  checksheetCompliancePercent?: number;
  morningChecksheets?: MorningChecksheetItem[];
  avatar: string;
  currentTripId?: string;
  assignedVehicleNopol?: string;
  basePool: string;
  experienceYears: number;
}

export interface SystemRecommendation {
  vehicleId: string;
  nopol: string;
  model: string;
  driverId: string;
  driverName: string;
  scorePercent: number;
  reason: string;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  applicantName: string;
  applicantNik: string;
  applicantPhone?: string;
  department: string;
  cargoType: 'orang' | 'barang';
  cargoDetail: string; // e.g. "4 Penumpang" or "850 kg Komponen Baja Coil"
  passengerCount: number;
  passengerNames: string[];
  vehicleCategoryRequested: VehicleCategory;
  recommendedCategory?: string;
  origin: string;
  stopover?: string; // Titik 1 (Perantara / Pickup)
  destination: string;
  destinationAddress: string;
  departureTime: string;
  returnTime: string;
  estimatedKm?: number;
  estimatedDuration?: string;
  purpose: string;
  isUrgent: boolean;
  status: OrderStatus;
  createdAt: string;
  costCenter?: string;
  attachmentName?: string;
  slaRemainingMinutes?: number;
  slaStatus?: 'aman' | 'mendekati' | 'lewat';
  systemRecommendations?: SystemRecommendation[];
  assignedVehicleId?: string;
  assignedVehicleNopol?: string;
  assignedVehicleModel?: string;
  assignedDriverId?: string;
  assignedDriverName?: string;
  approval1By?: string; // Staf GA
  approval1At?: string;
  approval2By?: string; // IRGA Mgmt
  approval2At?: string;
  rejectionReason?: string;
  revisionNotes?: string;
  fuelVoucherNumber?: string;
  notes?: string;
  isNew?: boolean;
  /** Time Lock fields for automatic WIB start/completion freeze & proportional tracking */
  initiationWib?: string;
  completionWib?: string;
  durationElapsedStr?: string;
  durationElapsedSeconds?: number;
  proportionalRealtimePct?: number;
  isTimeLocked?: boolean;
}

export type DefectPriority = 'kritis' | 'berat' | 'sedang' | 'ringan' | 'rendah';

export type DefectStatus =
  | 'baru'
  | 'terbuka'
  | 'terverifikasi'
  | 'diteruskan_wo'
  | 'dalam_penanganan'
  | 'diproses'
  | 'menunggu_sparepart'
  | 'selesai'
  | 'ditolak';

export type DefectCategory =
  | 'Mesin'
  | 'Ban'
  | 'Rem'
  | 'Kelistrikan'
  | 'Bodi'
  | 'AC'
  | 'Rem & Ban'
  | 'Ban & Rem'
  | 'Kelistrikan / AC'
  | 'Bodi & Interior'
  | 'Bodi & Kabin'
  | 'Dokumen';

export interface DefectTicket {
  id: string;
  ticketNumber: string;
  vehicleId: string;
  nopol: string;
  vehicleModel: string;
  reportedBy: string;
  reporterRole?: string;
  title: string;
  description: string;
  priority: DefectPriority;
  status: DefectStatus;
  reportedAt: string;
  category: DefectCategory;
  photoUrl?: string;
  photoUrls?: string[];
  slaTargetMinutes?: number; // Kritis = 60m (1 jam), Berat = 240m (4 jam)
  slaRemainingMinutes?: number;
  workOrderId?: string;
  estimatedCost?: number;
  sourceChecksheetId?: string;
}

export type PreventiveBasisType = 'Berbasis KM' | 'Berbasis Waktu' | 'Berbasis Kondisi';
export type ReminderStage = 'H-30' | 'H-14' | 'H-7' | 'H-1';

export interface PreventiveAlert {
  id: string;
  vehicleId: string;
  nopol: string;
  vehicleModel: string;
  type: string;
  basisType?: PreventiveBasisType;
  progressCurrent?: number; // contoh 8700
  progressLimit?: number;   // contoh 10000
  progressUnit?: string;    // contoh 'km' atau 'hari' atau '%'
  dueDate: string;
  daysRemaining: number;
  reminderStage?: ReminderStage;
  currentKm: number;
  targetKm?: number;
  status: 'mendesak' | 'mendekati' | 'aman';
  recommendedVendor: string;
  workOrderCreated?: string;
}

export type WorkOrderStatus =
  | 'dibuat'
  | 'draft'
  | 'menunggu_approval_irga'
  | 'disetujui'
  | 'dikirim_bengkel'
  | 'dikerjakan'
  | 'menunggu_sparepart'
  | 'selesai_dikerjakan'
  | 'terverifikasi'
  | 'ditutup'
  | 'selesai'
  | 'ditolak';

export interface WorkOrder {
  id: string;
  woNumber: string;
  vehicleId: string;
  nopol: string;
  vehicleModel: string;
  serviceType: string;
  maintenanceCategory?: 'Preventif' | 'Korektif';
  vendorName: string;
  estimatedCost: number;
  actualCost?: number;
  requestedBy: string;
  createdAt: string;
  status: WorkOrderStatus;
  approvedBy?: string;
  approvedAt?: string;
  items: { description: string; cost: number }[];
  notes: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'order' | 'approval' | 'defect' | 'preventive' | 'checksheet';
  unread: boolean;
  linkMenu?: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  userName: string;
  userRole: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
}

// ============================================================================
// CHECKSHEET KENDARAAN TYPES
// ============================================================================
export type ChecksheetType = 'Pre-Trip' | 'Post-Trip';
export type ChecksheetSubmissionStatus = 'Lengkap' | 'Tepat waktu' | 'Terlambat' | 'Belum diisi';
export type ChecksheetItemStatus = 'OK' | 'Perlu perhatian' | 'NG';

export type ChecksheetCategoryGroup =
  | 'Mesin dan cairan'
  | 'Ban dan roda'
  | 'Kelistrikan'
  | 'Keselamatan'
  | 'Kebersihan dan bodi'
  | 'Dokumen';

export interface ChecksheetDetailItem {
  id: string;
  group: ChecksheetCategoryGroup;
  name: string;
  label?: string;
  status: ChecksheetItemStatus;
  isCritical?: boolean; // rem, ban, atau lampu rem
  criticalDomain?: 'rem' | 'ban' | 'lampu_rem';
  criticalType?: 'rem' | 'ban' | 'lampu_rem';
  note?: string;
  notes?: string;
  photoUrl?: string;
  isResolved?: boolean;
}

export interface PostTripDetailSummary {
  endKm: number;
  startKm: number;
  estimatedKm: number;
  odometerPhotoUrl: string;
  endFuelPercent: number;
  parkingLocation: string;
  cleanlinessStatus: ChecksheetItemStatus;
  cleanlinessNote: string;
  newFindingsStatus: ChecksheetItemStatus;
  newFindingsNote: string;
  newFindingsPhotoUrl?: string;
  completenessStatus: ChecksheetItemStatus;
  completenessNote: string;
  leftBehindItems: string;
  hasLeftBehindItems: boolean;
  keyHandoverConfirmed: boolean;
  keyHandoverReceiver: string;
  keyHandoverTime: string;
  cleanliness?: string;
  cleanlinessNotes?: string;
  newFindings?: string;
  newFindingsNotes?: string;
  equipmentComplete?: string;
  equipmentCompleteness?: string;
  equipmentNotes?: string;
  leftBehindItemsNotes?: string;
  keyReturned?: boolean;
  keyReceiverName?: string;
  keyReturnTime?: string;
  estimatedDistanceKm?: number;
  actualDistanceKm?: number;
}

export interface ChecksheetPhotoAttachment {
  id: string;
  url: string;
  category: 'Odometer & BBM' | 'Fisik & Bodi Kendaraan' | 'Temuan Item NG / Perhatian' | 'Kabin & Kelengkapan';
  caption: string;
  uploadedAt: string;
}

export interface VehicleChecksheet {
  id: string;
  code: string;
  tripCode: string;
  orderId?: string;
  type: ChecksheetType;
  vehicleId: string;
  vehicleName: string;
  vehicleNopol: string;
  nopol?: string;
  vehicleGroup: VehicleGroup;
  isEV?: boolean;
  isEv?: boolean;
  driverId: string;
  driverName: string;
  date: string; // YYYY-MM-DD
  submitTime: string;
  submittedAt?: string;
  kmValue: number; // KM awal for Pre-Trip, KM akhir for Post-Trip
  odometerKm?: number;
  startKm: number;
  endKm?: number;
  estimatedKm?: number;
  fuelPercent: number;
  fuelOrBatteryPercent?: number;
  batteryPercent?: number;
  okCount: number;
  attentionCount: number;
  ngCount: number;
  unhandledNgCount: number;
  score?: number;
  status: ChecksheetSubmissionStatus;
  submissionStatus?: string;
  overallStatus?: string;
  isVehicleBlocked?: boolean;
  hasCriticalNg: boolean; // rem, ban, atau lampu rem NG
  criticalNgSummary?: string;
  criticalNgReason?: string;
  odometerPhotoUrl?: string;
  photoAttachments?: ChecksheetPhotoAttachment[];
  preTripItems?: ChecksheetDetailItem[];
  items?: ChecksheetDetailItem[];
  postTripDetail?: PostTripDetailSummary;
  postTripSummary?: PostTripDetailSummary;
  defectTicketNumber?: string;
  autoDefectTicketNumber?: string;
  replacementAssigned?: boolean;
}

export type ChecksheetTemplateVehicleType =
  | 'Mobil Penumpang'
  | 'Pickup'
  | 'Truk'
  | 'Sepeda Motor';

export interface ChecksheetTemplateItem {
  id: string;
  vehicleType: ChecksheetTemplateVehicleType;
  group: ChecksheetCategoryGroup;
  name: string;
  standardCriteria: string;
  isCritical: boolean;
  criticalType?: 'rem' | 'ban' | 'lampu_rem';
}

// ============================================================================
// TUGAS TAK TERDUGA (UNEXPECTED TASKS) TYPES
// ============================================================================
export type UnexpectedTaskChannel =
  | 'Telepon ke driver'
  | 'Telepon ke GA'
  | 'WhatsApp'
  | 'Langsung';

export type UnexpectedTaskUrgency = 'Biasa' | 'Mendesak' | 'Darurat';

export type UnexpectedTaskType = 'Ambil barang' | 'Antar barang' | 'Jemput orang';

export type ImpactColor = 'HIJAU' | 'KUNING' | 'MERAH';

export type UnexpectedTaskStatus =
  | 'Dicatat'
  | 'Dianalisis'
  | 'Menunggu Keputusan'
  | 'Disetujui'
  | 'Dikirim ke Driver'
  | 'Berjalan'
  | 'Selesai'
  | 'Ditolak'
  | 'Dialihkan'
  | 'Dijadwalkan Ulang';

export type UnexpectedTaskOptionChoice =
  | 'sisipkan_trip_ini'
  | 'kirim_kendaraan_lain'
  | 'jadwalkan_setelah_utama';

export interface ReplacementVehicleCandidate {
  vehicleId: string;
  nopol: string;
  model: string;
  driverId: string;
  driverName: string;
  poolLocation: string;
  distanceKm: number;
  score: number;
  maxLoadKg: number;
  capacitySeats: number;
  reason: string;
}

export interface UnexpectedTask {
  id: string;
  code: string;
  // Relasi ke Order Utama (Tugas Utama)
  parentOrderId: string;
  parentOrderNumber: string;
  parentOrigin: string;
  parentDestination: string;
  parentApplicantName: string;
  parentDepartment: string;
  parentOriginalEta: string;
  // Kendaraan & Driver saat ini
  vehicleId: string;
  vehicleNopol: string;
  vehicleModel: string;
  driverId: string;
  driverName: string;
  currentPosition: string;
  nextDestination: string;
  currentLoadKg: number;
  maxCapacityKg: number;
  currentPassengers: number;
  maxPassengers: number;
  dailyUnexpectedQuotaUsed: number; // misal 1 dari 2
  // Langkah 1: Sumber
  giverName: string;
  giverTitle: string;
  giverDepartment: string;
  isManagerialGiver: boolean; // level Manager ke atas
  channel: UnexpectedTaskChannel;
  urgency: UnexpectedTaskUrgency;
  requestedAt: string; // YYYY-MM-DD HH:mm
  recordedAt: string;  // YYYY-MM-DD HH:mm
  recordingDelayMinutes: number;
  isLateFollowUp: boolean; // "Susulan" (driver sudah bergerak atau >15 menit)
  // Langkah 3: Detail Tugas
  taskType: UnexpectedTaskType;
  fromLocation: string; // format "Kota - Lokasi"
  toLocation: string;   // format "Kota - Lokasi"
  itemDescription: string;
  cargoWeightKg?: number;
  passengerCount?: number;
  reasonCategory?: string; // misal "Sampel Produksi Mendesak", "Dokumen Audit OEM", dll.
  // Langkah 4: Analisis Dampak & Perhitungan Terpisah
  extraDistanceKm: number;
  extraDurationMinutes: number;
  extraTimeMinutes?: number;
  estimatedCostRp: number;
  newEta: string;
  scheduledStartTime: string;
  calculatedStartTime?: string;
  scheduledEndTime: string;
  shiftedNextTasks: string[];
  capacitySafe: boolean;
  capacityWarning?: string;
  workingHoursSafe: boolean;
  driverCurrentHours: number;
  driverMaxHours: number;
  isSameDirection: boolean;
  impactColor: ImpactColor;
  impactSummary: string;
  selectedOption: UnexpectedTaskOptionChoice;
  alternateCandidates?: ReplacementVehicleCandidate[];
  assignedAlternateVehicleNopol?: string;
  assignedAlternateDriverName?: string;
  // Jalur Darurat & Persetujuan
  isEmergencyLane: boolean;
  emergencyMandatoryNote?: string;
  emergencyAcknowledgedBy?: string;
  emergencyAcknowledgedAt?: string;
  emergencyAckDeadline?: string;
  status: UnexpectedTaskStatus;
  approvedBy?: string;
  approvedByRole?: string;
  approvedAt?: string;
  rejectionReason?: string;
  driverConstraintNote?: string;
  createdByRole?: UserRole;
  notifiedMainApplicant?: boolean;
}

export interface UnexpectedTaskRules {
  greenMaxMinutes: number;       // default 30
  greenMaxKm: number;            // default 15
  yellowMinMinutes: number;      // default 31
  yellowMaxMinutes: number;      // default 90
  yellowMaxKm?: number;
  redMinMinutes: number;         // default 91
  maxDailyQuotaPerVehicle: number; // default 2
  maxQuotaPerVehiclePerDay?: number;
  maxRecordDelayMinutes: number; // default 15
  lateRecordLimitMinutes?: number;
  emergencyAckWindowHours: number; // default 24
  emergencyAckHours?: number;
  greenApprovers: string;
  yellowApprovers: string;
  redApprovers: string;
}


