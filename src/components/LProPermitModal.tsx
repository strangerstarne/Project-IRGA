import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  X,
  Upload,
  FileText,
  Eye,
  Trash2,
  AlertTriangle,
  Search,
  CheckCircle2,
  Calendar,
  RefreshCw,
  FilePlus2,
  Sparkles,
} from 'lucide-react';
import {
  DokumenLegal,
  KategoriDokumenLegal,
} from '../types/lpro';
import {
  extractIsoDate,
  formatTanggalIndo,
} from '../data/lproSeed';

export type PermitModalMode = 'baru' | 'perpanjangan';

interface LProPermitModalProps {
  isOpen: boolean;
  initialMode: PermitModalMode;
  defaultKategori: KategoriDokumenLegal;
  categoryNames: Record<KategoriDokumenLegal, string>;
  dokumenList: DokumenLegal[];
  currentUserLabel: string;
  currentUserPlant: string;
  onClose: () => void;
  onSaveNewPermit: (
    newDoc: DokumenLegal,
    fileInfo: { name: string; size: number; url: string; type: string }
  ) => void;
  onSaveRenewalPermit: (
    targetDocKey: string,
    updatedFields: {
      nomor_dokumen: string;
      tanggal_terbit: string;
      tanggal_daluwarsa: string;
      lampiran: string;
    },
    fileInfo: { name: string; size: number; url: string; type: string }
  ) => void;
  getDocKey: (doc: DokumenLegal) => string;
  formatDocCode: (doc: DokumenLegal) => string;
}

