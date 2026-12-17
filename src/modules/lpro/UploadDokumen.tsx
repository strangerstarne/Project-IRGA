import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  X,
  AlertCircle,
  CheckCircle2,
  Camera,
  Eye,
  Trash2,
  Plus,
  RotateCcw,
  Search,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Paperclip,
  Layers,
} from 'lucide-react';
import {
  ambilVersiAktif,
  BerkasVersiDokumen,
  DokumenTerpadu,
  formatTanggalTampil,
  hitungSelisihHariWIB,
  hitungStatus,
  ModulDokumenId,
  normalisasiTanggalSimpan,
} from './hitungStatus';
import { fileService } from './fileService';
import { dokumenService, dokumenStore } from './dokumenStore';
import { evaluasiAksesLPro, useAkses } from './useAkses';
import { useLokasiStore } from './lokasiStore';
import { SessionContext } from '../../context/SessionContext';
import { DEMO_EMPLOYEE_USERS } from '../../data/lproSeed';

export interface InfoBerkasTerunggah extends BerkasVersiDokumen {
  namaFile: string;
  ukuranBytes: number;
  tipeMime: string;
  waktuPilihIso: string;
  progress: number;
}

export type ModeAksiUpload = 'baru' | 'perpanjangan';
export type LangkahStepperUpload = 1 | 2 | 3;

export interface OpsiSelectUpload {
  value: string;
  label: string;
}

export interface UploadDokumenProps {
  modul?: ModulDokumenId;
  entitasDefault?: string;
  kategoriDefault?: string;
  lokasiAsetDefault?: string | null;
  isOpen?: boolean;
  onClose?: () => void;
  initialAksi?: ModeAksiUpload;
  initialDokumenTarget?: DokumenTerpadu | null;
  opsiKategori?: OpsiSelectUpload[];
  opsiEntitas?: OpsiSelectUpload[];
  opsiLokasiAset?: OpsiSelectUpload[];
  tanggalAcuan?: Date | string;
  onSuksesSimpan?: (
    dokumen: DokumenTerpadu,
    aksi: ModeAksiUpload,
    pesanToast: string
  ) => void;
  onCatatAudit?: (aksi: string, objek: string) => void;
  // Kompatibilitas mundur jika dipakai sebagai field input tunggal
  nilaiAwalFile?: BerkasVersiDokumen | null;
  nilaiAwalNamaFile?: string;
  disabled?: boolean;
  wajib?: boolean;
  onBerkasBerubah?: (berkas: InfoBerkasTerunggah | null) => void;
}

export const MAKS_UKURAN_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAKS_LAMPIRAN_PENDUKUNG = 4;
const EKSTENSI_DIIZINKAN = ['.pdf', '.jpg', '.jpeg', '.png'];
const MIME_DIIZINKAN = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];

