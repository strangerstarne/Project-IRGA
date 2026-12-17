import {
  VehicleChecksheet,
  ChecksheetDetailItem,
  ChecksheetTemplateItem,
  ChecksheetCategoryGroup,
} from '../types';

// Helper to generate the full 27-point Pre-Trip inspection items grouped into 6 categories
export function buildPreTripItems(
  overrides: Record<
    string,
    {
      status: 'OK' | 'Perlu perhatian' | 'NG';
      note?: string;
      photoUrl?: string;
    }
  > = {},
  isEV: boolean = false,
  isMotorcycle: boolean = false
): ChecksheetDetailItem[] {
  const baseItems: {
    key: string;
    group: ChecksheetCategoryGroup;
    name: string;
    isCritical?: boolean;
    criticalDomain?: 'rem' | 'ban' | 'lampu_rem';
  }[] = [
    // 1. Mesin dan cairan (oli mesin, air radiator, minyak rem, air wiper, aki)
    {
      key: 'oli_mesin',
      group: 'Mesin dan cairan',
      name: isEV ? 'Cairan Pendingin Motor Listrik & Inverter (EV)' : 'Oli mesin',
    },
    {
      key: 'air_radiator',
      group: 'Mesin dan cairan',
      name: isEV ? 'Pendingin Baterai HV (Coolant)' : 'Air radiator',
    },
    {
      key: 'minyak_rem',
      group: 'Mesin dan cairan',
      name: 'Minyak rem',
      isCritical: true,
      criticalDomain: 'rem',
    },
    {
      key: 'air_wiper',
      group: 'Mesin dan cairan',
      name: isMotorcycle ? 'Pelumas Rantai / CVT Oli Gardan' : 'Air wiper',
    },
    {
      key: 'aki',
      group: 'Mesin dan cairan',
      name: isEV ? 'Baterai Auxiliary 12V & Kesehatan BMS' : 'Aki (Tegangan & Air Aki)',
    },

    // 2. Ban dan roda (tekanan, kembangan, baut roda, ban cadangan)
    {
      key: 'tekanan_ban',
      group: 'Ban dan roda',
      name: 'Tekanan ban (Depan & Belakang)',
      isCritical: true,
      criticalDomain: 'ban',
    },
    {
      key: 'kembangan_ban',
      group: 'Ban dan roda',
      name: 'Kembangan ban & Dinding Ban (TWI)',
      isCritical: true,
      criticalDomain: 'ban',
    },
    {
      key: 'baut_roda',
      group: 'Ban dan roda',
      name: 'Baut roda & Velg',
      isCritical: true,
      criticalDomain: 'ban',
    },
    {
      key: 'ban_cadangan',
      group: 'Ban dan roda',
      name: isMotorcycle ? 'Kondisi Standar Tengah & Samping' : 'Ban cadangan & Dongkrak',
      isCritical: !isMotorcycle,
      criticalDomain: 'ban',
    },

    // 3. Kelistrikan (lampu utama, sein, lampu rem, klakson, wiper)
    {
      key: 'lampu_utama',
      group: 'Kelistrikan',
      name: 'Lampu utama (Dekat & Jauh)',
    },
    {
      key: 'sein',
      group: 'Kelistrikan',
      name: 'Lampu sein & Hazard',
    },
    {
      key: 'lampu_rem',
      group: 'Kelistrikan',
      name: 'Lampu rem & Lampu mundur',
      isCritical: true,
      criticalDomain: 'lampu_rem',
    },
    {
      key: 'klakson',
      group: 'Kelistrikan',
      name: 'Klakson',
    },
    {
      key: 'wiper',
      group: 'Kelistrikan',
      name: isMotorcycle ? 'Saklar Starter & Panel Indikator' : 'Wiper kaca depan & belakang',
    },

    // 4. Keselamatan (sabuk pengaman, rem tangan, APAR, P3K, segitiga pengaman)
    {
      key: 'sabuk_pengaman',
      group: 'Keselamatan',
      name: isMotorcycle ? 'Helm Standar SNI (2 Unit) & Jas Hujan' : 'Sabuk pengaman seluruh kursi',
    },
    {
      key: 'rem_tangan',
      group: 'Keselamatan',
      name: isMotorcycle ? 'Fungsi Rem Cakram Depan & Rem Belakang' : 'Rem utama & Rem tangan (Parking Brake)',
      isCritical: true,
      criticalDomain: 'rem',
    },
    {
      key: 'apar',
      group: 'Keselamatan',
      name: 'APAR (Tabung Pemadam Ringan Aktif)',
    },
    {
      key: 'p3k',
      group: 'Keselamatan',
      name: 'Kotak P3K Lengkap',
    },
    {
      key: 'segitiga_pengaman',
      group: 'Keselamatan',
      name: 'Segitiga pengaman & Rompi Reflektif',
    },

    // 5. Kebersihan dan bodi (interior, eksterior, kaca, goresan atau penyok baru)
    {
      key: 'interior',
      group: 'Kebersihan dan bodi',
      name: 'Kebersihan interior & aroma kabin',
    },
    {
      key: 'eksterior',
      group: 'Kebersihan dan bodi',
      name: 'Kebersihan eksterior bodi',
    },
    {
      key: 'kaca',
      group: 'Kebersihan dan bodi',
      name: 'Kondisi kaca & spion',
    },
    {
      key: 'goresan_bodi',
      group: 'Kebersihan dan bodi',
      name: 'Goresan atau penyok baru',
    },

    // 6. Dokumen (STNK, KIR, kartu BBM atau e-toll, SIM driver)
    {
      key: 'stnk',
      group: 'Dokumen',
      name: 'STNK Asli Aktif',
    },
    {
      key: 'kir',
      group: 'Dokumen',
      name: isMotorcycle ? 'Kartu Identitas Operasional Kurir' : 'Buku / Kartu Uji KIR Dishub',
    },
    {
      key: 'kartu_bbm_etoll',
      group: 'Dokumen',
      name: isEV ? 'Kartu Charging SPKLU & e-Toll Flazz/e-Money' : 'Kartu BBM Corporate & e-Toll',
    },
    {
      key: 'sim_driver',
      group: 'Dokumen',
      name: 'SIM Driver sesuai golongan kendaraan',
    },
  ];

  return baseItems.map((item, idx) => {
    const ov = overrides[item.key];
    return {
      id: `item-${idx + 1}-${item.key}`,
      group: item.group,
      name: item.name,
      status: ov ? ov.status : 'OK',
      isCritical: item.isCritical,
      criticalDomain: item.criticalDomain,
      note: ov?.note || 'Kondisi baik dan memenuhi standar keselamatan K3 Indoprima.',
      photoUrl: ov?.photoUrl,
    };
  });
}

