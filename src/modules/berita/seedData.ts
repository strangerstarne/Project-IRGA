import { BeritaItem, PlantAchievementMetric } from './types';

export const INITIAL_PLANT_METRICS_SEED: PlantAchievementMetric[] = [
  {
    plant: 'Plant 1',
    periode: 'Kuartal IV · Oktober 2026',
    target: 125000,
    aktual: 117500,
    satuan: 'Unit Komponen',
    persenCapaian: 94,
    persenKehadiran: 98.4,
  },
  {
    plant: 'Plant 2',
    periode: 'Kuartal IV · Oktober 2026',
    target: 110000,
    aktual: 97900,
    satuan: 'Unit Komponen',
    persenCapaian: 89,
    persenKehadiran: 97.6,
  },
  {
    plant: 'Plant 5',
    periode: 'Kuartal IV · Oktober 2026',
    target: 95000,
    aktual: 86450,
    satuan: 'Unit Komponen',
    persenCapaian: 91,
    persenKehadiran: 98.1,
  },
  {
    plant: 'Plant 6',
    periode: 'Kuartal IV · Oktober 2026',
    target: 88000,
    aktual: 75680,
    satuan: 'Unit Komponen',
    persenCapaian: 86,
    persenKehadiran: 96.9,
  },
  {
    plant: 'EPI',
    periode: 'Kuartal IV · Oktober 2026',
    target: 140000,
    aktual: 134400,
    satuan: 'Unit Komponen',
    persenCapaian: 96,
    persenKehadiran: 99.1,
  },
];

export const DISCIPLINE_REMINDERS_SEED: string[] = [
  'Kepatuhan jam hadir dan presensi biometrik/QR wajib dilakukan paling lambat 10 menit sebelum giliran kerja (shift) dimulai.',
  'Penggunaan Alat Pelindung Diri (APD) standar wajib dipatuhi secara penuh di seluruh area produksi Plant 1, Plant 2, Plant 5, Plant 6, dan EPI.',
  'Pengajuan izin keluar area kerja dan cuti wajib melalui persetujuan atasan langsung di portal MyIPG sesuai ketentuan Peraturan Perusahaan (PP/PKB).',
];

