import {
  SigapKatalogPekerjaan,
  SigapKebijakanConfig,
  SigapSok,
  SigapTugasWbs,
  SigapPermintaanMaterial,
  SigapAsesmenRab,
  SigapActorRole,
} from './sigapTypes';
import { ICrewRole } from './types';

// =============================================================================
// GENERATOR NOMOR SOK OTOMATIS (Format: SOK/IRGA/TAHUN/BULAN/URUT)
// =============================================================================
export function generateNomorSok(
  existingSoks: SigapSok[],
  dateStr: string = '2026-10-26'
): string {
  const parts = dateStr.split('-');
  const year = parts[0] || '2026';
  const month = parts[1] || '10';
  const prefix = `SOK/IRGA/${year}/${month}/`;

  let maxSeq = 0;
  for (const sok of existingSoks) {
    if (sok.nomor_sok.startsWith(prefix)) {
      const tail = sok.nomor_sok.slice(prefix.length);
      const parsed = parseInt(tail, 10);
      if (!Number.isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(4, '0');
  return `${prefix}${nextSeq}`;
}

// Pemetaan default peran I-CREW ke peran aktor SIGAP
export function mapICrewRoleToDefaultSigapRole(icrewRole: ICrewRole): SigapActorRole {
  switch (icrewRole) {
    case 'ICREW_REQUESTER':
      return 'PEMOHON';
    case 'ICREW_ADMIN':
      return 'MANAJER_IRGA';
    case 'ICREW_STAFF':
      return 'STAFF_GA_OPERATIONAL';
    case 'ICREW_WORKER':
      return 'PEKERJA';
    case 'ICREW_VIEWER':
    default:
      return 'TOP_MANAGEMENT';
  }
}

// Daftar peran SIGAP yang dapat diakses berdasarkan role I-CREW & level jabatan (Satu Otak Sub-Divisi)
export function getAvailableSigapRolesForICrewRole(
  icrewRole: ICrewRole,
  levelLabel?: string
): SigapActorRole[] {
  const lv = (levelLabel || '').toUpperCase();
  const isTopMgmt =
    lv.includes('LEVEL 4') ||
    lv.includes('LEVEL 5') ||
    lv.includes('DIREKTUR') ||
    lv.includes('GENERAL MANAJER');
  const isIrgaManagerial =
    lv.includes('LEVEL 2') ||
    lv.includes('LEVEL 3') ||
    lv.includes('MANAJER') ||
    lv.includes('ASISTEN MANAJER');

  switch (icrewRole) {
    case 'ICREW_ADMIN':
      if (isTopMgmt) {
        return ['TOP_MANAGEMENT'];
      }
      if (isIrgaManagerial) {
        return [
          'MANAJER_IRGA',
          'HC',
          'SHE',
          'STAFF_GA_OPERATIONAL',
          'MANDOR_LEADER_LAPANGAN',
        ];
      }
      // Admin GA Operational (Koordinator GA: Budi Santoso / Dedi Pratama)
      return [
        'MANAJER_IRGA',
        'STAFF_GA_OPERATIONAL',
        'MANDOR_LEADER_LAPANGAN',
        'SHE',
      ];
    case 'ICREW_STAFF':
      // Staff GA Operational (Siti Aminah / Eko Prasetyo): Triase & Asesmen (Staff GA) + Mandor Lapangan
      return [
        'STAFF_GA_OPERATIONAL',
        'MANDOR_LEADER_LAPANGAN',
      ];
    case 'ICREW_REQUESTER':
      // Divisi Lain / Sub-Divisi Non-GA (Hanya Pemohon & Atasan Pemohon sesuai level)
      if (isIrgaManagerial || lv.includes('SUPERVISOR')) {
        return ['ATASAN_PEMOHON', 'PEMOHON'];
      }
      return ['PEMOHON'];
    case 'ICREW_VIEWER':
      if (isTopMgmt) {
        return ['TOP_MANAGEMENT'];
      }
      return ['TOP_MANAGEMENT', 'HC', 'SHE'];
    case 'ICREW_WORKER':
    default:
      return ['PEKERJA'];
  }
}

// =============================================================================
// M0: AMBANG KEBIJAKAN DEFAULT (Dapat Diatur di Pengaturan M0)
// =============================================================================
export const INITIAL_SIGAP_KEBIJAKAN_CONFIG: SigapKebijakanConfig = {
  fast_track_max_man_hours: 4, // Pekerjaan sangat kecil <= 4 jam-orang lewat jalur cepat
  fast_track_max_rab_rp: 1500000, // Maks RAB jalur cepat Rp 1.500.000
  budget_tier1_max_rp: 5000000, // <= Rp 5 Juta: Tier 1 (Staff / Koordinator GA Operational)
  budget_tier2_max_rp: 25000000, // <= Rp 25 Juta: Tier 2 (Manajer IRGA); > Rp 25 Juta: Tier 3 (Top Management)
  allow_emergency_without_sok_first: true, // Aturan Bisnis: Darurat boleh jalan dulu, SOK susulan
  require_she_permit_before_high_risk_start: true, // Aturan Bisnis: Pekerjaan berisiko wajib izin SHE
  updated_at: '2026-10-26 08:00 WIB',
  updated_by: 'SYSTEM_SEEDER',
};

// =============================================================================
// M0: KATALOG PEKERJAAN & WAKTU STANDAR (Terhubung ke Jobdesk & Skill I-CREW)
// =============================================================================
export const INITIAL_SIGAP_KATALOG_PEKERJAAN: SigapKatalogPekerjaan[] = [
  {
    id: 'kat-sok-01',
    kode_katalog: 'KAT-MT-01',
    nama_pekerjaan: 'Perbaikan Titik Lampu, Saklar & Jalur Panel Penerangan',
    kategori: 'MAINTENANCE',
    linked_jobdesk_code: 'MT-01',
    satuan_output: 'Titik',
    waktu_standar_jam_orang: 1.5,
    tarif_jam_orang_standar: 40000,
    kompetensi_wajib: ['Instalasi Listrik', 'Kelistrikan Penerangan'],
    risiko_k3_default: ['Bahaya Sengatan Listrik (LOTO Panel)', 'Bekerja di Ketinggian > 2m (Tangga/Scaffolding)'],
    wajib_izin_she: true,
    material_standar: [
      {
        nama_material: 'Lampu LED Tube / Panel 24W Industrial',
        jenis: 'MATERIAL_JADI',
        satuan: 'Unit',
        qty_standar: 2,
        harga_satuan_estimasi: 145000,
      },
      {
        nama_material: 'Kabel NYM 3x2.5mm & Isolasi Listrik',
        jenis: 'RAW_MATERIAL',
        satuan: 'Meter',
        qty_standar: 10,
        harga_satuan_estimasi: 18500,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-02',
    kode_katalog: 'KAT-MT-02',
    nama_pekerjaan: 'Servis Mendalam, Cuci Evaporator & Isi Freon AC Ruangan',
    kategori: 'MAINTENANCE',
    linked_jobdesk_code: 'MT-02',
    satuan_output: 'Unit AC',
    waktu_standar_jam_orang: 2.0,
    tarif_jam_orang_standar: 40000,
    kompetensi_wajib: ['HVAC', 'Servis AC Split & Cassette'],
    risiko_k3_default: ['Tekanan Gas Refrigeran', 'Lantai Licin Saat Pencucian Indoor'],
    wajib_izin_she: false,
    material_standar: [
      {
        nama_material: 'Refrigeran Freon R32 / R410A Refill',
        jenis: 'RAW_MATERIAL',
        satuan: 'Tabung Kecil',
        qty_standar: 1,
        harga_satuan_estimasi: 225000,
      },
      {
        nama_material: 'Cairan Chemical Pembersih Coil Evaporator',
        jenis: 'RAW_MATERIAL',
        satuan: 'Botol',
        qty_standar: 1,
        harga_satuan_estimasi: 65000,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-03',
    kode_katalog: 'KAT-MT-03',
    nama_pekerjaan: 'Perbaikan Kebocoran Pipa Air Bersih & Katup Pompa Sanitasi',
    kategori: 'MAINTENANCE',
    linked_jobdesk_code: 'MT-03',
    satuan_output: 'Titik Pipa',
    waktu_standar_jam_orang: 2.5,
    tarif_jam_orang_standar: 38000,
    kompetensi_wajib: ['Plumbing', 'Pompa Air & Pipa'],
    risiko_k3_default: ['Ruang Sempit / Lembab', 'Genangan Air Dekat Jalur Kabel'],
    wajib_izin_she: false,
    material_standar: [
      {
        nama_material: 'Ball Valve Kuningan 1 Inch & Fitting Sok Drat',
        jenis: 'MATERIAL_JADI',
        satuan: 'Set',
        qty_standar: 1,
        harga_satuan_estimasi: 185000,
      },
      {
        nama_material: 'Pipa PVC AW 1 Inch, Lem Pipa & Seal Tape',
        jenis: 'RAW_MATERIAL',
        satuan: 'Batang',
        qty_standar: 2,
        harga_satuan_estimasi: 75000,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-04',
    kode_katalog: 'KAT-MT-05',
    nama_pekerjaan: 'Pengelasan Perbaikan Pagar Besi, Kanopi & Rangka Penyangga',
    kategori: 'MAINTENANCE',
    linked_jobdesk_code: 'MT-05',
    satuan_output: 'Titik Las / M2',
    waktu_standar_jam_orang: 4.0,
    tarif_jam_orang_standar: 42000,
    kompetensi_wajib: ['Las Listrik', 'Perbaikan Pagar & Kanopi'],
    risiko_k3_default: ['Pekerjaan Panas / Percikan Api Las (Hot Work Permit)', 'Asap Las & Sinar UV'],
    wajib_izin_she: true,
    material_standar: [
      {
        nama_material: 'Besi Hollow Galvanis 40x40mm',
        jenis: 'RAW_MATERIAL',
        satuan: 'Batang',
        qty_standar: 3,
        harga_satuan_estimasi: 165000,
      },
      {
        nama_material: 'Kawat Las RD-260, Batu Gerinda & Cat Zinc Chromate',
        jenis: 'RAW_MATERIAL',
        satuan: 'Paket',
        qty_standar: 1,
        harga_satuan_estimasi: 210000,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-05',
    kode_katalog: 'KAT-PR-01',
    nama_pekerjaan: 'Perbaikan & Pemasangan Ulang Paving Block Ambles Area Logistik',
    kategori: 'PROJECT',
    linked_jobdesk_code: 'PR-01',
    satuan_output: 'M2',
    waktu_standar_jam_orang: 1.5,
    tarif_jam_orang_standar: 36000,
    kompetensi_wajib: ['Mandor Sipil', 'Pasang Paving', 'Urugan Pasir'],
    risiko_k3_default: ['Lalu Lintas Forklift / Truk Logistik', 'Debu Material & Ergonomi Angkat Beban'],
    wajib_izin_she: true,
    material_standar: [
      {
        nama_material: 'Paving Block K-300 Tebal 8cm',
        jenis: 'MATERIAL_JADI',
        satuan: 'M2',
        qty_standar: 1,
        harga_satuan_estimasi: 135000,
      },
      {
        nama_material: 'Pasir Urug & Abu Batu Pemadatan',
        jenis: 'RAW_MATERIAL',
        satuan: 'M3',
        qty_standar: 0.15,
        harga_satuan_estimasi: 280000,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-06',
    kode_katalog: 'KAT-PR-04',
    nama_pekerjaan: 'Perbaikan Dinding Retak, Plester Acian & Pengecatan Ulang Ruangan',
    kategori: 'PROJECT',
    linked_jobdesk_code: 'PR-04',
    satuan_output: 'M2',
    waktu_standar_jam_orang: 1.2,
    tarif_jam_orang_standar: 36000,
    kompetensi_wajib: ['Konstruksi Bata', 'Plester Acian', 'Pengecatan Gedung'],
    risiko_k3_default: ['Debu Pengamplasan & Uap Cat', 'Penggunaan Scaffolding > 2m'],
    wajib_izin_she: false,
    material_standar: [
      {
        nama_material: 'Cat Tembok Interior/Eksterior Weatherproof 5 Kg',
        jenis: 'MATERIAL_JADI',
        satuan: 'Galon',
        qty_standar: 1,
        harga_satuan_estimasi: 260000,
      },
      {
        nama_material: 'Semen Instan Mortar Acian & Plamir Dinding',
        jenis: 'RAW_MATERIAL',
        satuan: 'Sak 40Kg',
        qty_standar: 1,
        harga_satuan_estimasi: 115000,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-07',
    kode_katalog: 'KAT-MT-07',
    nama_pekerjaan: 'Perbaikan Handle Pintu, Door Closer & Kunci Ruang Kerja (Jalur Cepat)',
    kategori: 'MAINTENANCE',
    linked_jobdesk_code: 'MT-07',
    satuan_output: 'Unit Pintu',
    waktu_standar_jam_orang: 1.0,
    tarif_jam_orang_standar: 38000,
    kompetensi_wajib: ['Carpentry', 'Perbaikan Pintu & Furniture'],
    risiko_k3_default: ['Cedera Tangan Ringan Saat Penggunaan Perkakas'],
    wajib_izin_she: false,
    material_standar: [
      {
        nama_material: 'Silinder Kunci & Handle Pintu Heavy Duty',
        jenis: 'MATERIAL_JADI',
        satuan: 'Set',
        qty_standar: 1,
        harga_satuan_estimasi: 195000,
      },
    ],
    aktif: true,
  },
  {
    id: 'kat-sok-08',
    kode_katalog: 'KAT-CS-06',
    nama_pekerjaan: 'Normalisasi Saluran Drainase Tersumbat & Pembersihan Sedimen',
    kategori: 'CLEANING',
    linked_jobdesk_code: 'CS-06',
    satuan_output: 'Meter Lari',
    waktu_standar_jam_orang: 0.8,
    tarif_jam_orang_standar: 35000,
    kompetensi_wajib: ['Cleaning Toilet Pabrik', 'Drainase', 'Kebersihan Selokan'],
    risiko_k3_default: ['Paparan Bakteri/Air Kotor (Wajib Sepatu Boot & Sarung Tangan Karet)'],
    wajib_izin_she: false,
    material_standar: [
      {
        nama_material: 'Karung Goni Penampung Lumpur Sedimen',
        jenis: 'RAW_MATERIAL',
        satuan: 'Lembar',
        qty_standar: 10,
        harga_satuan_estimasi: 6000,
      },
    ],
    aktif: true,
  },
];

// =============================================================================
// FUNGSI KALKULASI OTOMATIS WBS, MATERIAL & RAB (M2 -> M3)
// =============================================================================
export function recalculateAsesmenAndRab(params: {
  sokId: string;
  existingAsesmen: Partial<SigapAsesmenRab>;
  wbsList: SigapTugasWbs[];
  materialList: SigapPermintaanMaterial[];
  kebijakan: SigapKebijakanConfig;
  actorName: string;
  nowLabel: string;
}): {
  updatedWbs: SigapTugasWbs[];
  updatedMaterials: SigapPermintaanMaterial[];
  asesmenRab: SigapAsesmenRab;
} {
  const { sokId, existingAsesmen, wbsList, materialList, kebijakan, actorName, nowLabel } = params;

  const totalManHours = wbsList.reduce(
    (sum, item) => sum + item.volume * item.jam_orang_standar_per_unit,
    0
  );

  const updatedWbs: SigapTugasWbs[] = wbsList.map((item, idx) => {
    const totalJam = Math.round(item.volume * item.jam_orang_standar_per_unit * 100) / 100;
    const subTenaga = Math.round(totalJam * item.tarif_per_jam_orang);
    const bobot =
      totalManHours > 0 ? Math.round((totalJam / totalManHours) * 1000) / 10 : 0;
    return {
      ...item,
      urutan: idx + 1,
      total_jam_orang_standar: totalJam,
      subtotal_biaya_tenaga: subTenaga,
      bobot_pct: bobot,
    };
  });

  const updatedMaterials: SigapPermintaanMaterial[] = materialList.map((m) => ({
    ...m,
    subtotal_rp: Math.round(m.qty * m.harga_satuan_rp),
  }));

  const biayaTenaga = updatedWbs.reduce((s, w) => s + w.subtotal_biaya_tenaga, 0);
  const biayaMaterialJadi = updatedMaterials
    .filter((m) => m.jenis_material === 'MATERIAL_JADI')
    .reduce((s, m) => s + m.subtotal_rp, 0);
  const biayaRawMaterial = updatedMaterials
    .filter((m) => m.jenis_material === 'RAW_MATERIAL')
    .reduce((s, m) => s + m.subtotal_rp, 0);
  const biayaAlat = Number(existingAsesmen.biaya_alat_atau_lainnya_rp || 0);

  const totalRab = biayaTenaga + biayaMaterialJadi + biayaRawMaterial + biayaAlat;
  const isBerisiko = Boolean(existingAsesmen.is_pekerjaan_berisiko);

  // Jalur Cepat: jam-orang standar > 0 dan <= batas kebijakan, biaya <= batas RAB jalur cepat, dan bukan pekerjaan berisiko tinggi
  const isJalurCepat =
    totalManHours > 0 &&
    totalManHours <= kebijakan.fast_track_max_man_hours &&
    totalRab <= kebijakan.fast_track_max_rab_rp &&
    !isBerisiko;

  let levelAnggaran: SigapAsesmenRab['level_persetujuan_anggaran'] =
    'TIER_1_GA_OPERATIONAL';
  if (totalRab > kebijakan.budget_tier2_max_rp) {
    levelAnggaran = 'TIER_3_TOP_MANAGEMENT';
  } else if (totalRab > kebijakan.budget_tier1_max_rp) {
    levelAnggaran = 'TIER_2_MANAJER_IRGA';
  }

  const asesmenRab: SigapAsesmenRab = {
    id: existingAsesmen.id || `asr-${sokId}`,
    sok_id: sokId,
    assessed_by: existingAsesmen.assessed_by || actorName,
    assessed_at: existingAsesmen.assessed_at || nowLabel,
    validasi_scope_sesuai: existingAsesmen.validasi_scope_sesuai ?? true,
    catatan_validasi_scope:
      existingAsesmen.catatan_validasi_scope ||
      'Scope pekerjaan valid dan termasuk cakupan pemeliharaan/fasilitas IRGA.',
    klasifikasi: existingAsesmen.klasifikasi || 'Ringan',
    checklist_risiko: existingAsesmen.checklist_risiko || [],
    is_pekerjaan_berisiko: isBerisiko,
    nomor_izin_kerja_she: existingAsesmen.nomor_izin_kerja_she || null,
    status_izin_she: isBerisiko
      ? existingAsesmen.status_izin_she && existingAsesmen.status_izin_she !== 'TIDAK_DIPERLUKAN'
        ? existingAsesmen.status_izin_she
        : 'MENUNGGU_SHE'
      : 'TIDAK_DIPERLUKAN',
    checklist_kompetensi: existingAsesmen.checklist_kompetensi || [],
    estimasi_durasi_hari: Math.max(1, Number(existingAsesmen.estimasi_durasi_hari || 1)),
    estimasi_jumlah_pekerja: Math.max(
      1,
      Number(existingAsesmen.estimasi_jumlah_pekerja || 1)
    ),
    total_jam_orang_standar: Math.round(totalManHours * 100) / 100,
    is_jalur_cepat: isJalurCepat,
    biaya_tenaga_kerja_rp: biayaTenaga,
    biaya_material_jadi_rp: biayaMaterialJadi,
    biaya_raw_material_rp: biayaRawMaterial,
    biaya_alat_atau_lainnya_rp: biayaAlat,
    total_rab_rp: totalRab,
    level_persetujuan_anggaran: levelAnggaran,
    status_persetujuan_anggaran:
      existingAsesmen.status_persetujuan_anggaran || 'MENUNGGU_APPROVAL',
    approved_budget_by: existingAsesmen.approved_budget_by || null,
    approved_budget_at: existingAsesmen.approved_budget_at || null,
  };

  return {
    updatedWbs,
    updatedMaterials,
    asesmenRab,
  };
}

// =============================================================================
// SEED DATA SOK AWAL (Representasi Lengkap Fase 1: M1, M2, M3 & Alur HC/Vendor)
// =============================================================================
export const INITIAL_SIGAP_SOK_SEED: SigapSok[] = [
  // 1. SOK berstatus "Diajukan" (Menunggu Persetujuan Atasan Pemohon di M1)
  {
    id: 'sok-seed-001',
    nomor_sok: 'SOK/IRGA/2026/10/0001',
    tanggal_terbit: '2026-10-26',
    divisi_kode: 'DIV-LOG',
    divisi_nama: 'Divisi Warehouse & Logistik',
    pemohon_nik: 'IPG-26-0801',
    pemohon_nama: 'Rendy Pratama (Spv. Gudang)',
    pemohon_telepon: '0812-9001-1101',
    atasan_pemohon_nama: 'Ir. Hendro Wibowo (Manajer Logistik)',
    judul_pekerjaan: 'Perbaikan Jalur Paving Ambles di Loading Dock Timur',
    uraian_masalah:
      'Permukaan paving block seluas ±12 m2 di depan jalur manuver forklift Loading Dock Timur mengalami ambles sedalam 8 cm sehingga membahayakan kestabilan palet muatan.',
    hasil_diharapkan:
      'Permukaan jalur manuver Loading Dock kembali rata, padat, terkunci rapat dengan pasir urug & paving K-300, serta aman dilalui forklift beban 3 ton.',
    site_code: 'PRJ-PAV',
    site_name: 'Proyek Paving',
    lokasi_aset_spesifik: 'Loading Dock Timur Zona B2 — Yard Logistik',
    kategori: 'PROJECT',
    urgensi: 'MENDESAK',
    is_darurat_jalan_dulu: false,
    target_selesai: '2026-10-30',
    foto_kondisi_awal_urls: ['https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80'],
    status: 'Diajukan',
    atasan_approved_at: null,
    atasan_catatan: null,
    keputusan_irga_oleh: null,
    keputusan_irga_waktu: null,
    alasan_penolakan_kategori: null,
    alasan_penolakan_detail: null,
    alternatif_solusi_wajib: null,
    hc_vendor_handover: null,
    asesmen_rab: null,
    tugas_wbs: [],
    permintaan_material: [],
    alokasi_sumber_daya: [],
    log_progres: [],
    log_persetujuan: [
      {
        id: 'log-sok-001-1',
        sok_id: 'sok-seed-001',
        nomor_sok: 'SOK/IRGA/2026/10/0001',
        tahap: 'M1 Penerbitan SOK',
        status_sebelum: 'Draft',
        status_sesudah: 'Diajukan',
        pelaku_nama: 'Rendy Pratama (Spv. Gudang)',
        pelaku_peran: 'PEMOHON',
        keputusan: 'Terbitkan & Ajukan ke Atasan Pemohon',
        alasan: 'Permintaan perbaikan fisik jalur forklift (fokus masalah & hasil, bukan meminta jumlah orang).',
        waktu: '2026-10-26 08:15 WIB',
      },
    ],
    verifikasi_penutupan: null,
    created_at: '2026-10-26 08:15 WIB',
    updated_at: '2026-10-26 08:15 WIB',
  },

  // 2. SOK berstatus "Triase" (Sudah disetujui Atasan Pemohon, menunggu Triase & Asesmen Staff GA Operational di M2)
  {
    id: 'sok-seed-002',
    nomor_sok: 'SOK/IRGA/2026/10/0002',
    tanggal_terbit: '2026-10-25',
    divisi_kode: 'DIV-QC',
    divisi_nama: 'Divisi Quality Control & Lab',
    pemohon_nik: 'IPG-26-0804',
    pemohon_nama: 'Lia Kurniawati (Koordinator QC)',
    pemohon_telepon: '0812-9001-1104',
    atasan_pemohon_nama: 'Drs. Bambang Sutejo (Manajer QA/QC)',
    judul_pekerjaan: 'Perbaikan Handle & Door Closer Pintu Ruang Instrumen Lab QC',
    uraian_masalah:
      'Door closer pintu ruang instrumen presisi Lab QC bocor oli dan handle longgar sehingga pintu tidak menutup rapat dan suhu ber-AC bocor keluar.',
    hasil_diharapkan:
      'Pintu ruang Lab QC dapat menutup otomatis secara rapat dan terkunci normal untuk menjaga kestabilan suhu kalibrasi ruangan.',
    site_code: 'PLN-2',
    site_name: 'Plant 2',
    lokasi_aset_spesifik: 'Ruang Lab QC Lantai 1 Plant 2',
    kategori: 'MAINTENANCE',
    urgensi: 'RUTIN',
    is_darurat_jalan_dulu: false,
    target_selesai: '2026-10-28',
    foto_kondisi_awal_urls: ['https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80'],
    status: 'Triase',
    atasan_approved_at: '2026-10-25 14:20 WIB',
    atasan_catatan: 'Disetujui. Mohon GA segera tindak lanjuti agar suhu ruang kalibrasi terjaga.',
    keputusan_irga_oleh: null,
    keputusan_irga_waktu: null,
    alasan_penolakan_kategori: null,
    alasan_penolakan_detail: null,
    alternatif_solusi_wajib: null,
    hc_vendor_handover: null,
    asesmen_rab: null,
    tugas_wbs: [],
    permintaan_material: [],
    alokasi_sumber_daya: [],
    log_progres: [],
    log_persetujuan: [
      {
        id: 'log-sok-002-1',
        sok_id: 'sok-seed-002',
        nomor_sok: 'SOK/IRGA/2026/10/0002',
        tahap: 'M1 Penerbitan SOK',
        status_sebelum: 'Draft',
        status_sesudah: 'Diajukan',
        pelaku_nama: 'Lia Kurniawati (Koordinator QC)',
        pelaku_peran: 'PEMOHON',
        keputusan: 'Diajukan ke Atasan Pemohon',
        alasan: 'Pintu ruang instrumen Lab QC tidak rapat.',
        waktu: '2026-10-25 11:10 WIB',
      },
      {
        id: 'log-sok-002-2',
        sok_id: 'sok-seed-002',
        nomor_sok: 'SOK/IRGA/2026/10/0002',
        tahap: 'M1 Persetujuan Atasan Pemohon',
        status_sebelum: 'Diajukan',
        status_sesudah: 'Triase',
        pelaku_nama: 'Drs. Bambang Sutejo (Manajer QA/QC)',
        pelaku_peran: 'ATASAN_PEMOHON',
        keputusan: 'Disetujui Atasan Pemohon',
        alasan: 'Disetujui. Mohon GA segera tindak lanjuti agar suhu ruang kalibrasi terjaga.',
        waktu: '2026-10-25 14:20 WIB',
      },
    ],
    verifikasi_penutupan: null,
    created_at: '2026-10-25 11:10 WIB',
    updated_at: '2026-10-25 14:20 WIB',
  },

  // 3. SOK berstatus "Menunggu Keputusan" (Sudah selesai Asesmen, WBS & RAB di M2 -> menunggu keputusan Manajer IRGA di M3)
  {
    id: 'sok-seed-003',
    nomor_sok: 'SOK/IRGA/2026/10/0003',
    tanggal_terbit: '2026-10-24',
    divisi_kode: 'DIV-PRD',
    divisi_nama: 'Divisi Produksi & Perakitan',
    pemohon_nik: 'IPG-26-0802',
    pemohon_nama: 'Darmawan Setiadi (Kabag Produksi)',
    pemohon_telepon: '0812-9001-1102',
    atasan_pemohon_nama: 'Ir. Suryo Prabowo (GM Manufaktur)',
    judul_pekerjaan: 'Pengelasan Penguatan Kanopi & Perbaikan Penerangan Jalur Koridor Plant 2',
    uraian_masalah:
      'Tiang penyangga kanopi penghubung koridor karyawan Plant 2 mengalami korosi pada sambungan las bawah dan 4 titik lampu koridor padam saat shift malam.',
    hasil_diharapkan:
      'Struktur penyangga kanopi kokoh kembali setelah dilas ulang + dicat anti-karat, serta seluruh 4 titik lampu koridor menyala terang untuk keselamatan jalan karyawan shift 2.',
    site_code: 'PLN-2',
    site_name: 'Plant 2',
    lokasi_aset_spesifik: 'Koridor Penghubung Utama Plant 2 ke Kantin GOR',
    kategori: 'MAINTENANCE',
    urgensi: 'MENDESAK',
    is_darurat_jalan_dulu: false,
    target_selesai: '2026-10-29',
    foto_kondisi_awal_urls: ['https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=600&q=80'],
    status: 'Menunggu Keputusan',
    atasan_approved_at: '2026-10-24 13:00 WIB',
    atasan_catatan: 'Disetujui, menyangkut keselamatan akses pejalan kaki karyawan produksi.',
    keputusan_irga_oleh: null,
    keputusan_irga_waktu: null,
    alasan_penolakan_kategori: null,
    alasan_penolakan_detail: null,
    alternatif_solusi_wajib: null,
    hc_vendor_handover: null,
    asesmen_rab: {
      id: 'asr-sok-seed-003',
      sok_id: 'sok-seed-003',
      assessed_by: 'Budi Santoso, S.T. (Staff GA Operational)',
      assessed_at: '2026-10-25 10:30 WIB',
      validasi_scope_sesuai: true,
      catatan_validasi_scope:
        'Termasuk lingkup pemeliharaan fasilitas koridor & elektrikal kawasan pabrik yang ditangani tim Maintenance PUT GA.',
      klasifikasi: 'Project',
      checklist_risiko: [
        'Pekerjaan Panas / Percikan Api Las (Hot Work Permit)',
        'Bekerja di Ketinggian > 2m (Tangga/Scaffolding)',
        'Bahaya Sengatan Listrik (LOTO Panel)',
      ],
      is_pekerjaan_berisiko: true,
      nomor_izin_kerja_she: null,
      status_izin_she: 'MENUNGGU_SHE',
      checklist_kompetensi: [
        'Las Listrik',
        'Perbaikan Pagar & Kanopi',
        'Instalasi Listrik',
        'Kelistrikan Penerangan',
      ],
      estimasi_durasi_hari: 2,
      estimasi_jumlah_pekerja: 2,
      total_jam_orang_standar: 14,
      is_jalur_cepat: false,
      biaya_tenaga_kerja_rp: 576000,
      biaya_material_jadi_rp: 580000,
      biaya_raw_material_rp: 890000,
      biaya_alat_atau_lainnya_rp: 150000,
      total_rab_rp: 2196000,
      level_persetujuan_anggaran: 'TIER_1_GA_OPERATIONAL',
      status_persetujuan_anggaran: 'MENUNGGU_APPROVAL',
      approved_budget_by: null,
      approved_budget_at: null,
    },
    tugas_wbs: [
      {
        id: 'wbs-003-1',
        sok_id: 'sok-seed-003',
        urutan: 1,
        kode_katalog: 'KAT-MT-05',
        nama_tugas: 'Pengelasan plat siku penguat tiang kanopi & pelapisan anti-karat',
        volume: 2,
        satuan: 'Titik Las / M2',
        jam_orang_standar_per_unit: 4.0,
        total_jam_orang_standar: 8.0,
        tarif_per_jam_orang: 42000,
        subtotal_biaya_tenaga: 336000,
        kompetensi_dibutuhkan: ['Las Listrik', 'Perbaikan Pagar & Kanopi'],
        bobot_pct: 57.1,
        progres_pct: 0,
        assigned_manpower_codes: [],
      },
      {
        id: 'wbs-003-2',
        sok_id: 'sok-seed-003',
        urutan: 2,
        kode_katalog: 'KAT-MT-01',
        nama_tugas: 'Penggantian 4 unit lampu LED Tube koridor & penarikan ulang kabel',
        volume: 4,
        satuan: 'Titik',
        jam_orang_standar_per_unit: 1.5,
        total_jam_orang_standar: 6.0,
        tarif_per_jam_orang: 40000,
        subtotal_biaya_tenaga: 240000,
        kompetensi_dibutuhkan: ['Instalasi Listrik', 'Kelistrikan Penerangan'],
        bobot_pct: 42.9,
        progres_pct: 0,
        assigned_manpower_codes: [],
      },
    ],
    permintaan_material: [
      {
        id: 'mat-003-1',
        sok_id: 'sok-seed-003',
        jenis_material: 'MATERIAL_JADI',
        nama_item: 'Lampu LED Tube Industrial 24W Weatherproof',
        spesifikasi: 'IP65 Daylight 6500K',
        qty: 4,
        satuan: 'Unit',
        harga_satuan_rp: 145000,
        subtotal_rp: 580000,
        sumber_pengadaan: 'STOK_GUDANG_GA',
      },
      {
        id: 'mat-003-2',
        sok_id: 'sok-seed-003',
        jenis_material: 'RAW_MATERIAL',
        nama_item: 'Besi Hollow Galvanis 40x40mm & Plat Strip Penguat',
        spesifikasi: 'Tebal 2.0mm Standar SNI',
        qty: 3,
        satuan: 'Batang',
        harga_satuan_rp: 165000,
        subtotal_rp: 495000,
        sumber_pengadaan: 'BELI_BARU',
      },
      {
        id: 'mat-003-3',
        sok_id: 'sok-seed-003',
        jenis_material: 'RAW_MATERIAL',
        nama_item: 'Kawat Las RD-260, Cat Zinc Chromate & Kabel NYM 3x2.5mm',
        spesifikasi: 'Consumable Las & Kabel Listrik 10m',
        qty: 1,
        satuan: 'Paket',
        harga_satuan_rp: 395000,
        subtotal_rp: 395000,
        sumber_pengadaan: 'STOK_GUDANG_GA',
      },
    ],
    alokasi_sumber_daya: [],
    log_progres: [],
    log_persetujuan: [
      {
        id: 'log-sok-003-1',
        sok_id: 'sok-seed-003',
        nomor_sok: 'SOK/IRGA/2026/10/0003',
        tahap: 'M1 Penerbitan SOK',
        status_sebelum: 'Draft',
        status_sesudah: 'Diajukan',
        pelaku_nama: 'Darmawan Setiadi (Kabag Produksi)',
        pelaku_peran: 'PEMOHON',
        keputusan: 'Diajukan ke Atasan Pemohon',
        alasan: 'Tiang kanopi koridor korosi dan 4 titik lampu koridor padam.',
        waktu: '2026-10-24 09:40 WIB',
      },
      {
        id: 'log-sok-003-2',
        sok_id: 'sok-seed-003',
        nomor_sok: 'SOK/IRGA/2026/10/0003',
        tahap: 'M1 Persetujuan Atasan Pemohon',
        status_sebelum: 'Diajukan',
        status_sesudah: 'Triase',
        pelaku_nama: 'Ir. Suryo Prabowo (GM Manufaktur)',
        pelaku_peran: 'ATASAN_PEMOHON',
        keputusan: 'Disetujui Atasan Pemohon',
        alasan: 'Disetujui, menyangkut keselamatan akses pejalan kaki karyawan produksi.',
        waktu: '2026-10-24 13:00 WIB',
      },
      {
        id: 'log-sok-003-3',
        sok_id: 'sok-seed-003',
        nomor_sok: 'SOK/IRGA/2026/10/0003',
        tahap: 'M2 Triase & Asesmen (Staff GA Operational)',
        status_sebelum: 'Triase',
        status_sesudah: 'Menunggu Keputusan',
        pelaku_nama: 'Budi Santoso, S.T. (Staff GA Operational)',
        pelaku_peran: 'STAFF_GA_OPERATIONAL',
        keputusan: 'Asesmen & RAB Selesai (14 Jam-Orang, Rp 2.196.000)',
        alasan: 'Klasifikasi Project; 2 item WBS selesai disusun; terdeteksi pekerjaan berisiko (Las & Ketinggian) sehingga wajib izin SHE sebelum mulai.',
        waktu: '2026-10-25 10:30 WIB',
      },
    ],
    verifikasi_penutupan: null,
    created_at: '2026-10-24 09:40 WIB',
    updated_at: '2026-10-25 10:30 WIB',
  },

  // 4. SOK berstatus "Diterima" (Sudah melewati M1, M2, dan disetujui Manajer IRGA di M3)
  {
    id: 'sok-seed-004',
    nomor_sok: 'SOK/IRGA/2026/10/0004',
    tanggal_terbit: '2026-10-22',
    divisi_kode: 'DIV-FIN',
    divisi_nama: 'Divisi Finance & Accounting',
    pemohon_nik: 'IPG-26-0805',
    pemohon_nama: 'Diana Puspita, S.E. (Kabag Finance)',
    pemohon_telepon: '0812-9001-1105',
    atasan_pemohon_nama: 'Drs. Haryanto, Ak. (Manajer Finance)',
    judul_pekerjaan: 'Penanganan Kebocoran Pipa Wastafel & Servis 2 Unit AC Ruang Arsip Finance',
    uraian_masalah:
      'Pipa pembuangan wastafel pantry Office Barat merembes ke lantai dan 2 unit AC split ruang penyimpanan arsip pajak kurang dingin.',
    hasil_diharapkan:
      'Tidak ada lagi rembesan air di lantai pantry Office Barat dan 2 unit AC ruang arsip kembali dingin pada suhu 22°C agar dokumen tidak lembab.',
    site_code: 'OFC-BRT',
    site_name: 'Office Barat',
    lokasi_aset_spesifik: 'Pantry & Ruang Arsip Lantai 1 Office Barat',
    kategori: 'MAINTENANCE',
    urgensi: 'RUTIN',
    is_darurat_jalan_dulu: false,
    target_selesai: '2026-10-27',
    foto_kondisi_awal_urls: [],
    status: 'Diterima',
    atasan_approved_at: '2026-10-22 11:00 WIB',
    atasan_catatan: 'Setuju, ruang arsip wajib kering dan sejuk.',
    keputusan_irga_oleh: 'R. Wahyu Santoso, S.H., M.M. (Manajer IRGA)',
    keputusan_irga_waktu: '2026-10-23 09:15 WIB',
    alasan_penolakan_kategori: null,
    alasan_penolakan_detail: null,
    alternatif_solusi_wajib: null,
    hc_vendor_handover: null,
    asesmen_rab: {
      id: 'asr-sok-seed-004',
      sok_id: 'sok-seed-004',
      assessed_by: 'Budi Santoso, S.T. (Staff GA Operational)',
      assessed_at: '2026-10-22 15:40 WIB',
      validasi_scope_sesuai: true,
      catatan_validasi_scope: 'Sesuai scope pemeliharaan utilitas gedung kantor.',
      klasifikasi: 'Ringan',
      checklist_risiko: ['Lantai Licin Saat Pencucian Indoor'],
      is_pekerjaan_berisiko: false,
      nomor_izin_kerja_she: null,
      status_izin_she: 'TIDAK_DIPERLUKAN',
      checklist_kompetensi: ['Plumbing', 'Pompa Air & Pipa', 'HVAC', 'Servis AC Split & Cassette'],
      estimasi_durasi_hari: 1,
      estimasi_jumlah_pekerja: 2,
      total_jam_orang_standar: 6.5,
      is_jalur_cepat: false,
      biaya_tenaga_kerja_rp: 255000,
      biaya_material_jadi_rp: 185000,
      biaya_raw_material_rp: 365000,
      biaya_alat_atau_lainnya_rp: 0,
      total_rab_rp: 805000,
      level_persetujuan_anggaran: 'TIER_1_GA_OPERATIONAL',
      status_persetujuan_anggaran: 'DISETUJUI',
      approved_budget_by: 'R. Wahyu Santoso, S.H., M.M. (Manajer IRGA)',
      approved_budget_at: '2026-10-23 09:15 WIB',
    },
    tugas_wbs: [
      {
        id: 'wbs-004-1',
        sok_id: 'sok-seed-004',
        urutan: 1,
        kode_katalog: 'KAT-MT-03',
        nama_tugas: 'Penggantian trap & fitting pipa wastafel pantry Office Barat',
        volume: 1,
        satuan: 'Titik Pipa',
        jam_orang_standar_per_unit: 2.5,
        total_jam_orang_standar: 2.5,
        tarif_per_jam_orang: 38000,
        subtotal_biaya_tenaga: 95000,
        kompetensi_dibutuhkan: ['Plumbing', 'Pompa Air & Pipa'],
        bobot_pct: 38.5,
        progres_pct: 0,
        assigned_manpower_codes: [],
      },
      {
        id: 'wbs-004-2',
        sok_id: 'sok-seed-004',
        urutan: 2,
        kode_katalog: 'KAT-MT-02',
        nama_tugas: 'Cuci evaporator & tambah freon 2 unit AC split ruang arsip',
        volume: 2,
        satuan: 'Unit AC',
        jam_orang_standar_per_unit: 2.0,
        total_jam_orang_standar: 4.0,
        tarif_per_jam_orang: 40000,
        subtotal_biaya_tenaga: 160000,
        kompetensi_dibutuhkan: ['HVAC', 'Servis AC Split & Cassette'],
        bobot_pct: 61.5,
        progres_pct: 0,
        assigned_manpower_codes: [],
      },
    ],
    permintaan_material: [
      {
        id: 'mat-004-1',
        sok_id: 'sok-seed-004',
        jenis_material: 'MATERIAL_JADI',
        nama_item: 'Sifon / P-Trap Wastafel Kuningan & Seal',
        spesifikasi: 'Ukuran 1-1/4 Inch',
        qty: 1,
        satuan: 'Set',
        harga_satuan_rp: 185000,
        subtotal_rp: 185000,
        sumber_pengadaan: 'STOK_GUDANG_GA',
      },
      {
        id: 'mat-004-2',
        sok_id: 'sok-seed-004',
        jenis_material: 'RAW_MATERIAL',
        nama_item: 'Freon R32, Pipa PVC 1 Inch, Lem PVC & Chemical Pembersih AC',
        spesifikasi: 'Consumable Plumbing & HVAC',
        qty: 1,
        satuan: 'Paket',
        harga_satuan_rp: 365000,
        subtotal_rp: 365000,
        sumber_pengadaan: 'STOK_GUDANG_GA',
      },
    ],
    alokasi_sumber_daya: [],
    log_progres: [],
    log_persetujuan: [
      {
        id: 'log-sok-004-1',
        sok_id: 'sok-seed-004',
        nomor_sok: 'SOK/IRGA/2026/10/0004',
        tahap: 'M1 Penerbitan SOK',
        status_sebelum: 'Draft',
        status_sesudah: 'Diajukan',
        pelaku_nama: 'Diana Puspita, S.E. (Kabag Finance)',
        pelaku_peran: 'PEMOHON',
        keputusan: 'Diajukan ke Atasan Pemohon',
        alasan: 'Rembesan pipa pantry dan AC ruang arsip kurang dingin.',
        waktu: '2026-10-22 09:00 WIB',
      },
      {
        id: 'log-sok-004-2',
        sok_id: 'sok-seed-004',
        nomor_sok: 'SOK/IRGA/2026/10/0004',
        tahap: 'M1 Persetujuan Atasan Pemohon',
        status_sebelum: 'Diajukan',
        status_sesudah: 'Triase',
        pelaku_nama: 'Drs. Haryanto, Ak. (Manajer Finance)',
        pelaku_peran: 'ATASAN_PEMOHON',
        keputusan: 'Disetujui Atasan Pemohon',
        alasan: 'Setuju, ruang arsip wajib kering dan sejuk.',
        waktu: '2026-10-22 11:00 WIB',
      },
      {
        id: 'log-sok-004-3',
        sok_id: 'sok-seed-004',
        nomor_sok: 'SOK/IRGA/2026/10/0004',
        tahap: 'M2 Triase & Asesmen (Staff GA Operational)',
        status_sebelum: 'Triase',
        status_sesudah: 'Menunggu Keputusan',
        pelaku_nama: 'Budi Santoso, S.T. (Staff GA Operational)',
        pelaku_peran: 'STAFF_GA_OPERATIONAL',
        keputusan: 'Asesmen & RAB Selesai (6,5 Jam-Orang, Rp 805.000)',
        alasan: 'Klasifikasi Ringan; material tersedia di gudang GA.',
        waktu: '2026-10-22 15:40 WIB',
      },
      {
        id: 'log-sok-004-4',
        sok_id: 'sok-seed-004',
        nomor_sok: 'SOK/IRGA/2026/10/0004',
        tahap: 'M3 Keputusan & Persetujuan (Manajer IRGA)',
        status_sebelum: 'Menunggu Keputusan',
        status_sesudah: 'Diterima',
        pelaku_nama: 'R. Wahyu Santoso, S.H., M.M. (Manajer IRGA)',
        pelaku_peran: 'MANAJER_IRGA',
        keputusan: 'Diterima & Anggaran Tier 1 Disetujui',
        alasan: 'Sisa kapasitas tim Maintenance mencukupi dan RAB Rp 805.000 sesuai standar.',
        waktu: '2026-10-23 09:15 WIB',
      },
    ],
    verifikasi_penutupan: null,
    created_at: '2026-10-22 09:00 WIB',
    updated_at: '2026-10-23 09:15 WIB',
  },

  // 5. SOK berstatus "Dialihkan ke HC/Vendor" (Contoh SOK yang Ditolak IRGA dengan alasan terstruktur + alternatif wajib, lalu diproses HC/Vendor dan tetap dipantau)
  {
    id: 'sok-seed-005',
    nomor_sok: 'SOK/IRGA/2026/10/0005',
    tanggal_terbit: '2026-10-20',
    divisi_kode: 'DIV-ENG',
    divisi_nama: 'Divisi Engineering & Fasilitas',
    pemohon_nik: 'IPG-26-0803',
    pemohon_nama: 'Ir. Pratama Putra (Spv. Fasilitas)',
    pemohon_telepon: '0812-9001-1103',
    atasan_pemohon_nama: 'Ir. Gunawan Adi (Manajer Engineering)',
    judul_pekerjaan: 'Pengecatan Total Eksterior & Perbaikan Plafon Gedung Gudang G32 (Area 450 m2)',
    uraian_masalah:
      'Cat dinding luar sisi utara Gedung G32 mengelupas seluas 350 m2 dan plafon gypsum ruang transit seluas 100 m2 mengalami kerusakan akibat rembesan lama.',
    hasil_diharapkan:
      'Seluruh dinding eksterior sisi utara G32 terlapisi cat weatherproof baru dan plafon ruang transit terpasang rapi sebelum audit pelanggan bulan depan.',
    site_code: 'PRJ-G32',
    site_name: 'Proyek Gedung G32',
    lokasi_aset_spesifik: 'Fasad Utara & Ruang Transit Gedung G32',
    kategori: 'PROJECT',
    urgensi: 'MENDESAK',
    is_darurat_jalan_dulu: false,
    target_selesai: '2026-11-05',
    foto_kondisi_awal_urls: [],
    status: 'Dialihkan ke HC/Vendor',
    atasan_approved_at: '2026-10-20 13:30 WIB',
    atasan_catatan: 'Disetujui, persiapan kunjungan audit buyer.',
    keputusan_irga_oleh: 'R. Wahyu Santoso, S.H., M.M. (Manajer IRGA)',
    keputusan_irga_waktu: '2026-10-21 16:00 WIB',
    alasan_penolakan_kategori: 'kapasitas',
    alasan_penolakan_detail:
      'Kebutuhan jam-orang mencapai 540 jam-orang (setara 3,67 FTE dalam 1 bulan), sementara tim Project PRJ-G32 (3 pekerja: Sulaiman, Muhammad, Rusdi) sedang berstatus OVERLOAD pada jadwal rutin jobdesk utama.',
    alternatif_solusi_wajib:
      'Dialihkan ke skema Outsourcing/Vendor Borongan (SBU TKB atau Vendor Sipil Eksternal) melalui HC agar jadwal rutin jobdesk G32 tidak terganggu.',
    hc_vendor_handover: {
      diajukan_oleh_pemohon_ke_hc: true,
      waktu_pengajuan_ke_hc: '2026-10-22 08:30 WIB',
      catatan_permintaan_pemohon:
        'Mohon bantuan HC memproses paket borongan/outsourcing sesuai rekomendasi alternatif Manajer IRGA karena target audit pelanggan 5 November 2026.',
      diproses_oleh_hc_nama: 'Dewi Sartika, S.Psi. (HC & Vendor Relations)',
      waktu_respon_hc: '2026-10-22 14:45 WIB',
      skema_pemenuhan_hc: 'OUTSOURCING_SBU_EXISTING',
      mitra_vendor_ditunjuk: 'TKB — TK BORONGAN (Mandor Suharto)',
      nomor_spk_atau_tiket_hc: 'HC-SPK/IRGA-TKB/2026/10-019',
      estimasi_biaya_vendor_rp: 32850000,
      status_pantauan_hc: 'VENDOR_DITUNJUK_BERJALAN',
      catatan_hc:
        'Telah diterbitkan adendum SPK Borongan melalui mitra SBU TKB (Mandor Suharto) sebanyak 5 tenaga borongan selama 12 hari kerja. Tetap dipantau di dashboard SIGAP.',
    },
    asesmen_rab: {
      id: 'asr-sok-seed-005',
      sok_id: 'sok-seed-005',
      assessed_by: 'Budi Santoso, S.T. (Staff GA Operational)',
      assessed_at: '2026-10-21 11:20 WIB',
      validasi_scope_sesuai: true,
      catatan_validasi_scope:
        'Secara teknis masuk kategori Project Sipil, namun volume 450 m2 melebihi sisa kapasitas FTE internal site PRJ-G32.',
      klasifikasi: 'Project',
      checklist_risiko: [
        'Penggunaan Scaffolding > 2m',
        'Debu Pengamplasan & Uap Cat',
      ],
      is_pekerjaan_berisiko: true,
      nomor_izin_kerja_she: 'SHE-WP/2026/10/088',
      status_izin_she: 'TERBIT',
      checklist_kompetensi: ['Pengecatan Gedung', 'Scaffolding', 'Konstruksi Bata'],
      estimasi_durasi_hari: 12,
      estimasi_jumlah_pekerja: 5,
      total_jam_orang_standar: 540,
      is_jalur_cepat: false,
      biaya_tenaga_kerja_rp: 19440000,
      biaya_material_jadi_rp: 9100000,
      biaya_raw_material_rp: 3450000,
      biaya_alat_atau_lainnya_rp: 860000,
      total_rab_rp: 32850000,
      level_persetujuan_anggaran: 'TIER_3_TOP_MANAGEMENT',
      status_persetujuan_anggaran: 'DITOLAK',
      approved_budget_by: null,
      approved_budget_at: null,
    },
    tugas_wbs: [
      {
        id: 'wbs-005-1',
        sok_id: 'sok-seed-005',
        urutan: 1,
        kode_katalog: 'KAT-PR-04',
        nama_tugas: 'Pengupasan cat lama, plamir perbaikan retak, dan pengecatan weatherproof 350 m2',
        volume: 350,
        satuan: 'M2',
        jam_orang_standar_per_unit: 1.2,
        total_jam_orang_standar: 420,
        tarif_per_jam_orang: 36000,
        subtotal_biaya_tenaga: 15120000,
        kompetensi_dibutuhkan: ['Pengecatan Gedung', 'Scaffolding'],
        bobot_pct: 77.8,
        progres_pct: 0,
        assigned_manpower_codes: [],
      },
      {
        id: 'wbs-005-2',
        sok_id: 'sok-seed-005',
        urutan: 2,
        kode_katalog: 'KAT-PR-04',
        nama_tugas: 'Perbaikan rangka hollow & penggantian penutup plafon gypsum 100 m2',
        volume: 100,
        satuan: 'M2',
        jam_orang_standar_per_unit: 1.2,
        total_jam_orang_standar: 120,
        tarif_per_jam_orang: 36000,
        subtotal_biaya_tenaga: 4320000,
        kompetensi_dibutuhkan: ['Konstruksi Bata', 'Plester Acian'],
        bobot_pct: 22.2,
        progres_pct: 0,
        assigned_manpower_codes: [],
      },
    ],
    permintaan_material: [
      {
        id: 'mat-005-1',
        sok_id: 'sok-seed-005',
        jenis_material: 'MATERIAL_JADI',
        nama_item: 'Cat Eksterior Weatherproof 5 Kg & Papan Gypsum 9mm',
        spesifikasi: '25 Galon Cat + 35 Lembar Gypsum',
        qty: 35,
        satuan: 'Paket',
        harga_satuan_rp: 260000,
        subtotal_rp: 9100000,
        sumber_pengadaan: 'VENDOR',
      },
      {
        id: 'mat-005-2',
        sok_id: 'sok-seed-005',
        jenis_material: 'RAW_MATERIAL',
        nama_item: 'Besi Hollow Plafon, Compound Gypsum, Sealer & Amplas Roll',
        spesifikasi: 'Raw Material Sipil & Finishing',
        qty: 30,
        satuan: 'Sak/Batang',
        harga_satuan_rp: 115000,
        subtotal_rp: 3450000,
        sumber_pengadaan: 'VENDOR',
      },
    ],
    alokasi_sumber_daya: [],
    log_progres: [],
    log_persetujuan: [
      {
        id: 'log-sok-005-1',
        sok_id: 'sok-seed-005',
        nomor_sok: 'SOK/IRGA/2026/10/0005',
        tahap: 'M1 Penerbitan SOK',
        status_sebelum: 'Draft',
        status_sesudah: 'Diajukan',
        pelaku_nama: 'Ir. Pratama Putra (Spv. Fasilitas)',
        pelaku_peran: 'PEMOHON',
        keputusan: 'Diajukan ke Atasan Pemohon',
        alasan: 'Pengecatan eksterior dan perbaikan plafon Gedung G32 seluas 450 m2.',
        waktu: '2026-10-20 10:00 WIB',
      },
      {
        id: 'log-sok-005-2',
        sok_id: 'sok-seed-005',
        nomor_sok: 'SOK/IRGA/2026/10/0005',
        tahap: 'M1 Persetujuan Atasan Pemohon',
        status_sebelum: 'Diajukan',
        status_sesudah: 'Triase',
        pelaku_nama: 'Ir. Gunawan Adi (Manajer Engineering)',
        pelaku_peran: 'ATASAN_PEMOHON',
        keputusan: 'Disetujui Atasan Pemohon',
        alasan: 'Disetujui, persiapan kunjungan audit buyer.',
        waktu: '2026-10-20 13:30 WIB',
      },
      {
        id: 'log-sok-005-3',
        sok_id: 'sok-seed-005',
        nomor_sok: 'SOK/IRGA/2026/10/0005',
        tahap: 'M2 Triase & Asesmen (Staff GA Operational)',
        status_sebelum: 'Triase',
        status_sesudah: 'Menunggu Keputusan',
        pelaku_nama: 'Budi Santoso, S.T. (Staff GA Operational)',
        pelaku_peran: 'STAFF_GA_OPERATIONAL',
        keputusan: 'Asesmen & RAB Selesai (540 Jam-Orang, Rp 32.850.000 — Tier 3)',
        alasan: 'Beban 540 jam-orang melebihi sisa kapasitas internal PRJ-G32.',
        waktu: '2026-10-21 11:20 WIB',
      },
      {
        id: 'log-sok-005-4',
        sok_id: 'sok-seed-005',
        nomor_sok: 'SOK/IRGA/2026/10/0005',
        tahap: 'M3 Keputusan & Persetujuan (Manajer IRGA)',
        status_sebelum: 'Menunggu Keputusan',
        status_sesudah: 'Ditolak',
        pelaku_nama: 'R. Wahyu Santoso, S.H., M.M. (Manajer IRGA)',
        pelaku_peran: 'MANAJER_IRGA',
        keputusan: 'Ditolak (Alasan: kapasitas)',
        alasan:
          'Kebutuhan 540 jam-orang melebihi sisa kapasitas tim internal PRJ-G32 yang sedang melindungi jobdesk utama.',
        alternatif_solusi:
          'Dialihkan ke skema Outsourcing/Vendor Borongan (SBU TKB atau Vendor Sipil Eksternal) melalui HC agar jadwal rutin jobdesk G32 tidak terganggu.',
        waktu: '2026-10-21 16:00 WIB',
      },
      {
        id: 'log-sok-005-5',
        sok_id: 'sok-seed-005',
        nomor_sok: 'SOK/IRGA/2026/10/0005',
        tahap: 'M3 Pengalihan & Pemrosesan HC/Vendor',
        status_sebelum: 'Ditolak',
        status_sesudah: 'Dialihkan ke HC/Vendor',
        pelaku_nama: 'Dewi Sartika, S.Psi. (HC & Vendor Relations)',
        pelaku_peran: 'HC',
        keputusan: 'Dialihkan ke HC/Vendor (Mitra: TKB — TK BORONGAN)',
        alasan:
          'Pemohon mengajukan pemenuhan ke HC; HC menunjuk mitra borongan SBU TKB (HC-SPK/IRGA-TKB/2026/10-019) dan SOK tetap dipantau di SIGAP.',
        waktu: '2026-10-22 14:45 WIB',
      },
    ],
    verifikasi_penutupan: null,
    created_at: '2026-10-20 10:00 WIB',
    updated_at: '2026-10-22 14:45 WIB',
  },
];