export const INITIAL_CHECKSHEETS: VehicleChecksheet[] = [
  // =========================================================================
  // (a) Toyota Innova L 1394 IJ, Pre-Trip lengkap, semua OK
  // =========================================================================
  {
    id: 'chk-01',
    code: 'CHK/2026/10/001',
    tripCode: 'ORD-2610-0043',
    orderId: 'ord-102',
    type: 'Pre-Trip',
    vehicleId: 'veh-7',
    vehicleName: 'Toyota Innova',
    vehicleNopol: 'L 1394 IJ',
    vehicleGroup: 'Mobil Operasional Umum',
    driverId: 'drv-6',
    driverName: 'Slamet Riyadi',
    date: '2026-10-21',
    submitTime: '06:55 WIB',
    kmValue: 69200,
    startKm: 69200,
    estimatedKm: 64,
    fuelPercent: 78,
    okCount: 27,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems(),
  },

  // =========================================================================
  // (b) Mitsubishi Colt DS FE71 L 8391 AK, ban belakang NG, kendaraan diblokir, Defect Ticket otomatis terbuat
  // =========================================================================
  {
    id: 'chk-02',
    code: 'CHK/2026/10/002',
    tripCode: 'ORD-2610-0045',
    orderId: 'ord-104',
    type: 'Pre-Trip',
    vehicleId: 'veh-20',
    vehicleName: 'Mitsubishi Colt DS FE71',
    vehicleNopol: 'L 8391 AK',
    vehicleGroup: 'Truk',
    driverId: 'drv-4',
    driverName: 'Hendra Saputra',
    date: '2026-10-21',
    submitTime: '07:10 WIB',
    kmValue: 112400,
    startKm: 112400,
    estimatedKm: 31,
    fuelPercent: 45,
    okCount: 24,
    attentionCount: 1,
    ngCount: 2,
    unhandledNgCount: 2,
    status: 'Lengkap',
    hasCriticalNg: true,
    criticalNgSummary: 'Ban belakang kiri NG: kembangan aus melewati batas TWI & dinding ban retak kritis',
    defectTicketNumber: 'DEF/2026/10/0044',
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems({
      kembangan_ban: {
        status: 'NG',
        note: 'KRITIS: Ban belakang kiri luar-dalam kembangan habis melewati batas TWI dan terdapat retakan dinding ban (sidewall) sepanjang 6 cm. Berbahaya untuk angkut beban.',
        photoUrl:
          'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?auto=format&fit=crop&w=600&q=80',
      },
      tekanan_ban: {
        status: 'NG',
        note: 'KRITIS: Tekanan ban belakang kiri drop ke 55 PSI (standar truk muatan 95 PSI), terindikasi bocor halus pada pentil baja.',
        photoUrl:
          'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80',
      },
      minyak_rem: {
        status: 'Perlu perhatian',
        note: 'Level minyak rem berada mendekati garis batas minimum, perlu penambahan DOT-4.',
        photoUrl:
          'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80',
      },
    }),
  },

  // =========================================================================
  // (c) Jaecoo J5 EV L 1902 UUI, Pre-Trip Perlu perhatian pada goresan bodi baru, baterai 82 persen
  // =========================================================================
  {
    id: 'chk-03',
    code: 'CHK/2026/10/003',
    tripCode: 'ORD-2610-0044',
    orderId: 'ord-103',
    type: 'Pre-Trip',
    vehicleId: 'veh-13',
    vehicleName: 'Jaecoo J5 EV',
    vehicleNopol: 'L 1902 UUI',
    vehicleGroup: 'Mobil Operasional Tamu',
    isEV: true,
    driverId: 'drv-3',
    driverName: 'Dwi Kurniawan',
    date: '2026-10-21',
    submitTime: '07:12 WIB',
    kmValue: 3420,
    startKm: 3420,
    estimatedKm: 42,
    fuelPercent: 82,
    okCount: 26,
    attentionCount: 1,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems(
      {
        goresan_bodi: {
          status: 'Perlu perhatian',
          note: 'Ditemukan goresan halus baru sepanjang 8 cm pada sudut bumper depan kiri bawah (tidak mengganggu fungsi sensor ADAS, perlu dipoles saat servis).',
          photoUrl:
            'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=600&q=80',
        },
      },
      true,
      false
    ),
  },

  // =========================================================================
  // (d) Yamaha Mio M3 B 4124 TFK, Post-Trip dengan barang tertinggal
  // =========================================================================
  {
    id: 'chk-04',
    code: 'CHK/2026/10/004',
    tripCode: 'ORD-2610-0041',
    orderId: 'ord-101',
    type: 'Post-Trip',
    vehicleId: 'veh-22',
    vehicleName: 'Yamaha Mio M3',
    vehicleNopol: 'B 4124 TFK',
    vehicleGroup: 'Sepeda Motor',
    driverId: 'drv-10',
    driverName: 'Sugeng Priyanto',
    date: '2026-10-21',
    submitTime: '14:20 WIB',
    kmValue: 2150,
    startKm: 2115,
    endKm: 2150,
    estimatedKm: 32,
    fuelPercent: 90,
    okCount: 25,
    attentionCount: 2,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80',
    postTripDetail: {
      startKm: 2115,
      endKm: 2150,
      estimatedKm: 32,
      odometerPhotoUrl:
        'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80',
      endFuelPercent: 90,
      parkingLocation: 'Headquarter Surabaya — Shelter Motor Dinas Blok A-04',
      cleanlinessStatus: 'OK',
      cleanlinessNote: 'Bodi motor sudah dilap bersih setelah kembali dari pengantaran dokumen.',
      newFindingsStatus: 'OK',
      newFindingsNote: 'Tidak ada kerusakan mesin atau kelistrikan selama perjalanan.',
      completenessStatus: 'OK',
      completenessNote: '2 Helm SNI, jas hujan corporate, dan gembok cakram lengkap.',
      leftBehindItems:
        'Ditemukan Pouch Dokumen Biru & Flashdisk Kingston 64GB milik staf QA tertinggal di laci dek depan (telah diamankan di Pos Resepsionis GA).',
      hasLeftBehindItems: true,
      keyHandoverConfirmed: true,
      keyHandoverReceiver: 'Petugas Key Box GA (Bpk. Rahmat)',
      keyHandoverTime: '14:25 WIB',
    },
  },

  // =========================================================================
  // (e) Daihatsu Xenia L 1982 VX, Pre-Trip belum diisi dan terlambat
  // =========================================================================
  {
    id: 'chk-05',
    code: 'CHK/2026/10/005',
    tripCode: 'ORD-2610-0042',
    orderId: 'ord-101',
    type: 'Pre-Trip',
    vehicleId: 'veh-16',
    vehicleName: 'Daihatsu Xenia',
    vehicleNopol: 'L 1982 VX',
    vehicleGroup: 'Mobil Operasional Umum',
    driverId: 'drv-5',
    driverName: 'Joko Susilo',
    date: '2026-10-21',
    submitTime: 'Belum diisi (Lewat 07:30)',
    kmValue: 4120,
    startKm: 4120,
    estimatedKm: 38,
    fuelPercent: 79,
    okCount: 0,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Belum diisi',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
    preTripItems: [],
  },

  // =========================================================================
  // 6. Toyota HiAce Commuter L 9201 IG (Pre-Trip Lengkap, Semua OK) - ORD-2610-0046
  // =========================================================================
  {
    id: 'chk-06',
    code: 'CHK/2026/10/006',
    tripCode: 'ORD-2610-0046',
    orderId: 'ord-105',
    type: 'Pre-Trip',
    vehicleId: 'veh-4',
    vehicleName: 'Toyota HiAce Commuter',
    vehicleNopol: 'L 9201 IG',
    vehicleGroup: 'Mobil Operasional Umum',
    driverId: 'drv-1',
    driverName: 'Agus Setiawan',
    date: '2026-10-21',
    submitTime: '06:48 WIB',
    kmValue: 58900,
    startKm: 58900,
    estimatedKm: 32,
    fuelPercent: 75,
    okCount: 27,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems(),
  },

  // =========================================================================
  // 7. Toyota Avanza L 1953 PG (Pre-Trip Terlambat, 1 Perlu Perhatian) - ORD-2610-0047
  // =========================================================================
  {
    id: 'chk-07',
    code: 'CHK/2026/10/007',
    tripCode: 'ORD-2610-0047',
    orderId: 'ord-106',
    type: 'Pre-Trip',
    vehicleId: 'veh-2',
    vehicleName: 'Toyota Avanza 1.5 G',
    vehicleNopol: 'L 1953 PG',
    vehicleGroup: 'Mobil Operasional Umum',
    driverId: 'drv-2',
    driverName: 'Bambang Wahyudi',
    date: '2026-10-21',
    submitTime: '07:52 WIB',
    kmValue: 42100,
    startKm: 42100,
    estimatedKm: 28,
    fuelPercent: 65,
    okCount: 25,
    attentionCount: 1,
    ngCount: 1,
    unhandledNgCount: 1,
    status: 'Terlambat',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems({
      wiper: {
        status: 'NG',
        note: 'Karet wiper depan kiri robek 4 cm, sapuan air hujan meninggalkan garis buram di kaca depan.',
        photoUrl:
          'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80',
      },
      air_wiper: {
        status: 'Perlu perhatian',
        note: 'Cairan washer kaca tinggal 25%, perlu diisi ulang di pool.',
        photoUrl:
          'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80',
      },
    }),
  },

  // =========================================================================
  // 8. Isuzu Traga Box L 8110 PG (Post-Trip, Jarak Aktual > 20% dari Estimasi!) - ORD-2610-0038
  // =========================================================================
  {
    id: 'chk-08',
    code: 'CHK/2026/10/008',
    tripCode: 'ORD-2610-0038',
    orderId: 'ord-108',
    type: 'Post-Trip',
    vehicleId: 'veh-9',
    vehicleName: 'Isuzu Traga Box Logistik',
    vehicleNopol: 'L 8110 PG',
    vehicleGroup: 'Truk',
    driverId: 'drv-4',
    driverName: 'Hendra Saputra',
    date: '2026-10-20',
    submitTime: '16:45 WIB',
    kmValue: 81500,
    startKm: 81438,
    endKm: 81500,
    estimatedKm: 45, // Aktual = 62 km vs Estimasi = 45 km (+37.8% > 20%)
    fuelPercent: 78,
    okCount: 26,
    attentionCount: 1,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1586191582056-a15d2a93b45a?auto=format&fit=crop&w=600&q=80',
    postTripDetail: {
      startKm: 81438,
      endKm: 81500,
      estimatedKm: 45,
      odometerPhotoUrl:
        'https://images.unsplash.com/photo-1586191582056-a15d2a93b45a?auto=format&fit=crop&w=600&q=80',
      endFuelPercent: 78,
      parkingLocation: 'Plant 1 Breaklining dan Rubber Nganjuk — Area Loading Dock B2',
      cleanlinessStatus: 'OK',
      cleanlinessNote: 'Dek kargo belakang sudah disapu bersih dari sisa palet kayu.',
      newFindingsStatus: 'Perlu perhatian',
      newFindingsNote: 'Engsel pintu box belakang sebelah kanan agak seret, perlu pelumasan gemuk.',
      newFindingsPhotoUrl:
        'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80',
      completenessStatus: 'OK',
      completenessNote: 'Tali webbing ratchet, terpal dalam, dan ganjal roda lengkap.',
      leftBehindItems: 'Tidak ada barang tertinggal',
      hasLeftBehindItems: false,
      keyHandoverConfirmed: true,
      keyHandoverReceiver: 'Pos Komando Security Plant 1',
      keyHandoverTime: '16:52 WIB',
    },
  },

  // =========================================================================
  // 9. Mitsubishi Canter FE 74 HD Box L 9412 IG (Pre-Trip, 1 NG Mesin & Cairan)
  // =========================================================================
  {
    id: 'chk-09',
    code: 'CHK/2026/10/009',
    tripCode: 'TRP-2610-039',
    type: 'Pre-Trip',
    vehicleId: 'veh-18',
    vehicleName: 'Mitsubishi Canter FE 74 HD Box',
    vehicleNopol: 'L 9412 IG',
    vehicleGroup: 'Truk',
    driverId: 'drv-7',
    driverName: 'Wahyu Hidayat',
    date: '2026-10-20',
    submitTime: '06:50 WIB',
    kmValue: 54200,
    startKm: 54200,
    estimatedKm: 55,
    fuelPercent: 72,
    okCount: 25,
    attentionCount: 1,
    ngCount: 1,
    unhandledNgCount: 1,
    status: 'Lengkap',
    hasCriticalNg: false,
    defectTicketNumber: 'DEF/2026/10/0043',
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems({
      air_radiator: {
        status: 'NG',
        note: 'Level coolant reservoir turun di bawah garis Low & putaran visco fan radiator lemah.',
        photoUrl:
          'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80',
      },
      lampu_utama: {
        status: 'Perlu perhatian',
        note: 'Mika headlamp sebelah kanan mulai menguning sedikit.',
        photoUrl:
          'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80',
      },
    }),
  },

  // =========================================================================
  // 10. Suzuki XL-7 Hybrid L 1726 XL (Post-Trip Lengkap, Normal)
  // =========================================================================
  {
    id: 'chk-10',
    code: 'CHK/2026/10/010',
    tripCode: 'TRP-2610-036',
    type: 'Post-Trip',
    vehicleId: 'veh-15',
    vehicleName: 'Suzuki XL-7 Hybrid Alpha',
    vehicleNopol: 'L 1726 XL',
    vehicleGroup: 'Mobil Operasional Tamu',
    driverId: 'drv-3',
    driverName: 'Dwi Kurniawan',
    date: '2026-10-20',
    submitTime: '17:15 WIB',
    kmValue: 6910,
    startKm: 6862,
    endKm: 6910,
    estimatedKm: 45, // Aktual = 48 km vs Estimasi = 45 km (+6.7% normal)
    fuelPercent: 84,
    okCount: 27,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80',
    postTripDetail: {
      startKm: 6862,
      endKm: 6910,
      estimatedKm: 45,
      odometerPhotoUrl:
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80',
      endFuelPercent: 84,
      parkingLocation: 'Plant 2 Breaklining Surabaya — Kanopi VIP B-02',
      cleanlinessStatus: 'OK',
      cleanlinessNote: 'Kabin bersih, karpet sudah divakum.',
      newFindingsStatus: 'OK',
      newFindingsNote: 'Tidak ada temuan kerusakan baru.',
      completenessStatus: 'OK',
      completenessNote: 'Payung VIP, tisu kabin, dan kartu e-Toll lengkap.',
      leftBehindItems: 'Tidak ada barang tertinggal',
      hasLeftBehindItems: false,
      keyHandoverConfirmed: true,
      keyHandoverReceiver: 'Staf Dispatcher GA (Eko Prasetyo)',
      keyHandoverTime: '17:20 WIB',
    },
  },

  // =========================================================================
  // 11. Daihatsu Gran Max Blind Van L 8045 IG (Pre-Trip, 1 NG Kelistrikan)
  // =========================================================================
  {
    id: 'chk-11',
    code: 'CHK/2026/10/011',
    tripCode: 'TRP-2610-033',
    type: 'Pre-Trip',
    vehicleId: 'veh-5',
    vehicleName: 'Daihatsu Gran Max Blind Van',
    vehicleNopol: 'L 8045 IG',
    vehicleGroup: 'Truk',
    driverId: 'drv-8',
    driverName: 'Eko Prasetyo',
    date: '2026-10-19',
    submitTime: '07:05 WIB',
    kmValue: 76400,
    startKm: 76400,
    estimatedKm: 40,
    fuelPercent: 60,
    okCount: 26,
    attentionCount: 0,
    ngCount: 1,
    unhandledNgCount: 1,
    status: 'Lengkap',
    hasCriticalNg: false,
    defectTicketNumber: 'DEF/2026/10/0039',
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1586191582056-a15d2a93b45a?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems({
      aki: {
        status: 'NG',
        note: 'Tegangan pengisian alternator fluktuatif (indikator baterai berkedip) & socket lampu utama kiri kendor.',
        photoUrl:
          'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80',
      },
    }),
  },

  // =========================================================================
  // 12. Toyota Camry 2.5 Hybrid L 1188 IPG (Pre-Trip Lengkap, Semua OK)
  // =========================================================================
  {
    id: 'chk-12',
    code: 'CHK/2026/10/012',
    tripCode: 'TRP-2610-030',
    type: 'Pre-Trip',
    vehicleId: 'veh-3',
    vehicleName: 'Toyota Camry 2.5 Hybrid',
    vehicleNopol: 'L 1188 IPG',
    vehicleGroup: 'Mobil Operasional Tamu',
    driverId: 'drv-6',
    driverName: 'Slamet Riyadi',
    date: '2026-10-19',
    submitTime: '06:58 WIB',
    kmValue: 14200,
    startKm: 14200,
    estimatedKm: 35,
    fuelPercent: 90,
    okCount: 27,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems(),
  },

  // =========================================================================
  // 13. Honda Supra X 125 FI L 3049 IG (Pre-Trip Terlambat, Lampu Rem NG Kritis -> Kendaraan Diblokir)
  // =========================================================================
  {
    id: 'chk-13',
    code: 'CHK/2026/10/013',
    tripCode: 'TRP-2610-027',
    type: 'Pre-Trip',
    vehicleId: 'veh-24',
    vehicleName: 'Honda Supra X 125 FI',
    vehicleNopol: 'L 3049 IG',
    vehicleGroup: 'Sepeda Motor',
    driverId: 'drv-9',
    driverName: 'Rudi Hartono',
    date: '2026-10-18',
    submitTime: '08:15 WIB',
    kmValue: 41200,
    startKm: 41200,
    estimatedKm: 18,
    fuelPercent: 50,
    okCount: 25,
    attentionCount: 1,
    ngCount: 1,
    unhandledNgCount: 1,
    status: 'Terlambat',
    hasCriticalNg: true,
    criticalNgSummary: 'Lampu rem belakang NG (mati total / filamen putus & switch rem belakang macet)',
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems(
      {
        lampu_rem: {
          status: 'NG',
          note: 'KRITIS: Lampu rem belakang mati total saat tuas rem depan maupun pedal rem belakang ditekan. Sangat berbahaya di jalan raya.',
          photoUrl:
            'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80',
        },
        stnk: {
          status: 'Perlu perhatian',
          note: 'Masa pajak tahunan STNK mendekati jatuh tempo perpanjangan.',
          photoUrl:
            'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=600&q=80',
        },
      },
      false,
      true
    ),
  },

  // =========================================================================
  // 14. Toyota Voxy VIP L 1088 VX (Post-Trip, Selisih Jarak > 20%)
  // =========================================================================
  {
    id: 'chk-14',
    code: 'CHK/2026/10/014',
    tripCode: 'TRP-2610-024',
    type: 'Post-Trip',
    vehicleId: 'veh-14',
    vehicleName: 'Toyota Voxy 2.0 CVT VIP',
    vehicleNopol: 'L 1088 VX',
    vehicleGroup: 'Mobil Operasional Tamu',
    driverId: 'drv-6',
    driverName: 'Slamet Riyadi',
    date: '2026-10-17',
    submitTime: '18:10 WIB',
    kmValue: 5840,
    startKm: 5755,
    endKm: 5840,
    estimatedKm: 60, // Aktual = 85 km vs Estimasi = 60 km (+41.7% > 20%)
    fuelPercent: 88,
    okCount: 27,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
    postTripDetail: {
      startKm: 5755,
      endKm: 5840,
      estimatedKm: 60,
      odometerPhotoUrl:
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
      endFuelPercent: 88,
      parkingLocation: 'Headquarter Surabaya — Lot Parkir Direksi VIP-01',
      cleanlinessStatus: 'OK',
      cleanlinessNote: 'Captain seat kulit telah dibersihkan dan disterilisasi.',
      newFindingsStatus: 'OK',
      newFindingsNote: 'Seluruh fitur pintu geser elektrik dan AC berfungsi sempurna.',
      completenessStatus: 'OK',
      completenessNote: 'Charger multi-port VIP, kartu Flazz, dan buku servis lengkap.',
      leftBehindItems: 'Tidak ada barang tertinggal',
      hasLeftBehindItems: false,
      keyHandoverConfirmed: true,
      keyHandoverReceiver: 'Pos Sekuriti Utama Headquarter',
      keyHandoverTime: '18:15 WIB',
    },
  },

  // =========================================================================
  // 15. Toyota Innova Zenix L 1024 IG (Pre-Trip Lengkap, 1 Perlu Perhatian)
  // =========================================================================
  {
    id: 'chk-15',
    code: 'CHK/2026/10/015',
    tripCode: 'TRP-2610-019',
    type: 'Pre-Trip',
    vehicleId: 'veh-1',
    vehicleName: 'Toyota Innova Zenix 2.0 V',
    vehicleNopol: 'L 1024 IG',
    vehicleGroup: 'Mobil Operasional Umum',
    driverId: 'drv-1',
    driverName: 'Agus Setiawan',
    date: '2026-10-16',
    submitTime: '07:02 WIB',
    kmValue: 28450,
    startKm: 28450,
    estimatedKm: 44,
    fuelPercent: 82,
    okCount: 26,
    attentionCount: 1,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
    preTripItems: buildPreTripItems({
      goresan_bodi: {
        status: 'Perlu perhatian',
        note: 'Baret tipis pada sudut bumper belakang kanan (sudah dijadwalkan spot repair).',
        photoUrl:
          'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
      },
    }),
  },

  // =========================================================================
  // 16. Honda PCX 160 ABS L 3205 IG (Post-Trip Lengkap, Normal)
  // =========================================================================
  {
    id: 'chk-16',
    code: 'CHK/2026/10/016',
    tripCode: 'TRP-2610-015',
    type: 'Post-Trip',
    vehicleId: 'veh-12',
    vehicleName: 'Honda PCX 160 ABS',
    vehicleNopol: 'L 3205 IG',
    vehicleGroup: 'Sepeda Motor',
    driverId: 'drv-12',
    driverName: 'Mochammad Fajar',
    date: '2026-10-15',
    submitTime: '16:15 WIB',
    kmValue: 9800,
    startKm: 9765,
    endKm: 9800,
    estimatedKm: 34,
    fuelPercent: 92,
    okCount: 27,
    attentionCount: 0,
    ngCount: 0,
    unhandledNgCount: 0,
    status: 'Lengkap',
    hasCriticalNg: false,
    odometerPhotoUrl:
      'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=600&q=80',
    postTripDetail: {
      startKm: 9765,
      endKm: 9800,
      estimatedKm: 34,
      odometerPhotoUrl:
        'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=600&q=80',
      endFuelPercent: 92,
      parkingLocation: 'Headquarter Surabaya — Shelter Motor Dinas Blok A-01',
      cleanlinessStatus: 'OK',
      cleanlinessNote: 'Unit bersih dan siap pakai untuk pengantaran dokumen esok hari.',
      newFindingsStatus: 'OK',
      newFindingsNote: 'Rem ABS dan mesin normal.',
      completenessStatus: 'OK',
      completenessNote: 'Box dokumen terkunci rapat, jas hujan dan helm lengkap.',
      leftBehindItems: 'Tidak ada barang tertinggal',
      hasLeftBehindItems: false,
      keyHandoverConfirmed: true,
      keyHandoverReceiver: 'Resepsionis GA Headquarter',
      keyHandoverTime: '16:20 WIB',
    },
  },
];

