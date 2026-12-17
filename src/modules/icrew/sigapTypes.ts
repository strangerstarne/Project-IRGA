import { ICrewRole, JobCategory } from './types';

// =============================================================================
// SIGAP (Sistem Integrasi Gerak & Aksi Pekerjaan) — Modul SOK Terintegrasi I-CREW
// Kompatibel untuk Fase 1 s/d Fase 4 tanpa mengubah struktur lama I-CREW
// =============================================================================

export type SigapSokStatus =
  | 'Draft'
  | 'Diajukan'
  | 'Triase'
  | 'Asesmen'
  | 'Menunggu Keputusan'
  | 'Diterima'
  | 'Ditolak'
  | 'Dialihkan ke HC/Vendor'
  | 'Terjadwal'
  | 'Berjalan'
  | 'Menunggu Verifikasi'
  | 'Selesai'
  | 'Ditutup'
  | 'Ditunda'
  | 'Dibatalkan';

export const ALL_SIGAP_SOK_STATUSES: SigapSokStatus[] = [
  'Draft',
  'Diajukan',
  'Triase',
  'Asesmen',
  'Menunggu Keputusan',
  'Diterima',
  'Ditolak',
  'Dialihkan ke HC/Vendor',
  'Terjadwal',
  'Berjalan',
  'Menunggu Verifikasi',
  'Selesai',
  'Ditutup',
  'Ditunda',
  'Dibatalkan',
];

// Peran SIGAP yang dipetakan ke peran I-CREW yang sudah ada
// Catatan: Leader Lapangan = MANDOR memiliki level SETARA ADMIN (bukan di bawahnya)
export type SigapActorRole =
  | 'PEMOHON'
  | 'ATASAN_PEMOHON'
  | 'STAFF_GA_OPERATIONAL'
  | 'MANAJER_IRGA'
  | 'MANDOR_LEADER_LAPANGAN' // SETARA ADMIN
  | 'PEKERJA'
  | 'SHE'
  | 'HC'
  | 'TOP_MANAGEMENT';

export type SigapTabId =
  | 'BUAT_ORDER_BARU'
  | 'ORDER_SAYA'
  | 'DASHBOARD'
  | 'M1_PENERBITAN'
  | 'M2_TRIASE_ASESMEN'
  | 'M3_KEPUTUSAN_HC'
  | 'FASE2_WLA_FTE'
  | 'FASE3_EKSEKUSI_PROGRES'
  | 'FASE4_ANALITIK'
  | 'M0_MASTER_KEBIJAKAN';

export interface SigapRoleDefinition {
  role: SigapActorRole;
  label: string;
  mappedICrewRoles: ICrewRole[];
  levelBadge: string;
  description: string;
  allowedFase1Tabs: SigapTabId[];
}