export const INITIAL_BERITA_SEED: BeritaItem[] = [
  {
    id: 'berita-anniv-50',
    judul:
      '50 Tahun PT Indoprima Gemilang — Setengah Abad Berkarya untuk Industri Indonesia',
    kategori: 'Anniversary 50 Tahun',
    tanggal: '2026-10-25',
    penerbit: 'Corporate Communication & Divisi IRGA',
    ringkasan:
      'Menyambut perjalanan emas 50 tahun PT Indoprima Gemilang dalam menghadirkan inovasi manufaktur komponen otomotif berstandar global serta penguatan budaya kerja unggul.',
    isiLengkap: [
      'Memasuki usia emas ke-50 tahun, PT Indoprima Gemilang terus memperkuat fondasi operasional di seluruh lini manufaktur mulai dari Plant 1, Plant 2, Plant 5, Plant 6, hingga unit EPI. Momentum setengah abad ini mengusung semangat "Think Big, Be Bold, and Focus" sebagai wujud kolaborasi seluruh insan perusahaan.',
      'Rangkaian kegiatan menyambut Anniversary 50 Tahun meliputi program peningkatan mutu produksi terpadu (Zero Defect Initiative), penghargaan inovasi Kaizen antar-plant, bakti sosial lingkungan sekitar kawasan industri, serta apresiasi masa bakti bagi karyawan.',
      'Manajemen menyampaikan apresiasi setinggi-tingginya kepada seluruh karyawan dan staf atas dedikasi, integritas, dan kedisiplinan kerja yang konsisten menjaga kepercayaan mitra industri nasional maupun internasional.',
    ],
    disematkan: true,
    diarsipkan: false,
    gambarDataUrl: null,
    awardDetail: null,
    isDemoData: true,
  },
  {
    id: 'berita-capaian-plant-q4',
    judul:
      'Capaian Produksi Kuartal berjalan — Plant 1, Plant 2, Plant 5, Plant 6, EPI',
    kategori: 'Capaian Plant',
    tanggal: '2026-10-24',
    penerbit: 'Divisi Production Planning & IRGA Operational',
    ringkasan:
      'Evaluasi kuartal berjalan mencatatkan rata-rata realisasi produksi seluruh plant mencapai 91,2%, dipimpin oleh unit EPI (96%) dan Plant 1 (94%).',
    isiLengkap: [
      'Berdasarkan laporan konsolidasi kuartal berjalan periode Oktober 2026, seluruh fasilitas produksi PT Indoprima Gemilang menunjukkan tren pencapaian positif terhadap sasaran output kualitas dan ketepatan pengiriman.',
      'Unit EPI mencatatkan capaian tertinggi sebesar 96% (134.400 dari target 140.000 unit), diikuti oleh Plant 1 sebesar 94% (117.500 dari target 125.000 unit), Plant 5 sebesar 91% (86.450 dari target 95.000 unit), Plant 2 sebesar 89% (97.900 dari target 110.000 unit), serta Plant 6 sebesar 86% (75.680 dari target 88.000 unit).',
      'Fokus optimalisasi pada sisa kuartal diarahkan pada percepatan waktu setup mesin di Plant 6 dan Plant 2 serta pemeliharaan preventif lintas lini.',
    ],
    disematkan: true,
    diarsipkan: false,
    gambarDataUrl: null,
    awardDetail: null,
    isDemoData: true,
  },
  {
    id: 'berita-target-produksi-bulanan',
    judul: 'Target Produksi Bulanan Seluruh Plant PT Indoprima Gemilang',
    kategori: 'Target Produksi',
    tanggal: '2026-10-22',
    penerbit: 'Manufacturing Control & IRGA',
    ringkasan:
      'Penetapan sasaran volume produksi bulanan sebesar total 558.000 unit komponen lintas plant dengan target efektivitas mesin (OEE) minimal 90%.',
    isiLengkap: [
      'Menindaklanjuti peningkatan permintaan OEM dan pasar purnajual pada kuartal keempat 2026, manajemen menetapkan kuota target produksi bulanan terintegrasi sebesar 558.000 unit komponen di lima fasilitas utama.',
      'Rincian distribusi beban target bulanan mencakup: EPI sebesar 140.000 unit, Plant 1 sebesar 125.000 unit, Plant 2 sebesar 110.000 unit, Plant 5 sebesar 95.000 unit, dan Plant 6 sebesar 88.000 unit.',
      'Seluruh kepala bagian dan supervisor diharapkan memantau papan kendali harian serta berkoordinasi dengan tim GA Operational untuk kelancaran logistik antar-plant.',
    ],
    disematkan: false,
    diarsipkan: false,
    gambarDataUrl: null,
    awardDetail: null,
    isDemoData: true,
  },
  {
    id: 'berita-staf-berprestasi-okt',
    judul:
      'Staf Berprestasi Bulan Ini — Inovasi Digitalisasi Monitoring Dokumen & Efisiensi Layanan',
    kategori: 'Staf Berprestasi',
    tanggal: '2026-10-21',
    penerbit: 'Komite Penilaian Kinerja & Divisi IRGA',
    ringkasan:
      'Penghargaan Staf Berprestasi periode Oktober 2026 diberikan kepada Naufal Ardiansyah, S.T. (Departemen Quality Engineering · Plant 1) atas inisiatif standarisasi inspeksi digital.',
    isiLengkap: [
      'Komite Penilaian Kinerja PT Indoprima Gemilang menetapkan Naufal Ardiansyah, S.T. dari Departemen Quality Engineering (Plant 1) sebagai Staf Berprestasi Periode Oktober 2026.',
      'Melalui program perbaikan berkelanjutan, beliau berhasil merancang lembar verifikasi mutu terstandar yang memangkas waktu tunggu pelaporan antar-shift hingga 35% serta menurunkan potensi temuan produk non-standar.',
      'Publikasi profil penghargaan ini telah memperoleh persetujuan resmi dari karyawan bersangkutan dan Kepala Divisi terkait sebagai inspirasi budaya kerja prestatif.',
    ],
    disematkan: false,
    diarsipkan: false,
    gambarDataUrl: null,
    awardDetail: {
      namaKaryawan: 'Naufal Ardiansyah, S.T. (Data Fiktif)',
      departemenAtauBagian: 'Quality Engineering',
      plant: 'Plant 1',
      periodePenghargaan: 'Oktober 2026',
      alasanTerpilih:
        'Merancang standarisasi inspeksi kualitas digital yang mempercepat waktu pelaporan shift sebesar 35% dengan akurasi 99,8%.',
      sudahAdaPersetujuanPublikasi: true,
    },
    isDemoData: true,
  },
  {
    id: 'berita-karyawan-berprestasi-plant',
    judul:
      'Karyawan Berprestasi Plant — Keteladanan Produktivitas & Keselamatan Kerja (Zero Accident)',
    kategori: 'Karyawan Berprestasi',
    tanggal: '2026-10-18',
    penerbit: 'Manajemen Plant & Divisi IRGA',
    ringkasan:
      'Apresiasi Karyawan Berprestasi Plant diberikan kepada Bagus Setiawan (Bagian Stamping & Pressing · EPI) atas konsistensi capaian output 104% tanpa cacat produksi.',
    isiLengkap: [
      'Penghargaan Karyawan Berprestasi tingkat Plant untuk periode Oktober 2026 dianugerahkan kepada Saudara Bagus Setiawan dari Bagian Stamping & Pressing di unit EPI.',
      'Selama tiga kuartal berturut-turut, beliau mencatatkan realisasi output individu rata-rata 104% dari target harian dengan rekam jejak nol kecelakaan kerja (Zero Accident) dan kepatuhan penuh terhadap prosedur 5R.',
      'Semoga capaian ini memotivasi seluruh rekan operator dan teknisi di seluruh plant untuk terus mengutamakan keselamatan serta kualitas hasil kerja.',
    ],
    disematkan: false,
    diarsipkan: false,
    gambarDataUrl: null,
    awardDetail: {
      namaKaryawan: 'Bagus Setiawan (Data Fiktif)',
      departemenAtauBagian: 'Bagian Stamping & Pressing',
      plant: 'EPI',
      periodePenghargaan: 'Oktober 2026',
      alasanTerpilih:
        'Mencapai rata-rata produktivitas 104% tanpa produk reject (Zero Defect) serta disiplin tinggi dalam penerapan 5R dan K3.',
      sudahAdaPersetujuanPublikasi: true,
    },
    isDemoData: true,
  },
  {
    id: 'berita-kedisiplinan-ringkasan',
    judul: 'Ringkasan Kedisiplinan & Kepatuhan Tata Tertib Kerja Seluruh Plant',
    kategori: 'Kedisiplinan',
    tanggal: '2026-10-14',
    penerbit: 'Sub-Divisi IR-Legal & Hubungan Industrial',
    ringkasan:
      'Rata-rata tingkat kehadiran agregat seluruh plant mencapai 98,02%. Divisi IRGA mengingatkan kembali tiga pokok tata tertib kehadiran, penggunaan APD, dan prosedur izin resmi.',
    isiLengkap: [
      'Berdasarkan evaluasi agregat kehadiran bulanan periode berjalan, tingkat kehadiran karyawan di seluruh fasilitas PT Indoprima Gemilang berada pada level sangat baik yaitu rata-rata 98,02% (EPI 99,1%, Plant 1 98,4%, Plant 5 98,1%, Plant 2 97,6%, dan Plant 6 96,9%).',
      'Sesuai kebijakan privasi dan etika hubungan industrial perusahaan, laporan kedisiplinan di portal MyIPG hanya menampilkan indikator agregat per plant serta pengingat edukatif tanpa mencantumkan identitas atau nama individu.',
      'Seluruh karyawan diimbau untuk terus menjaga ketepatan waktu presensi, mengenakan APD lengkap di zona manufaktur, serta mengajukan permohonan izin keluar/cuti melalui mekanisme resmi yang tersedia.',
    ],
    disematkan: false,
    diarsipkan: false,
    gambarDataUrl: null,
    awardDetail: null,
    isDemoData: true,
  },
];