// 14-day compliance trend data for Tab Kepatuhan
export const COMPLIANCE_14_DAYS_TREND = [
  { date: '08 Okt', fullDate: '2026-10-08', onTimePct: 88, totalTrips: 22, onTimeCount: 19, lateCount: 2, missedCount: 1 },
  { date: '09 Okt', fullDate: '2026-10-09', onTimePct: 91, totalTrips: 23, onTimeCount: 21, lateCount: 2, missedCount: 0 },
  { date: '10 Okt', fullDate: '2026-10-10', onTimePct: 90, totalTrips: 20, onTimeCount: 18, lateCount: 1, missedCount: 1 },
  { date: '11 Okt', fullDate: '2026-10-11', onTimePct: 94, totalTrips: 18, onTimeCount: 17, lateCount: 1, missedCount: 0 },
  { date: '12 Okt', fullDate: '2026-10-12', onTimePct: 92, totalTrips: 24, onTimeCount: 22, lateCount: 2, missedCount: 0 },
  { date: '13 Okt', fullDate: '2026-10-13', onTimePct: 95, totalTrips: 22, onTimeCount: 21, lateCount: 1, missedCount: 0 },
  { date: '14 Okt', fullDate: '2026-10-14', onTimePct: 91, totalTrips: 23, onTimeCount: 21, lateCount: 1, missedCount: 1 },
  { date: '15 Okt', fullDate: '2026-10-15', onTimePct: 96, totalTrips: 24, onTimeCount: 23, lateCount: 1, missedCount: 0 },
  { date: '16 Okt', fullDate: '2026-10-16', onTimePct: 96, totalTrips: 24, onTimeCount: 23, lateCount: 1, missedCount: 0 },
  { date: '17 Okt', fullDate: '2026-10-17', onTimePct: 95, totalTrips: 21, onTimeCount: 20, lateCount: 1, missedCount: 0 },
  { date: '18 Okt', fullDate: '2026-10-18', onTimePct: 89, totalTrips: 19, onTimeCount: 17, lateCount: 2, missedCount: 0 },
  { date: '19 Okt', fullDate: '2026-10-19', onTimePct: 96, totalTrips: 24, onTimeCount: 23, lateCount: 1, missedCount: 0 },
  { date: '20 Okt', fullDate: '2026-10-20', onTimePct: 96, totalTrips: 24, onTimeCount: 23, lateCount: 1, missedCount: 0 },
  { date: '21 Okt', fullDate: '2026-10-21', onTimePct: 88, totalTrips: 24, onTimeCount: 21, lateCount: 2, missedCount: 1 },
];