export function formatUkuranBerkas(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Dokumen Tersimpan';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Siapkan extractFields(file) yang mengembalikan {} (belum aktif, untuk nanti).
 */
export async function extractFields(
  _file: File | { name: string; size: number; type?: string }
): Promise<Record<string, string>> {
  return {};
}

/**
 * Validasi murni format, ukuran (maks. 10 MB), duplikat file, dan kuota lampiran (maks. 4).
 */
export function validasiBerkasUpload(
  calonFile: { name: string; size: number; type?: string },
  berkasSudahAda: Array<{ nama: string; ukuran: number }>,
  adalahLampiran = false,
  jumlahLampiranSaatIni = 0
): { valid: boolean; error?: string } {
  const namaLower = (calonFile.name || '').trim().toLowerCase();
  const validEkstensi = EKSTENSI_DIIZINKAN.some((ext) => namaLower.endsWith(ext));
  const validMime =
    !calonFile.type ||
    MIME_DIIZINKAN.includes(calonFile.type.toLowerCase()) ||
    validEkstensi;

  if (!validEkstensi || !validMime) {
    return {
      valid: false,
      error: `Format berkas "${calonFile.name}" ditolak. Hanya menerima PDF, JPG, atau PNG.`,
    };
  }

  if (calonFile.size > MAKS_UKURAN_BYTES) {
    return {
      valid: false,
      error: `Ukuran berkas "${calonFile.name}" (${formatUkuranBerkas(
        calonFile.size
      )}) melebihi batas maksimal 10 MB.`,
    };
  }

  const duplikat = berkasSudahAda.some(
    (b) =>
      b.nama.trim().toLowerCase() === namaLower && b.ukuran === calonFile.size
  );
  if (duplikat) {
    return {
      valid: false,
      error: `Berkas "${calonFile.name}" sudah ditambahkan (file duplikat ditolak).`,
    };
  }

  if (adalahLampiran && jumlahLampiranSaatIni >= MAKS_LAMPIRAN_PENDUKUNG) {
    return {
      valid: false,
      error: `Maksimal ${MAKS_LAMPIRAN_PENDUKUNG} berkas lampiran pendukung.`,
    };
  }

  return { valid: true };
}

/**
 * Helper eksekusi simpan dengan guard anti-double-click (klik Simpan 2x cepat -> hanya 1 eksekusi).
 */
export class GuardSimpanSekali {
  private sedangProses = false;

  public async jalankan<T>(fn: () => Promise<T> | T): Promise<T | null> {
    if (this.sedangProses) {
      return null;
    }
    this.sedangProses = true;
    try {
      return await fn();
    } finally {
      this.sedangProses = false;
    }
  }

  public jalankanKlikGandaSimulasi<T>(fn: () => T): [T | null, T | null] {
    if (this.sedangProses) {
      return [null, null];
    }
    this.sedangProses = true;
    try {
      const hasilPertama = fn();
      // Klik kedua saat masih terkunci otomatis diabaikan (null)
      const hasilKedua = this.sedangProses ? null : fn();
      return [hasilPertama, hasilKedua];
    } finally {
      this.sedangProses = false;
    }
  }

  public isLocked(): boolean {
    return this.sedangProses;
  }
}

const DEFAULT_OPSI_KATEGORI_PER_MODUL: Record<ModulDokumenId, OpsiSelectUpload[]> = {
  perizinan: [
    { value: 'A Legalitas Badan Usaha', label: 'A Legalitas Badan Usaha' },
    { value: 'B Lingkungan Hidup & Limbah', label: 'B Lingkungan Hidup & Limbah' },
    { value: 'D Aset Tanah/Bangunan/Tata Ruang', label: 'D Aset Tanah/Bangunan/Tata Ruang' },
    { value: 'E Ketenagakerjaan & Administrasi', label: 'E Ketenagakerjaan & Administrasi' },
    { value: 'Ekspor-Impor', label: 'Ekspor-Impor' },
  ],
  perjanjian: [
    { value: 'Kerja Sama Pengelolaan Limbah', label: 'Kerja Sama Pengelolaan Limbah' },
    { value: 'Sewa Peralatan & Material Handling', label: 'Sewa Peralatan & Material Handling' },
    { value: 'Kemitraan & Fasilitas Bersama', label: 'Kemitraan & Fasilitas Bersama' },
    { value: 'Pinjam Pakai & Aset Korporat', label: 'Pinjam Pakai & Aset Korporat' },
    { value: 'Pendidikan & Vokasi Eksternal', label: 'Pendidikan & Vokasi Eksternal' },
  ],
  ir_internal: [
    { value: 'Peraturan Perusahaan/PKB', label: 'Peraturan Perusahaan/PKB' },
    { value: 'SK Internal', label: 'SK Internal' },
    { value: 'SOP Kedisiplinan & Personalia', label: 'SOP Kedisiplinan & Personalia' },
    { value: 'Template Perjanjian Kerja', label: 'Template Perjanjian Kerja' },
    { value: 'Kebijakan/Surat Edaran', label: 'Kebijakan/Surat Edaran' },
  ],
  ir_eksternal: [
    { value: 'Wajib Lapor Ketenagakerjaan', label: 'Wajib Lapor Ketenagakerjaan' },
    { value: 'Pengesahan/Pencatatan Disnaker', label: 'Pengesahan/Pencatatan Disnaker' },
    { value: 'LKS Bipartit', label: 'LKS Bipartit' },
    { value: 'Serikat Pekerja', label: 'Serikat Pekerja' },
    { value: 'Korespondensi/Tanggapan Pemeriksaan', label: 'Korespondensi/Tanggapan Pemeriksaan' },
  ],
  aset: [
    { value: 'Sertifikat Tanah (SHM/HGB/HGU)', label: 'Sertifikat Tanah (SHM/HGB/HGU)' },
    { value: 'IMB/PBG & SLF', label: 'IMB/PBG & SLF' },
    { value: 'PBB & Bukti Bayar', label: 'PBB & Bukti Bayar' },
    { value: 'Akta/Bukti Perolehan', label: 'Akta/Bukti Perolehan' },
    { value: 'Gambar Situasi/Denah/Ukur', label: 'Gambar Situasi/Denah/Ukur' },
    { value: 'Perjanjian Sewa/Pinjam Pakai', label: 'Perjanjian Sewa/Pinjam Pakai' },
    { value: 'Dokumen sengketa/klaim', label: 'Dokumen sengketa/klaim' },
  ],
};

const DEFAULT_OPSI_ENTITAS: OpsiSelectUpload[] = [
  { value: 'PT Indoprima Gemilang', label: 'PT Indoprima Gemilang' },
  { value: 'Plant 1', label: 'Plant 1' },
  { value: 'Plant 2', label: 'Plant 2' },
  { value: 'Plant 5', label: 'Plant 5' },
  { value: 'Plant 6', label: 'Plant 6' },
  { value: 'PT Exedy Prima Indonesia', label: 'PT Exedy Prima Indonesia' },
  { value: 'Indoprima Group', label: 'Indoprima Group' },
  { value: 'Eksternal', label: 'Eksternal' },
];

/**
 * Komponen bersama UploadDokumen({ modul, entitasDefault })
 * Berisi Modal Stepper 3 Langkah:
 * 1. Pilih Aksi: Dokumen Baru Terbit | Perpanjangan (Perjanjian: Baru | Perpanjangan/Addendum)
 * 2. Upload & Data: Dropzone PDF/JPG/PNG maks 10 MB (1 utama wajib + maks 4 lampiran), Ambil Foto (mobile), Form Baru / Perpanjangan
 * 3. Review & Simpan: Ringkasan & perbandingan masa berlaku lama -> baru
 */
export const UploadDokumen: React.FC<UploadDokumenProps> = ({
  modul = 'perizinan',
  entitasDefault = 'Head Office Surabaya',
  kategoriDefault,
  lokasiAsetDefault = null,
  isOpen = true,
  onClose,
  initialAksi = 'baru',
  initialDokumenTarget = null,
  opsiKategori,
  opsiEntitas,
  opsiLokasiAset,
  onSuksesSimpan,
  onCatatAudit,
  onBerkasBerubah,
  nilaiAwalFile,
  disabled = false,
}) => {
  const akses = useAkses();
  const { daftarLokasi } = useLokasiStore();
  const sessionCtx = React.useContext(SessionContext);

  const lokasiOptions = useMemo<OpsiSelectUpload[]>(() => {
    if (opsiLokasiAset && opsiLokasiAset.length > 0) return opsiLokasiAset;
    return daftarLokasi.map((lok) => ({
      value: lok.id,
      label: lok.nama,
    }));
  }, [opsiLokasiAset, daftarLokasi]);

  const kategoriOptions = useMemo(
    () =>
      opsiKategori && opsiKategori.length > 0
        ? opsiKategori
        : DEFAULT_OPSI_KATEGORI_PER_MODUL[modul] ||
          DEFAULT_OPSI_KATEGORI_PER_MODUL.perizinan,
    [opsiKategori, modul]
  );

  const entitasOptions = useMemo(() => {
    const base =
      opsiEntitas && opsiEntitas.length > 0
        ? opsiEntitas
        : DEFAULT_OPSI_ENTITAS;
    if (
      entitasDefault &&
      !base.some((o) => o.value === entitasDefault)
    ) {
      return [{ value: entitasDefault, label: entitasDefault }, ...base];
    }
    return base;
  }, [opsiEntitas, entitasDefault]);

  // State Stepper (1: Pilih Aksi, 2: Upload & Data, 3: Review & Simpan)
  const [langkah, setLangkah] = useState<LangkahStepperUpload>(
    initialDokumenTarget ? 2 : 1
  );
  const [aksi, setAksi] = useState<ModeAksiUpload>(
    initialDokumenTarget ? 'perpanjangan' : initialAksi
  );

  // State Berkas (1 Dokumen Utama Wajib + Maks. 4 Lampiran)
  const [berkasUtama, setBerkasUtama] = useState<InfoBerkasTerunggah | null>(
    () =>
      nilaiAwalFile
        ? {
            ...nilaiAwalFile,
            namaFile: nilaiAwalFile.nama,
            ukuranBytes: nilaiAwalFile.ukuran,
            tipeMime: nilaiAwalFile.tipe,
            waktuPilihIso: '2026-10-29',
            progress: 100,
          }
        : null
  );
  const [lampiranList, setLampiranList] = useState<InfoBerkasTerunggah[]>([]);
  const [sedangDragUtama, setSedangDragUtama] = useState<boolean>(false);
  const [sedangDragLampiran, setSedangDragLampiran] = useState<boolean>(false);
  const [errorUpload, setErrorUpload] = useState<string | null>(null);
  const [berkasPreview, setBerkasPreview] =
    useState<InfoBerkasTerunggah | null>(null);

  const inputUtamaRef = useRef<HTMLInputElement | null>(null);
  const inputKameraUtamaRef = useRef<HTMLInputElement | null>(null);
  const inputLampiranRef = useRef<HTMLInputElement | null>(null);
  const inputKameraLampiranRef = useRef<HTMLInputElement | null>(null);

  // State Form Baru
  const [kategori, setKategori] = useState<string>(
    kategoriDefault || kategoriOptions[0]?.value || 'A'
  );
  const [entitas, setEntitas] = useState<string>(
    entitasDefault || entitasOptions[0]?.value || 'Head Office Surabaya'
  );
  const [judul, setJudul] = useState<string>('');
  const [pihak, setPihak] = useState<string>('');
  const [jenisPihak, setJenisPihak] = useState<string>(
    modul === 'perjanjian' ? 'Eksternal' : 'Instansi Pemerintah'
  );
  const [nomor, setNomor] = useState<string>('');
  const [tanggalTerbit, setTanggalTerbit] = useState<string>('2026-10-29');
  const [tanggalBerakhir, setTanggalBerakhir] = useState<string>('2027-10-29');
  const [tanpaBatasWaktu, setTanpaBatasWaktu] = useState<boolean>(false);
  const [picNama, setPicNama] = useState<string>(akses.nama || 'Budi Santoso');
  const [catatan, setCatatan] = useState<string>('');
  const [terkaitId, setTerkaitId] = useState<string>('');
  const [lokasiAsetId, setLokasiAsetId] = useState<string>(
    lokasiAsetDefault && lokasiAsetDefault !== 'SEMUA' ? lokasiAsetDefault : ''
  );

  // State Form Perpanjangan
  const [kataKunciExisting, setKataKunciExisting] = useState<string>('');
  const [dokumenExistingTerpilih, setDokumenExistingTerpilih] =
    useState<DokumenTerpadu | null>(initialDokumenTarget);
  const [nomorBaruPerpanjangan, setNomorBaruPerpanjangan] =
    useState<string>('');
  const [terbitBaruPerpanjangan, setTerbitBaruPerpanjangan] =
    useState<string>('2026-10-29');
  const [berakhirBaruPerpanjangan, setBerakhirBaruPerpanjangan] =
    useState<string>('2028-01-29');
  const [catatanPerpanjangan, setCatatanPerpanjangan] = useState<string>('');
  const [lokasiAsetPerpanjangan, setLokasiAsetPerpanjangan] = useState<string>(
    initialDokumenTarget?.lokasiAsetId ||
      (lokasiAsetDefault && lokasiAsetDefault !== 'SEMUA'
        ? lokasiAsetDefault
        : '')
  );

  // State Validasi, Konfirmasi Tutup, & Lock Simpan
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [tampilKonfirmasiTutup, setTampilKonfirmasiTutup] =
    useState<boolean>(false);
  const [sedangMenyimpan, setSedangMenyimpan] = useState<boolean>(false);
  const lockSimpanRef = useRef<boolean>(false);

  // Sinkronisasi saat modal dibuka kembali atau target berubah
  useEffect(() => {
    if (!isOpen) return;
    setErrorUpload(null);
    setErrorForm(null);
    setTampilKonfirmasiTutup(false);
    setBerkasPreview(null);
    setLampiranList([]);
    setBerkasUtama(
      nilaiAwalFile
        ? {
            ...nilaiAwalFile,
            namaFile: nilaiAwalFile.nama,
            ukuranBytes: nilaiAwalFile.ukuran,
            tipeMime: nilaiAwalFile.tipe,
            waktuPilihIso: '2026-10-29',
            progress: 100,
          }
        : null
    );

    if (initialDokumenTarget) {
      setAksi('perpanjangan');
      setLangkah(2);
      pilihDokumenExistingUntukPerpanjang(initialDokumenTarget);
    } else {
      setAksi(initialAksi);
      setLangkah(1);
      setDokumenExistingTerpilih(null);
      setKataKunciExisting('');
    }
    setKategori(
      kategoriDefault || kategoriOptions[0]?.value || 'A Legalitas Badan Usaha'
    );
    setEntitas(
      entitasDefault || entitasOptions[0]?.value || 'Plant 1'
    );
    setJenisPihak(
      modul === 'perjanjian'
        ? entitasDefault === 'PT Exedy Prima Indonesia' ||
          entitasDefault === 'Indoprima Group'
          ? 'Internal Group'
          : 'Eksternal'
        : modul === 'ir_internal'
        ? 'Internal Perusahaan'
        : 'Instansi Pemerintah'
    );
    setJudul('');
    setPihak('');
    setNomor('');
    setTanggalTerbit('2026-10-29');
    setTanggalBerakhir('2027-10-29');
    setTanpaBatasWaktu(false);
    setPicNama(akses.nama || 'Budi Santoso');
    setCatatan('');
    setTerkaitId('');
    setLokasiAsetId(
      lokasiAsetDefault && lokasiAsetDefault !== 'SEMUA'
        ? lokasiAsetDefault
        : ''
    );
  }, [isOpen, initialAksi, initialDokumenTarget, entitasDefault, kategoriDefault, lokasiAsetDefault, modul]);

  const pilihDokumenExistingUntukPerpanjang = (dok: DokumenTerpadu) => {
    setDokumenExistingTerpilih(dok);
    setNomorBaruPerpanjangan(dok.nomor);
    setTerbitBaruPerpanjangan('2026-10-29');
    // Default tanggal berakhir baru: +1 tahun setelah tanggal berakhir lama (atau 2028-01-29)
    const kompLama = dok.tanggalBerakhir
      ? dok.tanggalBerakhir.split('-').map(Number)
      : null;
    if (kompLama && kompLama.length === 3 && kompLama[0] >= 2000) {
      const thnBaru = Math.max(2027, kompLama[0] + 1);
      const bln = String(kompLama[1]).padStart(2, '0');
      const tgl = String(kompLama[2]).padStart(2, '0');
      setBerakhirBaruPerpanjangan(`${thnBaru}-${bln}-${tgl}`);
    } else {
      setBerakhirBaruPerpanjangan('2028-01-29');
    }
    setCatatanPerpanjangan(dok.catatan || '');
    setLokasiAsetPerpanjangan(
      dok.lokasiAsetId ||
        (lokasiAsetDefault && lokasiAsetDefault !== 'SEMUA'
          ? lokasiAsetDefault
          : '')
    );
    setErrorForm(null);
  };

  // Daftar dokumen existing di store untuk pencarian Perpanjangan
  const semuaDokumenAktif = useMemo(() => {
    const semua = dokumenService.list({ termasukArsip: false });
    const seModul = semua.filter((d) => d.modul === modul);
    return seModul.length > 0 ? seModul : semua;
  }, [modul, isOpen, langkah]);

  const hasilCariExisting = useMemo(() => {
    const q = kataKunciExisting.trim().toLowerCase();
    if (!q) return semuaDokumenAktif.slice(0, 8);
    return semuaDokumenAktif.filter(
      (d) =>
        d.kode.toLowerCase().includes(q) ||
        d.judul.toLowerCase().includes(q) ||
        d.nomor.toLowerCase().includes(q) ||
        d.pihak.toLowerCase().includes(q)
    );
  }, [semuaDokumenAktif, kataKunciExisting]);

  // Deteksi Duplikat (Nomor + Pihak sama) pada Form Baru
  const dokumenDuplikatNomorPihak = useMemo(() => {
    if (aksi !== 'baru') return null;
    if (!nomor.trim() || !pihak.trim()) return null;
    return dokumenService.cariDuplikatNomorPihak(nomor, pihak);
  }, [aksi, nomor, pihak]);

  // Cek apakah ada isian yang belum tersimpan (dirty check)
  const adaIsianBelumTersimpan = useMemo(() => {
    return Boolean(
      berkasUtama ||
        lampiranList.length > 0 ||
        judul.trim() ||
        nomor.trim() ||
        pihak.trim() ||
        catatan.trim() ||
        (aksi === 'perpanjangan' &&
          dokumenExistingTerpilih &&
          dokumenExistingTerpilih.id !== initialDokumenTarget?.id)
    );
  }, [
    berkasUtama,
    lampiranList.length,
    judul,
    nomor,
    pihak,
    catatan,
    aksi,
    dokumenExistingTerpilih,
    initialDokumenTarget,
  ]);

  const semuaBerkasSaatIni = useMemo(() => {
    const list: Array<{ nama: string; ukuran: number }> = [];
    if (berkasUtama) {
      list.push({ nama: berkasUtama.nama, ukuran: berkasUtama.ukuran });
    }
    lampiranList.forEach((l) =>
      list.push({ nama: l.nama, ukuran: l.ukuran })
    );
    return list;
  }, [berkasUtama, lampiranList]);

  // Handler unggah dokumen utama
  const prosesUnggahBerkasUtama = async (file: File | undefined | null) => {
    if (!file || disabled || sedangMenyimpan) return;
    setErrorUpload(null);

    const berkasLain = lampiranList.map((l) => ({
      nama: l.nama,
      ukuran: l.ukuran,
    }));
    const cek = validasiBerkasUpload(file, berkasLain, false, lampiranList.length);
    if (!cek.valid) {
      setErrorUpload(cek.error || 'Berkas tidak memenuhi syarat.');
      return;
    }

    // Simulasi progress bar lalu simpan lewat satu pintu fileService.simpan(file)
    const sementara: InfoBerkasTerunggah = {
      nama: file.name,
      tipe: file.type || 'application/pdf',
      ukuran: file.size,
      url: '',
      namaFile: file.name,
      ukuranBytes: file.size,
      tipeMime: file.type || 'application/pdf',
      waktuPilihIso: '2026-10-29',
      progress: 45,
    };
    setBerkasUtama(sementara);

    const tersimpan = await fileService.simpan(file);
    // Panggil extractFields(file) yang mengembalikan {} (disiapkan untuk nanti)
    const extracted = await extractFields(file);
    if (extracted.judul && !judul) setJudul(extracted.judul);
    if (extracted.nomor && !nomor) setNomor(extracted.nomor);

    const finalInfo: InfoBerkasTerunggah = {
      ...tersimpan,
      namaFile: tersimpan.nama,
      ukuranBytes: tersimpan.ukuran,
      tipeMime: tersimpan.tipe,
      waktuPilihIso: '2026-10-29',
      progress: 100,
    };
    setBerkasUtama(finalInfo);
    onBerkasBerubah?.(finalInfo);
  };

  // Handler unggah lampiran pendukung (maks. 4)
  const prosesUnggahLampiran = async (files: FileList | File[] | null) => {
    if (!files || disabled || sedangMenyimpan) return;
    setErrorUpload(null);

    const fileArray = Array.from(files);
    const daftarSementara = [...semuaBerkasSaatIni];
    const tambahanBaru: InfoBerkasTerunggah[] = [];

    for (const file of fileArray) {
      const cek = validasiBerkasUpload(
        file,
        daftarSementara,
        true,
        lampiranList.length + tambahanBaru.length
      );
      if (!cek.valid) {
        setErrorUpload(cek.error || 'Lampiran ditolak.');
        break;
      }

      const tersimpan = await fileService.simpan(file);
      const info: InfoBerkasTerunggah = {
        ...tersimpan,
        namaFile: tersimpan.nama,
        ukuranBytes: tersimpan.ukuran,
        tipeMime: tersimpan.tipe,
        waktuPilihIso: '2026-10-29',
        progress: 100,
      };
      tambahanBaru.push(info);
      daftarSementara.push({ nama: info.nama, ukuran: info.ukuran });
    }

    if (tambahanBaru.length > 0) {
      setLampiranList((prev) =>
        [...prev, ...tambahanBaru].slice(0, MAKS_LAMPIRAN_PENDUKUNG)
      );
    }
  };

  const handleHapusBerkasUtama = () => {
    if (disabled || sedangMenyimpan) return;
    setBerkasUtama(null);
    if (berkasPreview && berkasUtama && berkasPreview.nama === berkasUtama.nama) {
      setBerkasPreview(null);
    }
    if (inputUtamaRef.current) inputUtamaRef.current.value = '';
    if (inputKameraUtamaRef.current) inputKameraUtamaRef.current.value = '';
    onBerkasBerubah?.(null);
  };

  const handleHapusLampiran = (idx: number) => {
    if (disabled || sedangMenyimpan) return;
    setLampiranList((prev) => prev.filter((_, i) => i !== idx));
  };

  // Handler tombol Beralih ke Perpanjangan saat terdeteksi duplikat (nomor + pihak sama)
  const handleBeralihKePerpanjanganDariDuplikat = () => {
    if (!dokumenDuplikatNomorPihak) return;
    setAksi('perpanjangan');
    pilihDokumenExistingUntukPerpanjang(dokumenDuplikatNomorPihak);
    setErrorForm(null);
  };

  // Validasi Langkah 2 sebelum lanjut ke Langkah 3 (Review & Simpan)
  const validasiLangkahDua = (): boolean => {
    setErrorForm(null);

    if (!berkasUtama) {
      setErrorForm('1 dokumen utama wajib diunggah (PDF, JPG, atau PNG maks. 10 MB).');
      return false;
    }

    if (aksi === 'baru') {
      if (modul === 'aset' && !lokasiAsetId.trim()) {
        setErrorForm('Lokasi Aset wajib dipilih untuk dokumen Asset Management.');
        return false;
      }
      if (
        modul === 'perizinan' &&
        kategori.trim().toUpperCase().startsWith('D') &&
        !lokasiAsetId.trim()
      ) {
        setErrorForm(
          'Lokasi Aset wajib dipilih untuk Perizinan Kategori D (Aset Tanah/Bangunan/Tata Ruang).'
        );
        return false;
      }
      if (!judul.trim()) {
        setErrorForm('Judul dokumen wajib diisi.');
        return false;
      }
      if (!pihak.trim()) {
        setErrorForm('Pihak penerbit / mitra wajib diisi.');
        return false;
      }
      if (!nomor.trim()) {
        setErrorForm('Nomor dokumen wajib diisi.');
        return false;
      }

      const tglTerbitNorm = normalisasiTanggalSimpan(tanggalTerbit);
      if (!tglTerbitNorm) {
        setErrorForm('Tanggal terbit tidak valid (gunakan format YYYY-MM-DD).');
        return false;
      }

      if (!tanpaBatasWaktu) {
        const tglBerakhirNorm = normalisasiTanggalSimpan(tanggalBerakhir);
        if (!tglBerakhirNorm) {
          setErrorForm('Tanggal berakhir wajib diisi atau centang "Tanpa batas waktu".');
          return false;
        }
        const selisih = hitungSelisihHariWIB(tglBerakhirNorm, tglTerbitNorm);
        if (selisih !== null && selisih < 0) {
          setErrorForm(
            `Tanggal berakhir (${formatTanggalTampil(
              tglBerakhirNorm
            )}) tidak boleh sebelum tanggal terbit (${formatTanggalTampil(
              tglTerbitNorm
            )}).`
          );
          return false;
        }
      }

      if (dokumenDuplikatNomorPihak) {
        setErrorForm(
          `Terdeteksi dokumen duplikat dengan nomor "${nomor.trim()}" dan pihak "${pihak.trim()}" ([${dokumenDuplikatNomorPihak.kode}] ${dokumenDuplikatNomorPihak.judul}). Silakan gunakan tombol "Beralih ke Perpanjangan".`
        );
        return false;
      }

      return true;
    }

    // Validasi mode Perpanjangan
    if (!dokumenExistingTerpilih) {
      setErrorForm('Silakan cari dan pilih dokumen existing yang akan diperpanjang.');
      return false;
    }

    if (
      dokumenExistingTerpilih.modul === 'perizinan' &&
      (dokumenExistingTerpilih.kategori || '')
        .trim()
        .toUpperCase()
        .startsWith('D') &&
      !lokasiAsetPerpanjangan.trim()
    ) {
      setErrorForm(
        'Lokasi Aset wajib dipilih saat memperpanjang Perizinan Kategori D (Aset Tanah/Bangunan/Tata Ruang).'
      );
      return false;
    }

    const tglTerbitNorm = normalisasiTanggalSimpan(terbitBaruPerpanjangan);
    if (!tglTerbitNorm) {
      setErrorForm('Tanggal terbit baru wajib diisi.');
      return false;
    }

    const tglBerakhirNorm = normalisasiTanggalSimpan(berakhirBaruPerpanjangan);
    if (!tglBerakhirNorm) {
      setErrorForm('Tanggal berakhir baru wajib diisi untuk perpanjangan.');
      return false;
    }

    const selisihTerbitBerakhir = hitungSelisihHariWIB(
      tglBerakhirNorm,
      tglTerbitNorm
    );
    if (selisihTerbitBerakhir !== null && selisihTerbitBerakhir < 0) {
      setErrorForm(
        `Tanggal berakhir baru (${formatTanggalTampil(
          tglBerakhirNorm
        )}) tidak boleh sebelum tanggal terbit baru (${formatTanggalTampil(
          tglTerbitNorm
        )}).`
      );
      return false;
    }

    const versiAktifLama = ambilVersiAktif(dokumenExistingTerpilih);
    const berakhirLama =
      dokumenExistingTerpilih.tanggalBerakhir ??
      versiAktifLama?.tanggalBerakhir ??
      null;
    if (berakhirLama) {
      const selisihKeMasaLama = hitungSelisihHariWIB(
        tglBerakhirNorm,
        berakhirLama
      );
      if (selisihKeMasaLama === null || selisihKeMasaLama <= 0) {
        setErrorForm(
          `Tanggal berakhir perpanjangan (${formatTanggalTampil(
            tglBerakhirNorm
          )}) harus SETELAH masa berlaku lama (${formatTanggalTampil(
            berakhirLama
          )}).`
        );
        return false;
      }
    }

    return true;
  };

  const handleLanjutKeLangkahTiga = () => {
    if (validasiLangkahDua()) {
      setLangkah(3);
    }
  };

  const handleMintaTutupModal = () => {
    if (sedangMenyimpan || lockSimpanRef.current) return;
    if (adaIsianBelumTersimpan && !tampilKonfirmasiTutup) {
      setTampilKonfirmasiTutup(true);
      return;
    }
    setTampilKonfirmasiTutup(false);
    onClose?.();
  };

  // Langkah 3: Simpan lewat dokumenService (dengan double-click guard)
  const handleSimpanFinal = () => {
    if (lockSimpanRef.current || sedangMenyimpan) return;
    if (!validasiLangkahDua() || !berkasUtama) return;

    lockSimpanRef.current = true;
    setSedangMenyimpan(true);
    setErrorForm(null);

    try {
      const aktorNama = akses.nama || 'Budi Santoso';
      const aktorIdentitas = akses.nik
        ? `${aktorNama} (${akses.nik}) [${akses.role}]`
        : aktorNama;
      const waktuKapan = new Date().toISOString().slice(0, 19).replace('T', ' ');

      const fileUtamaPayload: BerkasVersiDokumen = {
        nama: berkasUtama.nama,
        tipe: berkasUtama.tipe,
        ukuran: berkasUtama.ukuran,
        url: berkasUtama.url,
      };
      const lampiranPayload: BerkasVersiDokumen[] = lampiranList.map((l) => ({
        nama: l.nama,
        tipe: l.tipe,
        ukuran: l.ukuran,
        url: l.url,
      }));

      let dokumenHasil: DokumenTerpadu | null = null;
      let versiBaruNo = 1;
      let labelAksiAudit = '';

      if (aksi === 'baru') {
        const namaLokTerpilih =
          lokasiOptions.find((l) => l.value === lokasiAsetId)?.label || entitas;
        dokumenHasil = dokumenService.create(
          {
            modul,
            kategori,
            entitas: modul === 'aset' ? namaLokTerpilih : entitas,
            judul: judul.trim(),
            pihak: pihak.trim(),
            jenisPihak: jenisPihak.trim() || 'Instansi / Mitra',
            nomor: nomor.trim(),
            tanggalTerbit,
            tanggalBerakhir: tanpaBatasWaktu ? null : tanggalBerakhir,
            tanpaBatasWaktu,
            wajib: true,
            picNama: picNama.trim() || aktorNama,
            catatan: catatan.trim(),
            terkaitId: terkaitId.trim() || null,
            lokasiAsetId: lokasiAsetId.trim() || null,
            file: fileUtamaPayload,
            lampiran: lampiranPayload,
          },
          aktorNama
        );
        versiBaruNo = 1;
        labelAksiAudit =
          modul === 'perjanjian'
            ? 'PERJANJIAN_BARU'
            : 'DOKUMEN_BARU_TERBIT';
      } else if (dokumenExistingTerpilih) {
        dokumenHasil = dokumenService.perpanjang(
          dokumenExistingTerpilih.id,
          {
            nomor:
              nomorBaruPerpanjangan.trim() || dokumenExistingTerpilih.nomor,
            tanggalTerbit: terbitBaruPerpanjangan,
            tanggalBerakhir: berakhirBaruPerpanjangan,
            tanpaBatasWaktu: false,
            file: fileUtamaPayload,
            lampiran: lampiranPayload,
            catatan: catatanPerpanjangan.trim(),
            lokasiAsetId: lokasiAsetPerpanjangan.trim() || null,
          },
          aktorNama
        );
        versiBaruNo = dokumenHasil?.versi[0]?.no ?? 2;
        labelAksiAudit =
          modul === 'perjanjian'
            ? 'PERPANJANGAN_ADDENDUM'
            : 'PERPANJANGAN_DOKUMEN';
      }

      if (!dokumenHasil) {
        throw new Error('Gagal menyimpan dokumen ke dokumenService.');
      }

      // Catat ke Audit Log (siapa, kapan, aksi, dokumen, versi, nama file)
      const ringkasanAudit = `Siapa: ${aktorIdentitas} | Kapan: ${waktuKapan} WIB | Aksi: ${labelAksiAudit} | Dokumen: [${dokumenHasil.kode}] ${dokumenHasil.judul} (${dokumenHasil.nomor}) | Versi: v${versiBaruNo} | File: ${fileUtamaPayload.nama}${
        lampiranPayload.length > 0
          ? ` (+${lampiranPayload.length} lampiran)`
          : ''
      }`;

      onCatatAudit?.(
        aksi === 'baru' ? 'TAMBAH_DATA' : 'UBAH_DATA',
        ringkasanAudit
      );

      sessionCtx?.recordSharedAuditLog({
        aksi: aksi === 'baru' ? 'TAMBAH_DATA' : 'UBAH_DATA',
        entitas: 'DOKUMEN_LEGAL',
        id_entitas: dokumenHasil.kode,
        ringkasan_perubahan: ringkasanAudit,
      });

      // Kirim notifikasi in-app ke Manajerial IRGA & Top Management memakai sistem notifikasi yang sudah ada
      const penerimaEksekutif = (
        sessionCtx?.users ?? DEMO_EMPLOYEE_USERS
      ).filter(
        (u) =>
          u.role === 'MANAJERIAL_IRGA' || u.role === 'TOP_MANAGEMENT'
      );

      const judulNotif =
        aksi === 'baru'
          ? `[Dokumen Baru Terbit] [${dokumenHasil.kode}] ${dokumenHasil.judul}`
          : `[Perpanjangan v${versiBaruNo}] [${dokumenHasil.kode}] ${dokumenHasil.judul}`;
      const isiNotif = `${aktorNama} menyimpan ${
        aksi === 'baru' ? 'dokumen baru' : `perpanjangan Versi #${versiBaruNo}`
      } [${dokumenHasil.kode}] ${dokumenHasil.judul} (Nomor: ${
        dokumenHasil.nomor
      }, Berkas: ${fileUtamaPayload.nama}).`;

      penerimaEksekutif.forEach((penerima) => {
        sessionCtx?.publishNotification({
          modul: `lpro_${modul}`,
          ke_nik: penerima.nik,
          judul: judulNotif,
          isi: isiNotif,
          tautan: '/lpro/inventory-dokumen',
        });
      });

      const pesanToast =
        aksi === 'baru'
          ? `Berhasil menyimpan dokumen baru [${dokumenHasil.kode}] "${dokumenHasil.judul}" (Versi #1 Aktif).`
          : `Berhasil memperpanjang [${dokumenHasil.kode}] "${dokumenHasil.judul}" ke Versi #${versiBaruNo} (Versi lama digantikan).`;

      setTampilKonfirmasiTutup(false);
      onSuksesSimpan?.(dokumenHasil, aksi, pesanToast);
      onClose?.();
    } catch (err) {
      setErrorForm(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.'
      );
    } finally {
      setSedangMenyimpan(false);
      lockSimpanRef.current = false;
    }
  };

  // Jika dipakai dalam mode legacy field input tunggal (tanpa modal)
  if (onBerkasBerubah && !onSuksesSimpan && !onClose) {
    return (
      <div className="space-y-2">
        <input
          ref={inputUtamaRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          disabled={disabled}
          onChange={(e) => {
            void prosesUnggahBerkasUtama(e.target.files?.[0]);
          }}
          className="hidden"
        />
        {!berkasUtama ? (
          <div
            onClick={() => !disabled && inputUtamaRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-lpro-primary rounded-xl p-4 text-center cursor-pointer bg-slate-50"
          >
            <Upload className="w-5 h-5 text-lpro-primary mx-auto mb-1" />
            <div className="text-xs font-semibold text-slate-800">
              Pilih berkas PDF/JPG/PNG (maks. 10 MB)
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between p-3 rounded-xl bg-lpro-primary-tint/40 border border-lpro-border text-xs">
            <span className="font-bold text-slate-900 truncate">
              {berkasUtama.nama} ({formatUkuranBerkas(berkasUtama.ukuran)})
            </span>
            <button
              type="button"
              onClick={handleHapusBerkasUtama}
              className="text-rose-600 font-semibold cursor-pointer"
            >
              Hapus
            </button>
          </div>
        )}
        {errorUpload && (
          <div className="text-xs text-rose-600 font-semibold">{errorUpload}</div>
        )}
      </div>
    );
  }

  if (!isOpen || !akses.canTambah) return null;

  const labelOpsiBaru =
    modul === 'perjanjian' ? 'Baru' : 'Dokumen Baru Terbit';
  const labelOpsiPerpanjangan =
    modul === 'perjanjian' ? 'Perpanjangan/Addendum' : 'Perpanjangan';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden my-6 flex flex-col max-h-[92vh]">
        {/* Header Modal + Stepper 3 Langkah */}
        <div className="bg-[#0F172A] text-white px-5 py-4 border-b border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-lpro-primary text-white text-[10px] font-bold uppercase tracking-wider">
                  Modul {modul.toUpperCase()}
                </span>
                <span className="text-[11px] text-slate-300">
                  Entitas Default: <strong>{entitasDefault}</strong>
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mt-1">
                Upload &amp; Registrasi Dokumen L-PRO
              </h3>
            </div>
            <button
              type="button"
              disabled={sedangMenyimpan}
              onClick={handleMintaTutupModal}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Tutup Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Indikator Stepper 3 Langkah */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800 text-xs">
            {(
              [
                { no: 1, judul: '1. Pilih Aksi' },
                { no: 2, judul: '2. Upload & Data' },
                { no: 3, judul: '3. Review & Simpan' },
              ] as const
            ).map((step) => {
              const aktif = langkah === step.no;
              const selesai = langkah > step.no;
              return (
                <div
                  key={step.no}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                    aktif
                      ? 'bg-lpro-primary border-blue-400 text-white font-bold'
                      : selesai
                      ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300 font-semibold'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center text-[11px] font-extrabold shrink-0">
                    {selesai ? '✓' : step.no}
                  </span>
                  <span className="truncate">{step.judul}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Banner Konfirmasi sebelum menutup modal jika ada isian belum tersimpan */}
        {tampilKonfirmasiTutup && (
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-900 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Ada isian atau berkas yang belum disimpan. Yakin ingin menutup modal ini?
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setTampilKonfirmasiTutup(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100 cursor-pointer"
              >
                Lanjutkan Mengisi
              </button>
              <button
                type="button"
                onClick={() => {
                  setTampilKonfirmasiTutup(false);
                  onClose?.();
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
              >
                Ya, Tutup Tanpa Menyimpan
              </button>
            </div>
          </div>
        )}

        {/* Body Stepper */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* ================================================================
              LANGKAH 1: PILIH AKSI
             ================================================================ */}
          {langkah === 1 && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Langkah 1 — Pilih Jenis Aksi Dokumen
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih apakah Anda ingin mendaftarkan dokumen yang baru terbit atau memperpanjang masa berlaku dokumen yang sudah ada.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setAksi('baru');
                    setErrorForm(null);
                  }}
                  className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    aksi === 'baru'
                      ? 'border-lpro-primary bg-lpro-primary-tint/50 ring-1 ring-lpro-primary'
                      : 'border-slate-200 hover:border-lpro-primary/50 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-lpro-primary text-white flex items-center justify-center mb-2.5">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {labelOpsiBaru}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Buat entri dokumen baru beserta unggahan berkas resmi Versi #1 (status aktif).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAksi('perpanjangan');
                    setErrorForm(null);
                  }}
                  className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    aksi === 'perpanjangan'
                      ? 'border-lpro-primary bg-lpro-primary-tint/50 ring-1 ring-lpro-primary'
                      : 'border-slate-200 hover:border-lpro-primary/50 bg-white'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-lpro-primary text-white flex items-center justify-center mb-2.5">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {labelOpsiPerpanjangan}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Perbarui dokumen existing: versi lama otomatis menjadi &lsquo;digantikan&rsquo; (file lama tetap tersimpan) dan versi baru menjadi &lsquo;aktif&rsquo;.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* ================================================================
              LANGKAH 2: UPLOAD & DATA
             ================================================================ */}
          {langkah === 2 && (
            <div className="space-y-5">
              {/* Input File Tersembunyi (Desktop + Mobile Ambil Foto) */}
              <input
                ref={inputUtamaRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  void prosesUnggahBerkasUtama(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={inputKameraUtamaRef}
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                onChange={(e) => {
                  void prosesUnggahBerkasUtama(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={inputLampiranRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  void prosesUnggahLampiran(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={inputKameraLampiranRef}
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                onChange={(e) => {
                  void prosesUnggahLampiran(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />

              {/* BAGIAN A: DROPZONE DOKUMEN UTAMA (WAJIB 1 FILE) + LAMPIRAN (MAKS 4) */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      1. Unggah Berkas Dokumen Utama (Wajib 1 Berkas · PDF/JPG/PNG · Maks. 10 MB) *
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Tarik-lepas berkas ke kotak di bawah, klik untuk memilih file, atau gunakan tombol Ambil Foto pada perangkat mobile.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => inputKameraUtamaRef.current?.click()}
                    className="inline-flex sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-lpro-border bg-white hover:bg-lpro-primary-tint text-lpro-primary font-semibold text-xs cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Ambil Foto</span>
                  </button>
                </div>

                {!berkasUtama ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setSedangDragUtama(true);
                    }}
                    onDragLeave={() => setSedangDragUtama(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setSedangDragUtama(false);
                      void prosesUnggahBerkasUtama(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => inputUtamaRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer ${
                      sedangDragUtama
                        ? 'bg-lpro-primary-tint border-lpro-primary'
                        : 'bg-white hover:bg-lpro-primary-tint/30 border-slate-300 hover:border-lpro-primary'
                    }`}
                  >
                    <Upload className="w-6 h-6 text-lpro-primary mx-auto mb-1.5" />
                    <div className="font-bold text-slate-800">
                      Tarik &amp; lepas Dokumen Utama di sini atau Klik untuk Pilih Berkas
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Format diizinkan: PDF, JPG, PNG · Ukuran maksimal 10 MB · File duplikat ditolak otomatis
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-white border border-lpro-border space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-lpro-primary text-white flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            {berkasUtama.nama}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatUkuranBerkas(berkasUtama.ukuran)} · {berkasUtama.tipe} ·{' '}
                            <span className="text-emerald-700 font-semibold">
                              Progress {berkasUtama.progress}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setBerkasPreview((prev) =>
                              prev?.nama === berkasUtama.nama ? null : berkasUtama
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-lpro-primary" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleHapusBerkasUtama}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-200"
                        style={{ width: `${berkasUtama.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Lampiran Pendukung (Maks. 4 File) */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-lpro-primary" />
                      <span>
                        Lampiran Pendukung (Opsional · {lampiranList.length}/{MAKS_LAMPIRAN_PENDUKUNG} berkas)
                      </span>
                    </div>
                    {lampiranList.length < MAKS_LAMPIRAN_PENDUKUNG && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => inputLampiranRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-lpro-primary" />
                          <span>Tambah Lampiran</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => inputKameraLampiranRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                        >
                          <Camera className="w-3 h-3 text-lpro-primary" />
                          <span>Ambil Foto Lampiran</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {lampiranList.length < MAKS_LAMPIRAN_PENDUKUNG && (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setSedangDragLampiran(true);
                      }}
                      onDragLeave={() => setSedangDragLampiran(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setSedangDragLampiran(false);
                        void prosesUnggahLampiran(e.dataTransfer.files);
                      }}
                      onClick={() => inputLampiranRef.current?.click()}
                      className={`border border-dashed rounded-lg p-2.5 text-center text-[11px] transition-colors cursor-pointer ${
                        sedangDragLampiran
                          ? 'bg-lpro-primary-tint border-lpro-primary text-lpro-primary font-semibold'
                          : 'bg-white border-slate-300 text-slate-500 hover:border-lpro-primary'
                      }`}
                    >
                      Tarik &amp; lepas lampiran tambahan di sini (maks. 4 berkas PDF/JPG/PNG)
                    </div>
                  )}

                  {lampiranList.length > 0 && (
                    <div className="space-y-1.5">
                      {lampiranList.map((lamp, idx) => (
                        <div
                          key={`${lamp.nama}-${idx}`}
                          className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-800 truncate">
                                Lampiran #{idx + 1}: {lamp.nama}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {formatUkuranBerkas(lamp.ukuran)} · Progress {lamp.progress}%
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setBerkasPreview((prev) =>
                                    prev?.nama === lamp.nama ? null : lamp
                                  )
                                }
                                className="px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => handleHapusLampiran(idx)}
                                className="px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 cursor-pointer"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                          <div className="w-full h-1 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-lpro-primary"
                              style={{ width: `${lamp.progress}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Panel Preview Berkas */}
                {berkasPreview && (
                  <div className="p-3.5 rounded-xl bg-slate-900 text-white space-y-2 border border-slate-700">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold text-blue-300">
                        Pratinjau Berkas: {berkasPreview.nama}
                      </span>
                      <button
                        type="button"
                        onClick={() => setBerkasPreview(null)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {berkasPreview.url.startsWith('data:image/') ? (
                      <img
                        src={berkasPreview.url}
                        alt={berkasPreview.nama}
                        className="max-h-56 rounded-lg mx-auto object-contain bg-white p-1"
                      />
                    ) : (
                      <div className="p-3 rounded-lg bg-slate-800 text-slate-200 space-y-1 text-[11px]">
                        <div className="font-semibold text-white">
                          Dokumen Resmi Siap Disimpan ({berkasPreview.tipe})
                        </div>
                        <div>
                          Nama File: <span className="font-mono">{berkasPreview.nama}</span>
                        </div>
                        <div>
                          Ukuran: <strong>{formatUkuranBerkas(berkasPreview.ukuran)}</strong>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {errorUpload && (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorUpload}</span>
                  </div>
                )}
              </div>

              {/* BAGIAN B: FORM BARU ATAU FORM PERPANJANGAN */}
              {aksi === 'baru' ? (
                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold text-slate-900">
                    2. Data {labelOpsiBaru}
                  </h4>

                  {/* Peringatan Duplikat (Nomor + Pihak sama) dengan opsi Beralih ke Perpanjangan */}
                  {dokumenDuplikatNomorPihak && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-2">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold">
                            Peringatan Duplikat (Nomor &amp; Pihak Sama)
                          </div>
                          <p className="text-[11px] text-amber-900 mt-0.5">
                            Dokumen dengan nomor <strong>{dokumenDuplikatNomorPihak.nomor}</strong> dan pihak{' '}
                            <strong>{dokumenDuplikatNomorPihak.pihak}</strong> sudah terdaftar sebagai{' '}
                            <strong>[{dokumenDuplikatNomorPihak.kode}] {dokumenDuplikatNomorPihak.judul}</strong>.
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleBeralihKePerpanjanganDariDuplikat}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Beralih ke Perpanjangan Dokumen Ini</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Kategori *
                      </label>
                      <select
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      >
                        {kategoriOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Entitas / Unit *
                      </label>
                      <select
                        value={entitas}
                        onChange={(e) => setEntitas(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      >
                        {entitasOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {(modul === 'aset' ||
                      modul === 'perizinan' ||
                      modul === 'perjanjian') && (
                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="block font-semibold text-slate-700">
                            Lokasi Aset{' '}
                            {modul === 'aset' ||
                            (modul === 'perizinan' &&
                              kategori.trim().toUpperCase().startsWith('D'))
                              ? '*'
                              : '(Opsional)'}
                          </label>
                          {!lokasiAsetId ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              Belum dipetakan
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-lpro-primary border border-blue-200">
                              Terhubung ke Master Lokasi
                            </span>
                          )}
                        </div>
                        <select
                          value={lokasiAsetId}
                          onChange={(e) => setLokasiAsetId(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                        >
                          <option value="">
                            {modul === 'aset' ||
                            (modul === 'perizinan' &&
                              kategori.trim().toUpperCase().startsWith('D'))
                              ? '-- Pilih Lokasi Aset (Wajib) --'
                              : '-- Tidak Dipetakan ke Lokasi Aset --'}
                          </option>
                          {lokasiOptions.map((lok) => (
                            <option key={lok.value} value={lok.value}>
                              {lok.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Judul Dokumen *
                      </label>
                      <input
                        type="text"
                        value={judul}
                        onChange={(e) => setJudul(e.target.value)}
                        placeholder="Contoh: Izin Operasional Pemanfaatan Air Permukaan..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Pihak Penerbit / Mitra *
                      </label>
                      <input
                        type="text"
                        value={pihak}
                        onChange={(e) => setPihak(e.target.value)}
                        placeholder="Contoh: Kementerian PUPR / Mitra"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>

                    {modul === 'perjanjian' && (
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Jenis Pihak *
                        </label>
                        <select
                          value={jenisPihak}
                          onChange={(e) => setJenisPihak(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                        >
                          <option value="Internal Group">Internal Group</option>
                          <option value="Eksternal">Eksternal</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nomor Dokumen *
                      </label>
                      <input
                        type="text"
                        value={nomor}
                        onChange={(e) => setNomor(e.target.value)}
                        placeholder="Contoh: 503/018/IZIN-IPG/2026"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Terbit (YYYY-MM-DD) *
                      </label>
                      <input
                        type="date"
                        value={tanggalTerbit}
                        onChange={(e) => setTanggalTerbit(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Berakhir (YYYY-MM-DD)
                      </label>
                      <input
                        type="date"
                        disabled={tanpaBatasWaktu}
                        value={tanpaBatasWaktu ? '' : tanggalBerakhir}
                        onChange={(e) => setTanggalBerakhir(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono disabled:bg-slate-100"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tanpaBatasWaktu}
                          onChange={(e) => setTanpaBatasWaktu(e.target.checked)}
                        />
                        <span>Tanpa batas waktu (Berlaku tetap / sekali terbit)</span>
                      </label>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        PIC Penanggung Jawab *
                      </label>
                      <input
                        type="text"
                        value={picNama}
                        onChange={(e) => setPicNama(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Catatan / Perihal
                      </label>
                      <input
                        type="text"
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                        placeholder="Catatan atau perihal dokumen..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Terkait (Dokumen Terkait — Termasuk Perizinan / IR)
                      </label>
                      <select
                        value={terkaitId}
                        onChange={(e) => setTerkaitId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                      >
                        <option value="">-- Tanpa Dokumen Terkait --</option>
                        {dokumenService
                          .list({ termasukArsip: false })
                          .map((dokRef) => (
                            <option key={dokRef.id} value={dokRef.kode}>
                              [{dokRef.kode}] {dokRef.judul} ({dokRef.modul.toUpperCase()} · {dokRef.nomor})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                /* FORM PERPANJANGAN */
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-900">
                    2. Cari Dokumen Existing &amp; Isi Data {labelOpsiPerpanjangan}
                  </h4>

                  {/* Pencarian Dokumen Existing */}
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={kataKunciExisting}
                        onChange={(e) => setKataKunciExisting(e.target.value)}
                        placeholder="Cari kode atau judul dokumen existing..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>

                    <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                      {hasilCariExisting.map((dok) => {
                        const terpilih = dokumenExistingTerpilih?.id === dok.id;
                        return (
                          <button
                            key={dok.id}
                            type="button"
                            onClick={() => pilihDokumenExistingUntukPerpanjang(dok)}
                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              terpilih
                                ? 'bg-lpro-primary-tint font-bold text-lpro-primary'
                                : 'hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-lpro-primary mr-1.5">
                                [{dok.kode}]
                              </span>
                              <span className="truncate">{dok.judul}</span>
                              <div className="text-[10px] text-slate-500 font-mono">
                                No: {dok.nomor} · Berakhir:{' '}
                                {dok.tanpaBatasWaktu
                                  ? 'Tanpa Batas Waktu'
                                  : formatTanggalTampil(dok.tanggalBerakhir)}
                              </div>
                            </div>
                            {terpilih && (
                              <CheckCircle2 className="w-4 h-4 text-lpro-primary shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tampilan Data Lama Dokumen Terpilih */}
                  {dokumenExistingTerpilih && (
                    <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Data Dokumen Lama (Versi Aktif Saat Ini: #
                        {ambilVersiAktif(dokumenExistingTerpilih)?.no ?? 1})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500">Kode &amp; Judul:</span>{' '}
                          <strong className="text-slate-900">
                            [{dokumenExistingTerpilih.kode}] {dokumenExistingTerpilih.judul}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Pihak:</span>{' '}
                          <strong className="text-slate-900">
                            {dokumenExistingTerpilih.pihak}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Nomor Lama:</span>{' '}
                          <span className="font-mono font-bold text-slate-800">
                            {dokumenExistingTerpilih.nomor}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">Masa Berlaku Lama:</span>{' '}
                          <span className="font-mono font-bold text-amber-800">
                            {formatTanggalTampil(dokumenExistingTerpilih.tanggalTerbit)} s/d{' '}
                            {dokumenExistingTerpilih.tanpaBatasWaktu
                              ? 'Tanpa Batas Waktu'
                              : formatTanggalTampil(
                                  dokumenExistingTerpilih.tanggalBerakhir
                                )}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Input Nomor Baru, Terbit Baru, Berakhir Baru */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nomor Baru (Jika Berubah)
                      </label>
                      <input
                        type="text"
                        value={nomorBaruPerpanjangan}
                        onChange={(e) => setNomorBaruPerpanjangan(e.target.value)}
                        placeholder="Nomor dokumen versi baru..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Terbit Baru *
                      </label>
                      <input
                        type="date"
                        value={terbitBaruPerpanjangan}
                        onChange={(e) => setTerbitBaruPerpanjangan(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Berakhir Baru *
                      </label>
                      <input
                        type="date"
                        value={berakhirBaruPerpanjangan}
                        onChange={(e) => setBerakhirBaruPerpanjangan(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                    {(modul === 'aset' ||
                      modul === 'perizinan' ||
                      modul === 'perjanjian') && (
                      <div className="sm:col-span-3">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="block font-semibold text-slate-700">
                            Lokasi Aset{' '}
                            {dokumenExistingTerpilih?.modul === 'aset' ||
                            (dokumenExistingTerpilih?.modul === 'perizinan' &&
                              (dokumenExistingTerpilih?.kategori || '')
                                .trim()
                                .toUpperCase()
                                .startsWith('D'))
                              ? '*'
                              : '(Opsional)'}
                          </label>
                          {!lokasiAsetPerpanjangan && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Belum dipetakan
                            </span>
                          )}
                        </div>
                        <select
                          value={lokasiAsetPerpanjangan}
                          onChange={(e) =>
                            setLokasiAsetPerpanjangan(e.target.value)
                          }
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-800"
                        >
                          <option value="">
                            {dokumenExistingTerpilih?.modul === 'aset' ||
                            (dokumenExistingTerpilih?.modul === 'perizinan' &&
                              (dokumenExistingTerpilih?.kategori || '')
                                .trim()
                                .toUpperCase()
                                .startsWith('D'))
                              ? '-- Pilih Lokasi Aset (Wajib) --'
                              : '-- Belum Dipetakan ke Lokasi Aset --'}
                          </option>
                          {lokasiOptions.map((lok) => (
                            <option key={lok.value} value={lok.value}>
                              {lok.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {errorForm && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorForm}</span>
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              LANGKAH 3: REVIEW & SIMPAN
             ================================================================ */}
          {langkah === 3 && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Langkah 3 — Review Ringkasan &amp; Simpan
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Periksa kembali data dan berkas sebelum disimpan ke repositori terpadu L-PRO.
                </p>
              </div>

              {aksi === 'perpanjangan' && dokumenExistingTerpilih && (
                <div className="p-4 rounded-xl bg-blue-50 border-2 border-blue-200 space-y-2">
                  <div className="text-xs font-extrabold text-lpro-primary uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    <span>Perbandingan Masa Berlaku Lama → Baru</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center text-xs bg-white p-3 rounded-lg border border-blue-100">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">
                        Masa Berlaku Lama (Digantikan)
                      </div>
                      <div className="font-mono font-bold text-slate-700 mt-0.5">
                        {formatTanggalTampil(dokumenExistingTerpilih.tanggalTerbit)} s/d{' '}
                        {dokumenExistingTerpilih.tanpaBatasWaktu
                          ? 'Tanpa Batas Waktu'
                          : formatTanggalTampil(
                              dokumenExistingTerpilih.tanggalBerakhir
                            )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        No: {dokumenExistingTerpilih.nomor}
                      </div>
                    </div>

                    <div className="flex justify-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-lpro-primary text-white text-[11px] font-bold">
                        <span>Masa Berlaku Lama → Baru</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    <div>
                      <div className="text-[10px] font-bold text-emerald-700 uppercase">
                        Masa Berlaku Baru (Versi Aktif)
                      </div>
                      <div className="font-mono font-extrabold text-emerald-800 mt-0.5">
                        {formatTanggalTampil(terbitBaruPerpanjangan)} s/d{' '}
                        {formatTanggalTampil(berakhirBaruPerpanjangan)}
                      </div>
                      <div className="text-[11px] text-slate-600 font-mono">
                        No: {nomorBaruPerpanjangan.trim() || dokumenExistingTerpilih.nomor}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block">Jenis Aksi</span>
                  <span className="font-bold text-slate-900">
                    {aksi === 'baru' ? labelOpsiBaru : labelOpsiPerpanjangan}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Dokumen Utama</span>
                  <span className="font-bold text-lpro-primary">
                    {berkasUtama?.nama} ({formatUkuranBerkas(berkasUtama?.ukuran)})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Judul Dokumen</span>
                  <span className="font-bold text-slate-900">
                    {aksi === 'baru'
                      ? judul
                      : `[${dokumenExistingTerpilih?.kode}] ${dokumenExistingTerpilih?.judul}`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Nomor Dokumen</span>
                  <span className="font-mono font-bold text-slate-900">
                    {aksi === 'baru'
                      ? nomor
                      : nomorBaruPerpanjangan.trim() ||
                        dokumenExistingTerpilih?.nomor}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Kategori &amp; Entitas</span>
                  <span className="font-semibold text-slate-800">
                    {aksi === 'baru'
                      ? `${kategori} · ${entitas}`
                      : `${dokumenExistingTerpilih?.kategori} · ${dokumenExistingTerpilih?.entitas}`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Pihak &amp; PIC</span>
                  <span className="font-semibold text-slate-800">
                    {aksi === 'baru'
                      ? `${pihak} · PIC: ${picNama}`
                      : `${dokumenExistingTerpilih?.pihak} · PIC: ${dokumenExistingTerpilih?.picNama}`}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block">
                    Masa Berlaku yang Akan Disimpan
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {aksi === 'baru'
                      ? `${formatTanggalTampil(tanggalTerbit)} s/d ${
                          tanpaBatasWaktu
                            ? 'Tanpa Batas Waktu'
                            : formatTanggalTampil(tanggalBerakhir)
                        }`
                      : `${formatTanggalTampil(
                          terbitBaruPerpanjangan
                        )} s/d ${formatTanggalTampil(berakhirBaruPerpanjangan)}`}
                  </span>
                </div>
                {lampiranList.length > 0 && (
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block">
                      Lampiran Pendukung ({lampiranList.length})
                    </span>
                    <span className="text-slate-700 font-medium">
                      {lampiranList.map((l) => l.nama).join(', ')}
                    </span>
                  </div>
                )}
              </div>

              {errorForm && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorForm}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigasi Stepper */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
          <div>
            {langkah > 1 ? (
              <button
                type="button"
                disabled={sedangMenyimpan}
                onClick={() => {
                  setErrorForm(null);
                  setLangkah((prev) => (prev === 3 ? 2 : 1));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={sedangMenyimpan}
                onClick={handleMintaTutupModal}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
              >
                Batal
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {langkah === 1 && (
              <button
                type="button"
                onClick={() => setLangkah(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
              >
                <span>Lanjut ke Upload &amp; Data</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {langkah === 2 && (
              <button
                type="button"
                onClick={handleLanjutKeLangkahTiga}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
              >
                <span>Lanjut ke Review &amp; Simpan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {langkah === 3 && (
              <button
                type="button"
                disabled={sedangMenyimpan}
                onClick={handleSimpanFinal}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{sedangMenyimpan ? 'Menyimpan...' : 'Simpan'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export interface ButirUjiUploadDokumen {
  nama: string;
  lulus: boolean;
  keterangan: string;
}

/**
 * UJI DEV-ONLY untuk UploadDokumen & dokumenService:
 * 1) tambah 1 dokumen baru → Total +1
 * 2) perpanjang dengan berakhir lebih awal → ditolak
 * 3) .docx / 11 MB → ditolak
 * 4) login Manajerial → tombol tidak tampil
 * 5) klik Simpan 2x cepat → hanya 1 dokumen
 */
export function jalankanUjiUploadDokumenDev(): {
  lulusSemua: boolean;
  gagal: ButirUjiUploadDokumen[];
  hasil: ButirUjiUploadDokumen[];
} {
  return dokumenStore.jalankanDenganSnapshotUji(() => {
    const hasil: ButirUjiUploadDokumen[] = [];

    // 1) tambah 1 dokumen baru -> Total +1
    const sebelumList = dokumenService.list({
      modul: 'perizinan',
      termasukArsip: false,
    });
    const totalSebelum = sebelumList.length;
    const dokBaru = dokumenService.create(
      {
        modul: 'perizinan',
        judul: 'Izin Uji Tambah Satu Dokumen',
        kategori: 'A Legalitas Badan Usaha',
        entitas: 'PT Indoprima Gemilang',
        pihak: 'Kementerian Hukum dan HAM',
        nomor: `UJI-BARU-${Date.now()}`,
        tanggalTerbit: '2026-10-29',
        tanggalBerakhir: '2027-10-29',
        tanpaBatasWaktu: false,
        picNama: 'Budi Santoso',
        file: {
          nama: 'izin_uji_baru.pdf',
          tipe: 'application/pdf',
          ukuran: 150000,
          url: '/berkas-lpro/izin_uji_baru.pdf',
        },
      },
      'Budi Santoso'
    );
    const sesudahList = dokumenService.list({
      modul: 'perizinan',
      termasukArsip: false,
    });
    const totalSesudah = sesudahList.length;
    const statusDokBaru = hitungStatus(dokBaru, '2026-10-29', 90);
    const lulusTambah =
      totalSesudah === totalSebelum + 1 &&
      dokBaru.versi.length === 1 &&
      dokBaru.versi[0].status === 'aktif' &&
      statusDokBaru === 'aktif';

    hasil.push({
      nama: 'tambah 1 dokumen baru → Total +1',
      lulus: lulusTambah,
      keterangan: `Total ${totalSebelum} → ${totalSesudah}, versi[0]=${dokBaru.versi[0]?.status}, status=${statusDokBaru}`,
    });

    // 2) perpanjang dengan berakhir lebih awal -> ditolak
    let ditolakBerakhirLebihAwal = false;
    try {
      dokumenService.perpanjang(
        dokBaru.id,
        {
          nomor: `${dokBaru.nomor}/EXT`,
          tanggalTerbit: '2026-10-29',
          tanggalBerakhir: '2027-05-01', // Lebih awal dari 2027-10-29
          file: {
            nama: 'perpanjangan_invalid.pdf',
            tipe: 'application/pdf',
            ukuran: 140000,
            url: '/berkas-lpro/perpanjangan_invalid.pdf',
          },
        },
        'Budi Santoso'
      );
    } catch {
      ditolakBerakhirLebihAwal = true;
    }
    hasil.push({
      nama: 'perpanjang dengan berakhir lebih awal → ditolak',
      lulus: ditolakBerakhirLebihAwal,
      keterangan: ditolakBerakhirLebihAwal
        ? 'Ditolak sesuai aturan (berakhir baru <= masa berlaku lama)'
        : 'Gagal menolak tanggal berakhir lebih awal',
    });

    // 3) .docx / 11 MB -> ditolak
    const cekDocx = validasiBerkasUpload(
      {
        name: 'dokumen_salah.docx',
        size: 500 * 1024,
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
      []
    );
    const cek11MB = validasiBerkasUpload(
      {
        name: 'dokumen_besar.pdf',
        size: 11 * 1024 * 1024,
        type: 'application/pdf',
      },
      []
    );
    const lulusValidasiFile = !cekDocx.valid && !cek11MB.valid;
    hasil.push({
      nama: '.docx/11 MB → ditolak',
      lulus: lulusValidasiFile,
      keterangan: `docx valid=${cekDocx.valid}, 11MB valid=${cek11MB.valid}`,
    });

    // 4) login Manajerial -> tombol tidak tampil
    const aksesManajerial = evaluasiAksesLPro('MANAJERIAL_IRGA', 'MANAJER');
    const aksesStaff = evaluasiAksesLPro('STAFF_IRLEGAL', 'STAF');
    const lulusManajerial =
      aksesManajerial.canTambah === false && aksesStaff.canTambah === true;
    hasil.push({
      nama: 'login Manajerial → tombol tidak tampil',
      lulus: lulusManajerial,
      keterangan: `Manajerial canTambah=${aksesManajerial.canTambah}, Staff canTambah=${aksesStaff.canTambah}`,
    });

    // 5) klik Simpan 2x cepat -> hanya 1 dokumen
    const guard = new GuardSimpanSekali();
    const sebelumDouble = dokumenService.list({
      modul: 'perizinan',
      termasukArsip: false,
    }).length;

    guard.jalankanKlikGandaSimulasi(() => {
      return dokumenService.create(
        {
          modul: 'perizinan',
          judul: 'Dokumen Uji Klik Ganda',
          kategori: 'A Legalitas Badan Usaha',
          entitas: 'PT Indoprima Gemilang',
          pihak: 'Kemenkumham',
          nomor: `UJI-DBL-${Date.now()}`,
          tanggalTerbit: '2026-10-29',
          tanggalBerakhir: '2027-10-29',
          picNama: 'Budi Santoso',
          file: {
            nama: 'uji_double.pdf',
            tipe: 'application/pdf',
            ukuran: 120000,
            url: '/berkas-lpro/uji_double.pdf',
          },
        },
        'Budi Santoso'
      );
    });

    const sesudahDouble = dokumenService.list({
      modul: 'perizinan',
      termasukArsip: false,
    }).length;
    const lulusDoubleClick = sesudahDouble - sebelumDouble === 1;
    hasil.push({
      nama: 'klik Simpan 2x cepat → hanya 1 dokumen',
      lulus: lulusDoubleClick,
      keterangan: `Selisih dokumen bertambah = ${sesudahDouble - sebelumDouble}`,
    });

    // 6) Buat perizinan kategori D tanpa lokasi → ditolak; kategori A tanpa lokasi → diterima
    let katDTanpaLokasiDitolak = false;
    try {
      dokumenService.create(
        {
          modul: 'perizinan',
          judul: 'Uji Kategori D Tanpa Lokasi',
          kategori: 'D Aset Tanah/Bangunan/Tata Ruang',
          entitas: 'Plant 1',
          pihak: 'BPN',
          nomor: `UJI-KAT-D-${Date.now()}`,
          tanggalTerbit: '2026-10-29',
          tanggalBerakhir: '2028-10-29',
          picNama: 'Budi Santoso',
          lokasiAsetId: null,
        },
        'Budi Santoso'
      );
    } catch {
      katDTanpaLokasiDitolak = true;
    }

    let katATanpaLokasiDiterima = false;
    try {
      const dokKatA = dokumenService.create(
        {
          modul: 'perizinan',
          judul: 'Uji Kategori A Tanpa Lokasi',
          kategori: 'A Legalitas Badan Usaha',
          entitas: 'PT Indoprima Gemilang',
          pihak: 'Kemenkumham',
          nomor: `UJI-KAT-A-${Date.now()}`,
          tanggalTerbit: '2026-10-29',
          tanggalBerakhir: '2028-10-29',
          picNama: 'Budi Santoso',
          lokasiAsetId: null,
        },
        'Budi Santoso'
      );
      katATanpaLokasiDiterima = Boolean(dokKatA && !dokKatA.lokasiAsetId);
    } catch {
      katATanpaLokasiDiterima = false;
    }

    hasil.push({
      nama: 'Buat perizinan kategori D tanpa lokasi → ditolak; kategori A tanpa lokasi → diterima',
      lulus: katDTanpaLokasiDitolak && katATanpaLokasiDiterima,
      keterangan: `Kat D ditolak=${katDTanpaLokasiDitolak}, Kat A diterima=${katATanpaLokasiDiterima}`,
    });

    const gagal = hasil.filter((h) => !h.lulus);
    return {
      lulusSemua: gagal.length === 0,
      gagal,
      hasil,
    };
  });
}
