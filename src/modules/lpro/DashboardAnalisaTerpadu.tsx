import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Eye,
  FileText,
  FolderKanban,
  HelpCircle,
  History,
  Info,
  Layers,
  Lock,
  PieChart as PieChartIcon,
  ShieldCheck,
  UserCheck,
  X,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend as RechartsLegend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AmbangTahapAlarm, LPRO_ROLE_LABELS } from '../../types/lpro';
import {
  ENTITAS_PERJANJIAN_SUBMENU,
  hitungSkorKepatuhan,
  useDokumenStore,
  DokumenTerpaduTerhitung,
} from './dokumenStore';
import {
  formatTanggalTampil,
  ModulDokumenId,
  StatusDokumenFondasi,
} from './hitungStatus';
import {
  KATEGORI_ASET_TABS,
  KATEGORI_IR_EKSTERNAL_TABS,
  KATEGORI_IR_INTERNAL_TABS,
  KATEGORI_PERIZINAN_TABS,
} from './ModulDokumen';
import {
  STATUS_META,
  StatusBadge,
  URUTAN_STATUS_FONDASI,
} from './StatusBadge';
import { useAkses } from './useAkses';
import { hitungIndikatorLokasi, useLokasiStore } from './lokasiStore';

function formatUkuranBerkas(ukuranBytes: number): string {
  if (!ukuranBytes || ukuranBytes <= 0) return '0 KB';
  if (ukuranBytes >= 1024 * 1024) {
    return `${(ukuranBytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(ukuranBytes / 1024))} KB`;
}

export type TabDashboardAnalisaId =
  | 'semua'
  | 'perizinan'
  | 'perjanjian'
  | 'ir_internal'
  | 'ir_eksternal'
  | 'aset';

export type DimensiBarChartSemua =
  | 'per_modul'
  | 'perizinan_kategori'
  | 'perjanjian_entitas'
  | 'ir_jenis'
  | 'aset_kategori';

export interface DashboardAnalisaTerpaduProps {
  tanggalAcuan?: Date | string;
  ambangAlarm?: AmbangTahapAlarm;
  onCatatAudit?: (aksi: string, ringkasan: string) => void;
  onBukaLokasiAset?: (lokasiId: string) => void;
}

const DAFTAR_TAB_DASHBOARD: Array<{
  id: TabDashboardAnalisaId;
  label: string;
  modul: ModulDokumenId | null;
}> = [
  { id: 'semua', label: 'Semua', modul: null },
  { id: 'perizinan', label: 'Perizinan', modul: 'perizinan' },
  { id: 'perjanjian', label: 'Perjanjian', modul: 'perjanjian' },
  { id: 'ir_internal', label: 'IR Internal', modul: 'ir_internal' },
  { id: 'ir_eksternal', label: 'IR Eksternal', modul: 'ir_eksternal' },
  { id: 'aset', label: 'Aset', modul: 'aset' },
];

const LABEL_MODUL_MAP: Record<ModulDokumenId, string> = {
  perizinan: 'Perizinan',
  perjanjian: 'Perjanjian',
  ir_internal: 'IR Internal',
  ir_eksternal: 'IR Eksternal',
  aset: 'Asset Management',
};

const MODUL_DASHBOARD_CAKUPAN: ModulDokumenId[] = [
  'perizinan',
  'perjanjian',
  'ir_internal',
  'ir_eksternal',
  'aset',
];

const RECHARTS_TOOLTIP_BOX_STYLE: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '12px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
  fontSize: '12px',
  color: '#1E293B',
};

/**
 * Perluasan Dashboard Analisa L-PRO yang membaca dokumenStore yang sama (baca-saja):
 * 1) Tab: Semua | Perizinan | Perjanjian | IR Internal | IR Eksternal; 6 kartu mengikuti tab.
 * 2) Bar chart bertumpuk per status (Perizinan per kategori, Perjanjian per entitas, IR per jenis)
 *    dan pie chart proporsi status, warna dari STATUS_META.
 * 3) Tabel "Perlu Tindakan": Expired + Akan Expired, urut sisa hari menaik, maks. 10 baris;
 *    klik baris membuka detail dokumen.
 * 4) Skor Kepatuhan = Aktif ÷ (Total − Tidak Berlaku), tampil angka dan bar per modul; rumus di tooltip.
 * 5) Dashboard baca-saja; bisa dibuka Staff/Admin IR-Legal, Manajerial IRGA, Top Management.
 */