export const SIGAP_ROLE_DEFINITIONS: Record<SigapActorRole, SigapRoleDefinition> = {
  PEMOHON: {
    role: 'PEMOHON',
    label: 'Pemohon (Staff Up Divisi Pengguna)',
    mappedICrewRoles: ['ICREW_REQUESTER'],
    levelBadge: 'Level Staff Up · Pemesan SOK',
    description: 'Membuat Order Baru (SOK: masalah + hasil yang diharapkan), memantau Order Saya, mengajukan tambahan tenaga ke HC bila ditolak, memverifikasi hasil, dan memberi rating.',
    allowedFase1Tabs: ['BUAT_ORDER_BARU', 'ORDER_SAYA', 'DASHBOARD', 'FASE3_EKSEKUSI_PROGRES'],
  },
  ATASAN_PEMOHON: {
    role: 'ATASAN_PEMOHON',
    label: 'Atasan Pemohon (Supervisor / Manajer Divisi)',
    mappedICrewRoles: ['ICREW_REQUESTER'],
    levelBadge: 'Level Manajerial Divisi · Atasan Pemohon',
    description: 'Membuat Order Baru, memantau Order Saya, menyetujui atau mengembalikan SOK awal di M1 sebelum diteruskan ke Triase GA Operational serta memantau progres SOK divisinya.',
    allowedFase1Tabs: ['BUAT_ORDER_BARU', 'ORDER_SAYA', 'DASHBOARD', 'M1_PENERBITAN', 'FASE3_EKSEKUSI_PROGRES'],
  },
  STAFF_GA_OPERATIONAL: {
    role: 'STAFF_GA_OPERATIONAL',
    label: 'Staff GA Operational (Triase, Asesmen & WLA)',
    mappedICrewRoles: ['ICREW_STAFF', 'ICREW_ADMIN'],
    levelBadge: 'Level 1 · Staff GA Operational',
    description: 'Kewajiban Staff GA Operational (misal Siti Aminah / Eko Prasetyo): melakukan Triase & Asesmen teknis M2, menyusun WBS & RAB otomatis, kalkulasi WLA-FTE Fase 2, pengawasan eksekusi Fase 3, dan analitik Fase 4 (tanpa mengubah Master Kebijakan M0 atau Keputusan Strategis M3).',
    allowedFase1Tabs: ['BUAT_ORDER_BARU', 'ORDER_SAYA', 'DASHBOARD', 'M2_TRIASE_ASESMEN', 'FASE2_WLA_FTE', 'FASE3_EKSEKUSI_PROGRES', 'FASE4_ANALITIK'],
  },
  MANAJER_IRGA: {
    role: 'MANAJER_IRGA',
    label: 'Manajer IRGA / Koordinator Admin GA',
    mappedICrewRoles: ['ICREW_ADMIN', 'ICREW_VIEWER'],
    levelBadge: 'Otoritas Penuh · Admin GA & Manajerial IRGA',
    description: 'Otoritas penuh penerimaan/penolakan SOK di M3 dengan alasan & alternatif terstruktur, persetujuan M1/M3, alokasi kapasitas WLA-FTE Fase 2, penerbitan perintah kerja Fase 3, analitik Fase 4, serta pengelolaan Master Kebijakan M0.',
    allowedFase1Tabs: ['BUAT_ORDER_BARU', 'ORDER_SAYA', 'DASHBOARD', 'M1_PENERBITAN', 'M2_TRIASE_ASESMEN', 'M3_KEPUTUSAN_HC', 'FASE2_WLA_FTE', 'FASE3_EKSEKUSI_PROGRES', 'FASE4_ANALITIK', 'M0_MASTER_KEBIJAKAN'],
  },
  MANDOR_LEADER_LAPANGAN: {
    role: 'MANDOR_LEADER_LAPANGAN',
    label: 'Leader Lapangan (MANDOR)',
    mappedICrewRoles: ['ICREW_STAFF', 'ICREW_ADMIN'],
    levelBadge: 'SETARA ADMIN (Mandor Lapangan)',
    description: 'Membagi tugas harian WBS di lapangan, memverifikasi sisa kapasitas WLA-FTE, presensi QR, melaporkan progres berbobot Fase 3, dan evaluasi estimasi vs realisasi.',
    allowedFase1Tabs: ['DASHBOARD', 'M2_TRIASE_ASESMEN', 'FASE2_WLA_FTE', 'FASE3_EKSEKUSI_PROGRES', 'FASE4_ANALITIK'],
  },
  PEKERJA: {
    role: 'PEKERJA',
    label: 'Pekerja Harian Lepas (HL)',
    mappedICrewRoles: ['ICREW_WORKER'],
    levelBadge: 'Pelaksana Lapangan (Pekerja HL)',
    description: 'Kewajiban Pekerja HL (misal Slamet Riyadi HL-001): melaksanakan tugas harian sesuai jobdesk & WBS, melakukan Check-in/Check-out QR, mengunggah foto Before-Process-After, dan melaporkan progres sub-item WBS miliknya sendiri.',
    allowedFase1Tabs: ['DASHBOARD', 'FASE3_EKSEKUSI_PROGRES'],
  },
  SHE: {
    role: 'SHE',
    label: 'SHE (Safety, Health & Environment)',
    mappedICrewRoles: ['ICREW_ADMIN', 'ICREW_VIEWER'],
    levelBadge: 'Otoritas K3 / Izin Kerja',
    description: 'Memeriksa checklist risiko K3 dan menerbitkan izin kerja (Working Permit) untuk pekerjaan berisiko tinggi sebelum pekerjaan dimulai.',
    allowedFase1Tabs: ['DASHBOARD', 'M2_TRIASE_ASESMEN', 'FASE3_EKSEKUSI_PROGRES', 'FASE4_ANALITIK'],
  },
  HC: {
    role: 'HC',
    label: 'HC (Human Capital & Vendor)',
    mappedICrewRoles: ['ICREW_VIEWER', 'ICREW_ADMIN'],
    levelBadge: 'Otoritas Outsourcing / Vendor',
    description: 'Memproses pengajuan tambahan tenaga / outsourcing / vendor untuk SOK yang ditolak IRGA serta memantau peringatan dini hari kerja HL & analitik beban.',
    allowedFase1Tabs: ['DASHBOARD', 'M3_KEPUTUSAN_HC', 'FASE2_WLA_FTE', 'FASE4_ANALITIK'],
  },
  TOP_MANAGEMENT: {
    role: 'TOP_MANAGEMENT',
    label: 'Top Management (GM & Direktur)',
    mappedICrewRoles: ['ICREW_VIEWER'],
    levelBadge: 'Eksekutif / Direksi (Level 4–5)',
    description: 'Memantau progres berbobot seluruh SOK, utilitas WLA-FTE, persetujuan anggaran di atas ambang eksekutif (Tier 3), analitik akurasi Fase 4, dan ringkasan dashboard eksekutif.',
    allowedFase1Tabs: ['DASHBOARD', 'M3_KEPUTUSAN_HC', 'FASE2_WLA_FTE', 'FASE3_EKSEKUSI_PROGRES', 'FASE4_ANALITIK'],
  },
};

