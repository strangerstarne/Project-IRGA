import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Archive,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  FileText,
  CheckCircle2,
  X,
  Eye,
  Ban,
  ChevronLeft,
  ChevronRight,
  Layers,
  History,
  ExternalLink,
  MapPin,
  Building2,
  Edit3,
} from 'lucide-react';
import {
  AmbangTahapAlarm,
  DokumenLegal,
  KategoriDokumenLegal,
} from '../../types/lpro';
import { DEFAULT_AMBANG_TAHAP_ALARM, INITIAL_CATEGORY_NAMES } from '../../data/lproSeed';
import {
  adaptDokumenTerpaduKeLegacy,
  DokumenTerpaduTerhitung,
  ENTITAS_PERJANJIAN_SUBMENU,
  jalankanUjiSambunganPerizinanPerjanjianDev,
  useDokumenStore,
} from './dokumenStore';
import {
  DokumenTerpadu,
  formatTanggalTampil,
  jalankanUjiHitungStatusDev,
  ModulDokumenId,
  StatusDokumenFondasi,
} from './hitungStatus';
import {
  STATUS_META,
  StatusBadge,
  URUTAN_STATUS_FONDASI,
} from './StatusBadge';
import {
  formatUkuranBerkas,
  jalankanUjiUploadDokumenDev,
  UploadDokumen,
} from './UploadDokumen';
import { useAkses } from './useAkses';
import {
  hitungIndikatorLokasi,
  StatusPenguasaanLokasi,
  STATUS_PENGUASAAN_LIST,
  useLokasiStore,
} from './lokasiStore';

export interface TabKonfigurasiModul {
  id: string;
  label: string;
  kategoriFilter?: string;
}

export interface KolomTambahanModul {
  id: string;
  label: string;
  render: (dok: DokumenTerpaduTerhitung) => React.ReactNode;
}

export interface OpsiPilihan {
  value: string;
  label: string;
}

/**
 * 4) config: { modul, judul, tabs[], kolomTambahan[], opsiKategori[], subMenuEntitas? }
 */
export interface KonfigurasiModulDokumen {
  modul: ModulDokumenId;
  judul: string;
  tabs?: TabKonfigurasiModul[];
  kolomTambahan?: KolomTambahanModul[];
  opsiKategori?: OpsiPilihan[];
  subMenuEntitas?: OpsiPilihan[];
}

export interface ModulDokumenProps {
  config?: KonfigurasiModulDokumen;
  entitas?: string;
  lokasiAsetId?: string | null;
  onPilihLokasiAset?: (lokasiId: string) => void;
  onBukaLokasiAset?: (lokasiId: string) => void;
  kategoriAwal?: 'SEMUA' | KategoriDokumenLegal | string;
  namaKategoriMap?: Record<KategoriDokumenLegal, string>;
  tanggalAcuan?: Date | string;
  ambangAlarm?: AmbangTahapAlarm;
  onPilihDokumen?: (doc: DokumenLegal) => void;
  onSinkronDokumenLegacy?: (
    docBaruAtauUbah: DokumenLegal,
    mode: 'tambah' | 'ubah'
  ) => void;
  onCatatAudit?: (aksi: string, objek: string) => void;
}

export const KATEGORI_PERIZINAN_TABS: TabKonfigurasiModul[] = [
  { id: 'SEMUA', label: 'Semua', kategoriFilter: 'SEMUA' },
  {
    id: 'A Legalitas Badan Usaha',
    label: 'A Legalitas Badan Usaha',
    kategoriFilter: 'A Legalitas Badan Usaha',
  },
  {
    id: 'B Lingkungan Hidup & Limbah',
    label: 'B Lingkungan Hidup & Limbah',
    kategoriFilter: 'B Lingkungan Hidup & Limbah',
  },
  {
    id: 'D Aset Tanah/Bangunan/Tata Ruang',
    label: 'D Aset Tanah/Bangunan/Tata Ruang',
    kategoriFilter: 'D Aset Tanah/Bangunan/Tata Ruang',
  },
  {
    id: 'E Ketenagakerjaan & Administrasi',
    label: 'E Ketenagakerjaan & Administrasi',
    kategoriFilter: 'E Ketenagakerjaan & Administrasi',
  },
  {
    id: 'Ekspor-Impor',
    label: 'Ekspor-Impor',
    kategoriFilter: 'Ekspor-Impor',
  },
];

export const CONFIG_MODUL_PERIZINAN: KonfigurasiModulDokumen = {
  modul: 'perizinan',
  judul: 'Inventory Perizinan Terpadu',
  tabs: KATEGORI_PERIZINAN_TABS,
  kolomTambahan: [],
  opsiKategori: KATEGORI_PERIZINAN_TABS.filter((t) => t.id !== 'SEMUA').map(
    (t) => ({
      value: t.id,
      label: t.label,
    })
  ),
  subMenuEntitas: [
    { value: 'PT Indoprima Gemilang', label: 'PT Indoprima Gemilang' },
    ...ENTITAS_PERJANJIAN_SUBMENU.map((e) => ({ value: e, label: e })),
  ],
};

export const CONFIG_MODUL_PERJANJIAN: KonfigurasiModulDokumen = {
  modul: 'perjanjian',
  judul: 'Manajemen Dokumen Perjanjian',
  tabs: [],
  kolomTambahan: [
    {
      id: 'pihak',
      label: 'Pihak Mitra',
      render: (dok) => (
        <span className="font-semibold text-slate-800">{dok.pihak}</span>
      ),
    },
    {
      id: 'jenisPihak',
      label: 'Jenis Pihak',
      render: (dok) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
            dok.jenisPihak === 'Internal Group'
              ? 'bg-blue-50 text-lpro-primary border border-blue-200'
              : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          {dok.jenisPihak || 'Eksternal'}
        </span>
      ),
    },
    {
      id: 'pic',
      label: 'PIC Perjanjian',
      render: (dok) => (
        <span className="font-medium text-slate-700">{dok.picNama}</span>
      ),
    },
  ],
  opsiKategori: [
    {
      value: 'Kerja Sama Pengelolaan Limbah',
      label: 'Kerja Sama Pengelolaan Limbah',
    },
    {
      value: 'Sewa Peralatan & Material Handling',
      label: 'Sewa Peralatan & Material Handling',
    },
    {
      value: 'Kemitraan & Fasilitas Bersama',
      label: 'Kemitraan & Fasilitas Bersama',
    },
    {
      value: 'Pinjam Pakai & Aset Korporat',
      label: 'Pinjam Pakai & Aset Korporat',
    },
    {
      value: 'Pendidikan & Vokasi Eksternal',
      label: 'Pendidikan & Vokasi Eksternal',
    },
  ],
  subMenuEntitas: ENTITAS_PERJANJIAN_SUBMENU.map((ent) => ({
    value: ent,
    label: ent,
  })),
};

export const KATEGORI_IR_INTERNAL_TABS: TabKonfigurasiModul[] = [
  { id: 'SEMUA', label: 'Semua', kategoriFilter: 'SEMUA' },
  {
    id: 'Peraturan Perusahaan/PKB',
    label: 'Peraturan Perusahaan/PKB',
    kategoriFilter: 'Peraturan Perusahaan/PKB',
  },
  { id: 'SK Internal', label: 'SK Internal', kategoriFilter: 'SK Internal' },
  {
    id: 'SOP Kedisiplinan & Personalia',
    label: 'SOP Kedisiplinan & Personalia',
    kategoriFilter: 'SOP Kedisiplinan & Personalia',
  },
  {
    id: 'Template Perjanjian Kerja',
    label: 'Template Perjanjian Kerja',
    kategoriFilter: 'Template Perjanjian Kerja',
  },
  {
    id: 'Kebijakan/Surat Edaran',
    label: 'Kebijakan/Surat Edaran',
    kategoriFilter: 'Kebijakan/Surat Edaran',
  },
];

export const CONFIG_MODUL_IR_INTERNAL: KonfigurasiModulDokumen = {
  modul: 'ir_internal',
  judul: 'Industrial Relation — Internal (Hubungan Kerja di Dalam Perusahaan)',
  tabs: KATEGORI_IR_INTERNAL_TABS,
  kolomTambahan: [
    {
      id: 'unit_divisi_terkait',
      label: 'Unit/Divisi Terkait',
      render: (dok) => (
        <span className="font-semibold text-slate-800">{dok.entitas}</span>
      ),
    },
  ],
  opsiKategori: KATEGORI_IR_INTERNAL_TABS.filter((t) => t.id !== 'SEMUA').map(
    (t) => ({
      value: t.id,
      label: t.label,
    })
  ),
  subMenuEntitas: [
    { value: 'Seluruh Divisi & Plant', label: 'Seluruh Divisi & Plant' },
    {
      value: 'Divisi HRGA & Operasional Plant',
      label: 'Divisi HRGA & Operasional Plant',
    },
    {
      value: 'Divisi Produksi & PPIC (Plant 1 & Plant 2)',
      label: 'Divisi Produksi & PPIC (Plant 1 & Plant 2)',
    },
    {
      value: 'Divisi HR & Seluruh Unit Bisnis',
      label: 'Divisi HR & Seluruh Unit Bisnis',
    },
    { value: 'PT Indoprima Gemilang', label: 'PT Indoprima Gemilang' },
    ...ENTITAS_PERJANJIAN_SUBMENU.map((e) => ({ value: e, label: e })),
  ],
};