// Initial Checksheet Templates per vehicle type (Mobil Penumpang, Pickup, Truk, Sepeda Motor)
export const INITIAL_CHECKSHEET_TEMPLATES: ChecksheetTemplateItem[] = [
  // ================= MOBIL PENUMPANG =================
  {
    id: 'tpl-mp-1',
    vehicleType: 'Mobil Penumpang',
    group: 'Mesin dan cairan',
    name: 'Oli mesin & filter oli',
    standardCriteria: 'Level oli di antara batas Min-Max dipstick, tidak ada rembesan kolong',
    isCritical: false,
  },
  {
    id: 'tpl-mp-2',
    vehicleType: 'Mobil Penumpang',
    group: 'Mesin dan cairan',
    name: 'Air radiator / Coolant HV (EV)',
    standardCriteria: 'Reservoir coolant pada garis Full, tidak ada kebocoran selang',
    isCritical: false,
  },
  {
    id: 'tpl-mp-3',
    vehicleType: 'Mobil Penumpang',
    group: 'Mesin dan cairan',
    name: 'Minyak rem (Brake Fluid)',
    standardCriteria: 'Level minyak rem DOT-4 cukup, tidak keruh dan bebas bocor',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-mp-4',
    vehicleType: 'Mobil Penumpang',
    group: 'Ban dan roda',
    name: 'Tekanan & kembangan 4 ban + ban cadangan',
    standardCriteria: 'Tekanan 33-35 PSI, tebal alur > 2 mm di atas TWI, bebas benjol',
    isCritical: true,
    criticalType: 'ban',
  },
  {
    id: 'tpl-mp-5',
    vehicleType: 'Mobil Penumpang',
    group: 'Kelistrikan',
    name: 'Lampu rem, lampu utama, sein & hazard',
    standardCriteria: 'Menyala terang simetris saat pedal rem diinjak / saklar aktif',
    isCritical: true,
    criticalType: 'lampu_rem',
  },
  {
    id: 'tpl-mp-6',
    vehicleType: 'Mobil Penumpang',
    group: 'Keselamatan',
    name: 'Rem utama, rem tangan, sabuk pengaman, APAR & P3K',
    standardCriteria: 'Rem pakem tidak berdecit, sabuk mengunci klik, APAR hijau aktif',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-mp-7',
    vehicleType: 'Mobil Penumpang',
    group: 'Kebersihan dan bodi',
    name: 'Interior, eksterior, kaca & goresan bodi baru',
    standardCriteria: 'Kabin bersih bebas sampah/bau, bodi tanpa penyok atau baret baru',
    isCritical: false,
  },
  {
    id: 'tpl-mp-8',
    vehicleType: 'Mobil Penumpang',
    group: 'Dokumen',
    name: 'STNK, kartu BBM/SPKLU, e-Toll & SIM A driver',
    standardCriteria: 'Dokumen asli aktif tersimpan di laci dashboard',
    isCritical: false,
  },

  // ================= PICKUP =================
  {
    id: 'tpl-pu-1',
    vehicleType: 'Pickup',
    group: 'Mesin dan cairan',
    name: 'Oli mesin diesel/bensin & air radiator',
    standardCriteria: 'Viskositas oli normal, air radiator penuh',
    isCritical: false,
  },
  {
    id: 'tpl-pu-2',
    vehicleType: 'Pickup',
    group: 'Mesin dan cairan',
    name: 'Minyak rem & kopling hidrolik',
    standardCriteria: 'Level cairan penuh, pedal rem padat tidak ngempos',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-pu-3',
    vehicleType: 'Pickup',
    group: 'Ban dan roda',
    name: 'Ban beban (Load Index Commercial) & baut roda',
    standardCriteria: 'Tekanan depan 36 PSI / belakang 45 PSI, 5 baut roda kencang',
    isCritical: true,
    criticalType: 'ban',
  },
  {
    id: 'tpl-pu-4',
    vehicleType: 'Pickup',
    group: 'Kelistrikan',
    name: 'Lampu rem belakang, lampu mundur & klakson',
    standardCriteria: 'Lampu rem menyala jelas meski tertutup muatan bak',
    isCritical: true,
    criticalType: 'lampu_rem',
  },
  {
    id: 'tpl-pu-5',
    vehicleType: 'Pickup',
    group: 'Keselamatan',
    name: 'Rem tangan, APAR, segitiga pengaman & tali terpal bak',
    standardCriteria: 'Rem parkir menahan di tanjakan, terpal & pengikat kargo siap',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-pu-6',
    vehicleType: 'Pickup',
    group: 'Dokumen',
    name: 'STNK, Buku Uji KIR Dishub & SIM Driver',
    standardCriteria: 'KIR Dishub wajib aktif untuk kendaraan angkutan barang',
    isCritical: false,
  },

  // ================= TRUK =================
  {
    id: 'tpl-trk-1',
    vehicleType: 'Truk',
    group: 'Mesin dan cairan',
    name: 'Oli mesin diesel heavy-duty, water separator & radiator',
    standardCriteria: 'Tidak ada kebocoran oli/solar, visco fan radiator normal',
    isCritical: false,
  },
  {
    id: 'tpl-trk-2',
    vehicleType: 'Truk',
    group: 'Mesin dan cairan',
    name: 'Minyak rem & tekanan tabung angin (Air Over Hydraulic)',
    standardCriteria: 'Tekanan angin rem > 7 bar, bebas kebocoran selang rem',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-trk-3',
    vehicleType: 'Truk',
    group: 'Ban dan roda',
    name: 'Tekanan & kembangan 6 roda (Ban ganda belakang) + baut roda',
    standardCriteria: 'Tekanan 90-100 PSI, tidak ada batu terselip di ban ganda, alur > 3 mm',
    isCritical: true,
    criticalType: 'ban',
  },
  {
    id: 'tpl-trk-4',
    vehicleType: 'Truk',
    group: 'Kelistrikan',
    name: 'Lampu rem, lampu dimensi box, buzzer mundur & sein',
    standardCriteria: 'Lampu rem & lampu batas ketinggian box menyala 100%',
    isCritical: true,
    criticalType: 'lampu_rem',
  },
  {
    id: 'tpl-trk-5',
    vehicleType: 'Truk',
    group: 'Keselamatan',
    name: 'Exhaust brake, rem tangan, ganjal roda (Wheel Chock) & APAR 3kg',
    standardCriteria: 'Exhaust brake responsif, 2 ganjal roda tersedia di bracket',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-trk-6',
    vehicleType: 'Truk',
    group: 'Kebersihan dan bodi',
    name: 'Kondisi pintu wingbox / box aluminium & segel kunci kargo',
    standardCriteria: 'Engsel pintu rapat, lantai kargo bersih bebas paku/oli',
    isCritical: false,
  },
  {
    id: 'tpl-trk-7',
    vehicleType: 'Truk',
    group: 'Dokumen',
    name: 'STNK, Buku KIR Dishub, Surat Jalan & SIM B1/B2 Umum',
    standardCriteria: 'SIM B1/B2 Umum & KIR wajib hidup sebelum keluar gerbang plant',
    isCritical: false,
  },

  // ================= SEPEDA MOTOR =================
  {
    id: 'tpl-mtr-1',
    vehicleType: 'Sepeda Motor',
    group: 'Mesin dan cairan',
    name: 'Oli mesin, oli gardan CVT & minyak rem cakram',
    standardCriteria: 'Minyak rem di jendela master rem di atas garis Lower',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-mtr-2',
    vehicleType: 'Sepeda Motor',
    group: 'Ban dan roda',
    name: 'Tekanan & alur ban depan-belakang (Tubeless)',
    standardCriteria: 'Depan 29 PSI, Belakang 33 PSI, kembangan tebal tidak gundul',
    isCritical: true,
    criticalType: 'ban',
  },
  {
    id: 'tpl-mtr-3',
    vehicleType: 'Sepeda Motor',
    group: 'Kelistrikan',
    name: 'Lampu rem belakang, headlamp LED, sein & klakson',
    standardCriteria: 'Lampu rem wajib menyala saat tuas rem kanan/kiri ditarik',
    isCritical: true,
    criticalType: 'lampu_rem',
  },
  {
    id: 'tpl-mtr-4',
    vehicleType: 'Sepeda Motor',
    group: 'Keselamatan',
    name: 'Pakem rem depan-belakang, 2 Helm SNI & Jas Hujan Setelan',
    standardCriteria: 'Kanvas rem tebal, kaca helm bening, jas hujan siap di bagasi',
    isCritical: true,
    criticalType: 'rem',
  },
  {
    id: 'tpl-mtr-5',
    vehicleType: 'Sepeda Motor',
    group: 'Kebersihan dan bodi',
    name: 'Spion kiri-kanan, box dokumen kurir & kebersihan bodi',
    standardCriteria: 'Spion lengkap 2 sisi, kunci box dokumen berfungsi aman',
    isCritical: false,
  },
  {
    id: 'tpl-mtr-6',
    vehicleType: 'Sepeda Motor',
    group: 'Dokumen',
    name: 'STNK Motor Dinas & SIM C Driver',
    standardCriteria: 'STNK dan SIM C aktif dibawa pengemudi',
    isCritical: false,
  },
];
