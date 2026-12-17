export interface SubLocationPoint {
  id: string;
  name: string;
  category: 'Main Gate' | 'Kantor & Lobby' | 'Logistik & Loading' | 'Pool GA';
  description: string;
}

export interface OfficialPlant {
  id: string;
  code: string;
  name: string;
  shortLabel: string;
  city: string;
  province: string;
  address: string;
  coordinates: string;
  coords: { x: number; y: number };
  subPoints: SubLocationPoint[];
}

export const PLANT_1_NAME: string = 'PLANT 1 WEARINGHARNESS & RUBBER NGANJUK';
export const PLANT_2_NAME: string = 'PLANT 2 BRIKELINING / HEADQUARTER SURABAYA';
export const PLANT_5_NAME: string = 'PLANT 5 CASTING GRESIK';

export const OFFICIAL_PLANT_NAMES = [
  PLANT_1_NAME,
  PLANT_2_NAME,
  PLANT_5_NAME,
] as const;

export type OfficialPlantName = (typeof OFFICIAL_PLANT_NAMES)[number];

export const OFFICIAL_PLANTS: OfficialPlant[] = [
  {
    id: 'LOC-01',
    code: 'PLANT-1-NGJ',
    name: PLANT_1_NAME,
    shortLabel: 'Plant 1 Nganjuk (Wearingharness & Rubber)',
    city: 'Nganjuk',
    province: 'Jawa Timur',
    address: 'Kawasan Industri Nganjuk, Kab. Nganjuk, Jawa Timur',
    coordinates: '-7.5994, 111.9044',
    coords: { x: 180, y: 245 },
    subPoints: [
      {
        id: 'P1-GATE',
        name: 'Pos Utama / Main Gate Plant 1',
        category: 'Main Gate',
        description: 'Titik pemeriksaan keamanan & akses keluar-masuk utama Plant 1 Nganjuk',
      },
      {
        id: 'P1-LOBBY',
        name: 'Lobby Utama & Kantor Operasional Plant 1',
        category: 'Kantor & Lobby',
        description: 'Titik jemput/antar penumpang, tamu, dan staf operasional Plant 1',
      },
      {
        id: 'P1-LOADING',
        name: 'Area Loading & Gudang Logistik Plant 1',
        category: 'Logistik & Loading',
        description: 'Titik bongkar muat komponen Wearingharness & Rubber Plant 1',
      },
      {
        id: 'P1-POOL',
        name: 'Pool Kendaraan GA Plant 1',
        category: 'Pool GA',
        description: 'Area parkir & inspeksi checksheet armada operasional Plant 1 Nganjuk',
      },
    ],
  },
  {
    id: 'LOC-02',
    code: 'PLANT-2-SBY',
    name: PLANT_2_NAME,
    shortLabel: 'Plant 2 / Headquarter Surabaya (Brikelining)',
    city: 'Surabaya',
    province: 'Jawa Timur',
    address: 'Jl. Margomulyo Indah, Tandes, Kota Surabaya, Jawa Timur',
    coordinates: '-7.2484, 112.6719',
    coords: { x: 540, y: 155 },
    subPoints: [
      {
        id: 'P2-HQ-LOBBY',
        name: 'Lobby Headquarter & Direksi Surabaya',
        category: 'Kantor & Lobby',
        description: 'Titik jemput/antar utama Headquarter, manajemen, dan tamu korporat',
      },
      {
        id: 'P2-GATE',
        name: 'Pos Utama / Main Gate Plant 2',
        category: 'Main Gate',
        description: 'Pintu gerbang utama pemeriksaan akses kendaraan Plant 2 Surabaya',
      },
      {
        id: 'P2-LOADING',
        name: 'Area Loading & Logistik Plant 2 Brikelining',
        category: 'Logistik & Loading',
        description: 'Area muat/bongkar logistik dan pengiriman produk Brikelining',
      },
      {
        id: 'P2-POOL',
        name: 'Pool Kendaraan GA Headquarter / Plant 2',
        category: 'Pool GA',
        description: 'Pusat pool armada utama GA, parkir, dan pemeriksaan checksheet Surabaya',
      },
    ],
  },
  {
    id: 'LOC-03',
    code: 'PLANT-5-GSK',
    name: PLANT_5_NAME,
    shortLabel: 'Plant 5 Gresik (Casting)',
    city: 'Gresik',
    province: 'Jawa Timur',
    address: 'Kawasan Industri Gresik, Kab. Gresik, Jawa Timur',
    coordinates: '-7.1654, 112.6512',
    coords: { x: 465, y: 105 },
    subPoints: [
      {
        id: 'P5-GATE',
        name: 'Pos Utama / Main Gate Plant 5',
        category: 'Main Gate',
        description: 'Pos pemeriksaan akses utama kawasan Plant 5 Casting Gresik',
      },
      {
        id: 'P5-OFFICE',
        name: 'Kantor Operasional Plant 5 Casting',
        category: 'Kantor & Lobby',
        description: 'Titik jemput/antar staf engineering, produksi, dan tamu Plant 5',
      },
      {
        id: 'P5-LOADING',
        name: 'Area Loading & Gudang Material Plant 5',
        category: 'Logistik & Loading',
        description: 'Area bongkar muat hasil produksi Casting dan material logistik',
      },
      {
        id: 'P5-POOL',
        name: 'Pool Kendaraan GA Plant 5',
        category: 'Pool GA',
        description: 'Titik standby armada operasional dan inspeksi checksheet Plant 5 Gresik',
      },
    ],
  },
];