export const KATEGORI_IR_EKSTERNAL_TABS: TabKonfigurasiModul[] = [
  { id: 'SEMUA', label: 'Semua', kategoriFilter: 'SEMUA' },
  {
    id: 'Wajib Lapor Ketenagakerjaan',
    label: 'Wajib Lapor Ketenagakerjaan',
    kategoriFilter: 'Wajib Lapor Ketenagakerjaan',
  },
  {
    id: 'Pengesahan/Pencatatan Disnaker',
    label: 'Pengesahan/Pencatatan Disnaker',
    kategoriFilter: 'Pengesahan/Pencatatan Disnaker',
  },
  {
    id: 'LKS Bipartit',
    label: 'LKS Bipartit',
    kategoriFilter: 'LKS Bipartit',
  },
  {
    id: 'Serikat Pekerja',
    label: 'Serikat Pekerja',
    kategoriFilter: 'Serikat Pekerja',
  },
  {
    id: 'Korespondensi/Tanggapan Pemeriksaan',
    label: 'Korespondensi/Tanggapan Pemeriksaan',
    kategoriFilter: 'Korespondensi/Tanggapan Pemeriksaan',
  },
];

export const CONFIG_MODUL_IR_EKSTERNAL: KonfigurasiModulDokumen = {
  modul: 'ir_eksternal',
  judul: 'Industrial Relation — Eksternal (Hubungan dengan Pihak Luar)',
  tabs: KATEGORI_IR_EKSTERNAL_TABS,
  kolomTambahan: [
    {
      id: 'instansi_pihak',
      label: 'Instansi/Pihak',
      render: (dok) => (
        <span className="font-semibold text-slate-800">{dok.pihak}</span>
      ),
    },
    {
      id: 'nomor_surat',
      label: 'Nomor Surat',
      render: (dok) => (
        <span className="font-mono font-semibold text-slate-700">
          {dok.nomor}
        </span>
      ),
    },
    {
      id: 'perihal',
      label: 'Perihal',
      render: (dok) => (
        <span className="text-slate-700">{dok.catatan || dok.judul}</span>
      ),
    },
  ],
  opsiKategori: KATEGORI_IR_EKSTERNAL_TABS.filter((t) => t.id !== 'SEMUA').map(
    (t) => ({
      value: t.id,
      label: t.label,
    })
  ),
  subMenuEntitas: [
    { value: 'PT Indoprima Gemilang', label: 'PT Indoprima Gemilang' },
    ...ENTITAS_PERJANJIAN_SUBMENU.map((e) => ({ value: e, label: e })),
  ],
};

export const KATEGORI_ASET_TABS: TabKonfigurasiModul[] = [
  { id: 'SEMUA', label: 'Semua', kategoriFilter: 'SEMUA' },
  {
    id: 'Sertifikat Tanah (SHM/HGB/HGU)',
    label: 'Sertifikat Tanah (SHM/HGB/HGU)',
    kategoriFilter: 'Sertifikat Tanah (SHM/HGB/HGU)',
  },
  {
    id: 'IMB/PBG & SLF',
    label: 'IMB/PBG & SLF',
    kategoriFilter: 'IMB/PBG & SLF',
  },
  {
    id: 'PBB & Bukti Bayar',
    label: 'PBB & Bukti Bayar',
    kategoriFilter: 'PBB & Bukti Bayar',
  },
  {
    id: 'Akta/Bukti Perolehan',
    label: 'Akta/Bukti Perolehan',
    kategoriFilter: 'Akta/Bukti Perolehan',
  },
  {
    id: 'Gambar Situasi/Denah/Ukur',
    label: 'Gambar Situasi/Denah/Ukur',
    kategoriFilter: 'Gambar Situasi/Denah/Ukur',
  },
  {
    id: 'Perjanjian Sewa/Pinjam Pakai',
    label: 'Perjanjian Sewa/Pinjam Pakai',
    kategoriFilter: 'Perjanjian Sewa/Pinjam Pakai',
  },
  {
    id: 'Dokumen sengketa/klaim',
    label: 'Dokumen sengketa/klaim',
    kategoriFilter: 'Dokumen sengketa/klaim',
  },
];

export const CONFIG_MODUL_ASET: KonfigurasiModulDokumen = {
  modul: 'aset',
  judul: 'Asset Management — Dokumen Legalitas & Penguasaan Lokasi',
  tabs: KATEGORI_ASET_TABS,
  kolomTambahan: [
    {
      id: 'lokasi_aset',
      label: 'Lokasi Aset',
      render: (dok) => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-lpro-primary border border-blue-200 text-[11px] font-bold">
          <MapPin className="w-3 h-3" />
          <span>{dok.entitas}</span>
        </span>
      ),
    },
  ],
  opsiKategori: KATEGORI_ASET_TABS.filter((t) => t.id !== 'SEMUA').map((t) => ({
    value: t.id,
    label: t.label,
  })),
  subMenuEntitas: [
    { value: 'PT Indoprima Gemilang', label: 'PT Indoprima Gemilang' },
    ...ENTITAS_PERJANJIAN_SUBMENU.map((e) => ({ value: e, label: e })),
  ],
};

const BARIS_PER_HALAMAN = 10;

function cocokKategoriPerizinan(
  kategoriDok: string,
  filterKat: string
): boolean {
  if (!filterKat || filterKat === 'SEMUA') return true;
  const dokNorm = (kategoriDok || '').trim().toLowerCase();
  const filterNorm = filterKat.trim().toLowerCase();
  if (dokNorm === filterNorm) return true;
  // Dukungan pencocokan kode singkat ('A', 'B', 'D', 'E', 'EI') terhadap label penuh
  const prefixDok = dokNorm.split(' ')[0];
  const prefixFilter = filterNorm.split(' ')[0];
  return prefixDok === prefixFilter;
}