export type SigapUrgensi = 'RUTIN' | 'MENDESAK' | 'DARURAT';

export type SigapKlasifikasi = 'Ringan' | 'Project' | 'Darurat';

export type SigapAlasanPenolakanKategori =
  | 'kapasitas'
  | 'scope'
  | 'anggaran'
  | 'risiko';

// =============================================================================
// M0: DATA MASTER TAMBAHAN (Katalog Pekerjaan, Waktu Standar, Ambang Kebijakan)
// =============================================================================
export interface SigapKatalogStandarMaterial {
  nama_material: string;
  jenis: 'MATERIAL_JADI' | 'RAW_MATERIAL';
  satuan: string;
  qty_standar: number;
  harga_satuan_estimasi: number;
}

export interface SigapKatalogPekerjaan {
  id: string;
  kode_katalog: string; // mis. KAT-SOK-001
  nama_pekerjaan: string;
  kategori: JobCategory;
  linked_jobdesk_code: string | null; // Tautan ke master jobdesk I-CREW (CS-01, MT-01, PR-01, dll.)
  satuan_output: string; // mis. Titik, M2, Unit, Paket
  waktu_standar_jam_orang: number; // Jam-orang standar per 1 satuan output
  tarif_jam_orang_standar: number; // Estimasi biaya tenaga per jam-orang (Rp)
  kompetensi_wajib: string[]; // Dipetakan ke skill_tags I-CREW
  risiko_k3_default: string[];
  wajib_izin_she: boolean;
  material_standar: SigapKatalogStandarMaterial[];
  aktif: boolean;
}