export interface ExternalReferenceLocation {
  id: string;
  name: string;
  city: string;
  province: string;
  address: string;
  type: 'Bandara / Stasiun' | 'Pelabuhan & Logistik' | 'Kawasan Industri';
  coordinates: string;
  coords: { x: number; y: number };
}

export const EXTERNAL_REFERENCE_LOCATIONS: ExternalReferenceLocation[] = [
  {
    id: 'EXT-01',
    name: 'Bandara Internasional Juanda',
    city: 'Sidoarjo',
    province: 'Jawa Timur',
    address: 'Jl. Ir. H. Juanda, Betro, Kec. Sedati, Kab. Sidoarjo',
    type: 'Bandara / Stasiun',
    coordinates: '-7.3798, 112.7868',
    coords: { x: 590, y: 205 },
  },
  {
    id: 'EXT-02',
    name: 'Stasiun Surabaya Pasar Turi',
    city: 'Surabaya',
    province: 'Jawa Timur',
    address: 'Jl. Semarang No.1, Gundih, Kec. Bubutan, Kota Surabaya',
    type: 'Bandara / Stasiun',
    coordinates: '-7.2456, 112.7308',
    coords: { x: 560, y: 150 },
  },
  {
    id: 'EXT-03',
    name: 'Pelabuhan Tanjung Perak',
    city: 'Surabaya',
    province: 'Jawa Timur',
    address: 'Jl. Perak Timur, Kec. Pabean Cantian, Kota Surabaya',
    type: 'Pelabuhan & Logistik',
    coordinates: '-7.2096, 112.7341',
    coords: { x: 555, y: 125 },
  },
  {
    id: 'EXT-04',
    name: 'Kawasan Industri SIER Rungkut',
    city: 'Surabaya',
    province: 'Jawa Timur',
    address: 'Jl. Rungkut Industri Raya, Kota Surabaya',
    type: 'Kawasan Industri',
    coordinates: '-7.3264, 112.7536',
    coords: { x: 575, y: 185 },
  },
  {
    id: 'EXT-05',
    name: 'Kawasan Industri PIER Rembang',
    city: 'Pasuruan',
    province: 'Jawa Timur',
    address: 'Jl. Kraton Industri Raya, Kec. Rembang, Kab. Pasuruan',
    type: 'Kawasan Industri',
    coordinates: '-7.6145, 112.8391',
    coords: { x: 645, y: 265 },
  },
  {
    id: 'EXT-06',
    name: 'Kawasan Industri Ngoro (NIP)',
    city: 'Mojokerto',
    province: 'Jawa Timur',
    address: 'Jl. Raya Ngoro, Kec. Ngoro, Kab. Mojokerto',
    type: 'Kawasan Industri',
    coordinates: '-7.5489, 112.6214',
    coords: { x: 475, y: 240 },
  },
];

export const EAST_JAVA_CITIES: string[] = [
  'Surabaya',
  'Gresik',
  'Nganjuk',
  'Sidoarjo',
  'Mojokerto',
  'Pasuruan',
  'Jombang',
  'Lamongan',
  'Madiun',
  'Kediri',
  'Malang',
  'Batu',
  'Probolinggo',
  'Tuban',
  'Bojonegoro',
];

export const INDONESIA_PROVINCES: string[] = [
  'Jawa Timur',
  'Jawa Tengah',
  'DI Yogyakarta',
  'Jawa Barat',
  'DKI Jakarta',
  'Banten',
  'Bali',
];

export function getPlantByName(name?: string | null): OfficialPlant | undefined {
  if (!name) return undefined;
  const trimmed = name.trim();
  const exact = OFFICIAL_PLANTS.find((p) => p.name === trimmed);
  if (exact) return exact;

  const upper = trimmed.toUpperCase();
  if (upper.includes('NGANJUK') || upper.includes('PLANT 1') || upper.includes('WEARINGHARNESS')) {
    return OFFICIAL_PLANTS[0];
  }
  if (
    upper.includes('SURABAYA') ||
    upper.includes('HEADQUARTER') ||
    upper.includes('PLANT 2') ||
    upper.includes('BRIKELINING') ||
    upper.includes('BREAKLINING')
  ) {
    return OFFICIAL_PLANTS[1];
  }
  if (upper.includes('GRESIK') || upper.includes('PLANT 5') || upper.includes('CASTING')) {
    return OFFICIAL_PLANTS[2];
  }
  return undefined;
}

export function normalizePlantName(name?: string | null): string {
  if (!name) return PLANT_2_NAME;
  const matched = getPlantByName(name);
  return matched ? matched.name : name;
}

export function isOfficialPlant(name?: string | null): boolean {
  if (!name) return false;
  return OFFICIAL_PLANTS.some((p) => p.name === name.trim());
}

export function getLocationCoords(name?: string | null): { x: number; y: number } {
  const plant = getPlantByName(name);
  if (plant) return plant.coords;
  const ext = EXTERNAL_REFERENCE_LOCATIONS.find(
    (e) => name && (e.name === name || name.includes(e.name) || name.includes(e.city))
  );
  if (ext) return ext.coords;
  return { x: 540, y: 155 };
}