export const ModulDokumen: React.FC<ModulDokumenProps> = ({
  config,
  entitas,
  lokasiAsetId,
  onPilihLokasiAset,
  onBukaLokasiAset,
  kategoriAwal = 'SEMUA',
  namaKategoriMap = INITIAL_CATEGORY_NAMES,
  tanggalAcuan = '2026-10-29',
  ambangAlarm = DEFAULT_AMBANG_TAHAP_ALARM,
  onPilihDokumen,
  onSinkronDokumenLegacy,
  onCatatAudit,
}) => {
  void namaKategoriMap;
  const akses = useAkses();
  const { daftarLokasi, tambahLokasi, ubahLokasi } = useLokasiStore();
  const {
    daftarTerpaduTerhitung,
    ambangAkanExpired,
    isLoading,
    error,
    setError,
    muatUlang,
    setTidakBerlaku,
    arsipkan,
    ubahLokasiAset,
  } = useDokumenStore(tanggalAcuan, ambangAlarm);

  const konfigurasiAktif = useMemo<KonfigurasiModulDokumen>(() => {
    if (config) return config;
    return CONFIG_MODUL_PERIZINAN;
  }, [config]);

  const mapNamaLokasiById = useMemo(() => {
    const map: Record<string, string> = {};
    daftarLokasi.forEach((l) => {
      map[l.id] = l.nama;
    });
    return map;
  }, [daftarLokasi]);

  const lokasiAktifObj = useMemo(() => {
    if (
      konfigurasiAktif.modul !== 'aset' ||
      !lokasiAsetId ||
      lokasiAsetId === 'SEMUA'
    ) {
      return null;
    }
    return daftarLokasi.find((l) => l.id === lokasiAsetId) ?? null;
  }, [konfigurasiAktif.modul, lokasiAsetId, daftarLokasi]);

  const [tabHalamanLokasi, setTabHalamanLokasi] = useState<
    'DOKUMEN_ASET' | 'PERIZINAN_TERKAIT' | 'PERJANJIAN_TERKAIT' | 'RINGKASAN'
  >('DOKUMEN_ASET');

  // Modal Tambah/Ubah Master Lokasi Aset
  const [modalLokasiMode, setModalLokasiMode] = useState<
    null | 'tambah' | 'ubah'
  >(null);
  const [formNamaLokasi, setFormNamaLokasi] = useState<string>('');
  const [formStatusPenguasaan, setFormStatusPenguasaan] =
    useState<StatusPenguasaanLokasi>('Belum Diisi');
  const [formLuasM2, setFormLuasM2] = useState<string>('');
  const [formAlamatLokasi, setFormAlamatLokasi] = useState<string>('');
  const [formPlantTerkait, setFormPlantTerkait] = useState<string>('');
  const [formCatatanLokasi, setFormCatatanLokasi] = useState<string>('');
  const [errorFormLokasi, setErrorFormLokasi] = useState<string | null>(null);

  // Modal Upload lintas modul dari tab Perizinan Terkait / Perjanjian Terkait di halaman lokasi
  const [uploadLintasModul, setUploadLintasModul] = useState<
    null | 'perizinan' | 'perjanjian'
  >(null);

  const [filterStatus, setFilterStatus] = useState<'SEMUA' | StatusDokumenFondasi>(
    'SEMUA'
  );
  const [filterKategori, setFilterKategori] = useState<string>(
    kategoriAwal && kategoriAwal !== 'SEMUA' ? kategoriAwal : 'SEMUA'
  );
  const [filterEntitas, setFilterEntitas] = useState<string>(
    entitas && entitas !== 'SEMUA' ? entitas : 'SEMUA'
  );
  const [kataKunci, setKataKunci] = useState<string>('');
  const [halamanSaatIni, setHalamanSaatIni] = useState<number>(1);

  // Sinkronkan prop entitas dari sub-sub menu accordion (misal: Plant 1, Plant 5, dll.)
  React.useEffect(() => {
    if (entitas !== undefined) {
      setFilterEntitas(entitas && entitas !== 'SEMUA' ? entitas : 'SEMUA');
      setHalamanSaatIni(1);
    }
  }, [entitas]);

  React.useEffect(() => {
    setHalamanSaatIni(1);
    if (!lokasiAsetId || lokasiAsetId === 'SEMUA') {
      setTabHalamanLokasi('DOKUMEN_ASET');
    }
  }, [lokasiAsetId]);

  // Drawer Detail Dokumen
  const [idDrawerTerbuka, setIdDrawerTerbuka] = useState<string | null>(null);
  const [tampilkanPratinjauFile, setTampilkanPratinjauFile] =
    useState<boolean>(false);
  const [tabDrawerAktif, setTabDrawerAktif] = useState<
    'RINGKASAN' | 'DOKUMEN_TERKAIT'
  >('RINGKASAN');

  // Modal Tambah / Perpanjang / Tidak Berlaku / Arsip
  const [modalMode, setModalMode] = useState<
    null | 'tambah' | 'perpanjang' | 'tidak_berlaku' | 'arsip'
  >(null);
  const [targetDokumenAksi, setTargetDokumenAksi] =
    useState<DokumenTerpaduTerhitung | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState<boolean>(false);
  const [pesanSukses, setPesanSukses] = useState<string | null>(null);
  const [pesanErrorForm, setPesanErrorForm] = useState<string | null>(null);

  // Form Tidak Berlaku & Arsip
  const [alasanAksi, setAlasanAksi] = useState<string>('');
  const [tanggalTidakBerlaku, setTanggalTidakBerlaku] =
    useState<string>('2026-10-29');

  // Hasil uji dev-only
  const hasilUjiDev = useMemo(() => {
    const ujiStatus = jalankanUjiHitungStatusDev();
    const ujiUpload = jalankanUjiUploadDokumenDev();
    const ujiSambungan = jalankanUjiSambunganPerizinanPerjanjianDev(
      tanggalAcuan,
      ambangAkanExpired
    );
    return {
      lulusSemua:
        ujiStatus.lulusSemua &&
        ujiUpload.lulusSemua &&
        ujiSambungan.lulusSemua,
      gagal: [
        ...ujiStatus.gagal,
        ...ujiUpload.gagal,
        ...ujiSambungan.gagal,
      ],
    };
  }, [tanggalAcuan, ambangAkanExpired]);

  // Dokumen aktif (tidak diarsipkan) untuk modul ini (dan entitas/lokasi prop jika dipilih dari sub-sub menu)
  const dokumenModulAktif = useMemo(() => {
    return daftarTerpaduTerhitung.filter((d) => {
      if (d.modul !== konfigurasiAktif.modul || d.diarsipkan) return false;
      if (
        konfigurasiAktif.modul === 'aset' &&
        lokasiAsetId &&
        lokasiAsetId !== 'SEMUA'
      ) {
        if (d.lokasiAsetId !== lokasiAsetId) return false;
      }
      if (entitas && entitas !== 'SEMUA' && d.entitas !== entitas) return false;
      return true;
    });
  }, [
    daftarTerpaduTerhitung,
    konfigurasiAktif.modul,
    entitas,
    lokasiAsetId,
  ]);

  // Data Terkait & Indikator untuk Halaman Lokasi Spesifik
  const perizinanTerkaitLokasi = useMemo(() => {
    if (!lokasiAktifObj) return [];
    return daftarTerpaduTerhitung
      .filter(
        (d) =>
          d.modul === 'perizinan' &&
          !d.diarsipkan &&
          d.lokasiAsetId === lokasiAktifObj.id
      )
      .sort((a, b) => (a.sisaHari ?? 999999) - (b.sisaHari ?? 999999));
  }, [daftarTerpaduTerhitung, lokasiAktifObj]);

  const perjanjianTerkaitLokasi = useMemo(() => {
    if (!lokasiAktifObj) return [];
    return daftarTerpaduTerhitung
      .filter(
        (d) =>
          d.modul === 'perjanjian' &&
          !d.diarsipkan &&
          d.lokasiAsetId === lokasiAktifObj.id
      )
      .sort((a, b) => (a.sisaHari ?? 999999) - (b.sisaHari ?? 999999));
  }, [daftarTerpaduTerhitung, lokasiAktifObj]);

  const indikatorLokasiAktif = useMemo(() => {
    if (!lokasiAktifObj) return null;
    return hitungIndikatorLokasi(
      lokasiAktifObj.id,
      daftarTerpaduTerhitung,
      tanggalAcuan,
      ambangAkanExpired
    );
  }, [
    lokasiAktifObj,
    daftarTerpaduTerhitung,
    tanggalAcuan,
    ambangAkanExpired,
  ]);

  const daftarPerluPerhatianLokasi = useMemo(() => {
    if (!lokasiAktifObj) return [];
    return daftarTerpaduTerhitung
      .filter(
        (d) =>
          !d.diarsipkan &&
          d.lokasiAsetId === lokasiAktifObj.id &&
          (d.modul === 'aset' ||
            d.modul === 'perizinan' ||
            d.modul === 'perjanjian') &&
          (d.status === 'expired' ||
            d.status === 'akan_expired' ||
            d.status === 'belum_diajukan')
      )
      .sort((a, b) => (a.sisaHari ?? 999999) - (b.sisaHari ?? 999999));
  }, [daftarTerpaduTerhitung, lokasiAktifObj]);

  // 6 Kartu Ringkasan (Total + 5 Status; dokumen diarsipkan tidak dihitung)
  const ringkasanKartu = useMemo(() => {
    const hitung: Record<StatusDokumenFondasi, number> = {
      aktif: 0,
      akan_expired: 0,
      expired: 0,
      belum_diajukan: 0,
      tidak_berlaku: 0,
    };
    dokumenModulAktif.forEach((d) => {
      hitung[d.status] = (hitung[d.status] || 0) + 1;
    });
    return {
      total: dokumenModulAktif.length,
      ...hitung,
    };
  }, [dokumenModulAktif]);

  // Daftar tersaring & urut sisa hari menaik
  const daftarTersaringUrut = useMemo(() => {
    const q = kataKunci.trim().toLowerCase();
    const tersaring = dokumenModulAktif.filter((d) => {
      if (filterStatus !== 'SEMUA' && d.status !== filterStatus) return false;
      if (
        filterKategori !== 'SEMUA' &&
        !cocokKategoriPerizinan(d.kategori, filterKategori)
      ) {
        return false;
      }
      if (filterEntitas !== 'SEMUA' && d.entitas !== filterEntitas) return false;
      if (q) {
        return (
          d.kode.toLowerCase().includes(q) ||
          d.judul.toLowerCase().includes(q) ||
          d.nomor.toLowerCase().includes(q) ||
          d.pihak.toLowerCase().includes(q) ||
          d.entitas.toLowerCase().includes(q) ||
          d.picNama.toLowerCase().includes(q)
        );
      }
      return true;
    });

    // Urut sisa hari menaik (dokumen dengan sisaHari angka diurutkan terkecil ke terbesar; null di bawah)
    return [...tersaring].sort((a, b) => {
      const sA = a.sisaHari;
      const sB = b.sisaHari;
      if (sA === null && sB === null) return a.kode.localeCompare(b.kode);
      if (sA === null) return 1;
      if (sB === null) return -1;
      if (sA !== sB) return sA - sB;
      return a.kode.localeCompare(b.kode);
    });
  }, [
    dokumenModulAktif,
    filterStatus,
    filterKategori,
    filterEntitas,
    kataKunci,
  ]);

  const totalHalaman = Math.max(
    1,
    Math.ceil(daftarTersaringUrut.length / BARIS_PER_HALAMAN)
  );
  const halamanAman = Math.min(halamanSaatIni, totalHalaman);

  const barisHalamanIni = useMemo(() => {
    const mulai = (halamanAman - 1) * BARIS_PER_HALAMAN;
    return daftarTersaringUrut.slice(mulai, mulai + BARIS_PER_HALAMAN);
  }, [daftarTersaringUrut, halamanAman]);

  const dokumenDrawer = useMemo(() => {
    if (!idDrawerTerbuka) return null;
    return (
      daftarTerpaduTerhitung.find(
        (d) => d.id === idDrawerTerbuka || d.kode === idDrawerTerbuka
      ) ?? null
    );
  }, [daftarTerpaduTerhitung, idDrawerTerbuka]);

  const daftarDokumenTerkaitDrawer = useMemo<DokumenTerpaduTerhitung[]>(() => {
    if (!dokumenDrawer) return [];
    const targetRef = dokumenDrawer.terkaitId?.trim() || null;
    return daftarTerpaduTerhitung.filter((d) => {
      if (d.id === dokumenDrawer.id || d.diarsipkan) return false;
      const cocokArahKeluar =
        targetRef !== null && (d.kode === targetRef || d.id === targetRef);
      const cocokArahMasuk =
        d.terkaitId !== null &&
        (d.terkaitId === dokumenDrawer.kode || d.terkaitId === dokumenDrawer.id);
      return cocokArahKeluar || cocokArahMasuk;
    });
  }, [daftarTerpaduTerhitung, dokumenDrawer]);

  const resetKeHalamanSatu = () => setHalamanSaatIni(1);

  const handleKlikKartuStatus = (status: 'SEMUA' | StatusDokumenFondasi) => {
    setFilterStatus((prev) =>
      prev === status && status !== 'SEMUA' ? 'SEMUA' : status
    );
    resetKeHalamanSatu();
  };

  const bukaModalTambahBaru = () => {
    if (!akses.canTambah) return;
    setPesanErrorForm(null);
    setTargetDokumenAksi(null);
    setModalMode('tambah');
  };

  const bukaModalPerpanjang = (dok: DokumenTerpaduTerhitung) => {
    if (!akses.canPerpanjang) return;
    setPesanErrorForm(null);
    setTargetDokumenAksi(dok);
    setModalMode('perpanjang');
  };

  const bukaModalTidakBerlaku = (dok: DokumenTerpaduTerhitung) => {
    if (!akses.aksesPenuh) return;
    setPesanErrorForm(null);
    setTargetDokumenAksi(dok);
    setAlasanAksi(dok.tidakBerlaku?.alasan || '');
    setTanggalTidakBerlaku(dok.tidakBerlaku?.tanggal || '2026-10-29');
    setModalMode('tidak_berlaku');
  };

  const bukaModalArsip = (dok: DokumenTerpaduTerhitung) => {
    if (!akses.aksesPenuh) return;
    setPesanErrorForm(null);
    setTargetDokumenAksi(dok);
    setAlasanAksi('');
    setModalMode('arsip');
  };

  const handleSuksesUploadSimpan = (
    dokTersimpan: DokumenTerpadu,
    aksi: 'baru' | 'perpanjangan',
    pesanToast: string
  ) => {
    const legacyDoc = adaptDokumenTerpaduKeLegacy(
      dokTersimpan,
      tanggalAcuan,
      ambangAlarm
    );
    onSinkronDokumenLegacy?.(
      legacyDoc,
      aksi === 'baru' ? 'tambah' : 'ubah'
    );
    setPesanSukses(pesanToast);
    setModalMode(null);
    setTargetDokumenAksi(null);
    // Buka detail dokumen otomatis sesuai spesifikasi
    setIdDrawerTerbuka(dokTersimpan.id);
    setTampilkanPratinjauFile(false);
  };

  const handleSimpanTidakBerlaku = (e: React.FormEvent) => {
    e.preventDefault();
    if (sedangMenyimpan || !targetDokumenAksi) return;
    const sedangTidakBerlaku = Boolean(targetDokumenAksi.tidakBerlaku?.aktif);
    if (!sedangTidakBerlaku && !alasanAksi.trim()) {
      setPesanErrorForm('Alasan penetapan tidak berlaku wajib diisi.');
      return;
    }

    setSedangMenyimpan(true);
    setTimeout(() => {
      try {
        const hasil = setTidakBerlaku(targetDokumenAksi.id, {
          aktif: !sedangTidakBerlaku,
          alasan: alasanAksi.trim(),
          tanggal: tanggalTidakBerlaku,
        });
        if (hasil) {
          const legacyDoc = adaptDokumenTerpaduKeLegacy(
            hasil,
            tanggalAcuan,
            ambangAlarm
          );
          onSinkronDokumenLegacy?.(legacyDoc, 'ubah');
          onCatatAudit?.(
            'UBAH_DATA',
            `Mengubah status berlaku [${hasil.kode}] menjadi ${
              hasil.tidakBerlaku?.aktif ? 'Tidak Berlaku' : 'Berlaku Kembali'
            }`
          );
          setPesanSukses(
            `Status berlaku dokumen [${hasil.kode}] berhasil diperbarui.`
          );
        }
        setModalMode(null);
      } finally {
        setSedangMenyimpan(false);
      }
    }, 180);
  };

  const handleSimpanArsip = (e: React.FormEvent) => {
    e.preventDefault();
    if (sedangMenyimpan || !targetDokumenAksi) return;
    if (!alasanAksi.trim()) {
      setPesanErrorForm('Alasan pengarsipan wajib diisi.');
      return;
    }

    setSedangMenyimpan(true);
    setTimeout(() => {
      try {
        const hasil = arsipkan(
          targetDokumenAksi.id,
          alasanAksi.trim(),
          akses.nama
        );
        if (hasil) {
          onCatatAudit?.(
            'ARSIP_DOKUMEN',
            `Mengarsipkan dokumen [${hasil.kode}] ${hasil.judul}: ${alasanAksi.trim()}`
          );
          setPesanSukses(
            `Dokumen [${hasil.kode}] telah diarsipkan dan dikeluarkan dari perhitungan.`
          );
          if (idDrawerTerbuka === targetDokumenAksi.id) {
            setIdDrawerTerbuka(null);
          }
        }
        setModalMode(null);
      } finally {
        setSedangMenyimpan(false);
      }
    }, 180);
  };

  const bukaModalTambahLokasi = () => {
    if (!akses.aksesPenuh) return;
    setErrorFormLokasi(null);
    setFormNamaLokasi('');
    setFormStatusPenguasaan('Belum Diisi');
    setFormLuasM2('');
    setFormAlamatLokasi('');
    setFormPlantTerkait('');
    setFormCatatanLokasi('');
    setModalLokasiMode('tambah');
  };

  const bukaModalUbahLokasi = () => {
    if (!akses.aksesPenuh || !lokasiAktifObj) return;
    setErrorFormLokasi(null);
    setFormNamaLokasi(lokasiAktifObj.nama);
    setFormStatusPenguasaan(lokasiAktifObj.statusPenguasaan);
    setFormLuasM2(
      lokasiAktifObj.luasM2 !== null ? String(lokasiAktifObj.luasM2) : ''
    );
    setFormAlamatLokasi(lokasiAktifObj.alamat || '');
    setFormPlantTerkait(lokasiAktifObj.plantTerkait || '');
    setFormCatatanLokasi(lokasiAktifObj.catatan || '');
    setModalLokasiMode('ubah');
  };

  const handleSimpanFormLokasi = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFormLokasi(null);
    try {
      const luasParsed = formLuasM2.trim() ? Number(formLuasM2) : null;
      if (modalLokasiMode === 'tambah') {
        const baru = tambahLokasi({
          nama: formNamaLokasi,
          statusPenguasaan: formStatusPenguasaan,
          luasM2: luasParsed,
          alamat: formAlamatLokasi,
          plantTerkait: formPlantTerkait,
          catatan: formCatatanLokasi,
        });
        setPesanSukses(`Lokasi aset "${baru.nama}" berhasil ditambahkan.`);
        onPilihLokasiAset?.(baru.id);
      } else if (modalLokasiMode === 'ubah' && lokasiAktifObj) {
        const ubah = ubahLokasi(lokasiAktifObj.id, {
          nama: formNamaLokasi,
          statusPenguasaan: formStatusPenguasaan,
          luasM2: luasParsed,
          alamat: formAlamatLokasi,
          plantTerkait: formPlantTerkait,
          catatan: formCatatanLokasi,
        });
        if (ubah) {
          setPesanSukses(`Metadata lokasi "${ubah.nama}" berhasil diperbarui.`);
        }
      }
      setModalLokasiMode(null);
    } catch (err) {
      setErrorFormLokasi(
        err instanceof Error ? err.message : 'Gagal menyimpan lokasi aset.'
      );
    }
  };

  const entitasDefaultModal =
    konfigurasiAktif.modul === 'aset' && lokasiAktifObj
      ? lokasiAktifObj.nama
      : entitas && entitas !== 'SEMUA'
      ? entitas
      : filterEntitas !== 'SEMUA'
      ? filterEntitas
      : konfigurasiAktif.subMenuEntitas?.[0]?.value || 'PT Indoprima Gemilang';

  const kategoriDefaultModal =
    filterKategori !== 'SEMUA'
      ? filterKategori
      : konfigurasiAktif.opsiKategori?.[0]?.value || 'A Legalitas Badan Usaha';

  const tampilkanKontenUtamaDokumen =
    konfigurasiAktif.modul !== 'aset' ||
    !lokasiAktifObj ||
    tabHalamanLokasi === 'DOKUMEN_ASET';

  return (
    <div className="space-y-4">
      {/* HEADER LOKASI ASET (Khusus Modul Asset Management) */}
      {konfigurasiAktif.modul === 'aset' && (
        <div className="bg-white rounded-xl border border-lpro-border p-4 shadow-xs space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-lpro-primary text-white text-[11px] font-bold">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Master Lokasi Aset ({daftarLokasi.length} Lokasi)</span>
                </span>
                {lokasiAktifObj ? (
                  <>
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-lpro-primary border border-blue-200 text-[11px] font-bold">
                      Status Penguasaan: {lokasiAktifObj.statusPenguasaan}
                    </span>
                    {indikatorLokasiAktif && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${indikatorLokasiAktif.badgeClass}`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${indikatorLokasiAktif.dotClass}`}
                        />
                        <span>
                          Indikator: {indikatorLokasiAktif.label} (Perlu Perhatian:{' '}
                          {indikatorLokasiAktif.perluPerhatian})
                        </span>
                      </span>
                    )}
                  </>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                    Mode Tampilan: Semua Lokasi Gabungan
                  </span>
                )}
              </div>

              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-lpro-primary shrink-0" />
                <span>
                  {lokasiAktifObj
                    ? `Lokasi Aset: ${lokasiAktifObj.nama}`
                    : 'Semua Lokasi Aset PT Indoprima Gemilang'}
                </span>
              </h2>

              {lokasiAktifObj && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400">Alamat:</span>{' '}
                    <strong className="text-slate-800">
                      {lokasiAktifObj.alamat || 'Belum diisi'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Luas Tanah/Bangunan:</span>{' '}
                    <strong className="text-slate-800">
                      {lokasiAktifObj.luasM2 !== null
                        ? `${lokasiAktifObj.luasM2.toLocaleString('id-ID')} m²`
                        : 'Belum diisi'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Plant / Catatan:</span>{' '}
                    <strong className="text-slate-800">
                      {lokasiAktifObj.plantTerkait ||
                        lokasiAktifObj.catatan ||
                        '-'}
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {akses.aksesPenuh && lokasiAktifObj && (
                <button
                  type="button"
                  onClick={bukaModalUbahLokasi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-lpro-primary" />
                  <span>Ubah Lokasi</span>
                </button>
              )}
              {akses.aksesPenuh && (
                <button
                  type="button"
                  onClick={bukaModalTambahLokasi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-lpro-primary bg-lpro-primary-tint hover:bg-blue-100 text-lpro-primary text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Tambah Lokasi</span>
                </button>
              )}
            </div>
          </div>

          {/* 4 TAB HALAMAN LOKASI (Hanya saat satu lokasi spesifik dipilih) */}
          {lokasiAktifObj && (
            <div className="pt-2 border-t border-slate-200 flex items-center gap-1.5 flex-wrap">
              {[
                {
                  id: 'DOKUMEN_ASET' as const,
                  label: `Dokumen Aset (${dokumenModulAktif.length})`,
                },
                {
                  id: 'PERIZINAN_TERKAIT' as const,
                  label: `Perizinan Terkait (${perizinanTerkaitLokasi.length})`,
                },
                {
                  id: 'PERJANJIAN_TERKAIT' as const,
                  label: `Perjanjian Terkait (${perjanjianTerkaitLokasi.length})`,
                },
                {
                  id: 'RINGKASAN' as const,
                  label: `Ringkasan (${indikatorLokasiAktif?.total ?? 0})`,
                },
              ].map((t) => {
                const aktif = tabHalamanLokasi === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTabHalamanLokasi(t.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      aktif
                        ? 'bg-lpro-primary text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB PERIZINAN TERKAIT / PERJANJIAN TERKAIT (Baca-Saja + Tombol + Tambah) */}
      {konfigurasiAktif.modul === 'aset' &&
        lokasiAktifObj &&
        (tabHalamanLokasi === 'PERIZINAN_TERKAIT' ||
          tabHalamanLokasi === 'PERJANJIAN_TERKAIT') && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {tabHalamanLokasi === 'PERIZINAN_TERKAIT'
                    ? `Perizinan Terkait Lokasi: ${lokasiAktifObj.nama}`
                    : `Perjanjian Terkait Lokasi: ${lokasiAktifObj.nama}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Menampilkan dokumen dari store yang sama dengan filter{' '}
                  <code className="font-mono">
                    lokasiAsetId = &quot;{lokasiAktifObj.id}&quot;
                  </code>
                  . Klik baris untuk membuka detail dokumen asal.
                </p>
              </div>
              {akses.canTambah && (
                <button
                  type="button"
                  onClick={() =>
                    setUploadLintasModul(
                      tabHalamanLokasi === 'PERIZINAN_TERKAIT'
                        ? 'perizinan'
                        : 'perjanjian'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    + Tambah{' '}
                    {tabHalamanLokasi === 'PERIZINAN_TERKAIT'
                      ? 'Perizinan'
                      : 'Perjanjian'}{' '}
                    di Lokasi Ini
                  </span>
                </button>
              )}
            </div>

            {(() => {
              const daftarTerkait =
                tabHalamanLokasi === 'PERIZINAN_TERKAIT'
                  ? perizinanTerkaitLokasi
                  : perjanjianTerkaitLokasi;
              if (daftarTerkait.length === 0) {
                return (
                  <div className="p-10 text-center space-y-2">
                    <FileText className="w-6 h-6 text-slate-400 mx-auto" />
                    <div className="text-sm font-bold text-slate-800">
                      Belum Ada{' '}
                      {tabHalamanLokasi === 'PERIZINAN_TERKAIT'
                        ? 'Perizinan'
                        : 'Perjanjian'}{' '}
                      yang Dipetakan ke {lokasiAktifObj.nama}
                    </div>
                    <p className="text-xs text-slate-500">
                      Gunakan tombol + Tambah di atas atau petakan dokumen
                      existing dari detail dokumen asal.
                    </p>
                  </div>
                );
              }
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                        <th className="py-3 px-3.5 w-20">Kode</th>
                        <th className="py-3 px-3.5">Judul</th>
                        <th className="py-3 px-3.5">Kategori / Entitas</th>
                        <th className="py-3 px-3.5">Pihak</th>
                        <th className="py-3 px-3.5">Nomor</th>
                        <th className="py-3 px-3.5">Berakhir</th>
                        <th className="py-3 px-3.5">Sisa Hari</th>
                        <th className="py-3 px-3.5">Status</th>
                        <th className="py-3 px-3.5">PIC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {daftarTerkait.map((dok) => (
                        <tr
                          key={dok.id}
                          onClick={() => {
                            setIdDrawerTerbuka(dok.id);
                            setTampilkanPratinjauFile(false);
                          }}
                          className="hover:bg-lpro-primary-tint/50 transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-3.5 font-mono font-bold text-lpro-primary">
                            {dok.kode}
                          </td>
                          <td className="py-3 px-3.5 font-semibold text-slate-900">
                            {dok.judul}
                          </td>
                          <td className="py-3 px-3.5 text-slate-700">
                            <div className="font-semibold">{dok.kategori}</div>
                            <div className="text-[11px] text-slate-500">
                              {dok.entitas}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-slate-700">
                            {dok.pihak}
                          </td>
                          <td className="py-3 px-3.5 font-mono text-slate-700">
                            {dok.nomor}
                          </td>
                          <td className="py-3 px-3.5 font-mono text-slate-700">
                            {dok.tanpaBatasWaktu
                              ? 'Tanpa Batas Waktu'
                              : formatTanggalTampil(dok.tanggalBerakhir)}
                          </td>
                          <td className="py-3 px-3.5 font-mono font-bold">
                            {dok.tanpaBatasWaktu
                              ? 'Tetap'
                              : dok.sisaHari !== null
                              ? `${dok.sisaHari} hari`
                              : '-'}
                          </td>
                          <td className="py-3 px-3.5">
                            <StatusBadge status={dok.status} />
                          </td>
                          <td className="py-3 px-3.5 text-slate-700">
                            {dok.picNama}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        )}

      {/* TAB RINGKASAN LOKASI (6 Kartu Gabungan dari 3 Modul + Indikator + Perlu Perhatian) */}
      {konfigurasiAktif.modul === 'aset' &&
        lokasiAktifObj &&
        indikatorLokasiAktif &&
        tabHalamanLokasi === 'RINGKASAN' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Ringkasan Gabungan 3 Modul — {lokasiAktifObj.nama}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Menggabungkan Dokumen Aset, Perizinan Terkait, dan Perjanjian
                    Terkait pada lokasi ini tanpa duplikasi data.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${indikatorLokasiAktif.badgeClass}`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${indikatorLokasiAktif.dotClass}`}
                  />
                  <span>
                    Indikator Kesehatan: {indikatorLokasiAktif.label}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/40">
                  <div className="text-[11px] font-bold text-slate-600">
                    Total Gabungan
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
                    {indikatorLokasiAktif.total}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Aset + Izin + Perjanjian
                  </div>
                </div>
                {URUTAN_STATUS_FONDASI.map((st) => {
                  const meta = STATUS_META[st];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={st}
                      className={`p-3.5 rounded-xl border bg-white ${meta.cardBorderClass}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">
                          {meta.label}
                        </span>
                        <Icon
                          className={`w-4 h-4 shrink-0 ${meta.iconColorClass}`}
                        />
                      </div>
                      <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
                        {indikatorLokasiAktif[st]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daftar Perlu Perhatian (Expired + Akan Expired + Belum Diajukan) */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-amber-50/40 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Perlu Perhatian di Lokasi Ini ({indikatorLokasiAktif.perluPerhatian})
                  </h4>
                  <p className="text-xs text-slate-500">
                    Dokumen berstatus Expired, Akan Expired, atau Belum Diajukan.
                    Klik baris untuk melihat detail.
                  </p>
                </div>
              </div>
              {daftarPerluPerhatianLokasi.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Tidak ada dokumen yang perlu perhatian pada lokasi ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {daftarPerluPerhatianLokasi.map((dok) => (
                    <button
                      key={dok.id}
                      type="button"
                      onClick={() => {
                        setIdDrawerTerbuka(dok.id);
                        setTampilkanPratinjauFile(false);
                      }}
                      className="w-full text-left p-3.5 hover:bg-blue-50/40 flex items-center justify-between gap-3 text-xs cursor-pointer"
                    >
                      <div>
                        <span className="font-mono font-bold text-lpro-primary mr-2">
                          [{dok.kode}]
                        </span>
                        <span className="font-bold text-slate-900">
                          {dok.judul}
                        </span>
                        <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                          {dok.modul}
                        </span>
                      </div>
                      <StatusBadge status={dok.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      {tampilkanKontenUtamaDokumen && (
        <>
          {/* Header Modul + Info Ambang & Akses */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-[11px] font-bold uppercase tracking-wider">
                  Modul: {konfigurasiAktif.modul.toUpperCase()}
                </span>
                {entitas && entitas !== 'SEMUA' && (
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-lpro-primary border border-blue-200 text-[11px] font-bold">
                    Entitas: {entitas}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                  Ambang Akan Expired: {ambangAkanExpired} hari
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                  Uji Dev:{' '}
                  {hasilUjiDev.lulusSemua
                    ? 'Lulus Semua (0 Gagal)'
                    : `${hasilUjiDev.gagal.length} Gagal`}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
                {konfigurasiAktif.judul}
                {lokasiAktifObj
                  ? ` — ${lokasiAktifObj.nama}`
                  : entitas && entitas !== 'SEMUA'
                  ? ` — ${entitas}`
                  : ''}
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={muatUlang}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
                <span>Segarkan</span>
              </button>

              {akses.canTambah && (
                <button
                  type="button"
                  onClick={bukaModalTambahBaru}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Tambah</span>
                </button>
              )}
            </div>
          </div>

      {/* 6 KARTU RINGKASAN (Total + 5 Status; klik kartu = filter) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          type="button"
          onClick={() => handleKlikKartuStatus('SEMUA')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
            filterStatus === 'SEMUA'
              ? 'bg-lpro-primary-tint border-lpro-primary ring-1 ring-lpro-primary'
              : 'bg-white border-slate-200 hover:border-lpro-primary/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-600">
              Total Dokumen
            </span>
            <Layers className="w-4 h-4 text-lpro-primary shrink-0" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
            {ringkasanKartu.total}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Klik untuk tampilkan semua
          </div>
        </button>

        {URUTAN_STATUS_FONDASI.map((kodeStatus) => {
          const meta = STATUS_META[kodeStatus];
          const Icon = meta.icon;
          const aktif = filterStatus === kodeStatus;
          const jumlah = ringkasanKartu[kodeStatus] ?? 0;

          return (
            <button
              key={kodeStatus}
              type="button"
              onClick={() => handleKlikKartuStatus(kodeStatus)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer bg-white ${
                aktif ? meta.cardActiveClass : meta.cardBorderClass
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700 truncate">
                  {meta.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${meta.iconColorClass}`} />
              </div>
              <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
                {jumlah}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {aktif ? 'Filter aktif (klik reset)' : 'Klik untuk filter'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabs Kategori jika tersedia di config */}
      {konfigurasiAktif.tabs && konfigurasiAktif.tabs.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-2 flex items-center gap-1.5 overflow-x-auto">
          {konfigurasiAktif.tabs.map((tab) => {
            const nilaiKat = tab.kategoriFilter ?? tab.id;
            const sedangAktif = filterKategori === nilaiKat;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterKategori(nilaiKat);
                  resetKeHalamanSatu();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  sedangAktif
                    ? 'bg-lpro-primary text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* FILTER BAR (status, kategori/entitas, pencarian) */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={kataKunci}
            onChange={(e) => {
              setKataKunci(e.target.value);
              resetKeHalamanSatu();
            }}
            placeholder="Cari kode, judul, nomor, pihak, PIC..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-lpro-primary font-medium text-slate-900"
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value as 'SEMUA' | StatusDokumenFondasi);
            resetKeHalamanSatu();
          }}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-lpro-primary cursor-pointer"
        >
          <option value="SEMUA">Semua Status (5 Status)</option>
          {URUTAN_STATUS_FONDASI.map((st) => (
            <option key={st} value={st}>
              {STATUS_META[st].label}
            </option>
          ))}
        </select>

        <select
          value={filterKategori}
          onChange={(e) => {
            setFilterKategori(e.target.value);
            resetKeHalamanSatu();
          }}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-lpro-primary cursor-pointer"
        >
          <option value="SEMUA">Semua Kategori</option>
          {(konfigurasiAktif.opsiKategori || []).map((kat) => (
            <option key={kat.value} value={kat.value}>
              {kat.label}
            </option>
          ))}
        </select>

        <select
          value={filterEntitas}
          onChange={(e) => {
            setFilterEntitas(e.target.value);
            resetKeHalamanSatu();
          }}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-lpro-primary cursor-pointer"
        >
          <option value="SEMUA">Semua Entitas / Lokasi</option>
          {(konfigurasiAktif.subMenuEntitas || []).map((ent) => (
            <option key={ent.value} value={ent.value}>
              {ent.label}
            </option>
          ))}
        </select>
      </div>

      {/* Notifikasi Sukses & Error */}
      {pesanSukses && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{pesanSukses}</span>
          </div>
          <button
            type="button"
            onClick={() => setPesanSukses(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-700 hover:text-rose-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TABEL DOKUMEN (urut sisa hari menaik, 10 baris/halaman) */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center space-y-2.5">
            <RefreshCw className="w-6 h-6 text-lpro-primary animate-spin mx-auto" />
            <div className="text-sm font-semibold text-slate-800">
              Memuat dan menghitung status dokumen secara dinamis...
            </div>
          </div>
        ) : daftarTersaringUrut.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5" />
            </div>
            <div className="text-sm font-semibold text-slate-800">
              {entitas && entitas !== 'SEMUA'
                ? `Belum ada dokumen ${konfigurasiAktif.modul} pada entitas ${entitas}`
                : 'Tidak ada dokumen yang sesuai filter'}
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {entitas && entitas !== 'SEMUA'
                ? `Entitas "${entitas}" saat ini belum memiliki dokumen aktif. Anda dapat menambahkan dokumen baru untuk "${entitas}" melalui tombol + Tambah.`
                : 'Ubah pilihan kartu status, kategori, entitas, atau kata kunci pencarian.'}
            </p>
            {akses.canTambah && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={bukaModalTambahBaru}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    + Tambah Dokumen{' '}
                    {entitas && entitas !== 'SEMUA' ? `(${entitas})` : ''}
                  </span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                    <th className="py-3 px-3.5 w-20">Kode</th>
                    <th className="py-3 px-3.5">Judul</th>
                    <th className="py-3 px-3.5">Kategori / Entitas</th>
                    <th className="py-3 px-3.5">Pihak</th>
                    <th className="py-3 px-3.5">Nomor</th>
                    <th className="py-3 px-3.5">Terbit</th>
                    <th className="py-3 px-3.5">Berakhir</th>
                    <th className="py-3 px-3.5">Sisa Hari</th>
                    <th className="py-3 px-3.5">Status</th>
                    <th className="py-3 px-3.5">PIC</th>
                    {(konfigurasiAktif.kolomTambahan || []).map((kol) => (
                      <th key={kol.id} className="py-3 px-3.5">
                        {kol.label}
                      </th>
                    ))}
                    <th className="py-3 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {barisHalamanIni.map((dok) => (
                    <tr
                      key={dok.id}
                      onClick={() => {
                        setIdDrawerTerbuka(dok.id);
                        setTampilkanPratinjauFile(false);
                      }}
                      className="hover:bg-lpro-primary-tint/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3.5 font-mono font-bold text-lpro-primary whitespace-nowrap">
                        {dok.kode}
                      </td>
                      <td className="py-3 px-3.5 font-semibold text-slate-900">
                        <div>{dok.judul}</div>
                        {dok.tidakBerlaku?.aktif && (
                          <div className="text-[11px] text-purple-700 font-normal">
                            Alasan: {dok.tidakBerlaku.alasan}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-slate-700">
                        <div className="font-semibold">{dok.kategori}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span>{dok.entitas}</span>
                          {(dok.modul === 'perizinan' ||
                            dok.modul === 'perjanjian') &&
                            (dok.lokasiAsetId ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-blue-50 text-lpro-primary border border-blue-200 text-[10px] font-bold">
                                <MapPin className="w-2.5 h-2.5" />
                                {mapNamaLokasiById[dok.lokasiAsetId] ||
                                  dok.lokasiAsetId}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 border border-slate-200 text-[10px] font-semibold">
                                Belum dipetakan
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-slate-700">
                        <div>{dok.pihak}</div>
                        <div className="text-[11px] text-slate-400">
                          {dok.jenisPihak}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700">
                        {dok.nomor}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                        {formatTanggalTampil(dok.tanggalTerbit)}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                        {dok.tanpaBatasWaktu
                          ? 'Tanpa Batas Waktu'
                          : formatTanggalTampil(dok.tanggalBerakhir)}
                      </td>
                      <td className="py-3 px-3.5 font-mono font-bold whitespace-nowrap tabular-nums">
                        {dok.tanpaBatasWaktu ? (
                          <span className="text-slate-500">Tetap</span>
                        ) : dok.sisaHari === null ? (
                          <span className="text-slate-400">-</span>
                        ) : dok.sisaHari < 0 ? (
                          <span className="text-rose-700">
                            {dok.sisaHari} hari
                          </span>
                        ) : dok.sisaHari <= ambangAkanExpired ? (
                          <span className="text-amber-700">
                            {dok.sisaHari} hari
                          </span>
                        ) : (
                          <span className="text-emerald-700">
                            {dok.sisaHari} hari
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5">
                        <StatusBadge status={dok.status} />
                      </td>
                      <td className="py-3 px-3.5 text-slate-700 font-medium whitespace-nowrap">
                        {dok.picNama}
                      </td>
                      {(konfigurasiAktif.kolomTambahan || []).map((kol) => (
                        <td key={kol.id} className="py-3 px-3.5">
                          {kol.render(dok)}
                        </td>
                      ))}
                      <td
                        className="py-3 px-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIdDrawerTerbuka(dok.id);
                              setTampilkanPratinjauFile(false);
                            }}
                            className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            title="Lihat Detail & Riwayat Versi"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat</span>
                          </button>
                          {akses.canPerpanjang && (
                            <button
                              type="button"
                              onClick={() => bukaModalPerpanjang(dok)}
                              className="px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-lpro-primary text-[11px] font-semibold cursor-pointer"
                              title="Perpanjang / Unggah Versi Baru"
                            >
                              Perpanjang
                            </button>
                          )}
                          {akses.aksesPenuh && (
                            <button
                              type="button"
                              onClick={() => bukaModalTidakBerlaku(dok)}
                              className="px-2 py-1 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              title="Tandai Tidak Berlaku (alasan wajib)"
                            >
                              <Ban className="w-3 h-3" />
                              <span>
                                {dok.tidakBerlaku?.aktif
                                  ? 'Aktifkan'
                                  : 'Tandai Tidak Berlaku'}
                              </span>
                            </button>
                          )}
                          {akses.aksesPenuh && (
                            <button
                              type="button"
                              onClick={() => bukaModalArsip(dok)}
                              className="px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              title="Arsipkan"
                            >
                              <Archive className="w-3 h-3" />
                              <span>Arsipkan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginasi 10 baris/halaman */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
              <div>
                Menampilkan{' '}
                <span className="font-bold text-slate-900">
                  {(halamanAman - 1) * BARIS_PER_HALAMAN + 1}–
                  {Math.min(
                    halamanAman * BARIS_PER_HALAMAN,
                    daftarTersaringUrut.length
                  )}
                </span>{' '}
                dari{' '}
                <span className="font-bold text-slate-900">
                  {daftarTersaringUrut.length}
                </span>{' '}
                dokumen (10 baris/halaman · urut sisa hari menaik)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={halamanAman <= 1}
                  onClick={() => setHalamanSaatIni((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="px-2.5 py-1 font-bold text-slate-800">
                  Hal. {halamanAman} / {totalHalaman}
                </span>
                <button
                  type="button"
                  disabled={halamanAman >= totalHalaman}
                  onClick={() =>
                    setHalamanSaatIni((p) => Math.min(totalHalaman, p + 1))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-semibold cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
        </>
      )}

      {/* DRAWER DETAIL DOKUMEN (Info, Pratinjau File, Riwayat Versi, & Tab Dokumen Terkait) */}
      {dokumenDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 bg-[#0F172A] text-white flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-lpro-primary text-white font-mono text-xs font-bold">
                    {dokumenDrawer.kode}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-blue-200 text-[10px] font-bold uppercase">
                    {dokumenDrawer.modul}
                  </span>
                  <StatusBadge status={dokumenDrawer.status} />
                </div>
                <h3 className="text-base font-bold text-white">
                  {dokumenDrawer.judul}
                </h3>
                <p className="text-xs text-slate-300 font-mono">
                  {dokumenDrawer.nomor}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIdDrawerTerbuka(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Navigasi Drawer Detail: Ringkasan & Versi | Dokumen Terkait */}
            <div className="px-5 pt-3 pb-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setTabDrawerAktif('RINGKASAN')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  tabDrawerAktif === 'RINGKASAN'
                    ? 'bg-lpro-primary text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                Info &amp; Riwayat Versi ({dokumenDrawer.versi.length})
              </button>
              <button
                type="button"
                onClick={() => setTabDrawerAktif('DOKUMEN_TERKAIT')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  tabDrawerAktif === 'DOKUMEN_TERKAIT'
                    ? 'bg-lpro-primary text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Dokumen Terkait ({daftarDokumenTerkaitDrawer.length})</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {tabDrawerAktif === 'DOKUMEN_TERKAIT' ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-lpro-primary-tint/50 border border-lpro-border flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        Relasi Dokumen Terkait (<code className="font-mono">terkaitId</code>)
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Klik kartu dokumen terkait di bawah untuk membuka detail dokumen tersebut secara langsung (termasuk lintas modul seperti Perizinan).
                      </p>
                    </div>
                  </div>

                  {dokumenDrawer.terkaitId && (
                    <div className="text-[11px] text-slate-600">
                      Kode Acuan <code className="font-mono font-bold text-lpro-primary">terkaitId</code> pada dokumen ini:{' '}
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-lpro-primary font-mono font-bold border border-blue-200">
                        {dokumenDrawer.terkaitId}
                      </span>
                    </div>
                  )}

                  {daftarDokumenTerkaitDrawer.length === 0 ? (
                    <div className="p-8 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                      <Layers className="w-6 h-6 text-slate-400 mx-auto" />
                      <div className="font-bold text-slate-800">
                        Belum Ada Dokumen Terkait
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Dokumen [{dokumenDrawer.kode}] belum dihubungkan dengan dokumen lain melalui kolom Terkait.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {daftarDokumenTerkaitDrawer.map((dokRel) => (
                        <button
                          key={dokRel.id}
                          type="button"
                          onClick={() => {
                            setIdDrawerTerbuka(dokRel.id);
                            setTampilkanPratinjauFile(false);
                            setTabDrawerAktif('RINGKASAN');
                          }}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-lpro-primary bg-white hover:bg-lpro-primary-tint/40 transition-all flex items-start justify-between gap-3 cursor-pointer"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-lpro-primary text-white font-mono text-[11px] font-bold">
                                {dokRel.kode}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                                Modul: {dokRel.modul}
                              </span>
                              <StatusBadge status={dokRel.status} />
                            </div>
                            <div className="font-bold text-slate-900 text-sm truncate">
                              {dokRel.judul}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              Nomor: {dokRel.nomor} · Pihak: {dokRel.pihak}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-lpro-primary font-bold text-[11px] shrink-0 mt-1">
                            <span>Buka</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Info Utama */}
                  <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-slate-400 block">Kategori / Modul</span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.kategori} ({dokumenDrawer.modul})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Entitas / Unit Terkait</span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.entitas}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Pihak Penerbit / Instansi</span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.pihak} ({dokumenDrawer.jenisPihak})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">PIC Penanggung Jawab</span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.picNama}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Tanggal Terbit</span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatTanggalTampil(dokumenDrawer.tanggalTerbit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Tanggal Berakhir</span>
                      <span className="font-mono font-bold text-slate-900">
                        {dokumenDrawer.tanpaBatasWaktu
                          ? 'Tanpa Batas Waktu'
                          : formatTanggalTampil(dokumenDrawer.tanggalBerakhir)}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block">Catatan / Perihal</span>
                      <span className="text-slate-700">
                        {dokumenDrawer.catatan || '-'}
                      </span>
                    </div>

                    {/* Chip Lokasi Aset (Bisa diklik menuju halaman lokasi) + Pemetaan Lokasi */}
                    {(dokumenDrawer.modul === 'perizinan' ||
                      dokumenDrawer.modul === 'perjanjian' ||
                      dokumenDrawer.modul === 'aset') && (
                      <div className="col-span-2 pt-2 border-t border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-slate-400">
                            Lokasi Aset Terkait:
                          </span>
                          {dokumenDrawer.lokasiAsetId ? (
                            <button
                              type="button"
                              onClick={() => {
                                const targetLokId = dokumenDrawer.lokasiAsetId!;
                                setIdDrawerTerbuka(null);
                                if (onBukaLokasiAset) {
                                  onBukaLokasiAset(targetLokId);
                                } else {
                                  onPilihLokasiAset?.(targetLokId);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-lpro-primary border border-blue-200 font-bold text-[11px] cursor-pointer transition-colors"
                              title="Klik untuk membuka halaman Lokasi Aset ini"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              <span>
                                Lokasi:{' '}
                                {mapNamaLokasiById[dokumenDrawer.lokasiAsetId] ||
                                  dokumenDrawer.lokasiAsetId}
                              </span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold text-[11px]">
                              Belum dipetakan
                            </span>
                          )}
                        </div>

                        {akses.aksesPenuh && (
                          <div className="flex items-center gap-2">
                            <select
                              value={dokumenDrawer.lokasiAsetId || ''}
                              onChange={(e) => {
                                try {
                                  const val = e.target.value || null;
                                  ubahLokasiAset(
                                    dokumenDrawer.id,
                                    val,
                                    akses.nama
                                  );
                                  setPesanSukses(
                                    `Lokasi aset untuk [${dokumenDrawer.kode}] berhasil diperbarui.`
                                  );
                                } catch (err) {
                                  setError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal mengubah lokasi aset.'
                                  );
                                }
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                            >
                              <option value="">
                                -- Belum Dipetakan ke Lokasi Aset --
                              </option>
                              {daftarLokasi.map((lok) => (
                                <option key={lok.id} value={lok.id}>
                                  {lok.nama}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )}
                    {daftarDokumenTerkaitDrawer.length > 0 && (
                      <div className="col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-slate-400 block">Dokumen Terkait</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {daftarDokumenTerkaitDrawer.map((dokRel) => (
                              <button
                                key={dokRel.id}
                                type="button"
                                onClick={() => {
                                  setIdDrawerTerbuka(dokRel.id);
                                  setTampilkanPratinjauFile(false);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-lpro-primary border border-blue-200 font-semibold text-[11px] cursor-pointer"
                              >
                                <span className="font-mono font-bold">[{dokRel.kode}]</span>
                                <span>{dokRel.judul}</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Pratinjau File Versi Aktif */}
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-lpro-primary" />
                        <span>Berkas Versi Aktif</span>
                      </div>
                      {dokumenDrawer.versiAktif?.file && (
                        <button
                          type="button"
                          onClick={() =>
                            setTampilkanPratinjauFile((prev) => !prev)
                          }
                          className="inline-flex items-center gap-1 text-lpro-primary font-semibold hover:underline cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {tampilkanPratinjauFile
                              ? 'Tutup Pratinjau'
                              : 'Buka Pratinjau'}
                          </span>
                        </button>
                      )}
                    </div>

                    {!dokumenDrawer.versiAktif?.file ? (
                      <div className="p-4 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-center">
                        Versi aktif belum memiliki berkas lampiran (Status:{' '}
                        <strong>Belum Diajukan</strong>). Gunakan tombol{' '}
                        <strong>Perpanjang</strong> untuk mengunggah berkas.
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-lpro-primary-tint/40 border border-lpro-border">
                          <div>
                            <div className="font-bold text-slate-900">
                              {dokumenDrawer.versiAktif.file.nama}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {formatUkuranBerkas(
                                dokumenDrawer.versiAktif.file.ukuran
                              )}{' '}
                              · {dokumenDrawer.versiAktif.file.tipe}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Versi #{dokumenDrawer.versiAktif.no}
                          </span>
                        </div>

                        {dokumenDrawer.versiAktif.lampiran &&
                          dokumenDrawer.versiAktif.lampiran.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              <div className="text-[11px] font-bold text-slate-600">
                                Lampiran Pendukung ({dokumenDrawer.versiAktif.lampiran.length})
                              </div>
                              {dokumenDrawer.versiAktif.lampiran.map((lamp, idx) => (
                                <div
                                  key={`${lamp.nama}-${idx}`}
                                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                                >
                                  <span className="font-semibold text-slate-800 truncate">
                                    {lamp.nama}
                                  </span>
                                  <span className="text-slate-500 shrink-0 ml-2">
                                    {formatUkuranBerkas(lamp.ukuran)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                        {tampilkanPratinjauFile && (
                          <div className="p-4 rounded-xl bg-slate-900 text-slate-100 space-y-2 border border-slate-700">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                              <span>Pratinjau Dokumen Resmi MY IPG</span>
                              <span className="font-mono">
                                {dokumenDrawer.versiAktif.file.url}
                              </span>
                            </div>
                            <div className="p-4 rounded-lg bg-white text-slate-900 space-y-1.5">
                              <div className="text-[11px] font-bold text-lpro-primary uppercase">
                                PT Indoprima Gemilang · L-PRO Repository
                              </div>
                              <div className="text-sm font-extrabold">
                                {dokumenDrawer.judul}
                              </div>
                              <div className="text-xs font-mono text-slate-600">
                                Nomor: {dokumenDrawer.nomor}
                              </div>
                              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                                Diterbitkan oleh {dokumenDrawer.pihak} pada{' '}
                                {formatTanggalTampil(dokumenDrawer.tanggalTerbit)} ·
                                Berkas: {dokumenDrawer.versiAktif.file.nama}
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Riwayat Versi */}
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="font-bold text-slate-900 flex items-center gap-2">
                      <History className="w-4 h-4 text-lpro-primary" />
                      <span>Riwayat Versi ({dokumenDrawer.versi.length})</span>
                    </div>

                    <div className="space-y-2">
                      {dokumenDrawer.versi.map((v) => (
                        <div
                          key={`${v.no}-${v.nomor}`}
                          className={`p-3 rounded-lg border ${
                            v.status === 'aktif'
                              ? 'bg-emerald-50/40 border-emerald-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-900">
                              Versi #{v.no} · {v.nomor}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                v.status === 'aktif'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {v.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-1">
                            Terbit: {formatTanggalTampil(v.tanggalTerbit)} · Berakhir:{' '}
                            {v.tanggalBerakhir
                              ? formatTanggalTampil(v.tanggalBerakhir)
                              : 'Tanpa Batas Waktu'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Berkas: {v.file ? v.file.nama : 'Belum ada file'} · Oleh:{' '}
                            {v.diunggahOleh} ({formatTanggalTampil(v.diunggahPada)})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer Aksi Drawer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              {onPilihDokumen && (
                <button
                  type="button"
                  onClick={() => {
                    const legacy = adaptDokumenTerpaduKeLegacy(
                      dokumenDrawer,
                      tanggalAcuan,
                      ambangAlarm
                    );
                    onPilihDokumen(legacy);
                    setIdDrawerTerbuka(null);
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Buka Lembar Verifikasi Penuh
                </button>
              )}

              {akses.aksesPenuh && (
                <div className="flex items-center gap-2 ml-auto">
                  {akses.canPerpanjang && (
                    <button
                      type="button"
                      onClick={() => bukaModalPerpanjang(dokumenDrawer)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Perpanjang</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => bukaModalTidakBerlaku(dokumenDrawer)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-semibold cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>
                      {dokumenDrawer.tidakBerlaku?.aktif
                        ? 'Aktifkan Kembali'
                        : 'Set Tidak Berlaku'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => bukaModalArsip(dokumenDrawer)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Arsipkan</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL STEPPER 3 LANGKAH: UPLOAD DOKUMEN BARU / PERPANJANGAN */}
      <UploadDokumen
        modul={konfigurasiAktif.modul}
        entitasDefault={entitasDefaultModal}
        kategoriDefault={kategoriDefaultModal}
        lokasiAsetDefault={
          lokasiAktifObj
            ? lokasiAktifObj.id
            : targetDokumenAksi?.lokasiAsetId ?? null
        }
        opsiKategori={konfigurasiAktif.opsiKategori}
        opsiEntitas={konfigurasiAktif.subMenuEntitas}
        isOpen={
          (modalMode === 'tambah' && akses.canTambah) ||
          (modalMode === 'perpanjang' && akses.canPerpanjang)
        }
        initialAksi={modalMode === 'perpanjang' ? 'perpanjangan' : 'baru'}
        initialDokumenTarget={
          modalMode === 'perpanjang' ? targetDokumenAksi : null
        }
        onClose={() => {
          setModalMode(null);
          setTargetDokumenAksi(null);
        }}
        onSuksesSimpan={handleSuksesUploadSimpan}
        onCatatAudit={onCatatAudit}
      />

      {/* MODAL UPLOAD LINTAS MODUL DARI TAB PERIZINAN TERKAIT / PERJANJIAN TERKAIT DI HALAMAN LOKASI */}
      {uploadLintasModul && lokasiAktifObj && (
        <UploadDokumen
          modul={uploadLintasModul}
          entitasDefault="Plant 1"
          kategoriDefault={
            uploadLintasModul === 'perizinan'
              ? 'D Aset Tanah/Bangunan/Tata Ruang'
              : 'Pinjam Pakai & Aset Korporat'
          }
          lokasiAsetDefault={lokasiAktifObj.id}
          isOpen={true}
          initialAksi="baru"
          onClose={() => setUploadLintasModul(null)}
          onSuksesSimpan={(dok, aksi, pesanToast) => {
            setUploadLintasModul(null);
            handleSuksesUploadSimpan(dok, aksi, pesanToast);
          }}
          onCatatAudit={onCatatAudit}
        />
      )}

      {/* MODAL TAMBAH / UBAH MASTER LOKASI ASET */}
      {modalLokasiMode && akses.aksesPenuh && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {modalLokasiMode === 'tambah'
                  ? 'Tambah Lokasi Aset Baru'
                  : `Ubah Lokasi Aset: ${lokasiAktifObj?.nama}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalLokasiMode(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {errorFormLokasi && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                {errorFormLokasi}
              </div>
            )}
            <form onSubmit={handleSimpanFormLokasi} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Lokasi Aset *
                </label>
                <input
                  type="text"
                  required
                  value={formNamaLokasi}
                  onChange={(e) => setFormNamaLokasi(e.target.value)}
                  placeholder="Contoh: Margomulyo C-1"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Status Penguasaan
                  </label>
                  <select
                    value={formStatusPenguasaan}
                    onChange={(e) =>
                      setFormStatusPenguasaan(
                        e.target.value as StatusPenguasaanLokasi
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    {STATUS_PENGUASAAN_LIST.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Luas (m²)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formLuasM2}
                    onChange={(e) => setFormLuasM2(e.target.value)}
                    placeholder="Contoh: 12500"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Alamat Lokasi
                </label>
                <input
                  type="text"
                  value={formAlamatLokasi}
                  onChange={(e) => setFormAlamatLokasi(e.target.value)}
                  placeholder="Alamat lengkap lokasi aset..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Plant Terkait / Catatan
                </label>
                <input
                  type="text"
                  value={formCatatanLokasi}
                  onChange={(e) => setFormCatatanLokasi(e.target.value)}
                  placeholder="Catatan tambahan penguasaan aset..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalLokasiMode(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold cursor-pointer"
                >
                  Simpan Lokasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SET TIDAK BERLAKU */}
      {modalMode === 'tidak_berlaku' &&
        targetDokumenAksi &&
        akses.aksesPenuh && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
              <h3 className="text-base font-bold text-slate-900">
                {targetDokumenAksi.tidakBerlaku?.aktif
                  ? `Aktifkan Kembali [${targetDokumenAksi.kode}]`
                  : `Tetapkan Tidak Berlaku [${targetDokumenAksi.kode}]`}
              </h3>
              {pesanErrorForm && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {pesanErrorForm}
                </div>
              )}
              <form onSubmit={handleSimpanTidakBerlaku} className="space-y-3">
                {!targetDokumenAksi.tidakBerlaku?.aktif && (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Tidak Berlaku
                      </label>
                      <input
                        type="date"
                        disabled={sedangMenyimpan}
                        value={tanggalTidakBerlaku}
                        onChange={(e) =>
                          setTanggalTidakBerlaku(e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Alasan Tidak Berlaku *
                      </label>
                      <textarea
                        rows={3}
                        required
                        disabled={sedangMenyimpan}
                        value={alasanAksi}
                        onChange={(e) => setAlasanAksi(e.target.value)}
                        placeholder="Contoh: Digantikan oleh izin OSS RBA terbaru..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>
                  </>
                )}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={sedangMenyimpan}
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={sedangMenyimpan}
                    className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {sedangMenyimpan ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {/* MODAL ARSIPKAN */}
      {modalMode === 'arsip' && targetDokumenAksi && akses.aksesPenuh && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-rose-200 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              Arsipkan Dokumen [{targetDokumenAksi.kode}]
            </h3>
            <p className="text-slate-600">
              Dokumen yang diarsipkan tidak dihapus permanen, namun otomatis
              dikeluarkan dari perhitungan kartu status dan tabel utama.
            </p>
            {pesanErrorForm && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                {pesanErrorForm}
              </div>
            )}
            <form onSubmit={handleSimpanArsip} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Alasan Pengarsipan *
                </label>
                <textarea
                  rows={3}
                  required
                  disabled={sedangMenyimpan}
                  value={alasanAksi}
                  onChange={(e) => setAlasanAksi(e.target.value)}
                  placeholder="Tuliskan alasan pengarsipan dokumen..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={sedangMenyimpan}
                  className="px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {sedangMenyimpan ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