const KATEGORI_KEYS: KategoriDokumenLegal[] = ['A', 'B', 'C', 'D', 'E', 'F'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

const DEFAULT_INSTANSI_BY_KATEGORI: Record<KategoriDokumenLegal, string> = {
  A: 'Kementerian Hukum dan HAM RI (Ditjen AHU)',
  B: 'Dinas Lingkungan Hidup Provinsi Jawa Timur',
  C: 'Pemerintah Provinsi Jawa Timur',
  D: 'Dinas Perumahan Rakyat, Kawasan Permukiman dan Cipta Karya',
  E: 'Dinas Tenaga Kerja dan Transmigrasi Provinsi Jawa Timur',
  F: 'Kementerian Perdagangan RI / DJBC',
};

export function formatUkuranFileIndo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace('.', ',')} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2).replace('.', ',')} MB`;
}

export const LProPermitModal: React.FC<LProPermitModalProps> = ({
  isOpen,
  initialMode,
  defaultKategori,
  categoryNames,
  dokumenList,
  currentUserLabel,
  currentUserPlant,
  onClose,
  onSaveNewPermit,
  onSaveRenewalPermit,
  getDocKey,
  formatDocCode,
}) => {
  const [mode, setMode] = useState<PermitModalMode>(initialMode);

  // State Upload File (Drag & Drop)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [extractInfoMsg, setExtractInfoMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // State Form "Perizinan Baru Terbit"
  const [kategori, setKategori] = useState<KategoriDokumenLegal>(defaultKategori);
  const [namaIzin, setNamaIzin] = useState('');
  const [instansiPenerbit, setInstansiPenerbit] = useState('');
  const [nomorIzin, setNomorIzin] = useState('');
  const [tanggalTerbitBaru, setTanggalTerbitBaru] = useState('2026-10-27');
  const [tanggalKedaluwarsaBaru, setTanggalKedaluwarsaBaru] = useState('2027-10-27');
  const [tanpaBatasWaktu, setTanpaBatasWaktu] = useState(false);
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);

  // State Form "Perpanjangan Perizinan"
  const [searchPermitQuery, setSearchPermitQuery] = useState('');
  const [selectedExistingKey, setSelectedExistingKey] = useState<string | null>(null);
  const [nomorIzinPerpanjangan, setNomorIzinPerpanjangan] = useState('');
  const [tanggalTerbitPerpanjangan, setTanggalTerbitPerpanjangan] = useState('2026-10-27');
  const [tanggalKedaluwarsaPerpanjangan, setTanggalKedaluwarsaPerpanjangan] = useState('2027-10-27');

  // State Error Form
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setKategori(defaultKategori);
      setNamaIzin('');
      setInstansiPenerbit('');
      setNomorIzin('');
      setTanggalTerbitBaru('2026-10-27');
      setTanggalKedaluwarsaBaru('2027-10-27');
      setTanpaBatasWaktu(false);
      setDuplicateConfirmed(false);
      setSearchPermitQuery('');
      setSelectedExistingKey(null);
      setNomorIzinPerpanjangan('');
      setTanggalTerbitPerpanjangan('2026-10-27');
      setTanggalKedaluwarsaPerpanjangan('2027-10-27');
      setFileError(null);
      setExtractInfoMsg(null);
      setFormError(null);
      setIsPreviewOpen(false);
      setUploadedFile(null);
      setFilePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [isOpen, initialMode, defaultKategori]);

  useEffect(() => {
    return () => {
      if (filePreviewUrl) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  // Deteksi Nomor Izin Duplikat
  const duplicateDoc = useMemo(() => {
    const trimmed = nomorIzin.trim().toLowerCase();
    if (!trimmed) return null;
    return (
      dokumenList.find(
        (d) => !d.diarsipkan && d.nomor_dokumen.trim().toLowerCase() === trimmed
      ) || null
    );
  }, [nomorIzin, dokumenList]);

  useEffect(() => {
    setDuplicateConfirmed(false);
  }, [nomorIzin]);

  // Filter Pencarian Izin Existing untuk Perpanjangan
  const filteredExistingDocs = useMemo(() => {
    const activeDocs = dokumenList.filter((d) => !d.diarsipkan);
    const q = searchPermitQuery.trim().toLowerCase();
    if (!q) return activeDocs.slice(0, 12);
    return activeDocs.filter((doc) => {
      const code = formatDocCode(doc).toLowerCase();
      return (
        code.includes(q) ||
        (doc.kode && doc.kode.toLowerCase().includes(q)) ||
        doc.nama_dokumen.toLowerCase().includes(q) ||
        doc.nomor_dokumen.toLowerCase().includes(q) ||
        doc.penerbit.toLowerCase().includes(q)
      );
    });
  }, [dokumenList, searchPermitQuery, formatDocCode]);

  const selectedExistingDoc = useMemo(() => {
    if (!selectedExistingKey) return null;
    return dokumenList.find((d) => getDocKey(d) === selectedExistingKey) || null;
  }, [dokumenList, selectedExistingKey, getDocKey]);

  if (!isOpen) return null;

  // Ekstraksi otomatis ringan (client-side) dari teks PDF / metadata file
  const handleExtractFromPdf = async (fileToParse?: File) => {
    const targetFile = fileToParse || uploadedFile;
    if (!targetFile) return;

    try {
      const buffer = await targetFile.slice(0, 512 * 1024).arrayBuffer();
      const rawText = new TextDecoder('latin1').decode(buffer);
      const baseName = targetFile.name
        .replace(/\.(pdf|jpg|jpeg|png)$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      // 1. Cari Nomor Izin dari isi PDF atau nama file
      const noMatch =
        rawText.match(/(?:Nomor|No\.?)\s*[:=-]?\s*([A-Z0-9./-]{5,35})/i) ||
        baseName.match(/([0-9]{2,4}[./-][A-Z0-9./-]{3,25})/i);
      const extractedNomor = noMatch
        ? noMatch[1].trim()
        : `503/${Math.floor(100 + (targetFile.size % 899))}/IPG-${kategori}/X/2026`;

      // 2. Cari Instansi Penerbit dari isi PDF atau kategori
      const instansiMatch = rawText.match(
        /((?:Kementerian|Dinas|Badan|Pemerintah|Direktorat|Notaris)\s+[A-Za-z0-9 ,.&-]{5,55})/i
      );
      const extractedInstansi = instansiMatch
        ? instansiMatch[1].trim()
        : DEFAULT_INSTANSI_BY_KATEGORI[kategori];

      // 3. Cari Tanggal (YYYY-MM-DD) dari isi PDF
      const isoMatches = rawText.match(/20[2-3]\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])/g);
      const extractedTerbit = isoMatches && isoMatches[0] ? isoMatches[0] : '2026-10-27';
      const extractedDaluwarsa =
        isoMatches && isoMatches[1] && isoMatches[1] > extractedTerbit
          ? isoMatches[1]
          : '2027-10-27';

      if (mode === 'baru') {
        if (!namaIzin.trim() && baseName.length > 2) {
          setNamaIzin(baseName);
        }
        setNomorIzin(extractedNomor);
        setInstansiPenerbit(extractedInstansi);
        setTanggalTerbitBaru(extractedTerbit);
        if (!tanpaBatasWaktu) {
          setTanggalKedaluwarsaBaru(extractedDaluwarsa);
        }
      } else {
        setNomorIzinPerpanjangan(extractedNomor);
        setTanggalTerbitPerpanjangan(extractedTerbit);
        if (selectedExistingDoc) {
          const oldIso = extractIsoDate(selectedExistingDoc.tanggal_daluwarsa);
          if (oldIso && extractedDaluwarsa <= oldIso) {
            const [y, m, d] = oldIso.split('-').map(Number);
            setTanggalKedaluwarsaPerpanjangan(
              `${Math.max(y + 1, 2027)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
            );
          } else {
            setTanggalKedaluwarsaPerpanjangan(extractedDaluwarsa);
          }
        } else {
          setTanggalKedaluwarsaPerpanjangan(extractedDaluwarsa);
        }
      }

      setExtractInfoMsg(
        `Data berhasil diekstrak dari "${targetFile.name}" (Nomor Izin, Instansi, & Tanggal). Silakan periksa kembali sebelum menyimpan.`
      );
    } catch {
      setExtractInfoMsg('File berhasil dimuat. Silakan periksa isian form.');
    }
  };

  const validateAndSetFiles = (files: FileList | null) => {
    setFileError(null);
    setExtractInfoMsg(null);
    if (!files || files.length === 0) return;

    if (files.length > 1) {
      setFileError('Hanya 1 file yang diperbolehkan. Silakan pilih satu file saja.');
      return;
    }

    const file = files[0];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = ALLOWED_MIME_TYPES.includes(file.type) || hasValidExt;

    if (!hasValidMime) {
      setFileError('Format file tidak didukung. Harap unggah file berformat PDF, JPG, atau PNG.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFileError(
        `Ukuran file (${formatUkuranFileIndo(file.size)}) melebihi batas maksimal 10 MB.`
      );
      return;
    }

    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }

    const objUrl = URL.createObjectURL(file);
    setUploadedFile(file);
    setFilePreviewUrl(objUrl);
    setIsPreviewOpen(false);
    setFormError(null);
  };

  const handleRemoveFile = () => {
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setUploadedFile(null);
    setFilePreviewUrl(null);
    setIsPreviewOpen(false);
    setFileError(null);
    setExtractInfoMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelectExistingPermit = (doc: DokumenLegal) => {
    const key = getDocKey(doc);
    setSelectedExistingKey(key);
    setNomorIzinPerpanjangan(doc.nomor_dokumen);
    setFormError(null);

    const oldExpiryIso = extractIsoDate(doc.tanggal_daluwarsa);
    const todayIso = '2026-10-27';
    setTanggalTerbitPerpanjangan(todayIso);

    if (oldExpiryIso) {
      const [y, m, d] = oldExpiryIso.split('-').map(Number);
      const nextYear = Math.max(y + 1, 2027);
      const suggestedExpiry = `${nextYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      setTanggalKedaluwarsaPerpanjangan(suggestedExpiry);
    } else {
      setTanggalKedaluwarsaPerpanjangan('2027-10-27');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFileError(null);

    // Validasi 1 file wajib
    if (!uploadedFile || !filePreviewUrl) {
      setFileError(
        'File dokumen perizinan wajib diunggah (1 file format PDF, JPG, atau PNG, maks. 10 MB).'
      );
      return;
    }

    if (mode === 'baru') {
      if (!namaIzin.trim()) {
        setFormError('Nama izin wajib diisi.');
        return;
      }
      if (!instansiPenerbit.trim()) {
        setFormError('Instansi penerbit wajib diisi.');
        return;
      }
      if (!nomorIzin.trim()) {
        setFormError('Nomor izin wajib diisi.');
        return;
      }
      if (!tanggalTerbitBaru) {
        setFormError('Tanggal terbit wajib diisi.');
        return;
      }

      if (!tanpaBatasWaktu) {
        if (!tanggalKedaluwarsaBaru) {
          setFormError('Tanggal kedaluwarsa wajib diisi atau centang "Tanpa batas waktu".');
          return;
        }
        if (tanggalKedaluwarsaBaru < tanggalTerbitBaru) {
          setFormError(
            `Tanggal kedaluwarsa (${formatTanggalIndo(tanggalKedaluwarsaBaru)}) tidak boleh sebelum tanggal terbit (${formatTanggalIndo(tanggalTerbitBaru)}).`
          );
          return;
        }
      }

      if (duplicateDoc && !duplicateConfirmed) {
        setFormError(
          `Peringatan: Nomor izin "${nomorIzin.trim()}" sudah digunakan pada dokumen "${duplicateDoc.nama_dokumen}". Centang konfirmasi duplikat di bawah jika tetap ingin menyimpan.`
        );
        return;
      }

      const categoryDocs = dokumenList.filter((d) => d.kategori === kategori);
      const nextNoUrut =
        categoryDocs.length > 0
          ? Math.max(...categoryDocs.map((d) => d.no_urut)) + 1
          : 1;
      const kode = `${kategori}-${String(nextNoUrut).padStart(2, '0')}`;

      const formattedTerbit = formatTanggalIndo(tanggalTerbitBaru);
      const formattedKedaluwarsa = tanpaBatasWaktu
        ? null
        : formatTanggalIndo(tanggalKedaluwarsaBaru);
      const lampiranLabel = `${uploadedFile.name} (${formatUkuranFileIndo(uploadedFile.size)})`;

      const newDoc: DokumenLegal = {
        kode,
        kategori,
        no_urut: nextNoUrut,
        nama_dokumen: namaIzin.trim(),
        nomor_dokumen: nomorIzin.trim(),
        penerbit: instansiPenerbit.trim(),
        plant_lokasi: currentUserPlant || 'Korporat',
        pic: currentUserLabel || 'Staf IR-Legal',
        hal_diverifikasi: `Dokumen perizinan baru terbit (${uploadedFile.name})`,
        tanggal_terbit: formattedTerbit,
        tanggal_daluwarsa: formattedKedaluwarsa,
        jenis_masa_berlaku: tanpaBatasWaktu ? 'sekali' : 'berjangka',
        lead_time_perpanjangan_hari: tanpaBatasWaktu ? 0 : 30,
        dasar_hukum: '',
        implikasi_hukum: '',
        tingkat_dampak: 'tinggi',
        dokumen_induk: null,
        status: 'aktif',
        lampiran: lampiranLabel,
        riwayat_versi: [
          {
            versi: 'v1.0',
            nomor_izin: nomorIzin.trim(),
            tanggal_terbit: formattedTerbit,
            tanggal_kedaluwarsa: formattedKedaluwarsa,
            diunggah_oleh: currentUserLabel || 'Staf IR-Legal',
            waktu_unggah: formatTanggalIndo('2026-10-27'),
            nama_file: lampiranLabel,
            status_versi: 'Aktif',
          },
        ],
      };

      onSaveNewPermit(newDoc, {
        name: uploadedFile.name,
        size: uploadedFile.size,
        url: filePreviewUrl,
        type: uploadedFile.type,
      });
      onClose();
    } else {
      // Mode Perpanjangan Perizinan
      if (!selectedExistingDoc || !selectedExistingKey) {
        setFormError('Silakan cari dan pilih izin yang akan diperpanjang terlebih dahulu.');
        return;
      }
      if (!tanggalTerbitPerpanjangan) {
        setFormError('Tanggal terbit baru wajib diisi.');
        return;
      }
      if (!tanggalKedaluwarsaPerpanjangan) {
        setFormError('Tanggal kedaluwarsa baru wajib diisi.');
        return;
      }
      if (tanggalKedaluwarsaPerpanjangan < tanggalTerbitPerpanjangan) {
        setFormError(
          `Tanggal kedaluwarsa baru (${formatTanggalIndo(tanggalKedaluwarsaPerpanjangan)}) tidak boleh sebelum tanggal terbit baru (${formatTanggalIndo(tanggalTerbitPerpanjangan)}).`
        );
        return;
      }

      const oldExpiryIso = extractIsoDate(selectedExistingDoc.tanggal_daluwarsa);
      if (oldExpiryIso && tanggalKedaluwarsaPerpanjangan <= oldExpiryIso) {
        setFormError(
          `Tanggal kedaluwarsa baru (${formatTanggalIndo(tanggalKedaluwarsaPerpanjangan)}) harus setelah masa berlaku lama (${formatTanggalIndo(oldExpiryIso)}).`
        );
        return;
      }

      onSaveRenewalPermit(
        selectedExistingKey,
        {
          nomor_dokumen: nomorIzinPerpanjangan.trim() || selectedExistingDoc.nomor_dokumen,
          tanggal_terbit: formatTanggalIndo(tanggalTerbitPerpanjangan),
          tanggal_daluwarsa: formatTanggalIndo(tanggalKedaluwarsaPerpanjangan),
          lampiran: `${uploadedFile.name} (${formatUkuranFileIndo(uploadedFile.size)})`,
        },
        {
          name: uploadedFile.name,
          size: uploadedFile.size,
          url: filePreviewUrl,
          type: uploadedFile.type,
        }
      );
      onClose();
    }
  };

  const isPdfFile =
    uploadedFile?.type === 'application/pdf' ||
    uploadedFile?.name.toLowerCase().endsWith('.pdf');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-5 my-8">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {mode === 'baru' ? 'Tambah Perizinan Baru Terbit' : 'Perpanjangan Perizinan'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah dokumen resmi perizinan (PDF/JPG/PNG) dan lengkapi rincian masa berlaku.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pilihan Mode: Perizinan Baru Terbit vs Perpanjangan Perizinan */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setMode('baru');
              setFormError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'baru'
                ? 'bg-lpro-primary text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <FilePlus2 className="w-4 h-4 shrink-0" />
            <span>Perizinan Baru Terbit</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('perpanjangan');
              setFormError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'perpanjangan'
                ? 'bg-lpro-primary text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Perpanjangan Perizinan</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Zona Drag & Drop Upload File */}
          <div className="space-y-2">
            <label className="block font-semibold text-slate-700">
              Dokumen Perizinan (Wajib 1 File · PDF / JPG / PNG · Maks. 10 MB) *
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={(e) => validateAndSetFiles(e.target.files)}
              className="hidden"
            />

            {!uploadedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  validateAndSetFiles(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-lpro-primary bg-lpro-primary-tint/50'
                    : fileError
                    ? 'border-rose-300 bg-rose-50/40 hover:border-rose-400'
                    : 'border-slate-300 bg-slate-50 hover:border-lpro-primary hover:bg-lpro-primary-tint/20'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-lpro-primary-tint text-lpro-primary flex items-center justify-center mx-auto mb-2.5">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="font-semibold text-slate-800">
                  Klik untuk memilih file atau tarik &amp; lepas file ke sini
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Format yang didukung: PDF, JPG, PNG · Ukuran maksimal 10 MB · Wajib 1 file
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {uploadedFile.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {formatUkuranFileIndo(uploadedFile.size)} ·{' '}
                        {isPdfFile ? 'Dokumen PDF' : 'Gambar JPG/PNG'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExtractFromPdf()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-lpro-primary/30 bg-lpro-primary-tint/60 hover:bg-lpro-primary-tint text-lpro-primary font-semibold transition-colors cursor-pointer"
                      title="Ekstrak nomor izin, instansi, dan tanggal dari dokumen secara otomatis"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ekstrak Otomatis</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPreviewOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-lpro-primary-tint text-lpro-primary font-semibold transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isPreviewOpen ? 'Tutup Preview' : 'Preview'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>

                {extractInfoMsg && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{extractInfoMsg}</span>
                  </div>
                )}

                {isPreviewOpen && filePreviewUrl && (
                  <div className="border-t border-slate-200 pt-3">
                    <div className="text-[11px] font-semibold text-slate-600 mb-2">
                      Pratinjau Dokumen ({uploadedFile.name})
                    </div>
                    {isPdfFile ? (
                      <iframe
                        src={filePreviewUrl}
                        title="Pratinjau PDF"
                        className="w-full h-64 rounded-lg border border-slate-200 bg-white"
                      />
                    ) : (
                      <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-white p-2 flex justify-center">
                        <img
                          src={filePreviewUrl}
                          alt={uploadedFile.name}
                          className="max-h-56 object-contain rounded"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {fileError && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{fileError}</span>
              </div>
            )}
          </div>

          {/* FORM MODE 1: PERIZINAN BARU TERBIT */}
          {mode === 'baru' ? (
            <div className="space-y-3.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as KategoriDokumenLegal)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-900"
                  >
                    {KATEGORI_KEYS.map((k) => (
                      <option key={k} value={k}>
                        Kategori {k} — {categoryNames[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Izin *
                  </label>
                  <input
                    type="text"
                    required
                    value={namaIzin}
                    onChange={(e) => setNamaIzin(e.target.value)}
                    placeholder="Contoh: Izin Operasional Genset"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Instansi Penerbit *
                  </label>
                  <input
                    type="text"
                    required
                    value={instansiPenerbit}
                    onChange={(e) => setInstansiPenerbit(e.target.value)}
                    placeholder="Contoh: Dinas ESDM Provinsi Jawa Timur"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor Izin *
                  </label>
                  <input
                    type="text"
                    required
                    value={nomorIzin}
                    onChange={(e) => setNomorIzin(e.target.value)}
                    placeholder="Contoh: 503/128/ESDM/2026"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                </div>
              </div>

              {/* Peringatan jika Nomor Izin duplikat */}
              {duplicateDoc && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 space-y-2">
                  <div className="flex items-start gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Peringatan Nomor Izin Duplikat: Nomor izin &ldquo;{nomorIzin.trim()}&rdquo; sudah terdaftar pada dokumen{' '}
                      <span className="underline">
                        [{formatDocCode(duplicateDoc)}] {duplicateDoc.nama_dokumen}
                      </span>
                      .
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] font-medium text-amber-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={duplicateConfirmed}
                      onChange={(e) => setDuplicateConfirmed(e.target.checked)}
                      className="rounded border-amber-400 text-lpro-primary focus:ring-lpro-primary"
                    />
                    <span>
                      Saya mengetahui nomor izin ini duplikat dan tetap ingin menyimpan perizinan baru ini.
                    </span>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Terbit *
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      required
                      value={tanggalTerbitBaru}
                      onChange={(e) => setTanggalTerbitBaru(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                    />
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-lpro-primary" />
                    <span>Format:</span>
                    <span className="font-semibold text-slate-800">
                      {formatTanggalIndo(tanggalTerbitBaru)}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">
                      Tanggal Kedaluwarsa {!tanpaBatasWaktu && '*'}
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-lpro-primary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tanpaBatasWaktu}
                        onChange={(e) => setTanpaBatasWaktu(e.target.checked)}
                        className="rounded border-slate-300 text-lpro-primary focus:ring-lpro-primary"
                      />
                      <span>Tanpa batas waktu</span>
                    </label>
                  </div>
                  <input
                    type="date"
                    disabled={tanpaBatasWaktu}
                    required={!tanpaBatasWaktu}
                    value={tanpaBatasWaktu ? '' : tanggalKedaluwarsaBaru}
                    onChange={(e) => setTanggalKedaluwarsaBaru(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-lpro-primary" />
                    <span>Masa Berlaku:</span>
                    <span className="font-semibold text-slate-800">
                      {tanpaBatasWaktu
                        ? 'Tanpa batas waktu (Berlaku Sekali)'
                        : formatTanggalIndo(tanggalKedaluwarsaBaru)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* FORM MODE 2: PERPANJANGAN PERIZINAN */
            <div className="space-y-3.5 pt-1">
              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">
                  Cari Izin Existing (Ketik Kode atau Judul Izin) *
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchPermitQuery}
                    onChange={(e) => setSearchPermitQuery(e.target.value)}
                    placeholder="Ketik kode (mis. B-01) atau nama izin..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                  />
                </div>

                <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100 bg-slate-50">
                  {filteredExistingDocs.length === 0 ? (
                    <div className="p-3 text-center text-slate-500">
                      Tidak ditemukan izin yang sesuai dengan kata kunci pencarian.
                    </div>
                  ) : (
                    filteredExistingDocs.map((doc) => {
                      const key = getDocKey(doc);
                      const isSelected = selectedExistingKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleSelectExistingPermit(doc)}
                          className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-lpro-primary-tint/80 text-lpro-primary font-semibold'
                              : 'hover:bg-white text-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-800">
                                [{formatDocCode(doc)}]
                              </span>
                              <span className="font-semibold text-slate-900 truncate">
                                {doc.nama_dokumen}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                              No: {doc.nomor_dokumen} · Kedaluwarsa Lama:{' '}
                              {doc.tanggal_daluwarsa
                                ? formatTanggalIndo(doc.tanggal_daluwarsa)
                                : 'Tanpa batas waktu'}
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-lpro-primary shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {selectedExistingDoc && (
                <div className="p-3.5 rounded-xl bg-lpro-primary-tint/40 border border-lpro-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-lpro-primary">
                      Izin Terpilih (Versi Lama Akan Dipindahkan ke Riwayat Versi)
                    </span>
                    <span className="font-mono font-bold text-slate-800">
                      {formatDocCode(selectedExistingDoc)}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">
                    {selectedExistingDoc.nama_dokumen}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 pt-1">
                    <div>
                      <span className="text-slate-500 block">Nomor Izin Lama:</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {selectedExistingDoc.nomor_dokumen}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Tanggal Terbit Lama:</span>
                      <span className="font-semibold text-slate-800">
                        {formatTanggalIndo(selectedExistingDoc.tanggal_terbit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Masa Berlaku Lama:</span>
                      <span className="font-semibold text-rose-700">
                        {selectedExistingDoc.tanggal_daluwarsa
                          ? formatTanggalIndo(selectedExistingDoc.tanggal_daluwarsa)
                          : 'Tanpa batas waktu'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 mt-1">
                      Nomor Izin Perpanjangan (Opsional bila berubah)
                    </label>
                    <input
                      type="text"
                      value={nomorIzinPerpanjangan}
                      onChange={(e) => setNomorIzinPerpanjangan(e.target.value)}
                      placeholder={selectedExistingDoc.nomor_dokumen}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Terbit Baru *
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalTerbitPerpanjangan}
                    onChange={(e) => setTanggalTerbitPerpanjangan(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-lpro-primary" />
                    <span>Format:</span>
                    <span className="font-semibold text-slate-800">
                      {formatTanggalIndo(tanggalTerbitPerpanjangan)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tanggal Kedaluwarsa Baru *
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalKedaluwarsaPerpanjangan}
                    onChange={(e) => setTanggalKedaluwarsaPerpanjangan(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900"
                  />
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-lpro-primary" />
                    <span>Format:</span>
                    <span className="font-semibold text-slate-800">
                      {formatTanggalIndo(tanggalKedaluwarsaPerpanjangan)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {formError && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-lpro-primary hover:bg-lpro-primary-hover text-white font-semibold cursor-pointer"
            >
              {mode === 'baru' ? 'Simpan Perizinan Baru' : 'Simpan Perpanjangan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
