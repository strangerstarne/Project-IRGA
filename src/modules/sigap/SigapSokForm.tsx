import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  FileText,
  MapPin,
  Camera,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Upload,
  X,
  Building2,
  Layers,
  UserCheck,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  ICrewSite,
  ACTIVE_JOB_CATEGORIES,
  JOB_CATEGORY_LABELS,
  JobCategory,
} from '../icrew/types';
import {
  SigapSok,
  SigapUrgensi,
} from '../icrew/sigapTypes';
import { seedSitesFromCsv } from '../icrew/seeder';
import { TaskTimeTracker, TimeLockSnapshot, formatDurationHhMmSs } from '../../components/common/TaskTimeTracker';
import { getSyncedNowMs, getSyncedWibParts } from '../../hooks/useNow';

export interface SigapSokFormValues {
  editingSokId: string | null;
  judul_pekerjaan: string;
  uraian_masalah: string;
  hasil_diharapkan: string;
  site_code: string;
  lokasi_aset_spesifik: string;
  kategori: JobCategory;
  urgensi: SigapUrgensi;
  is_darurat_jalan_dulu: boolean;
  target_selesai: string;
  foto_kondisi_awal_urls: string[];
  atasan_pemohon_nama: string;
  waktu_mulai_pembuatan_wib?: string;
  waktu_selesai_pembuatan_wib?: string;
  durasi_pembuatan_label?: string;
  proporsi_waktu_pembuatan_pct?: number;
}

export interface SigapSokFormProps {
  /** Daftar Area/Site dari Master Data I-CREW */
  sites?: ICrewSite[];
  /** Nomor SOK otomatis (SOK/IRGA/TAHUN/BULAN/URUT) */
  autoNomorSok: string;
  /** Tanggal evaluasi / tanggal aktif sistem (YYYY-MM-DD) */
  currentDate?: string;
  /** Data SOK yang sedang diedit (mis. Draft yang dikembalikan Atasan) */
  editingSok?: SigapSok | null;
  /** Nama pemohon aktif */
  requesterName?: string;
  /** Nama divisi pemohon aktif */
  requesterDivisionName?: string;
  /** Callback saat formulir disimpan sebagai Draft atau Diajukan */
  onSubmitSok: (values: SigapSokFormValues, saveAsDraft: boolean) => void;
  /** Callback batal edit Draft */
  onCancelEdit?: () => void;
}

const URGENSI_OPTIONS: {
  value: SigapUrgensi;
  label: string;
  desc: string;
  badgeClass: string;
}[] = [
  {
    value: 'RUTIN',
    label: 'Rutin / Terencana',
    desc: 'Penanganan terjadwal sesuai antrean kapasitas normal GA',
    badgeClass: 'border-[#BFDBFE] bg-[#EFF6FF]/60 text-[#1E3A8A]',
  },
  {
    value: 'MENDESAK',
    label: 'Mendesak (Prioritas)',
    desc: 'Mengganggu kelancaran operasional area kerja jika ditunda',
    badgeClass: 'border-amber-300 bg-amber-50/70 text-amber-900',
  },
  {
    value: 'DARURAT',
    label: 'Darurat (Emergency)',
    desc: 'Bahaya K3 / penghentian fasilitas kritis (Boleh jalan dulu, SOK susulan)',
    badgeClass: 'border-rose-300 bg-rose-50/70 text-rose-900',
  },
];