export const DashboardAnalisaTerpadu: React.FC<DashboardAnalisaTerpaduProps> = ({
  tanggalAcuan = '2026-10-29',
  ambangAlarm,
  onCatatAudit,
  onBukaLokasiAset,
}) => {
  const akses = useAkses();
  const { daftarLokasi } = useLokasiStore();
  const {
    daftarTerpaduTerhitung,
    ambangAkanExpired,
    isLoading,
    error,
  } = useDokumenStore(tanggalAcuan, ambangAlarm);

  const [tabAktif, setTabAktif] = useState<TabDashboardAnalisaId>('semua');
  const [dimensiSemua, setDimensiSemua] =
    useState<DimensiBarChartSemua>('perizinan_kategori');
  const [idDrawerDetail, setIdDrawerDetail] = useState<string | null>(null);
  const [tabDrawer, setTabDrawer] = useState<'RINGKASAN' | 'DOKUMEN_TERKAIT'>(
    'RINGKASAN'
  );
  const [tampilkanPratinjauFile, setTampilkanPratinjauFile] = useState(false);
  const [tampilkanTooltipRumus, setTampilkanTooltipRumus] = useState(false);

  // Dokumen aktif (tidak diarsipkan) dari dokumenStore untuk 4 tab modul Dashboard Analisa
  const dokumenAktifStore = useMemo(
    () =>
      daftarTerpaduTerhitung.filter(
        (d) => !d.diarsipkan && MODUL_DASHBOARD_CAKUPAN.includes(d.modul)
      ),
    [daftarTerpaduTerhitung]
  );

  // Filter dokumen sesuai Tab yang dipilih (Semua | Perizinan | Perjanjian | IR Internal | IR Eksternal)
  const dokumenSesuaiTab = useMemo(() => {
    if (tabAktif === 'semua') return dokumenAktifStore;
    return dokumenAktifStore.filter((d) => d.modul === tabAktif);
  }, [dokumenAktifStore, tabAktif]);

  // 1) & 4) Hitung 6 kartu + Skor Kepatuhan untuk tab aktif
  const skorTabAktif = useMemo(
    () =>
      hitungSkorKepatuhan(dokumenSesuaiTab, tanggalAcuan, ambangAkanExpired),
    [dokumenSesuaiTab, tanggalAcuan, ambangAkanExpired]
  );

  // 4) Skor Kepatuhan per modul (Perizinan, Perjanjian, IR Internal, IR Eksternal, Aset) + Semua
  const skorPerModul = useMemo(() => {
    const modulList: Array<{
      id: ModulDokumenId;
      label: string;
    }> = [
      { id: 'perizinan', label: 'Perizinan' },
      { id: 'perjanjian', label: 'Perjanjian' },
      { id: 'ir_internal', label: 'IR Internal' },
      { id: 'ir_eksternal', label: 'IR Eksternal' },
      { id: 'aset', label: 'Aset' },
    ];

    return modulList.map((m) => {
      const docsModul = dokumenAktifStore.filter((d) => d.modul === m.id);
      const skor = hitungSkorKepatuhan(
        docsModul,
        tanggalAcuan,
        ambangAkanExpired
      );
      return {
        ...m,
        skor,
      };
    });
  }, [dokumenAktifStore, tanggalAcuan, ambangAkanExpired]);

  // Tabel "Kesehatan per Lokasi" (Lokasi, Jumlah Dokumen Gabungan, Perlu Perhatian, Indikator), urut Perlu Perhatian menurun (Merah paling atas)
  const daftarKesehatanLokasi = useMemo(() => {
    return daftarLokasi
      .map((lok) => {
        const ind = hitungIndikatorLokasi(
          lok.id,
          dokumenAktifStore,
          tanggalAcuan,
          ambangAkanExpired
        );
        return {
          lokasi: lok,
          indikator: ind,
        };
      })
      .sort((a, b) => {
        if (b.indikator.perluPerhatian !== a.indikator.perluPerhatian) {
          return b.indikator.perluPerhatian - a.indikator.perluPerhatian;
        }
        return b.indikator.prioritasUrut - a.indikator.prioritasUrut;
      });
  }, [daftarLokasi, dokumenAktifStore, tanggalAcuan, ambangAkanExpired]);

  // 2a) Pie Chart proporsi status (warna dari STATUS_META)
  const dataPieStatus = useMemo(() => {
    return URUTAN_STATUS_FONDASI.map((st) => {
      const meta = STATUS_META[st];
      const jumlah = dokumenSesuaiTab.filter((d) => d.status === st).length;
      return {
        kode: st,
        name: meta.label,
        value: jumlah,
        color: meta.hexColor,
      };
    });
  }, [dokumenSesuaiTab]);

  const dataPieNonZero = useMemo(() => {
    const adaIsi = dataPieStatus.filter((item) => item.value > 0);
    return adaIsi;
  }, [dataPieStatus]);

  // Helper pembentuk baris Stacked Bar Chart per status
  const buatBarisStacked = (
    labelSingkat: string,
    labelLengkap: string,
    items: DokumenTerpaduTerhitung[]
  ) => {
    const row: Record<string, string | number> = {
      kelompok: labelSingkat,
      kelompokLengkap: labelLengkap,
      total: items.length,
    };
    URUTAN_STATUS_FONDASI.forEach((st) => {
      row[STATUS_META[st].label] = items.filter((d) => d.status === st).length;
    });
    return row;
  };

  // 2b) Data Stacked Bar Chart:
  // - Perizinan per kategori
  // - Perjanjian per entitas
  // - IR per jenis (kategori IR Internal & IR Eksternal)
  const dataBarPerizinanPerKategori = useMemo(() => {
    const docsPerizinan = dokumenAktifStore.filter(
      (d) => d.modul === 'perizinan'
    );
    return KATEGORI_PERIZINAN_TABS.filter((t) => t.id !== 'SEMUA').map((tab) => {
      const items = docsPerizinan.filter((d) => {
        const kat = d.kategori.trim();
        if (tab.id.startsWith('Ekspor')) {
          return (
            kat.toLowerCase().includes('ekspor') ||
            d.kode.toUpperCase().startsWith('EI')
          );
        }
        const awalan = tab.id.split(' ')[0];
        return (
          kat === tab.id ||
          kat.startsWith(`${awalan} `) ||
          kat === awalan
        );
      });
      const shortName = tab.id.startsWith('Ekspor')
        ? 'Ekspor-Impor'
        : `Kat. ${tab.id.split(' ')[0]}`;
      return buatBarisStacked(shortName, tab.label, items);
    });
  }, [dokumenAktifStore]);

  const dataBarPerjanjianPerEntitas = useMemo(() => {
    const docsPerjanjian = dokumenAktifStore.filter(
      (d) => d.modul === 'perjanjian'
    );
    return ENTITAS_PERJANJIAN_SUBMENU.map((entitas) => {
      const items = docsPerjanjian.filter((d) => d.entitas === entitas);
      const shortName =
        entitas === 'PT Exedy Prima Indonesia'
          ? 'PT Exedy'
          : entitas === 'Indoprima Group'
          ? 'IPG Group'
          : entitas;
      return buatBarisStacked(shortName, entitas, items);
    });
  }, [dokumenAktifStore]);

  const dataBarIRPerJenis = useMemo(() => {
    if (tabAktif === 'ir_internal') {
      const docs = dokumenAktifStore.filter((d) => d.modul === 'ir_internal');
      return KATEGORI_IR_INTERNAL_TABS.filter((t) => t.id !== 'SEMUA').map(
        (t) => {
          const items = docs.filter((d) => d.kategori === t.id);
          const shortLabel =
            t.label.length > 16 ? `${t.label.slice(0, 15)}…` : t.label;
          return buatBarisStacked(shortLabel, `Internal — ${t.label}`, items);
        }
      );
    }
    if (tabAktif === 'ir_eksternal') {
      const docs = dokumenAktifStore.filter((d) => d.modul === 'ir_eksternal');
      return KATEGORI_IR_EKSTERNAL_TABS.filter((t) => t.id !== 'SEMUA').map(
        (t) => {
          const items = docs.filter((d) => d.kategori === t.id);
          const shortLabel =
            t.label.length > 16 ? `${t.label.slice(0, 15)}…` : t.label;
          return buatBarisStacked(shortLabel, `Eksternal — ${t.label}`, items);
        }
      );
    }
    // Gabungan IR per jenis (Internal & Eksternal per jenis kategori yang memiliki dokumen atau kategori utama)
    const docsIR = dokumenAktifStore.filter(
      (d) => d.modul === 'ir_internal' || d.modul === 'ir_eksternal'
    );
    const semuaJenisIR = [
      ...KATEGORI_IR_INTERNAL_TABS.filter((t) => t.id !== 'SEMUA').map((t) => ({
        id: t.id,
        modul: 'ir_internal' as const,
        short:
          t.label === 'Peraturan Perusahaan/PKB'
            ? 'PP / PKB'
            : t.label === 'SOP Kedisiplinan & Personalia'
            ? 'SOP Disiplin'
            : t.label === 'Kebijakan/Surat Edaran'
            ? 'Kebijakan/SE'
            : t.label === 'Template Perjanjian Kerja'
            ? 'Template PK'
            : t.label,
        full: `IR Internal: ${t.label}`,
      })),
      ...KATEGORI_IR_EKSTERNAL_TABS.filter((t) => t.id !== 'SEMUA').map((t) => ({
        id: t.id,
        modul: 'ir_eksternal' as const,
        short:
          t.label === 'Wajib Lapor Ketenagakerjaan'
            ? 'Wajib Lapor'
            : t.label === 'Pengesahan/Pencatatan Disnaker'
            ? 'Disnaker'
            : t.label === 'Korespondensi/Tanggapan Pemeriksaan'
            ? 'Korespondensi'
            : t.label,
        full: `IR Eksternal: ${t.label}`,
      })),
    ];

    return semuaJenisIR
      .map((j) => {
        const items = docsIR.filter(
          (d) => d.modul === j.modul && d.kategori === j.id
        );
        return buatBarisStacked(j.short, j.full, items);
      })
      .filter((row) => Number(row.total) > 0);
  }, [dokumenAktifStore, tabAktif]);

  const dataBarAsetPerKategori = useMemo(() => {
    const docsAset = dokumenAktifStore.filter((d) => d.modul === 'aset');
    return KATEGORI_ASET_TABS.filter((t) => t.id !== 'SEMUA').map((tab) => {
      const items = docsAset.filter((d) => d.kategori === tab.id);
      const shortName =
        tab.label.length > 16 ? `${tab.label.slice(0, 15)}…` : tab.label;
      return buatBarisStacked(shortName, tab.label, items);
    });
  }, [dokumenAktifStore]);

  const dataBarPerModul = useMemo(() => {
    return (
      [
        { id: 'perizinan', label: 'Perizinan' },
        { id: 'perjanjian', label: 'Perjanjian' },
        { id: 'ir_internal', label: 'IR Internal' },
        { id: 'ir_eksternal', label: 'IR Eksternal' },
        { id: 'aset', label: 'Aset' },
      ] as const
    ).map((m) =>
      buatBarisStacked(
        m.label,
        `Modul ${m.label}`,
        dokumenAktifStore.filter((d) => d.modul === m.id)
      )
    );
  }, [dokumenAktifStore]);

  // Pilih dataset Bar Chart bertumpuk berdasarkan tab aktif
  const { dataStackedBarAktif, subJudulStackedBar } = useMemo(() => {
    if (tabAktif === 'perizinan') {
      return {
        dataStackedBarAktif: dataBarPerizinanPerKategori,
        subJudulStackedBar: 'Perizinan per Kategori (A, B, D, E, Ekspor-Impor)',
      };
    }
    if (tabAktif === 'perjanjian') {
      return {
        dataStackedBarAktif: dataBarPerjanjianPerEntitas,
        subJudulStackedBar: 'Perjanjian per Entitas (Plant 1–6, Exedy, IPG, Eksternal)',
      };
    }
    if (tabAktif === 'ir_internal') {
      return {
        dataStackedBarAktif: dataBarIRPerJenis,
        subJudulStackedBar: 'IR Internal per Jenis / Kategori Dokumen',
      };
    }
    if (tabAktif === 'ir_eksternal') {
      return {
        dataStackedBarAktif: dataBarIRPerJenis,
        subJudulStackedBar: 'IR Eksternal per Jenis / Kategori Dokumen',
      };
    }
    if (tabAktif === 'aset') {
      return {
        dataStackedBarAktif: dataBarAsetPerKategori,
        subJudulStackedBar: 'Asset Management per Kategori Dokumen Aset',
      };
    }

    // Tab 'semua': pengguna dapat beralih dimensi
    if (dimensiSemua === 'perizinan_kategori') {
      return {
        dataStackedBarAktif: dataBarPerizinanPerKategori,
        subJudulStackedBar: 'Perizinan per Kategori (ditumpuk per Status)',
      };
    }
    if (dimensiSemua === 'perjanjian_entitas') {
      return {
        dataStackedBarAktif: dataBarPerjanjianPerEntitas,
        subJudulStackedBar: 'Perjanjian per Entitas (ditumpuk per Status)',
      };
    }
    if (dimensiSemua === 'ir_jenis') {
      return {
        dataStackedBarAktif: dataBarIRPerJenis,
        subJudulStackedBar: 'Industrial Relation per Jenis (ditumpuk per Status)',
      };
    }
    if (dimensiSemua === 'aset_kategori') {
      return {
        dataStackedBarAktif: dataBarAsetPerKategori,
        subJudulStackedBar: 'Asset Management per Kategori (ditumpuk per Status)',
      };
    }
    return {
      dataStackedBarAktif: dataBarPerModul,
      subJudulStackedBar: 'Perbandingan Seluruh Modul (ditumpuk per Status)',
    };
  }, [
    tabAktif,
    dimensiSemua,
    dataBarPerizinanPerKategori,
    dataBarPerjanjianPerEntitas,
    dataBarIRPerJenis,
    dataBarAsetPerKategori,
    dataBarPerModul,
  ]);

  // 3) Tabel "Perlu Tindakan": Expired + Akan Expired, urut sisa hari menaik, maks. 10 baris
  const daftarPerluTindakan = useMemo(() => {
    return dokumenSesuaiTab
      .filter((d) => d.status === 'expired' || d.status === 'akan_expired')
      .sort((a, b) => {
        const sA = a.sisaHari ?? 999999;
        const sB = b.sisaHari ?? 999999;
        if (sA !== sB) return sA - sB;
        return a.kode.localeCompare(b.kode);
      })
      .slice(0, 10);
  }, [dokumenSesuaiTab]);

  // Dokumen yang sedang dibuka di Drawer Detail (Baca-Saja)
  const dokumenDrawer = useMemo(() => {
    if (!idDrawerDetail) return null;
    return (
      dokumenAktifStore.find(
        (d) => d.id === idDrawerDetail || d.kode === idDrawerDetail
      ) ?? null
    );
  }, [dokumenAktifStore, idDrawerDetail]);

  const daftarDokumenTerkaitDrawer = useMemo(() => {
    if (!dokumenDrawer) return [];
    const targetRef = dokumenDrawer.terkaitId?.trim() || null;
    return dokumenAktifStore.filter((d) => {
      if (d.id === dokumenDrawer.id) return false;
      const cocokKeluar =
        targetRef !== null && (d.kode === targetRef || d.id === targetRef);
      const cocokMasuk =
        d.terkaitId !== null &&
        (d.terkaitId === dokumenDrawer.kode || d.terkaitId === dokumenDrawer.id);
      return cocokKeluar || cocokMasuk;
    });
  }, [dokumenAktifStore, dokumenDrawer]);

  const handleBukaDetailDokumen = (dok: DokumenTerpaduTerhitung) => {
    setIdDrawerDetail(dok.id);
    setTabDrawer('RINGKASAN');
    setTampilkanPratinjauFile(false);
    onCatatAudit?.(
      'BUKA_DOKUMEN',
      `Membuka detail baca-saja [${dok.kode}] ${dok.judul} dari Dashboard Analisa`
    );
  };

  const bolehBukaDashboard =
    akses.aksesPenuh ||
    akses.hanyaDashboard ||
    akses.canRead('dashboard_analisa') ||
    akses.canRead('dashboard_operasional');

  if (!bolehBukaDashboard) {
    return (
      <div className="bg-white rounded-xl border border-rose-200 p-6 text-center space-y-2">
        <Lock className="w-6 h-6 text-rose-600 mx-auto" />
        <div className="text-sm font-bold text-slate-900">
          Akses Dashboard Analisa Dibatasi
        </div>
        <p className="text-xs text-slate-500">
          Dashboard Analisa hanya dapat dibuka oleh Staff/Admin IR-Legal, Manajerial IRGA, dan Top Management.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Panel Terpadu & Tab: Semua | Perizinan | Perjanjian | IR Internal | IR Eksternal */}
      <div className="bg-white rounded-xl border border-lpro-border p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-lpro-primary-tint text-lpro-primary text-[11px] font-bold">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Analisa Terpadu L-PRO (dokumenStore)</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                <Eye className="w-3 h-3 text-lpro-primary" />
                <span>Mode Baca-Saja ({LPRO_ROLE_LABELS[akses.role] || akses.role})</span>
              </span>
              <span className="text-[11px] text-slate-500">
                Ambang Akan Expired: <strong>{ambangAkanExpired} hari</strong>
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Ringkasan Kepatuhan Lintas Modul (Perizinan, Perjanjian &amp; Industrial Relation)
            </h2>
          </div>

          {/* 1) Tab: Semua | Perizinan | Perjanjian | IR Internal | IR Eksternal */}
          <div
            className="flex items-center gap-1.5 flex-wrap bg-slate-100 p-1 rounded-xl border border-slate-200"
            role="tablist"
            aria-label="Tab Modul Dashboard Analisa"
          >
            {DAFTAR_TAB_DASHBOARD.map((tab) => {
              const aktif = tabAktif === tab.id;
              const jumlahTab =
                tab.id === 'semua'
                  ? dokumenAktifStore.length
                  : dokumenAktifStore.filter((d) => d.modul === tab.id).length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={aktif}
                  onClick={() => setTabAktif(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    aktif
                      ? 'bg-lpro-primary text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-extrabold tabular-nums ${
                      aktif
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {jumlahTab}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* State Loading / Error */}
        {isLoading && (
          <div className="p-6 text-center text-xs text-slate-500">
            Memuat data dokumen dari store...
          </div>
        )}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {error}
          </div>
        )}

        {/* 1) 6 Kartu Status Mengikuti Tab (Total + 5 Status dari STATUS_META) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Kartu 1: Total */}
          <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/40 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                Total
              </span>
              <FolderKanban className="w-4 h-4 text-lpro-primary shrink-0" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
              {skorTabAktif.total}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Dokumen tercatat ({DAFTAR_TAB_DASHBOARD.find((t) => t.id === tabAktif)?.label})
            </div>
          </div>

          {/* Kartu 2..6: 5 Status dari STATUS_META */}
          {URUTAN_STATUS_FONDASI.map((kodeSt) => {
            const meta = STATUS_META[kodeSt];
            const Icon = meta.icon;
            const nilai = skorTabAktif[kodeSt] ?? 0;

            return (
              <div
                key={kodeSt}
                className={`p-3.5 rounded-xl border bg-white flex flex-col justify-between ${meta.cardBorderClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    {meta.label}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${meta.iconColorClass}`} />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                  {nilai}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full inline-block shrink-0"
                    style={{ backgroundColor: meta.hexColor }}
                  />
                  <span>Status {meta.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4) Skor Kepatuhan = Aktif ÷ (Total − Tidak Berlaku), tampil angka dan bar per modul; rumus di tooltip */}
      <div className="bg-white rounded-xl border border-lpro-border p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900">
              Skor Kepatuhan Dokumen
            </h3>

            {/* Rumus di Tooltip (native title + interactive popover) */}
            <div className="relative inline-flex items-center">
              <button
                type="button"
                onMouseEnter={() => setTampilkanTooltipRumus(true)}
                onMouseLeave={() => setTampilkanTooltipRumus(false)}
                onClick={() => setTampilkanTooltipRumus((prev) => !prev)}
                title="Rumus Skor Kepatuhan = Aktif ÷ (Total − Tidak Berlaku)"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-lpro-primary border border-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5 text-lpro-primary" />
                <span>Rumus Kepatuhan</span>
              </button>

              {tampilkanTooltipRumus && (
                <div
                  role="tooltip"
                  className="absolute left-0 top-full mt-1.5 z-30 w-72 sm:w-80 p-3 rounded-xl bg-slate-900 text-white text-[11px] shadow-xl border border-slate-700 space-y-1"
                >
                  <div className="font-bold text-blue-300">
                    Rumus Skor Kepatuhan L-PRO:
                  </div>
                  <div className="font-mono bg-slate-800 px-2 py-1 rounded text-emerald-300 font-bold">
                    Skor Kepatuhan = Aktif ÷ (Total − Tidak Berlaku)
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Dokumen berstatus <strong>Tidak Berlaku</strong> dikeluarkan dari pembagi. Pada tab aktif saat ini:{' '}
                    <strong>{skorTabAktif.rumusTeks}</strong>.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div
            className="flex items-center gap-2 bg-emerald-50/70 border border-emerald-200 px-3 py-1.5 rounded-lg"
            title={`Skor Kepatuhan = Aktif ÷ (Total − Tidak Berlaku) = ${skorTabAktif.rumusTeks}`}
          >
            <span className="text-xs font-semibold text-slate-700">
              Skor Tab ({DAFTAR_TAB_DASHBOARD.find((t) => t.id === tabAktif)?.label}):
            </span>
            <span className="text-base font-extrabold text-emerald-700 tabular-nums">
              {skorTabAktif.persen}%
            </span>
            <span className="text-[11px] font-mono font-semibold text-slate-600">
              ({skorTabAktif.aktif} ÷ {skorTabAktif.penyebut})
            </span>
          </div>
        </div>

        {/* Bar Progres Kepatuhan per Modul */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {skorPerModul.map((item) => {
            const sedangDipilih = tabAktif === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setTabAktif((prev) => (prev === item.id ? 'semua' : item.id))
                }
                title={`Rumus: Aktif ÷ (Total − Tidak Berlaku) = ${item.skor.rumusTeks}`}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                  sedangDipilih
                    ? 'bg-blue-50/60 border-lpro-primary ring-1 ring-lpro-primary'
                    : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    {item.label}
                  </span>
                  <span className="text-sm font-extrabold text-lpro-primary tabular-nums">
                    {item.skor.persen}%
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, item.skor.persen))}%`,
                      backgroundColor: STATUS_META.aktif.hexColor,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>
                    Aktif: {item.skor.aktif} ÷ ({item.skor.total} −{' '}
                    {item.skor.tidak_berlaku})
                  </span>
                  <span className="font-bold text-slate-700">
                    {item.skor.aktif}/{item.skor.penyebut}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2) Bar Chart Bertumpuk per Status & Pie Chart Proporsi Status (Warna dari STATUS_META) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Stacked Bar Chart per Status */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-lpro-border p-4 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-lpro-primary shrink-0" />
                <span>Bar Chart Bertumpuk per Status</span>
              </h3>
              <p className="text-[11px] text-slate-500">{subJudulStackedBar}</p>
            </div>

            {/* Pilihan dimensi saat tab 'Semua' aktif agar Perizinan per kategori, Perjanjian per entitas, dan IR per jenis dapat dilihat langsung */}
            {tabAktif === 'semua' && (
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'perizinan_kategori', label: 'Perizinan/Kategori' },
                    { id: 'perjanjian_entitas', label: 'Perjanjian/Entitas' },
                    { id: 'ir_jenis', label: 'IR/Jenis' },
                    { id: 'per_modul', label: 'Per Modul' },
                  ] as Array<{ id: DimensiBarChartSemua; label: string }>
                ).map((dim) => (
                  <button
                    key={dim.id}
                    type="button"
                    onClick={() => setDimensiSemua(dim.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      dimensiSemua === dim.id
                        ? 'bg-lpro-primary text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {dim.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dataStackedBarAktif}
                margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="kelompok"
                  tick={{ fontSize: 10, fill: '#475569', fontWeight: 600 }}
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: '#475569' }}
                />
                <RechartsTooltip
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.kelompokLengkap || String(_label)
                  }
                  formatter={(value: unknown, name: unknown) => [
                    `${Number(value)} Dokumen`,
                    String(name),
                  ]}
                  contentStyle={RECHARTS_TOOLTIP_BOX_STYLE}
                />
                <RechartsLegend
                  verticalAlign="bottom"
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                />
                {URUTAN_STATUS_FONDASI.map((st, idx) => {
                  const meta = STATUS_META[st];
                  const isTop = idx === URUTAN_STATUS_FONDASI.length - 1;
                  return (
                    <Bar
                      key={st}
                      dataKey={meta.label}
                      stackId="status_fondasi"
                      fill={meta.hexColor}
                      radius={isTop ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart Proporsi Status (Warna dari STATUS_META) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-lpro-border p-4 shadow-xs flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <PieChartIcon className="w-4 h-4 text-lpro-primary shrink-0" />
              <span>Pie Chart Proporsi Status</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Proporsi 5 status dari <code className="font-mono">STATUS_META</code> pada tab{' '}
              <strong>
                {DAFTAR_TAB_DASHBOARD.find((t) => t.id === tabAktif)?.label}
              </strong>
            </p>
          </div>

          {dataPieNonZero.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-500">
              Tidak ada dokumen pada tab ini.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dataPieNonZero}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={45}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {dataPieNonZero.map((entry) => (
                      <Cell
                        key={entry.kode}
                        fill={entry.color}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    formatter={(value: unknown, name: unknown) => {
                      const v = Number(value) || 0;
                      const pct =
                        skorTabAktif.total > 0
                          ? Math.round((v / skorTabAktif.total) * 100)
                          : 0;
                      return [`${v} Dokumen (${pct}%)`, String(name)];
                    }}
                    contentStyle={RECHARTS_TOOLTIP_BOX_STYLE}
                  />
                  <RechartsLegend
                    verticalAlign="bottom"
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 3) Tabel "Perlu Tindakan": Expired + Akan Expired, urut sisa hari menaik, maks. 10 baris; klik baris membuka detail dokumen */}
      <div className="bg-white rounded-xl border border-lpro-border overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-amber-50/40">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900">
                Perlu Tindakan (Expired &amp; Akan Expired)
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-extrabold tabular-nums">
                {daftarPerluTindakan.length} Dokumen
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Diurutkan berdasarkan sisa hari menaik (maks. 10 baris). Klik baris mana pun untuk membuka detail dokumen baca-saja.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-600">
            Tab Aktif: {DAFTAR_TAB_DASHBOARD.find((t) => t.id === tabAktif)?.label}
          </span>
        </div>

        {daftarPerluTindakan.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <ShieldCheck className="w-7 h-7 text-emerald-600 mx-auto" />
            <div className="text-xs font-bold text-slate-800">
              Tidak Ada Dokumen yang Perlu Tindakan Mendesak
            </div>
            <p className="text-[11px] text-slate-500">
              Seluruh dokumen pada tab ini berada di luar status Expired maupun Akan Expired.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-4 w-20">Kode</th>
                  <th className="py-3 px-4">Judul Dokumen</th>
                  <th className="py-3 px-4">Modul &amp; Kategori/Entitas</th>
                  <th className="py-3 px-4">Pihak / Instansi</th>
                  <th className="py-3 px-4">Berakhir</th>
                  <th className="py-3 px-4">Sisa Hari</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">PIC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {daftarPerluTindakan.map((dok) => {
                  const sHari = dok.sisaHari;
                  const teksSisa =
                    sHari === null
                      ? 'Tanpa batas'
                      : sHari < 0
                      ? `Lewat ${Math.abs(sHari)} hari (${sHari})`
                      : `${sHari} hari lagi`;

                  return (
                    <tr
                      key={dok.id}
                      onClick={() => handleBukaDetailDokumen(dok)}
                      className="hover:bg-blue-50/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-lpro-primary whitespace-nowrap">
                        {dok.kode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {dok.judul}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {dok.nomor}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold text-[11px]">
                          {LABEL_MODUL_MAP[dok.modul]}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {dok.kategori} · {dok.entitas}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{dok.pihak}</td>
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {formatTanggalTampil(dok.tanggalBerakhir)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md font-bold tabular-nums ${
                            sHari !== null && sHari < 0
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-900 border border-amber-200'
                          }`}
                        >
                          {teksSisa}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={dok.status} />
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {dok.picNama}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4) Tabel "Kesehatan per Lokasi" (Lokasi, Jumlah Dokumen Gabungan, Perlu Perhatian, Indikator), urut Perlu Perhatian menurun (Merah paling atas) */}
      <div className="bg-white rounded-xl border border-lpro-border overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-slate-50">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-lpro-primary shrink-0" />
              <h3 className="text-sm font-bold text-slate-900">
                Kesehatan per Lokasi (10 Lokasi Aset)
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Menggabungkan Dokumen Aset, Perizinan Terkait, dan Perjanjian Terkait. Diurutkan berdasarkan Perlu Perhatian menurun (Merah paling atas). Klik baris untuk membuka halaman lokasi.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">Lokasi</th>
                <th className="py-3 px-4">Status Penguasaan</th>
                <th className="py-3 px-4 text-center">Jumlah Dokumen Gabungan</th>
                <th className="py-3 px-4 text-center">Perlu Perhatian</th>
                <th className="py-3 px-4">Indikator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {daftarKesehatanLokasi.map(({ lokasi, indikator }) => (
                <tr
                  key={lokasi.id}
                  onClick={() => onBukaLokasiAset?.(lokasi.id)}
                  className="hover:bg-blue-50/60 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-bold text-slate-900">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
                      <span>{lokasi.nama}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {lokasi.statusPenguasaan}
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 tabular-nums">
                    {indikator.total}
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-extrabold tabular-nums">
                    <span
                      className={
                        indikator.perluPerhatian > 0
                          ? 'text-rose-700'
                          : 'text-slate-500'
                      }
                    >
                      {indikator.perluPerhatian}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${indikator.badgeClass}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${indikator.dotClass}`}
                      />
                      <span>{indikator.label}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Detail Dokumen Baca-Saja (Saat baris Perlu Tindakan diklik) */}
      {dokumenDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
            {/* Header Drawer */}
            <div className="px-5 py-4 bg-slate-900 text-white flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-lpro-primary text-white font-mono text-xs font-bold">
                    {dokumenDrawer.kode}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-blue-200 text-[11px] font-semibold border border-slate-700">
                    {LABEL_MODUL_MAP[dokumenDrawer.modul]} · Mode Baca-Saja
                  </span>
                  <StatusBadge status={dokumenDrawer.status} />
                </div>
                <h3 className="text-base font-bold text-white">
                  {dokumenDrawer.judul}
                </h3>
                <p className="text-xs text-slate-300 font-mono">
                  Nomor: {dokumenDrawer.nomor}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIdDrawerDetail(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Tutup Detail Dokumen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigasi Tab Drawer: Info & Riwayat Versi | Dokumen Terkait */}
            <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setTabDrawer('RINGKASAN')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  tabDrawer === 'RINGKASAN'
                    ? 'bg-lpro-primary text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                Info &amp; Riwayat Versi ({dokumenDrawer.versi.length})
              </button>
              <button
                type="button"
                onClick={() => setTabDrawer('DOKUMEN_TERKAIT')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  tabDrawer === 'DOKUMEN_TERKAIT'
                    ? 'bg-lpro-primary text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  Dokumen Terkait ({daftarDokumenTerkaitDrawer.length})
                </span>
              </button>
            </div>

            {/* Isi Drawer */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {tabDrawer === 'DOKUMEN_TERKAIT' ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 text-slate-700">
                    Klik dokumen terkait di bawah untuk melihat detailnya secara langsung.
                  </div>
                  {daftarDokumenTerkaitDrawer.length === 0 ? (
                    <div className="p-8 rounded-xl border border-slate-200 bg-slate-50 text-center text-slate-500">
                      Tidak ada dokumen terkait untuk [{dokumenDrawer.kode}].
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {daftarDokumenTerkaitDrawer.map((dokRel) => (
                        <button
                          key={dokRel.id}
                          type="button"
                          onClick={() => {
                            setIdDrawerDetail(dokRel.id);
                            setTabDrawer('RINGKASAN');
                          }}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-lpro-primary hover:bg-blue-50/40 transition-all flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-lpro-primary-tint text-lpro-primary font-mono font-bold">
                                {dokRel.kode}
                              </span>
                              <span className="font-bold text-slate-900">
                                {dokRel.judul}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-1">
                              {LABEL_MODUL_MAP[dokRel.modul]} · {dokRel.kategori} ·{' '}
                              {dokRel.nomor}
                            </div>
                          </div>
                          <StatusBadge status={dokRel.status} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Informasi Metadata Dokumen */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-500 block">Kategori:</span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.kategori}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Entitas / Unit:
                      </span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.entitas}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Pihak / Instansi:
                      </span>
                      <span className="font-bold text-slate-900">
                        {dokumenDrawer.pihak} ({dokumenDrawer.jenisPihak})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">PIC:</span>
                      <span className="font-bold text-slate-900 inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-lpro-primary" />
                        {dokumenDrawer.picNama}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Tanggal Terbit:
                      </span>
                      <span className="font-mono font-semibold text-slate-800 inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatTanggalTampil(dokumenDrawer.tanggalTerbit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">
                        Tanggal Berakhir:
                      </span>
                      <span className="font-mono font-semibold text-slate-800">
                        {dokumenDrawer.tanpaBatasWaktu
                          ? 'Tanpa batas waktu'
                          : formatTanggalTampil(dokumenDrawer.tanggalBerakhir)}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500 block">
                        Catatan / Perihal:
                      </span>
                      <span className="text-slate-800">
                        {dokumenDrawer.catatan || '-'}
                      </span>
                    </div>
                    {(dokumenDrawer.modul === 'perizinan' ||
                      dokumenDrawer.modul === 'perjanjian' ||
                      dokumenDrawer.modul === 'aset') && (
                      <div className="sm:col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-slate-500">Lokasi Aset:</span>
                        {dokumenDrawer.lokasiAsetId ? (
                          <button
                            type="button"
                            onClick={() => {
                              const lokId = dokumenDrawer.lokasiAsetId!;
                              setIdDrawerDetail(null);
                              onBukaLokasiAset?.(lokId);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-lpro-primary border border-blue-200 font-bold text-[11px] cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>
                              Lokasi:{' '}
                              {daftarLokasi.find(
                                (l) => l.id === dokumenDrawer.lokasiAsetId
                              )?.nama || dokumenDrawer.lokasiAsetId}
                            </span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold text-[11px]">
                            Belum dipetakan
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Pratinjau File Versi Aktif */}
                  <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-lpro-primary" />
                        <span>Berkas Versi Aktif</span>
                      </div>
                      {dokumenDrawer.versiAktif?.file && (
                        <button
                          type="button"
                          onClick={() =>
                            setTampilkanPratinjauFile((prev) => !prev)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-lpro-primary-tint text-lpro-primary font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {tampilkanPratinjauFile
                              ? 'Sembunyikan Pratinjau'
                              : 'Pratinjau Berkas'}
                          </span>
                        </button>
                      )}
                    </div>

                    {dokumenDrawer.versiAktif?.file ? (
                      <div className="space-y-2">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                          <div>
                            <div className="font-mono font-bold text-slate-900">
                              {dokumenDrawer.versiAktif.file.nama}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {dokumenDrawer.versiAktif.file.tipe} ·{' '}
                              {formatUkuranBerkas(
                                dokumenDrawer.versiAktif.file.ukuran
                              )}
                            </div>
                          </div>
                        </div>
                        {tampilkanPratinjauFile && (
                          <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 text-slate-700 space-y-2">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <Info className="w-4 h-4 text-lpro-primary" />
                              <span>
                                Pratinjau Baca-Saja —{' '}
                                {dokumenDrawer.versiAktif.file.nama}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Dokumen [{dokumenDrawer.kode}] {dokumenDrawer.judul}{' '}
                              ({dokumenDrawer.nomor}) diterbitkan oleh{' '}
                              {dokumenDrawer.pihak} dengan masa berlaku{' '}
                              {formatTanggalTampil(dokumenDrawer.tanggalTerbit)}{' '}
                              s/d{' '}
                              {dokumenDrawer.tanpaBatasWaktu
                                ? 'Tanpa Batas Waktu'
                                : formatTanggalTampil(
                                    dokumenDrawer.tanggalBerakhir
                                  )}
                              .
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 italic">
                        Belum ada berkas terunggah pada versi aktif.
                      </div>
                    )}
                  </div>

                  {/* Riwayat Versi */}
                  <div className="space-y-2">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <History className="w-4 h-4 text-lpro-primary" />
                      <span>Riwayat Versi ({dokumenDrawer.versi.length})</span>
                    </div>
                    <div className="space-y-2">
                      {dokumenDrawer.versi.map((v) => (
                        <div
                          key={v.no}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-slate-900">
                              Versi #{v.no} —{' '}
                              <span className="font-mono">{v.nomor}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Masa Berlaku:{' '}
                              {formatTanggalTampil(v.tanggalTerbit)} s/d{' '}
                              {formatTanggalTampil(v.tanggalBerakhir)} · Oleh:{' '}
                              {v.diunggahOleh}
                            </div>
                          </div>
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
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