export interface SigapKebijakanConfig {
  fast_track_max_man_hours: number; // Pekerjaan di bawah/sama dengan batas jam-orang ini lewat jalur cepat (mis. 4 jam-orang)
  fast_track_max_rab_rp: number; // Batas maksimum biaya RAB jalur cepat (mis. Rp 1.500.000)
  budget_tier1_max_rp: number; // Ambang Tier 1: Cukup Persetujuan Asman / Koordinator GA (mis. <= Rp 5.000.000)
  budget_tier2_max_rp: number; // Ambang Tier 2: Wajib Persetujuan Manajer IRGA (mis. <= Rp 25.000.000)
  // Di atas budget_tier2_max_rp -> Tier 3: Wajib Persetujuan Top Management / GM
  allow_emergency_without_sok_first: boolean; // Darurat boleh jalan dulu, SOK susulan
  require_she_permit_before_high_risk_start: boolean; // Pekerjaan berisiko wajib izin SHE sebelum mulai
  updated_at: string;
  updated_by: string;
}

// =============================================================================
// STRUKTUR DATA SOK (Kompatibel Fase 1 s/d Fase 4)
// 1. SOK
// 2. Asesmen/RAB (1:1)
// 3. Tugas WBS (1:N)
// 4. Alokasi Sumber Daya
// 5. Permintaan Material
// 6. Log Progres
// 7. Log Persetujuan
// 8. Verifikasi/Penutupan
// =============================================================================

// 3. Tugas WBS (1:N terhadap SOK)
export interface SigapTugasWbs {
  id: string;
  sok_id: string;
  urutan: number;
  kode_katalog: string | null;
  nama_tugas: string;
  volume: number;
  satuan: string;
  jam_orang_standar_per_unit: number;
  total_jam_orang_standar: number; // volume * jam_orang_standar_per_unit
  tarif_per_jam_orang: number;
  subtotal_biaya_tenaga: number; // total_jam_orang_standar * tarif_per_jam_orang
  kompetensi_dibutuhkan: string[];
  // Field siap pakai untuk Fase 3 (pembagian tugas Mandor & progres berbobot)
  bobot_pct: number; // Bobot % terhadap total jam-orang SOK
  progres_pct: number; // 0..100
  assigned_manpower_codes: string[];
}

// 5. Permintaan Material & Raw Material (1:N terhadap SOK)
export interface SigapPermintaanMaterial {
  id: string;
  sok_id: string;
  jenis_material: 'MATERIAL_JADI' | 'RAW_MATERIAL';
  nama_item: string;
  spesifikasi: string;
  qty: number;
  satuan: string;
  harga_satuan_rp: number;
  subtotal_rp: number; // qty * harga_satuan_rp
  sumber_pengadaan: 'STOK_GUDANG_GA' | 'BELI_BARU' | 'VENDOR';
}

// 2. Asesmen & RAB (1:1 terhadap SOK)
export interface SigapAsesmenRab {
  id: string;
  sok_id: string;
  assessed_by: string;
  assessed_at: string;
  validasi_scope_sesuai: boolean;
  catatan_validasi_scope: string;
  klasifikasi: SigapKlasifikasi; // Ringan | Project | Darurat
  checklist_risiko: string[];
  is_pekerjaan_berisiko: boolean; // Jika true -> wajib izin kerja SHE sebelum dimulai
  nomor_izin_kerja_she: string | null;
  status_izin_she: 'TIDAK_DIPERLUKAN' | 'MENUNGGU_SHE' | 'TERBIT' | 'DITOLAK_SHE';
  checklist_kompetensi: string[];
  estimasi_durasi_hari: number;
  estimasi_jumlah_pekerja: number;
  total_jam_orang_standar: number; // Σ total_jam_orang_standar dari WBS
  is_jalur_cepat: boolean; // True jika total_jam_orang_standar <= fast_track_max_man_hours & memenuhi syarat
  biaya_tenaga_kerja_rp: number;
  biaya_material_jadi_rp: number;
  biaya_raw_material_rp: number;
  biaya_alat_atau_lainnya_rp: number;
  total_rab_rp: number; // Otomatis Σ biaya
  level_persetujuan_anggaran: 'TIER_1_GA_OPERATIONAL' | 'TIER_2_MANAJER_IRGA' | 'TIER_3_TOP_MANAGEMENT';
  status_persetujuan_anggaran: 'BELUM_DIAJUKAN' | 'MENUNGGU_APPROVAL' | 'DISETUJUI' | 'DITOLAK';
  approved_budget_by: string | null;
  approved_budget_at: string | null;
}

