import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  Image as ImageIcon,
  Newspaper,
  Pin,
  Plus,
  Archive,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { UserProfile, UserRole } from '../../types';
import {
  ANNIVERSARY_DATE,
  BERITA_CATEGORIES,
  BeritaCategory,
  BeritaItem,
  NEWS_PUBLISHER_ROLES,
  PLANT_LIST,
  PlantAchievementMetric,
  PlantCode,
} from './types';
import { DISCIPLINE_REMINDERS_SEED } from './seedData';
import { BeritaService } from './BeritaService';

export interface BeritaSectionProps {
  userProfile: UserProfile;
  currentRole: UserRole;
  referenceDateStr?: string; // default '2026-10-26'
}

type BeritaSubView = 'list' | 'detail' | 'manage';

function calculateDaysRemaining(
  targetIsoDate: string,
  refIsoDate = '2026-10-26'
): number | null {
  const trimmed = targetIsoDate.trim();
  if (!trimmed) return null;
  const [ty, tm, td] = trimmed.split('-').map(Number);
  const [ry, rm, rd] = refIsoDate.split('-').map(Number);
  if (!ty || !tm || !td || !ry || !rm || !rd) return null;
  const targetTime = new Date(ty, tm - 1, td).getTime();
  const refTime = new Date(ry, rm - 1, rd).getTime();
  const diffDays = Math.round((targetTime - refTime) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

function isWithinLast7Days(
  newsDateIso: string,
  refIsoDate = '2026-10-26'
): boolean {
  const [ny, nm, nd] = newsDateIso.split('-').map(Number);
  const [ry, rm, rd] = refIsoDate.split('-').map(Number);
  if (!ny || !nm || !nd || !ry || !rm || !rd) return false;
  const newsTime = new Date(ny, nm - 1, nd).getTime();
  const refTime = new Date(ry, rm - 1, rd).getTime();
  const diffDays = (refTime - newsTime) / (1000 * 60 * 60 * 24);
  return diffDays >= -1 && diffDays <= 7;
}

function formatTanggalIndo(isoDate: string): string {
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${months[m - 1] || ''} ${y}`;
}

export const BeritaSection: React.FC<BeritaSectionProps> = ({
  userProfile,
  currentRole,
  referenceDateStr = '2026-10-26',
}) => {
  const [beritaList, setBeritaList] = useState<BeritaItem[]>(() =>
    BeritaService.getAllBerita()
  );
  const [plantMetrics, setPlantMetrics] = useState<PlantAchievementMetric[]>(
    () => BeritaService.getPlantMetrics()
  );

  const [selectedCategory, setSelectedCategory] =
    useState<BeritaCategory>('Semua');
  const [subView, setSubView] = useState<BeritaSubView>('list');
  const [selectedBeritaId, setSelectedBeritaId] = useState<string | null>(null);

  // State Kelola Berita
  const [manageTab, setManageTab] = useState<'artikel' | 'capaian'>('artikel');
  const [showArchivedInManage, setShowArchivedInManage] =
    useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formJudul, setFormJudul] = useState<string>('');
  const [formKategori, setFormKategori] =
    useState<Exclude<BeritaCategory, 'Semua'>>('Capaian Plant');
  const [formTanggal, setFormTanggal] = useState<string>(referenceDateStr);
  const [formPenerbit, setFormPenerbit] = useState<string>(
    `${userProfile.name} (${userProfile.department})`
  );
  const [formRingkasan, setFormRingkasan] = useState<string>('');
  const [formIsi, setFormIsi] = useState<string>('');
  const [formDisematkan, setFormDisematkan] = useState<boolean>(false);
  const [formGambarDataUrl, setFormGambarDataUrl] = useState<string | null>(
    null
  );

  // Field khusus Staf Berprestasi & Karyawan Berprestasi
  const [formAwardNama, setFormAwardNama] = useState<string>('');
  const [formAwardDept, setFormAwardDept] = useState<string>('');
  const [formAwardPlant, setFormAwardPlant] = useState<
    PlantCode | 'Head Office Surabaya'
  >('Plant 1');
  const [formAwardPeriode, setFormAwardPeriode] =
    useState<string>('Oktober 2026');
  const [formAwardAlasan, setFormAwardAlasan] = useState<string>('');
  const [formAwardConsent, setFormAwardConsent] = useState<boolean>(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // State Form Update Capaian Plant & Target Produksi
  const [metricPlant, setMetricPlant] = useState<PlantCode>('Plant 1');
  const [metricPeriode, setMetricPeriode] = useState<string>(
    'Kuartal IV · Oktober 2026'
  );
  const [metricTarget, setMetricTarget] = useState<string>('125000');
  const [metricAktual, setMetricAktual] = useState<string>('117500');
  const [metricToast, setMetricToast] = useState<string | null>(null);

  // Hanya tampilkan tombol Kelola Berita bagi role di NEWS_PUBLISHER_ROLES
  const canManageNews = useMemo(
    () => NEWS_PUBLISHER_ROLES.includes(currentRole),
    [currentRole]
  );

  const countdownDays = useMemo(
    () => calculateDaysRemaining(ANNIVERSARY_DATE, referenceDateStr),
    [referenceDateStr]
  );

  const anniversaryArticle = useMemo(
    () =>
      beritaList.find(
        (b) => b.kategori === 'Anniversary 50 Tahun' && !b.diarsipkan
      ) ||
      beritaList[0] ||
      null,
    [beritaList]
  );

  // Daftar berita aktif (tidak diarsipkan), difilter berdasarkan kategori, disematkan selalu di atas
  const visibleBeritaList = useMemo(() => {
    return beritaList
      .filter((item) => !item.diarsipkan)
      .filter((item) =>
        selectedCategory === 'Semua'
          ? true
          : item.kategori === selectedCategory
      )
      .sort((a, b) => {
        if (a.disematkan !== b.disematkan) {
          return a.disematkan ? -1 : 1;
        }
        return b.tanggal.localeCompare(a.tanggal);
      });
  }, [beritaList, selectedCategory]);

  const selectedBerita = useMemo(
    () => beritaList.find((b) => b.id === selectedBeritaId) || null,
    [beritaList, selectedBeritaId]
  );

  const isAwardCategory =
    formKategori === 'Staf Berprestasi' ||
    formKategori === 'Karyawan Berprestasi';

  const resetArticleForm = () => {
    setEditingId(null);
    setFormJudul('');
    setFormKategori('Capaian Plant');
    setFormTanggal(referenceDateStr);
    setFormPenerbit(`${userProfile.name} (${userProfile.department})`);
    setFormRingkasan('');
    setFormIsi('');
    setFormDisematkan(false);
    setFormGambarDataUrl(null);
    setFormAwardNama('');
    setFormAwardDept('');
    setFormAwardPlant('Plant 1');
    setFormAwardPeriode('Oktober 2026');
    setFormAwardAlasan('');
    setFormAwardConsent(false);
    setFormError(null);
  };

  const handleOpenEdit = (item: BeritaItem) => {
    setEditingId(item.id);
    setFormJudul(item.judul);
    setFormKategori(item.kategori);
    setFormTanggal(item.tanggal);
    setFormPenerbit(item.penerbit);
    setFormRingkasan(item.ringkasan);
    setFormIsi(item.isiLengkap.join('\n\n'));
    setFormDisematkan(item.disematkan);
    setFormGambarDataUrl(item.gambarDataUrl || null);
    if (item.awardDetail) {
      setFormAwardNama(item.awardDetail.namaKaryawan);
      setFormAwardDept(item.awardDetail.departemenAtauBagian);
      setFormAwardPlant(item.awardDetail.plant);
      setFormAwardPeriode(item.awardDetail.periodePenghargaan);
      setFormAwardAlasan(item.awardDetail.alasanTerpilih);
      setFormAwardConsent(item.awardDetail.sudahAdaPersetujuanPublikasi);
    } else {
      setFormAwardNama('');
      setFormAwardDept('');
      setFormAwardPlant('Plant 1');
      setFormAwardPeriode('Oktober 2026');
      setFormAwardAlasan('');
      setFormAwardConsent(false);
    }
    setFormError(null);
    setFormSuccess(null);
  };

  const handleSelectPlantMetric = (plant: PlantCode) => {
    setMetricPlant(plant);
    const found = plantMetrics.find((m) => m.plant === plant);
    if (found) {
      setMetricPeriode(found.periode);
      setMetricTarget(String(found.target));
      setMetricAktual(String(found.aktual));
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await BeritaService.compressImageFile(
        file,
        500 * 1024
      );
      setFormGambarDataUrl(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal mengompresi gambar.'
      );
    }
  };

  const handleSubmitArticle = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!formJudul.trim() || !formRingkasan.trim() || !formIsi.trim()) {
      setFormError('Judul, ringkasan, dan isi berita wajib diisi.');
      return;
    }

    if (isAwardCategory) {
      if (
        !formAwardNama.trim() ||
        !formAwardDept.trim() ||
        !formAwardPeriode.trim() ||
        !formAwardAlasan.trim()
      ) {
        setFormError(
          'Untuk kategori Staf/Karyawan Berprestasi, nama, departemen/plant, periode, dan alasan terpilih wajib diisi.'
        );
        return;
      }
      if (!formAwardConsent) {
        setFormError(
          'Wajib mencentang persetujuan publikasi ("Sudah ada persetujuan untuk dipublikasikan") sebelum menerbitkan berita berprestasi.'
        );
        return;
      }
    }

    const paragraphs = formIsi
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const awardPayload = isAwardCategory
      ? {
          namaKaryawan: formAwardNama.trim(),
          departemenAtauBagian: formAwardDept.trim(),
          plant: formAwardPlant,
          periodePenghargaan: formAwardPeriode.trim(),
          alasanTerpilih: formAwardAlasan.trim(),
          sudahAdaPersetujuanPublikasi: formAwardConsent,
        }
      : null;

    if (editingId) {
      const updated = BeritaService.updateBerita(editingId, {
        judul: formJudul.trim(),
        kategori: formKategori,
        tanggal: formTanggal,
        penerbit: formPenerbit.trim() || userProfile.name,
        ringkasan: formRingkasan.trim(),
        isiLengkap: paragraphs,
        disematkan: formDisematkan,
        gambarDataUrl: formGambarDataUrl,
        awardDetail: awardPayload,
      });
      setBeritaList(updated);
      setFormSuccess('Berita berhasil diperbarui.');
    } else {
      const updated = BeritaService.addBerita({
        judul: formJudul.trim(),
        kategori: formKategori,
        tanggal: formTanggal,
        penerbit: formPenerbit.trim() || userProfile.name,
        ringkasan: formRingkasan.trim(),
        isiLengkap: paragraphs,
        disematkan: formDisematkan,
        gambarDataUrl: formGambarDataUrl,
        awardDetail: awardPayload,
      });
      setBeritaList(updated);
      setFormSuccess('Berita baru berhasil ditambahkan dan dipublikasikan.');
    }
    resetArticleForm();
  };

  const handleSavePlantMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(metricTarget);
    const aktualNum = Number(metricAktual);
    if (!targetNum || targetNum <= 0 || aktualNum < 0) {
      return;
    }
    const updated = BeritaService.updatePlantMetric({
      plant: metricPlant,
      periode: metricPeriode,
      target: targetNum,
      aktual: aktualNum,
    });
    setPlantMetrics(updated);
    setMetricToast(
      `Data Capaian & Target ${metricPlant} (${metricPeriode}) berhasil diperbarui.`
    );
    setTimeout(() => setMetricToast(null), 3500);
  };

  // =========================================================================
  // TAMPILAN 1: HALAMAN PENUH DETAIL BERITA DI DALAM BERANDA
  // =========================================================================
  if (subView === 'detail' && selectedBerita) {
    const isBaru = isWithinLast7Days(selectedBerita.tanggal, referenceDateStr);
    return (
      <section
        aria-label="Detail Berita & Informasi Perusahaan"
        className="space-y-5 pt-2 animate-in fade-in duration-200"
      >
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.12)] space-y-6 box-border">
          {/* Header Navigasi Kembali */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={() => {
                setSubView('list');
                setSelectedBeritaId(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-extrabold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Kembali ke Daftar Berita</span>
            </button>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-extrabold">
                DATA DEMO - isi fiktif
              </span>
              {canManageNews && (
                <button
                  type="button"
                  onClick={() => {
                    handleOpenEdit(selectedBerita);
                    setManageTab('artikel');
                    setSubView('manage');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Berita Ini</span>
                </button>
              )}
            </div>
          </div>

          {/* Metadata & Judul Berita */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold">
                {selectedBerita.kategori}
              </span>
              {selectedBerita.disematkan && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1E40AF] text-[11px] font-extrabold">
                  <Pin className="w-3 h-3" />
                  <span>Disematkan</span>
                </span>
              )}
              {isBaru && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[11px] font-extrabold">
                  Baru
                </span>
              )}
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] leading-snug">
              {selectedBerita.judul}
            </h3>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#334155]">
                <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {formatTanggalIndo(selectedBerita.tanggal)}
              </span>
              <span>·</span>
              <span>
                Diterbitkan oleh:{' '}
                <strong className="text-[#0F172A]">
                  {selectedBerita.penerbit}
                </strong>
              </span>
            </div>
          </div>

          {/* Gambar Opsional */}
          {selectedBerita.gambarDataUrl && (
            <div className="rounded-2xl overflow-hidden border border-slate-200/80 bg-[#F4F7FB]">
              <img
                src={selectedBerita.gambarDataUrl}
                alt={selectedBerita.judul}
                referrerPolicy="no-referrer"
                className="w-full max-h-96 object-cover"
              />
            </div>
          )}

          {/* Panel Khusus Penghargaan Staf / Karyawan Berprestasi */}
          {selectedBerita.awardDetail && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8]">
                  <Award className="w-4 h-4" />
                  <span>Profil Penerima Apresiasi ({selectedBerita.kategori})</span>
                </div>
                {selectedBerita.awardDetail.sudahAdaPersetujuanPublikasi && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Persetujuan Publikasi Terverifikasi</span>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div className="bg-white/80 rounded-xl p-3 border border-[#DBEAFE]">
                  <span className="text-[#64748B] block">Nama Personel</span>
                  <span className="font-extrabold text-[#0F172A] mt-0.5 block">
                    {selectedBerita.awardDetail.namaKaryawan}
                  </span>
                </div>
                <div className="bg-white/80 rounded-xl p-3 border border-[#DBEAFE]">
                  <span className="text-[#64748B] block">
                    Departemen / Bagian &amp; Plant
                  </span>
                  <span className="font-extrabold text-[#0F172A] mt-0.5 block">
                    {selectedBerita.awardDetail.departemenAtauBagian} ·{' '}
                    {selectedBerita.awardDetail.plant}
                  </span>
                </div>
                <div className="bg-white/80 rounded-xl p-3 border border-[#DBEAFE]">
                  <span className="text-[#64748B] block">Periode Apresiasi</span>
                  <span className="font-extrabold text-[#1D4ED8] mt-0.5 block">
                    {selectedBerita.awardDetail.periodePenghargaan}
                  </span>
                </div>
              </div>
              <div className="bg-white/80 rounded-xl p-3 border border-[#DBEAFE] text-xs">
                <span className="text-[#64748B] block">
                  Capaian &amp; Alasan Terpilih
                </span>
                <p className="font-semibold text-[#0F172A] mt-0.5 leading-relaxed">
                  {selectedBerita.awardDetail.alasanTerpilih}
                </p>
              </div>
            </div>
          )}

          {/* Isi Lengkap Berita */}
          <div className="space-y-3.5 text-sm text-[#334155] leading-relaxed">
            <p className="font-bold text-[#0F172A] bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200/70">
              {selectedBerita.ringkasan}
            </p>
            {selectedBerita.isiLengkap.map((paragraf, idx) => (
              <p key={idx} className="leading-relaxed">
                {paragraf}
              </p>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // TAMPILAN 2: HALAMAN PENUH KELOLA BERITA (KHUSUS NEWS_PUBLISHER_ROLES)
  // =========================================================================
  if (subView === 'manage' && canManageNews) {
    const displayedManageList = beritaList.filter((b) =>
      showArchivedInManage ? true : !b.diarsipkan
    );

    return (
      <section
        aria-label="Kelola Berita & Informasi Perusahaan"
        className="space-y-5 pt-2 animate-in fade-in duration-200"
      >
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.12)] space-y-6 box-border">
          {/* Top Bar Kelola Berita */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  resetArticleForm();
                  setSubView('list');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-extrabold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Kembali ke Daftar Berita</span>
              </button>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">
                  Kelola Berita &amp; Capaian Perusahaan
                </h3>
                <p className="text-xs text-[#64748B]">
                  Otorisasi Penerbit: {userProfile.name} ({userProfile.nik})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setManageTab('artikel')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-colors cursor-pointer ${
                  manageTab === 'artikel'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                }`}
              >
                Artikel Berita
              </button>
              <button
                type="button"
                onClick={() => setManageTab('capaian')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-colors cursor-pointer ${
                  manageTab === 'capaian'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                }`}
              >
                Update Capaian &amp; Target Plant
              </button>
            </div>
          </div>

          {manageTab === 'artikel' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Kolom Kiri: Form Tambah / Edit Berita */}
              <form
                onSubmit={handleSubmitArticle}
                className="lg:col-span-5 bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-slate-200/80 space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-[#0F172A]">
                    {editingId ? 'Edit Artikel Berita' : 'Tambah Berita Baru'}
                  </h4>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetArticleForm}
                      className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {formError}
                  </div>
                )}
                {formSuccess && (
                  <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8]">
                    {formSuccess}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155] block">
                    Kategori Berita
                  </label>
                  <select
                    value={formKategori}
                    onChange={(e) =>
                      setFormKategori(
                        e.target.value as Exclude<BeritaCategory, 'Semua'>
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                  >
                    {BERITA_CATEGORIES.filter((c) => c !== 'Semua').map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155] block">
                    Judul Berita
                  </label>
                  <input
                    type="text"
                    value={formJudul}
                    onChange={(e) => setFormJudul(e.target.value)}
                    placeholder="Masukkan judul informasi atau pengumuman..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155] block">
                      Tanggal Terbit
                    </label>
                    <input
                      type="date"
                      value={formTanggal}
                      onChange={(e) => setFormTanggal(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155] block">
                      Unit Penerbit
                    </label>
                    <input
                      type="text"
                      value={formPenerbit}
                      onChange={(e) => setFormPenerbit(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                    />
                  </div>
                </div>

                {/* Field khusus Staf Berprestasi & Karyawan Berprestasi */}
                {isAwardCategory && (
                  <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-2.5">
                    <div className="text-xs font-extrabold text-[#1D4ED8]">
                      Data Khusus {formKategori}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#334155] block">
                        Nama Personel Berprestasi
                      </label>
                      <input
                        type="text"
                        value={formAwardNama}
                        onChange={(e) => setFormAwardNama(e.target.value)}
                        placeholder="Contoh: Naufal Ardiansyah, S.T."
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#334155] block">
                          Departemen / Bagian
                        </label>
                        <input
                          type="text"
                          value={formAwardDept}
                          onChange={(e) => setFormAwardDept(e.target.value)}
                          placeholder="Contoh: Quality Engineering"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-[#334155] block">
                          Plant / Lokasi
                        </label>
                        <select
                          value={formAwardPlant}
                          onChange={(e) =>
                            setFormAwardPlant(
                              e.target.value as
                                | PlantCode
                                | 'Head Office Surabaya'
                            )
                          }
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                        >
                          {PLANT_LIST.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                          <option value="Head Office Surabaya">
                            Head Office Surabaya
                          </option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#334155] block">
                        Periode Penghargaan
                      </label>
                      <input
                        type="text"
                        value={formAwardPeriode}
                        onChange={(e) => setFormAwardPeriode(e.target.value)}
                        placeholder="Contoh: Oktober 2026"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#334155] block">
                        Alasan Terpilih &amp; Capaian Utama
                      </label>
                      <textarea
                        rows={2}
                        value={formAwardAlasan}
                        onChange={(e) => setFormAwardAlasan(e.target.value)}
                        placeholder="Ringkasan kontribusi atau prestasi terukur..."
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                      />
                    </div>
                    <label className="flex items-start gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formAwardConsent}
                        onChange={(e) => setFormAwardConsent(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-[#1D4ED8]"
                      />
                      <span className="text-[11px] font-bold text-[#0F172A]">
                        Sudah ada persetujuan untuk dipublikasikan (Wajib)
                      </span>
                    </label>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155] block">
                    Ringkasan Singkat (Ditampilkan 2 baris di kartu)
                  </label>
                  <textarea
                    rows={2}
                    value={formRingkasan}
                    onChange={(e) => setFormRingkasan(e.target.value)}
                    placeholder="Ringkasan singkat 1-2 kalimat..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155] block">
                    Isi Lengkap Berita
                  </label>
                  <textarea
                    rows={4}
                    value={formIsi}
                    onChange={(e) => setFormIsi(e.target.value)}
                    placeholder="Tulis isi lengkap berita (pisahkan paragraf dengan baris baru)..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#334155] flex items-center justify-between">
                    <span>Gambar / Foto Opsional (Kompresi Otomatis &le; 500 KB)</span>
                    {formGambarDataUrl && (
                      <button
                        type="button"
                        onClick={() => setFormGambarDataUrl(null)}
                        className="text-[11px] text-red-600 hover:underline cursor-pointer"
                      >
                        Hapus Gambar
                      </button>
                    )}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full text-xs text-[#64748B] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-[#EFF6FF] file:text-[#1D4ED8] hover:file:bg-[#DBEAFE]"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={formDisematkan}
                    onChange={(e) => setFormDisematkan(e.target.checked)}
                    className="rounded border-slate-300 text-[#1D4ED8]"
                  />
                  <span className="text-xs font-bold text-[#0F172A]">
                    Sematkan berita ini di urutan paling atas
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white text-xs font-extrabold shadow-[0_8px_20px_-4px_rgba(37,99,235,0.4)] cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan Berita' : 'Publikasikan Berita'}
                </button>
              </form>

              {/* Kolom Kanan: Daftar Berita (Pin/Unpin, Edit, Arsipkan tanpa hapus permanen) */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#0F172A]">
                    Daftar Artikel ({displayedManageList.length} item)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setShowArchivedInManage(!showArchivedInManage)
                    }
                    className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    {showArchivedInManage
                      ? 'Sembunyikan Berita Diarsipkan'
                      : 'Tampilkan Termasuk Arsip'}
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                  {displayedManageList.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        item.diarsipkan
                          ? 'bg-slate-50 border-slate-200 opacity-75'
                          : 'bg-white border-slate-200/80 hover:border-[#2563EB]/40'
                      }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-extrabold">
                            {item.kategori}
                          </span>
                          {item.disematkan && (
                            <span className="px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1E40AF] text-[10px] font-extrabold">
                              Disematkan
                            </span>
                          )}
                          {item.diarsipkan && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-extrabold">
                              Diarsipkan
                            </span>
                          )}
                          <span className="text-[11px] text-[#64748B]">
                            {item.tanggal}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-extrabold text-[#0F172A] line-clamp-1">
                          {item.judul}
                        </div>
                        <p className="text-xs text-[#64748B] line-clamp-1">
                          {item.ringkasan}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            const next = BeritaService.togglePinBerita(item.id);
                            setBeritaList(next);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            item.disematkan
                              ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                              : 'bg-white border-slate-200 text-[#64748B] hover:text-[#0F172A]'
                          }`}
                          title="Sematkan / Lepas Sematan"
                        >
                          {item.disematkan ? 'Lepas Pin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-bold hover:bg-[#DBEAFE] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = BeritaService.toggleArchiveBerita(
                              item.id
                            );
                            setBeritaList(next);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold hover:bg-slate-200 cursor-pointer inline-flex items-center gap-1"
                        >
                          {item.diarsipkan ? (
                            <>
                              <RotateCcw className="w-3 h-3" />
                              <span>Pulihkan</span>
                            </>
                          ) : (
                            <>
                              <Archive className="w-3 h-3" />
                              <span>Arsipkan</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Tab Update Capaian Plant & Target Produksi */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSavePlantMetric}
                className="lg:col-span-5 bg-[#F8FAFC] rounded-2xl p-5 border border-slate-200/80 space-y-4"
              >
                <h4 className="text-sm font-extrabold text-[#0F172A]">
                  Form Update Capaian Plant &amp; Target Produksi
                </h4>
                {metricToast && (
                  <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-bold text-[#1D4ED8]">
                    {metricToast}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155] block">
                    Pilih Plant / Unit Produksi
                  </label>
                  <select
                    value={metricPlant}
                    onChange={(e) =>
                      handleSelectPlantMetric(e.target.value as PlantCode)
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                  >
                    {PLANT_LIST.map((plant) => (
                      <option key={plant} value={plant}>
                        {plant}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#334155] block">
                    Periode Evaluasi
                  </label>
                  <input
                    type="text"
                    value={metricPeriode}
                    onChange={(e) => setMetricPeriode(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155] block">
                      Target Produksi (Unit)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={metricTarget}
                      onChange={(e) => setMetricTarget(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#334155] block">
                      Aktual Realisasi (Unit)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={metricAktual}
                      onChange={(e) => setMetricAktual(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0F172A] tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white text-xs font-extrabold cursor-pointer"
                >
                  Simpan Capaian &amp; Target Plant
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h4 className="text-xs font-extrabold text-[#0F172A]">
                  Ringkasan Data Capaian Saat Ini
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {plantMetrics.map((m) => (
                    <div
                      key={m.plant}
                      onClick={() => handleSelectPlantMetric(m.plant)}
                      className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-[#2563EB]/40 cursor-pointer space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#0F172A]">
                          {m.plant}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-xs font-extrabold tabular-nums">
                          {m.persenCapaian}%
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        Periode: {m.periode}
                      </div>
                      <div className="flex items-center justify-between text-xs font-semibold text-[#334155] tabular-nums">
                        <span>
                          Aktual: {m.aktual.toLocaleString('id-ID')}
                        </span>
                        <span>
                          Target: {m.target.toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // TAMPILAN UTAMA: SECTION BERITA & INFORMASI PERUSAHAAN DI BERANDA MYIPG
  // =========================================================================
  return (
    <section
      aria-label="Berita & Informasi Perusahaan"
      className="space-y-4 pt-2"
    >
      {/* Judul Section bergaya sama persis dengan "Layanan Divisi Terintegrasi & Informasi Perusahaan" */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-lg sm:text-xl font-extrabold text-[#1D4ED8]">
            Berita &amp; Informasi Perusahaan
          </h3>
          <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] shrink-0">
            DATA DEMO - isi fiktif
          </span>
        </div>

        {canManageNews && (
          <button
            type="button"
            onClick={() => {
              resetArticleForm();
              setSubView('manage');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] text-xs font-extrabold transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kelola Berita</span>
          </button>
        )}
      </div>

      {/* 3. BANNER ANNIVERSARY 50 TAHUN (Disematkan paling atas section) */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white p-5 sm:p-6 shadow-[0_14px_30px_-8px_rgba(29,78,216,0.38)] relative overflow-hidden box-border">
        <div className="absolute -top-12 -right-8 w-44 h-44 rounded-full bg-white/10 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>MOMENTUM EMAS KORPORAT · DISEMATKAN</span>
            </div>
            <h4 className="text-lg sm:text-2xl font-extrabold tracking-tight">
              50 Tahun PT Indoprima Gemilang
            </h4>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              Setengah Abad Berkarya untuk Industri Indonesia — Menguatkan
              inovasi manufaktur, keandalan kualitas lintas plant, dan budaya
              kerja unggul.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {countdownDays !== null && (
              <div className="px-4 py-2.5 rounded-2xl bg-white/15 border border-white/25 text-center">
                <div className="text-lg sm:text-xl font-extrabold tabular-nums leading-none">
                  {countdownDays} Hari
                </div>
                <div className="text-[10px] font-semibold text-white/85 mt-1">
                  Menuju Puncak Anniversary
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (anniversaryArticle) {
                  setSelectedBeritaId(anniversaryArticle.id);
                  setSubView('detail');
                }
              }}
              className="px-4 py-2.5 rounded-2xl bg-white text-[#1D4ED8] hover:bg-[#EFF6FF] text-xs font-extrabold shadow-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Lihat Selengkapnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. WIDGET RINGKAS (3 kartu di atas daftar berita, bisa digeser horizontal di layar kecil) */}
      <div className="flex overflow-x-auto lg:grid lg:grid-cols-3 gap-4 pb-1 snap-x snap-mandatory">
        {/* Widget 1: Capaian Plant */}
        <div className="min-w-[290px] sm:min-w-[330px] lg:min-w-0 snap-start bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.10)] flex flex-col justify-between space-y-3.5 box-border">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-sm font-extrabold text-[#0F172A]">
                  Capaian Plant
                </h5>
                <span className="text-[11px] text-[#64748B] block">
                  {plantMetrics[0]?.periode || 'Kuartal Berjalan'}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-extrabold">
              5 Plant
            </span>
          </div>

          <div className="space-y-2.5">
            {plantMetrics.map((m) => (
              <div key={m.plant} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A]">{m.plant}</span>
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    <strong className="text-[#1D4ED8]">
                      {m.aktual.toLocaleString('id-ID')}
                    </strong>{' '}
                    / {m.target.toLocaleString('id-ID')} ({m.persenCapaian}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#EFF6FF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6] transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(0, m.persenCapaian))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Widget 2: Target Produksi (Grafik Batang Kecil Persen Capaian per Plant) */}
        <div className="min-w-[290px] sm:min-w-[330px] lg:min-w-0 snap-start bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.10)] flex flex-col justify-between space-y-3 box-border">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-sm font-extrabold text-[#0F172A]">
                  Target Produksi
                </h5>
                <span className="text-[11px] text-[#64748B] block">
                  Persentase Realisasi vs Target (%)
                </span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-extrabold tabular-nums">
              Rata-rata{' '}
              {Math.round(
                plantMetrics.reduce((acc, item) => acc + item.persenCapaian, 0) /
                  Math.max(1, plantMetrics.length)
              )}
              %
            </span>
          </div>

          <div className="h-40 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={plantMetrics}
                margin={{ top: 6, right: 6, left: -22, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="plant"
                  tick={{ fontSize: 11, fill: '#475569', fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  formatter={(value) => [`${value ?? 0}%`, 'Capaian']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #DBEAFE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="persenCapaian" radius={[6, 6, 0, 0]} barSize={24}>
                  {plantMetrics.map((entry, idx) => (
                    <Cell
                      key={entry.plant}
                      fill={idx % 2 === 0 ? '#1D4ED8' : '#3B82F6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Widget 3: Kedisiplinan (Agregat Kehadiran per Plant + 3 Pengingat Tata Tertib, TANPA Nama Pelanggar) */}
        <div className="min-w-[290px] sm:min-w-[330px] lg:min-w-0 snap-start bg-white rounded-3xl p-5 border border-slate-200/80 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.10)] flex flex-col justify-between space-y-3 box-border">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-sm font-extrabold text-[#0F172A]">
                  Kedisiplinan Kerja
                </h5>
                <span className="text-[11px] text-[#64748B] block">
                  Tingkat Kehadiran Agregat &amp; Tata Tertib
                </span>
              </div>
            </div>
          </div>

          {/* Persen kehadiran per plant (Agregat) */}
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {plantMetrics.map((m) => (
              <div
                key={m.plant}
                className="p-1.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE]"
              >
                <div className="text-[10px] font-bold text-[#64748B] truncate">
                  {m.plant}
                </div>
                <div className="text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                  {m.persenKehadiran}%
                </div>
              </div>
            ))}
          </div>

          {/* 3 Pengingat Tata Tertib Umum */}
          <div className="space-y-1.5 pt-0.5">
            {DISCIPLINE_REMINDERS_SEED.map((reminder, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 text-[11px] text-[#334155] leading-snug"
              >
                <span className="w-4 h-4 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-extrabold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="line-clamp-2">{reminder}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. KATEGORI (Chip Filter di atas daftar berita) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {BERITA_CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1D4ED8] text-white shadow-[0_6px_16px_-4px_rgba(29,78,216,0.35)]'
                  : 'bg-white text-[#64748B] hover:text-[#1D4ED8] border border-slate-200/80'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* 5. DAFTAR BERITA (Mobile-first: 1 kolom di layar kecil, 2 kolom di layar lebar) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {visibleBeritaList.map((item) => {
          const isBaru = isWithinLast7Days(item.tanggal, referenceDateStr);
          return (
            <div
              key={item.id}
              onClick={() => {
                setSelectedBeritaId(item.id);
                setSubView('detail');
              }}
              className="h-full min-w-0 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 hover:border-[#2563EB]/40 shadow-[0_12px_30px_-8px_rgba(37,99,235,0.12)] hover:shadow-[0_16px_36px_-6px_rgba(37,99,235,0.22)] transition-all flex flex-col justify-between gap-4 cursor-pointer group box-border"
            >
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                      {item.kategori}
                    </span>
                    {item.disematkan && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1E40AF]">
                        <Pin className="w-3 h-3" />
                        <span>Disematkan</span>
                      </span>
                    )}
                    {isBaru && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#2563EB] text-white">
                        Baru
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
                    {formatTanggalIndo(item.tanggal)}
                  </span>
                </div>

                <h4 className="text-base sm:text-lg font-extrabold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 [overflow-wrap:anywhere]">
                  {item.judul}
                </h4>

                <p className="text-xs sm:text-sm text-[#64748B] line-clamp-2 [overflow-wrap:anywhere] leading-relaxed">
                  {item.ringkasan}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#64748B] truncate">
                  {item.penerbit}
                </span>
                <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1D4ED8] shrink-0">
                  <span>Baca Detail</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