export const SigapSokForm: React.FC<SigapSokFormProps> = ({
  sites: propSites,
  autoNomorSok,
  currentDate = '2026-10-26',
  editingSok = null,
  requesterName = 'Pemohon Divisi MY IPG',
  requesterDivisionName = 'Divisi Operasional',
  onSubmitSok,
  onCancelEdit,
}) => {
  // Pakai data master site I-CREW (fallback otomatis ke seeder I-CREW jika prop kosong)
  const availableSites = useMemo<ICrewSite[]>(() => {
    if (Array.isArray(propSites) && propSites.length > 0) return propSites;
    return seedSitesFromCsv([]);
  }, [propSites]);

  // Time Lock state: freezes exact WIB start timestamp when Pemesan begins SOK creation
  const [sokStartLock, setSokStartLock] = useState<{ ms: number; wib: string }>(() => {
    const ms = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(ms));
    return { ms, wib: `${parts.dateStr} ${parts.timeStr} WIB` };
  });
  const [latestTimeSnapshot, setLatestTimeSnapshot] = useState<TimeLockSnapshot | null>(null);
  const [frozenCompleteWib, setFrozenCompleteWib] = useState<string | null>(null);

  const [judulPekerjaan, setJudulPekerjaan] = useState<string>('');
  const [uraianMasalah, setUraianMasalah] = useState<string>('');
  const [hasilDiharapkan, setHasilDiharapkan] = useState<string>('');
  const [siteCode, setSiteCode] = useState<string>(
    availableSites[0]?.site_code || 'PLN-2'
  );
  const [lokasiAsetSpesifik, setLokasiAsetSpesifik] = useState<string>('');
  const [kategori, setKategori] = useState<JobCategory>('MAINTENANCE');
  const [urgensi, setUrgensi] = useState<SigapUrgensi>('RUTIN');
  const [isDaruratJalanDulu, setIsDaruratJalanDulu] = useState<boolean>(false);
  const [targetSelesai, setTargetSelesai] = useState<string>('2026-10-31');
  const [fotoUrls, setFotoUrls] = useState<string[]>([]);
  const [fotoUrlInput, setFotoUrlInput] = useState<string>('');
  const [atasanPemohonNama, setAtasanPemohonNama] = useState<string>(
    'Ir. Hendro Wibowo (Atasan Divisi Pemohon)'
  );
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sinkronkan form bila sedang mengedit SOK berstatus Draft
  useEffect(() => {
    if (editingSok) {
      setJudulPekerjaan(editingSok.judul_pekerjaan);
      setUraianMasalah(editingSok.uraian_masalah);
      setHasilDiharapkan(editingSok.hasil_diharapkan);
      setSiteCode(editingSok.site_code);
      setLokasiAsetSpesifik(editingSok.lokasi_aset_spesifik);
      setKategori(editingSok.kategori);
      setUrgensi(editingSok.urgensi);
      setIsDaruratJalanDulu(editingSok.is_darurat_jalan_dulu);
      setTargetSelesai(editingSok.target_selesai);
      setFotoUrls(editingSok.foto_kondisi_awal_urls || []);
      setAtasanPemohonNama(editingSok.atasan_pemohon_nama);
      setFormError(null);
      setFrozenCompleteWib(null);
    }
  }, [editingSok]);

  // Informasi detail Area/Site I-CREW yang sedang dipilih
  const selectedSiteDetail = useMemo(
    () => availableSites.find((s) => s.site_code === siteCode) || null,
    [availableSites, siteCode]
  );

  // Saran aset/sub-lokasi cepat berdasarkan Area/Site I-CREW
  const suggestedAssetLocations = useMemo(() => {
    if (!selectedSiteDetail) return [];
    const base = selectedSiteDetail.location_detail
      .split(/,|&/)
      .map((s) => s.trim())
      .filter(Boolean);
    return [
      ...base,
      `Area Utama ${selectedSiteDetail.site_name}`,
      `Jalur Utilitas & Sanitasi ${selectedSiteDetail.site_code}`,
    ];
  }, [selectedSiteDetail]);

  // Proportional completion progress of SOK form fields
  const formCompletionPct = useMemo(() => {
    let filled = 1; // Site & Kategori default
    if (uraianMasalah.trim().length > 3) filled += 1;
    if (lokasiAsetSpesifik.trim().length > 2) filled += 1;
    if (hasilDiharapkan.trim().length > 3 || judulPekerjaan.trim().length > 3) filled += 1;
    return Math.min(100, Math.round((filled / 4) * 100));
  }, [uraianMasalah, lokasiAsetSpesifik, hasilDiharapkan, judulPekerjaan]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFotoUrls((prev) => [...prev, reader.result as string]);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddPhotoUrl = () => {
    const trimmed = fotoUrlInput.trim();
    if (!trimmed) return;
    setFotoUrls((prev) => [...prev, trimmed]);
    setFotoUrlInput('');
  };

  const handleRemovePhoto = (idx: number) => {
    setFotoUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetForm = () => {
    setJudulPekerjaan('');
    setUraianMasalah('');
    setHasilDiharapkan('');
    setSiteCode(availableSites[0]?.site_code || 'PLN-2');
    setLokasiAsetSpesifik('');
    setKategori('MAINTENANCE');
    setUrgensi('RUTIN');
    setIsDaruratJalanDulu(false);
    setTargetSelesai('2026-10-31');
    setFotoUrls([]);
    setFotoUrlInput('');
    setFormError(null);
    const ms = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(ms));
    setSokStartLock({ ms, wib: `${parts.dateStr} ${parts.timeStr} WIB` });
    setFrozenCompleteWib(null);
    onCancelEdit?.();
  };

  const handleTriggerSubmit = (saveAsDraft: boolean) => {
    if (!uraianMasalah.trim()) {
      setFormError('Kolom Uraian Masalah wajib diisi.');
      return;
    }
    if (!lokasiAsetSpesifik.trim()) {
      setFormError('Kolom Lokasi Spesifik / Nama Aset pada Area terpilih wajib diisi.');
      return;
    }
    if (!targetSelesai) {
      setFormError('Kolom Target Selesai wajib diisi.');
      return;
    }

    // Freeze completion WIB timestamp immediately upon SOK creation/submission
    const endMs = getSyncedNowMs();
    const endParts = getSyncedWibParts(new Date(endMs));
    const endWib = `${endParts.dateStr} ${endParts.timeStr} WIB`;
    setFrozenCompleteWib(endWib);
    const elapsedSecs = Math.max(1, Math.floor((endMs - sokStartLock.ms) / 1000));
    const elapsedLabel = latestTimeSnapshot?.elapsedFormatted || formatDurationHhMmSs(elapsedSecs);

    const finalJudul =
      judulPekerjaan.trim() ||
      `${JOB_CATEGORY_LABELS[kategori]} — ${lokasiAsetSpesifik.trim()} (${siteCode})`;
    const finalHasil =
      hasilDiharapkan.trim() ||
      `Masalah pada ${lokasiAsetSpesifik.trim()} (${siteCode}) tertangani tuntas dan kembali berfungsi normal sesuai standar IRGA.`;

    const mergedFotos = fotoUrlInput.trim()
      ? [...fotoUrls, fotoUrlInput.trim()]
      : fotoUrls;

    setFormError(null);
    onSubmitSok(
      {
        editingSokId: editingSok?.id || null,
        judul_pekerjaan: finalJudul,
        uraian_masalah: uraianMasalah.trim(),
        hasil_diharapkan: finalHasil,
        site_code: siteCode,
        lokasi_aset_spesifik: lokasiAsetSpesifik.trim(),
        kategori,
        urgensi,
        is_darurat_jalan_dulu: urgensi === 'DARURAT' ? isDaruratJalanDulu : false,
        target_selesai: targetSelesai,
        foto_kondisi_awal_urls: mergedFotos,
        atasan_pemohon_nama:
          atasanPemohonNama.trim() || 'Atasan Divisi Pemohon',
        waktu_mulai_pembuatan_wib: sokStartLock.wib,
        waktu_selesai_pembuatan_wib: endWib,
        durasi_pembuatan_label: elapsedLabel,
        proporsi_waktu_pembuatan_pct: 100,
      },
      saveAsDraft
    );

    if (!editingSok) {
      resetForm();
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 sm:p-6 shadow-[0_8px_24px_rgba(29,78,216,0.06)] space-y-5">
      {/* Header Formulir Konsisten Tema MY IPG / L-PRO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DBEAFE] pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white text-[11px] font-extrabold uppercase tracking-wider">
              {editingSok ? 'Revisi Draft SOK · MyIPG' : 'M1 · Penerbitan SOK Baru · MyIPG'}
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-mono text-[11px] font-extrabold">
              {editingSok ? editingSok.nomor_sok : autoNomorSok}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] mt-1">
            Formulir Permintaan Pekerjaan (Surat Order Kerja)
          </h3>
          <p className="text-xs text-slate-500">
            Pemohon cukup menyampaikan <strong>uraian masalah</strong>,{' '}
            <strong>area/aset</strong>, dan <strong>target selesai</strong>.
            Waktu mulai &amp; selesai pembuatan SOK terdeteksi otomatis &amp; ter-freeze.
          </p>
        </div>

        <div className="px-3 py-2 rounded-xl bg-gradient-to-br from-[#EFF6FF] to-[#E0F2FE] border border-[#BFDBFE] text-xs text-[#1E3A8A] shrink-0">
          <div className="font-extrabold text-[#1E3A8A]">{requesterName}</div>
          <div className="text-[11px] text-[#0284C7] font-semibold">
            {requesterDivisionName} · Tgl: {currentDate}
          </div>
        </div>
      </div>

      {/* TaskTimeTracker Live Counter & Auto-Freeze WIB for SOK Order Creation */}
      <TaskTimeTracker
        taskTitle={
          editingSok
            ? `Revisi SOK: ${editingSok.judul_pekerjaan}`
            : 'Pembuatan Pesanan Surat Order Kerja (SOK)'
        }
        taskCode={editingSok ? editingSok.nomor_sok : autoNomorSok}
        taskType="SOK_PEMESANAN"
        actorName={requesterName}
        actorRole={requesterDivisionName}
        initialStartTimeWib={sokStartLock.wib}
        initialStartMs={sokStartLock.ms}
        completedTimeWib={frozenCompleteWib}
        isFrozenCompleted={Boolean(frozenCompleteWib)}
        currentProgressPct={frozenCompleteWib ? 100 : formCompletionPct}
        onTimeLockChange={setLatestTimeSnapshot}
        compact
        variant="glass-blue"
      />

      {/* Pesan Validasi Error */}
      {formError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{formError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormError(null)}
            className="text-rose-700 hover:text-rose-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="space-y-4 text-xs">
        {/* 1. Uraian Masalah & Hasil yang Diharapkan */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold">
            <FileText className="w-4 h-4 text-[#1D4ED8]" />
            <span>1. Uraian Masalah &amp; Hasil Pekerjaan yang Diharapkan</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Judul Singkat Pekerjaan <span className="text-slate-400">(Opsional — terisi otomatis bila kosong)</span>
            </label>
            <input
              type="text"
              value={judulPekerjaan}
              onChange={(e) => setJudulPekerjaan(e.target.value)}
              placeholder="Contoh: Perbaikan Jalur Paving Ambles di Loading Dock Timur"
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Uraian Masalah / Kerusakan di Lapangan <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={uraianMasalah}
              onChange={(e) => setUraianMasalah(e.target.value)}
              placeholder="Jelaskan secara rinci masalah fisik, kerusakan fasilitas, atau kendala operasional yang terjadi..."
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block font-bold text-[#1D4ED8] mb-1">
              Hasil Akhir yang Diharapkan (Standar Output)
            </label>
            <textarea
              rows={2}
              value={hasilDiharapkan}
              onChange={(e) => setHasilDiharapkan(e.target.value)}
              placeholder="Contoh: Permukaan paving kembali rata, padat, dan aman dilalui forklift beban 3 ton..."
              className="w-full px-3 py-2 rounded-xl bg-blue-50/40 border border-blue-200 text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
        </div>

        {/* 2. Pemilihan Area / Site & Aset (Data Master dari I-CREW) */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold">
              <MapPin className="w-4 h-4 text-[#1D4ED8]" />
              <span>2. Pemilihan Area / Site &amp; Aset (Data Master I-CREW)</span>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold">
              Terhubung ke {availableSites.length} Site I-CREW
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Pilih Area / Site I-CREW <span className="text-rose-600">*</span>
              </label>
              <select
                value={siteCode}
                onChange={(e) => setSiteCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-extrabold text-slate-900 cursor-pointer focus:outline-none focus:border-[#1D4ED8]"
              >
                {availableSites.map((st) => (
                  <option key={st.site_code} value={st.site_code}>
                    {st.site_code} — {st.site_name} ({st.area_group})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Lokasi Spesifik / Nama Aset <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={lokasiAsetSpesifik}
                onChange={(e) => setLokasiAsetSpesifik(e.target.value)}
                placeholder="Contoh: Koridor Utama / Panel Listrik B2 / Atap Gudang"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Info Box Master Site I-CREW & Quick Asset Pills */}
          {selectedSiteDetail && (
            <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <div>
                  <strong className="text-slate-900">
                    {selectedSiteDetail.site_code} ({selectedSiteDetail.site_name})
                  </strong>{' '}
                  — {selectedSiteDetail.location_detail}
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  PIC Area: <strong>{selectedSiteDetail.pic_area}</strong> · Luas:{' '}
                  <strong>{selectedSiteDetail.area_m2.toLocaleString('id-ID')} m²</strong>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-slate-400">
                  Pilih Cepat Sub-Aset:
                </span>
                {suggestedAssetLocations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLokasiAsetSpesifik(loc)}
                    className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Kategori, Urgensi & Target Selesai */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold">
            <Layers className="w-4 h-4 text-[#1D4ED8]" />
            <span>3. Kategori Pekerjaan, Tingkat Urgensi &amp; Target Selesai</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Kategori Pekerjaan (Standar I-CREW) <span className="text-rose-600">*</span>
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as JobCategory)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-extrabold text-slate-900 cursor-pointer focus:outline-none focus:border-[#1D4ED8]"
              >
                {ACTIVE_JOB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} — {JOB_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Target Tanggal Selesai <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-[#1D4ED8] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="date"
                  required
                  value={targetSelesai}
                  onChange={(e) => setTargetSelesai(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 font-mono font-extrabold text-slate-900 cursor-pointer focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>
          </div>

          {/* Pilihan Tingkat Urgensi */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Tingkat Urgensi Pekerjaan <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {URGENSI_OPTIONS.map((opt) => {
                const active = urgensi === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setUrgensi(opt.value)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/20'
                        : `${opt.badgeClass} hover:border-blue-300`
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs">{opt.label}</span>
                      <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-white/80 border border-slate-200">
                        {opt.value}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-600 mt-1 leading-snug">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {urgensi === 'DARURAT' && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
              <label className="flex items-center gap-2 font-extrabold text-rose-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDaruratJalanDulu}
                  onChange={(e) => setIsDaruratJalanDulu(e.target.checked)}
                />
                <span>
                  Kondisi Darurat: Eksekusi Lapangan Jalan Lebih Dulu (SOK Susulan)
                </span>
              </label>
              <p className="text-[11px] text-rose-800">
                Aturan Bisnis SIGAP: Tanpa SOK tidak ada alokasi tenaga, kecuali
                pekerjaan Darurat diperbolehkan jalan terlebih dahulu dengan SOK
                susulan ini.
              </p>
            </div>
          )}
        </div>

        {/* 4. Lampiran Foto Kondisi Awal & Atasan Penyetuju */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold">
            <Camera className="w-4 h-4 text-[#1D4ED8]" />
            <span>4. Dokumentasi Foto Masalah &amp; Atasan Pemohon</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Unggah Foto Kondisi Awal / Masukkan URL Foto
              </label>
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 font-extrabold text-slate-700 flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Pilih File Foto</span>
                </button>
                <input
                  type="text"
                  value={fotoUrlInput}
                  onChange={(e) => setFotoUrlInput(e.target.value)}
                  placeholder="Atau tempel URL foto https://..."
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold shrink-0 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Atasan Pemohon (Penyetuju Tahap M1) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <UserCheck className="w-3.5 h-3.5 text-[#1D4ED8] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={atasanPemohonNama}
                  onChange={(e) => setAtasanPemohonNama(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 font-bold text-slate-900"
                />
              </div>
            </div>
          </div>

          {fotoUrls.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {fotoUrls.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="relative group w-20 h-20 rounded-xl overflow-hidden border border-slate-300 bg-white"
                >
                  <img
                    src={url}
                    alt={`Foto Kondisi Awal ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(index)}
                    className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-900/80 text-white hover:bg-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tombol Aksi Simpan Draft / Terbitkan SOK */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div>
            {editingSok && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Batal Edit Draft</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleTriggerSubmit(true)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-extrabold cursor-pointer"
            >
              Simpan sebagai Draft
            </button>
            <button
              type="button"
              onClick={() => handleTriggerSubmit(false)}
              className="px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {editingSok
                  ? 'Simpan & Ajukan Ulang ke Atasan'
                  : 'Terbitkan & Ajukan ke Atasan Pemohon'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SigapSokForm;