// 4. Alokasi Sumber Daya (Disiapkan untuk kompatibilitas Fase 2 WLA-FTE & Fase 3 Mandor)
export interface SigapAlokasiSumberDaya {
  id: string;
  sok_id: string;
  manpower_code: string;
  manpower_name: string;
  supplier_code: string;
  origin_site_code: string;
  peran_penugasan: 'MANDOR_PENANGGUNG_JAWAB' | 'PEKERJA_PELAKSANA';
  jam_orang_dialokasikan: number;
  fte_load_sok: number; // Akan dihitung penuh di Fase 2
  sisa_kapasitas_fte_saat_alokasi: number; // Akan dihitung penuh di Fase 2
  assigned_by: string;
  assigned_at: string;
}

// 6. Log Progres (Disiapkan untuk kompatibilitas Fase 3 eksekusi lapangan)
export interface SigapLogProgres {
  id: string;
  sok_id: string;
  wbs_task_id: string | null;
  tanggal: string;
  pelapor_nama: string;
  pelapor_peran: SigapActorRole;
  progres_sebelum_pct: number;
  progres_sesudah_pct: number;
  catatan_harian: string;
  foto_sebelum_url: string | null;
  foto_sesudah_url: string | null;
  qr_presensi_token: string | null;
  created_at: string;
  /** Time Lock fields: waktu otomatis saat Mandor/Leader Lapangan membuat laporan & langsung berhenti saat submit */
  waktu_mulai_wib?: string;
  waktu_selesai_wib?: string;
  durasi_aktual_detik?: number;
  durasi_aktual_label?: string;
  proporsi_waktu_aktual_pct?: number;
  time_lock_status?: 'LOCKED_START' | 'FROZEN_COMPLETE';
}

// 7. Log Persetujuan (Wajib mencatat setiap perubahan status: tahap, pelaku, keputusan, alasan, waktu)
export interface SigapLogPersetujuan {
  id: string;
  sok_id: string;
  nomor_sok: string;
  tahap: string; // mis. "M1 Penerbitan SOK", "M1 Persetujuan Atasan Pemohon", "M2 Triase & Asesmen", "M3 Keputusan Manajer IRGA", "M3 Pengalihan HC/Vendor"
  status_sebelum: SigapSokStatus | null;
  status_sesudah: SigapSokStatus;
  pelaku_nama: string;
  pelaku_peran: SigapActorRole;
  keputusan: string; // mis. "Diajukan", "Disetujui Atasan", "Dikembalikan ke Draft", "Selesai Asesmen (Jalur Cepat)", "Diterima", "Ditolak & Dialihkan ke HC/Vendor"
  alasan: string;
  alternatif_solusi?: string | null;
  waktu: string; // YYYY-MM-DD HH:mm WIB
}

// 8. Verifikasi & Penutupan SOK (Kompatibel untuk penyelesaian & rating Pemohon)
export interface SigapVerifikasiPenutupan {
  id: string;
  sok_id: string;
  verified_by_pemohon: string | null;
  verified_at: string | null;
  hasil_sesuai_harapan: boolean | null;
  rating_pemohon: number | null; // 1..5
  ulasan_pemohon: string | null;
  closed_by_ga: string | null;
  closed_at: string | null;
  catatan_penutupan_ga: string | null;
}

// Informasi Tindak Lanjut HC / Vendor ketika SOK Ditolak IRGA -> "Dialihkan ke HC/Vendor"
export interface SigapHcVendorHandover {
  diajukan_oleh_pemohon_ke_hc: boolean;
  waktu_pengajuan_ke_hc: string | null;
  catatan_permintaan_pemohon: string;
  diproses_oleh_hc_nama: string | null;
  waktu_respon_hc: string | null;
  skema_pemenuhan_hc: 'BELUM_DIPROSES' | 'OUTSOURCING_SBU_EXISTING' | 'VENDOR_BORONGAN_EKSTERNAL' | 'REKRUTMEN_HL_BARU';
  mitra_vendor_ditunjuk: string | null; // mis. SPD, GMN, TKB, atau Vendor Spesialis Eksternal
  nomor_spk_atau_tiket_hc: string | null;
  estimasi_biaya_vendor_rp: number | null;
  status_pantauan_hc: 'MENUNGGU_PENGAJUAN_PEMOHON' | 'SEDANG_DIPROSES_HC' | 'VENDOR_DITUNJUK_BERJALAN' | 'SELESAI_VENDOR';
  catatan_hc: string;
}

// 1. Entitas Utama SOK (Surat Order Kerja)
export interface SigapSok {
  id: string;
  nomor_sok: string; // Format: SOK/IRGA/TAHUN/BULAN/URUT (contoh: SOK/IRGA/2026/10/0001)
  tanggal_terbit: string; // YYYY-MM-DD
  // Identitas Pemohon & Divisi (menggunakan referensi MY IPG / I-CREW)
  divisi_kode: string;
  divisi_nama: string;
  pemohon_nik: string;
  pemohon_nama: string;
  pemohon_telepon: string;
  atasan_pemohon_nama: string;
  // M1: Masalah & Hasil yang Diharapkan (Bukan meminta orang!)
  judul_pekerjaan: string;
  uraian_masalah: string;
  hasil_diharapkan: string;
  site_code: string; // Mengacu ke icrew_site
  site_name: string;
  lokasi_aset_spesifik: string;
  kategori: JobCategory;
  urgensi: SigapUrgensi; // RUTIN | MENDESAK | DARURAT
  is_darurat_jalan_dulu: boolean; // Aturan Bisnis: Darurat boleh jalan dulu, SOK susulan
  target_selesai: string; // YYYY-MM-DD
  foto_kondisi_awal_urls: string[];
  // Status & Persetujuan Atasan Pemohon
  status: SigapSokStatus;
  atasan_approved_at: string | null;
  atasan_catatan: string | null;
  // M3: Keputusan Manajer IRGA (Terima / Tolak Terstruktur)
  keputusan_irga_oleh: string | null;
  keputusan_irga_waktu: string | null;
  alasan_penolakan_kategori: SigapAlasanPenolakanKategori | null; // kapasitas | scope | anggaran | risiko
  alasan_penolakan_detail: string | null;
  alternatif_solusi_wajib: string | null; // Wajib diisi setiap penolakan
  // Tindak lanjut HC/Vendor bila ditolak
  hc_vendor_handover: SigapHcVendorHandover | null;
  // Relasi 1:1 dan 1:N
  asesmen_rab: SigapAsesmenRab | null;
  tugas_wbs: SigapTugasWbs[];
  permintaan_material: SigapPermintaanMaterial[];
  alokasi_sumber_daya: SigapAlokasiSumberDaya[];
  log_progres: SigapLogProgres[];
  log_persetujuan: SigapLogPersetujuan[];
  verifikasi_penutupan: SigapVerifikasiPenutupan | null;
  created_at: string;
  updated_at: string;
  /** Time Lock fields saat pembuatan SOK oleh Pemesan */
  waktu_mulai_pembuatan_wib?: string;
  waktu_selesai_pembuatan_wib?: string;
  durasi_pembuatan_label?: string;
  proporsi_waktu_pembuatan_pct?: number;
}
