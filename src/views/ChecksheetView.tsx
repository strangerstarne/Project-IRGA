import React, { useState, useMemo } from 'react';
import {
  ClipboardCheck,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Car,
  Truck,
  Bike,
  Crown,
  Fuel,
  BatteryCharging,
  Zap,
  Gauge,
  Camera,
  ShieldAlert,
  Plus,
  Edit3,
  Trash2,
  Lock,
  Sparkles,
  Wrench,
  TrendingUp,
  BarChart3,
  Users,
  FileText,
  ChevronRight,
  ArrowUpDown,
  X,
  Save,
  Bell,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import {
  VehicleChecksheet,
  ChecksheetPhotoAttachment,
  ChecksheetTemplateItem,
  ChecksheetTemplateVehicleType,
  ChecksheetCategoryGroup,
  UserRole,
  Driver,
  VehicleGroup,
} from '../types';

interface ChecksheetViewProps {
  checksheets: VehicleChecksheet[];
  templates: ChecksheetTemplateItem[];
  drivers: Driver[];
  currentRole: UserRole;
  onOpenChecksheet: (checksheet: VehicleChecksheet) => void;
  onCreateDefectFromChecksheet: (checksheet: VehicleChecksheet) => void;
  onAssignReplacementVehicle: (checksheet: VehicleChecksheet) => void;
  onAddTemplateItem: (item: Omit<ChecksheetTemplateItem, 'id'>) => void;
  onUpdateTemplateItem: (item: ChecksheetTemplateItem) => void;
  onDeleteTemplateItem: (id: string) => void;
  onSendReminderToast?: (driverName: string, nopol: string) => void;
  onFillChecksheet?: (updated: VehicleChecksheet) => void;
  wibTimeStr?: string;
}

type ActiveMainTab = 'Pre-Trip' | 'Post-Trip' | 'Kepatuhan' | 'Template';

const COMPLIANCE_14_DAYS = [
  { date: '08 Okt', fullDate: '2026-10-08', pct: 88, onTime: 19, total: 22, late: 2, missed: 1 },
  { date: '09 Okt', fullDate: '2026-10-09', pct: 91, onTime: 21, total: 23, late: 2, missed: 0 },
  { date: '10 Okt', fullDate: '2026-10-10', pct: 90, onTime: 18, total: 20, late: 1, missed: 1 },
  { date: '11 Okt', fullDate: '2026-10-11', pct: 94, onTime: 17, total: 18, late: 1, missed: 0 },
  { date: '12 Okt', fullDate: '2026-10-12', pct: 92, onTime: 22, total: 24, late: 2, missed: 0 },
  { date: '13 Okt', fullDate: '2026-10-13', pct: 95, onTime: 21, total: 22, late: 1, missed: 0 },
  { date: '14 Okt', fullDate: '2026-10-14', pct: 91, onTime: 21, total: 23, late: 1, missed: 1 },
  { date: '15 Okt', fullDate: '2026-10-15', pct: 96, onTime: 23, total: 24, late: 1, missed: 0 },
  { date: '16 Okt', fullDate: '2026-10-16', pct: 96, onTime: 23, total: 24, late: 1, missed: 0 },
  { date: '17 Okt', fullDate: '2026-10-17', pct: 95, onTime: 20, total: 21, late: 1, missed: 0 },
  { date: '18 Okt', fullDate: '2026-10-18', pct: 89, onTime: 17, total: 19, late: 2, missed: 0 },
  { date: '19 Okt', fullDate: '2026-10-19', pct: 96, onTime: 23, total: 24, late: 1, missed: 0 },
  { date: '20 Okt', fullDate: '2026-10-20', pct: 96, onTime: 23, total: 24, late: 1, missed: 0 },
  { date: '21 Okt', fullDate: '2026-10-21', pct: 88, onTime: 21, total: 24, late: 2, missed: 1 },
];

export const ChecksheetView: React.FC<ChecksheetViewProps> = ({
  checksheets,
  templates,
  drivers,
  currentRole,
  onOpenChecksheet,
  onCreateDefectFromChecksheet,
  onAssignReplacementVehicle,
  onAddTemplateItem,
  onUpdateTemplateItem,
  onDeleteTemplateItem,
  onSendReminderToast,
  onFillChecksheet,
  wibTimeStr = '09:15',
}) => {
  const canEditTemplate = currentRole === 'MANAJERIAL_IRGA_UP' || currentRole === 'STAF_GA';
  const isDriver = currentRole === 'DRIVER';

  // Interactive Checksheet Filling & Photo Upload Modal state (for Driver / Staf GA / IRGA)
  const [fillingChecksheet, setFillingChecksheet] = useState<VehicleChecksheet | null>(null);
  const [fillKm, setFillKm] = useState<number>(0);
  const [fillFuel, setFillFuel] = useState<number>(85);
  const [fillOdometerPhotoUrl, setFillOdometerPhotoUrl] = useState<string>('');
  const [fillPhotoAttachments, setFillPhotoAttachments] = useState<ChecksheetPhotoAttachment[]>([]);
  const [uploadPhotoCategory, setUploadPhotoCategory] = useState<ChecksheetPhotoAttachment['category']>('Fisik & Bodi Kendaraan');
  const [uploadPhotoCaption, setUploadPhotoCaption] = useState<string>('');
  const [isDragOverPhoto, setIsDragOverPhoto] = useState<boolean>(false);
  const [fillItems, setFillItems] = useState<
    Array<{
      id: string;
      group: ChecksheetCategoryGroup;
      name: string;
      status: 'OK' | 'Perlu perhatian' | 'NG';
      isCritical?: boolean;
      criticalDomain?: 'rem' | 'ban' | 'lampu_rem';
      note?: string;
      photoUrl?: string;
    }>
  >([]);
  const [fillCleanlinessNote, setFillCleanlinessNote] = useState<string>('Kabin dan eksterior bersih & rapi');
  const [fillParkingLoc, setFillParkingLoc] = useState<string>('Pool Headquarter Surabaya');
  const [fillKeyReceiver, setFillKeyReceiver] = useState<string>('Petugas Pos GA Shift 1');

  const handleOpenFillModal = (chk: VehicleChecksheet) => {
    setFillingChecksheet(chk);
    setFillKm(chk.type === 'Post-Trip' ? (chk.endKm || chk.startKm + (chk.estimatedKm || 35)) : (chk.kmValue || chk.startKm));
    setFillFuel(chk.fuelPercent || 80);
    setFillOdometerPhotoUrl(
      chk.odometerPhotoUrl ||
        chk.postTripDetail?.odometerPhotoUrl ||
        ''
    );
    setFillPhotoAttachments(chk.photoAttachments ? [...chk.photoAttachments] : []);
    setUploadPhotoCategory('Fisik & Bodi Kendaraan');
    setUploadPhotoCaption('');
    setFillCleanlinessNote(chk.postTripDetail?.cleanlinessNote || 'Kabin dan eksterior bersih & rapi');
    setFillParkingLoc(chk.postTripDetail?.parkingLocation || 'Pool Headquarter Surabaya');
    setFillKeyReceiver(chk.postTripDetail?.keyHandoverReceiver || 'Petugas Pos GA Shift 1');
    const sourceItems = chk.preTripItems && chk.preTripItems.length > 0 ? chk.preTripItems : chk.items || [];
    if (sourceItems.length > 0) {
      setFillItems(
        sourceItems.map((it) => ({
          id: it.id,
          group: it.group,
          name: it.name || it.label || 'Parameter',
          status: it.status || 'OK',
          isCritical: it.isCritical,
          criticalDomain: it.criticalDomain,
          note: it.note || it.notes || '',
          photoUrl: it.photoUrl || undefined,
        }))
      );
    } else {
      // Fallback from templates if preTripItems was empty
      const defaultTpl = templates.filter((t) => t.vehicleType === 'Mobil Penumpang');
      setFillItems(
        defaultTpl.map((t) => ({
          id: t.id,
          group: t.group,
          name: t.name,
          status: 'OK',
          isCritical: t.isCritical,
          criticalDomain: t.criticalType,
          note: '',
        }))
      );
    }
  };

  const handleOdometerPhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFillOdometerPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadAttachmentsFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    const stamp = `2026-10-21 ${wibTimeStr.slice(0, 5)}`;
    fileArray.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const newAttachment: ChecksheetPhotoAttachment = {
            id: `chk-photo-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            url: reader.result,
            category: uploadPhotoCategory,
            caption: uploadPhotoCaption.trim() || file.name.replace(/\.[^/.]+$/, ''),
            uploadedAt: stamp,
          };
          setFillPhotoAttachments((prev) => [...prev, newAttachment]);
          if (uploadPhotoCategory === 'Odometer & BBM' && !fillOdometerPhotoUrl) {
            setFillOdometerPhotoUrl(reader.result);
          }
        }
      };
      reader.readAsDataURL(file);
    });
    setUploadPhotoCaption('');
  };

  const handleItemPhotoFileChange = (idx: number, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFillItems((prev) => {
          const copy = [...prev];
          if (copy[idx]) {
            copy[idx] = { ...copy[idx], photoUrl: reader.result as string };
          }
          return copy;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitFilledChecksheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fillingChecksheet || !onFillChecksheet) return;

    const okCnt = fillItems.filter((i) => i.status === 'OK').length;
    const attCnt = fillItems.filter((i) => i.status === 'Perlu perhatian').length;
    const ngCnt = fillItems.filter((i) => i.status === 'NG').length;
    const critNgItems = fillItems.filter((i) => i.status === 'NG' && i.isCritical);
    const hasCrit = critNgItems.length > 0;

    const submitClock = fillingChecksheet.status === 'Belum diisi' ? wibTimeStr.slice(0, 5) : fillingChecksheet.submitTime;
    const finalOdoPhoto =
      fillOdometerPhotoUrl ||
      fillingChecksheet.odometerPhotoUrl ||
      'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80';

    const updated: VehicleChecksheet =
      fillingChecksheet.type === 'Pre-Trip'
        ? {
            ...fillingChecksheet,
            submitTime: submitClock,
            kmValue: fillKm,
            startKm: fillKm,
            fuelPercent: fillFuel,
            okCount: okCnt || 27,
            attentionCount: attCnt,
            ngCount: ngCnt,
            unhandledNgCount: ngCnt,
            status: fillingChecksheet.status === 'Belum diisi' ? 'Lengkap' : fillingChecksheet.status,
            submissionStatus: fillingChecksheet.status === 'Belum diisi' ? 'Lengkap' : (fillingChecksheet.submissionStatus || 'Lengkap'),
            overallStatus: hasCrit ? 'Diblokir (NG Kritis)' : ngCnt > 0 ? 'Ada Temuan NG' : 'Laik Jalan (OK)',
            hasCriticalNg: hasCrit,
            criticalNgSummary: hasCrit
              ? `Temuan NG Kritis pada: ${critNgItems.map((c) => c.name).join(', ')}`
              : undefined,
            odometerPhotoUrl: finalOdoPhoto,
            photoAttachments: fillPhotoAttachments,
            preTripItems: fillItems,
            items: fillItems,
          }
        : {
            ...fillingChecksheet,
            submitTime: submitClock,
            kmValue: fillKm,
            endKm: fillKm,
            fuelPercent: fillFuel,
            okCount: 27,
            attentionCount: 0,
            ngCount: 0,
            unhandledNgCount: 0,
            status: fillingChecksheet.status === 'Belum diisi' ? 'Lengkap' : fillingChecksheet.status,
            submissionStatus: fillingChecksheet.status === 'Belum diisi' ? 'Lengkap' : (fillingChecksheet.submissionStatus || 'Lengkap'),
            overallStatus: 'Selesai Post-Trip',
            hasCriticalNg: false,
            odometerPhotoUrl: finalOdoPhoto,
            photoAttachments: fillPhotoAttachments,
            postTripDetail: {
              startKm: fillingChecksheet.startKm,
              endKm: fillKm,
              estimatedKm: fillingChecksheet.estimatedKm || Math.max(10, fillKm - fillingChecksheet.startKm),
              odometerPhotoUrl: finalOdoPhoto,
              endFuelPercent: fillFuel,
              parkingLocation: fillParkingLoc,
              cleanlinessStatus: 'OK',
              cleanlinessNote: fillCleanlinessNote,
              newFindingsStatus: 'OK',
              newFindingsNote: 'Tidak ada goresan atau kerusakan baru.',
              completenessStatus: 'OK',
              completenessNote: 'STNK, e-Toll, dan perlengkapan lengkap.',
              leftBehindItems: 'Tidak ada barang tertinggal',
              hasLeftBehindItems: false,
              keyHandoverConfirmed: true,
              keyHandoverReceiver: fillKeyReceiver,
              keyHandoverTime: submitClock,
            },
          };

    onFillChecksheet(updated);
    setFillingChecksheet(null);
  };

  const unfilledChecksheetsList = useMemo(
    () => checksheets.filter((c) => c.status === 'Belum diisi'),
    [checksheets]
  );

  // Main Tab State
  const [activeTab, setActiveTab] = useState<ActiveMainTab>('Pre-Trip');

  // Filters for Pre-Trip & Post-Trip tables
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('semua');
  const [groupFilter, setGroupFilter] = useState<'semua' | VehicleGroup>('semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'Lengkap' | 'Terlambat' | 'Belum diisi'>('semua');
  const [onlyNgFilter, setOnlyNgFilter] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'km' | 'ng'>('date');
  const [sortAsc, setSortAsc] = useState(false);

  // Compliance Tab Hover Tooltip States
  const [hoveredLineIdx, setHoveredLineIdx] = useState<number | null>(null);
  const [hoveredBarGroup, setHoveredBarGroup] = useState<string | null>(null);

  // Template Tab States
  const [selectedTemplateVehicleType, setSelectedTemplateVehicleType] =
    useState<ChecksheetTemplateVehicleType>('Mobil Penumpang');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplateItem, setEditingTemplateItem] = useState<ChecksheetTemplateItem | null>(null);
  const [templateForm, setTemplateForm] = useState<{
    vehicleType: ChecksheetTemplateVehicleType;
    group: ChecksheetCategoryGroup;
    name: string;
    standardCriteria: string;
    isCritical: boolean;
    criticalType?: 'rem' | 'ban' | 'lampu_rem';
  }>({
    vehicleType: 'Mobil Penumpang',
    group: 'Mesin dan cairan',
    name: '',
    standardCriteria: '',
    isCritical: false,
    criticalType: 'rem',
  });

  // Summary counters
  const preTripCount = useMemo(
    () => checksheets.filter((c) => c.type === 'Pre-Trip').length,
    [checksheets]
  );
  const postTripCount = useMemo(
    () => checksheets.filter((c) => c.type === 'Post-Trip').length,
    [checksheets]
  );
  const totalUnhandledNg = useMemo(
    () => checksheets.reduce((sum, c) => sum + (c.unhandledNgCount || 0), 0),
    [checksheets]
  );
  const blockedVehiclesCount = useMemo(
    () => new Set(checksheets.filter((c) => c.hasCriticalNg).map((c) => c.vehicleNopol)).size,
    [checksheets]
  );

  // Filtered rows for Pre-Trip or Post-Trip
  const filteredChecksheets = useMemo(() => {
    if (activeTab !== 'Pre-Trip' && activeTab !== 'Post-Trip') return [];

    const list = checksheets.filter((c) => {
      if (c.type !== activeTab) return false;
      if (dateFilter !== 'semua' && c.date !== dateFilter) return false;
      if (groupFilter !== 'semua' && c.vehicleGroup !== groupFilter) return false;
      if (statusFilter !== 'semua' && c.status !== statusFilter) return false;
      if (onlyNgFilter && c.ngCount === 0) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().replace(/\s+/g, '');
        const qRaw = searchQuery.toLowerCase();
        const nopolClean = c.vehicleNopol.toLowerCase().replace(/\s+/g, '');
        const matchNopol = nopolClean.includes(q) || c.vehicleNopol.toLowerCase().includes(qRaw);
        const matchName = c.vehicleName.toLowerCase().includes(qRaw);
        const matchDriver = c.driverName.toLowerCase().includes(qRaw);
        const matchTrip = c.tripCode.toLowerCase().includes(qRaw) || c.code.toLowerCase().includes(qRaw);
        if (!matchNopol && !matchName && !matchDriver && !matchTrip) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'date') {
        cmp = `${a.date} ${a.submitTime}`.localeCompare(`${b.date} ${b.submitTime}`);
      } else if (sortBy === 'km') {
        cmp = a.kmValue - b.kmValue;
      } else if (sortBy === 'ng') {
        cmp = a.ngCount - b.ngCount;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [checksheets, activeTab, dateFilter, groupFilter, statusFilter, onlyNgFilter, searchQuery, sortBy, sortAsc]);

  // NG findings per vehicle group for Tab Kepatuhan
  const ngByGroupData = useMemo(() => {
    const groups: {
      group: VehicleGroup;
      ngCount: number;
      criticalNgCount: number;
      attentionCount: number;
      sampleUnits: string;
    }[] = [
      {
        group: 'Mobil Operasional Umum',
        ngCount: 2,
        criticalNgCount: 0,
        attentionCount: 3,
        sampleUnits: 'Avanza L 1953 PG (Wiper NG), Innova Zenix L 1024 IG',
      },
      {
        group: 'Mobil Operasional Tamu',
        ngCount: 0,
        criticalNgCount: 0,
        attentionCount: 2,
        sampleUnits: 'Jaecoo J5 EV L 1902 UUI (Perhatian: Goresan bodi baru)',
      },
      {
        group: 'Truk',
        ngCount: 5,
        criticalNgCount: 2,
        attentionCount: 3,
        sampleUnits: 'Mitsubishi Colt DS FE71 L 8391 AK (Ban Belakang NG Kritis — Diblokir), Canter L 9412 IG',
      },
      {
        group: 'Sepeda Motor',
        ngCount: 2,
        criticalNgCount: 1,
        attentionCount: 2,
        sampleUnits: 'Supra X L 3049 IG (Lampu Rem NG Kritis — Diblokir), Mio M3 B 4124 TFK',
      },
    ];

    // Dynamically enrich with live state
    return groups.map((g) => {
      const liveGroupChecks = checksheets.filter((c) => c.vehicleGroup === g.group);
      const liveNg = liveGroupChecks.reduce((s, c) => s + c.ngCount, 0);
      return {
        ...g,
        ngCount: Math.max(g.ngCount, liveNg),
      };
    });
  }, [checksheets]);

  // Late or Missed Drivers list for Tab Kepatuhan
  const lateOrMissedChecksheets = useMemo(() => {
    return checksheets.filter((c) => c.status === 'Terlambat' || c.status === 'Belum diisi');
  }, [checksheets]);

  // Open Modal for Add/Edit Template Item
  const handleOpenAddTemplate = () => {
    if (!canEditTemplate) return;
    setEditingTemplateItem(null);
    setTemplateForm({
      vehicleType: selectedTemplateVehicleType,
      group: 'Mesin dan cairan',
      name: '',
      standardCriteria: '',
      isCritical: false,
      criticalType: 'rem',
    });
    setIsTemplateModalOpen(true);
  };

  const handleOpenEditTemplate = (item: ChecksheetTemplateItem) => {
    if (!canEditTemplate) return;
    setEditingTemplateItem(item);
    setTemplateForm({
      vehicleType: item.vehicleType,
      group: item.group,
      name: item.name,
      standardCriteria: item.standardCriteria,
      isCritical: item.isCritical,
      criticalType: item.criticalType || 'rem',
    });
    setIsTemplateModalOpen(true);
  };

  const handleSaveTemplateForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateForm.name.trim()) return;
    if (editingTemplateItem) {
      onUpdateTemplateItem({
        ...editingTemplateItem,
        vehicleType: templateForm.vehicleType,
        group: templateForm.group,
        name: templateForm.name.trim(),
        standardCriteria: templateForm.standardCriteria.trim(),
        isCritical: templateForm.isCritical,
        criticalType: templateForm.isCritical ? templateForm.criticalType : undefined,
      });
    } else {
      onAddTemplateItem({
        vehicleType: templateForm.vehicleType,
        group: templateForm.group,
        name: templateForm.name.trim(),
        standardCriteria: templateForm.standardCriteria.trim(),
        isCritical: templateForm.isCritical,
        criticalType: templateForm.isCritical ? templateForm.criticalType : undefined,
      });
    }
    setIsTemplateModalOpen(false);
  };

  const toggleSort = (col: 'date' | 'km' | 'ng') => {
    if (sortBy === col) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(col);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* ================= PAGE HEADER ================= */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <ClipboardCheck className="w-4 h-4 text-[#EE020E]" />
            <span>I-MOVE · Inspeksi Kelaikan Jalan &amp; P2H Digital</span>
          </div>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#0F1B33] mt-0.5">
            Checksheet Kendaraan
          </h1>
          <p className="text-xs text-[#5B6B85] mt-0.5">
            Pemeriksaan keselamatan armada Pre-Trip &amp; Post-Trip, pemblokiran otomatis unit NG kritis (Rem, Ban, Lampu Rem), dan analitik kepatuhan driver.
          </p>
        </div>

        {/* Summary KPI Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
            <span className="text-[10px] font-bold text-[#5B6B85] uppercase block">Checksheet Hari Ini</span>
            <span className="text-base font-extrabold text-[#013684]">
              {checksheets.filter((c) => c.status !== 'Belum diisi').length} / {checksheets.length} Selesai
            </span>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200">
            <span className="text-[10px] font-bold text-red-700 uppercase block">Item NG Belum Ditangani</span>
            <span className="text-base font-extrabold text-[#EE020E]">{totalUnhandledNg} Item NG</span>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-[10px] font-bold text-amber-800 uppercase block">Terlambat / Belum Isi</span>
            <span className="text-base font-extrabold text-amber-700">{lateOrMissedChecksheets.length} Trip</span>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-red-950 text-white">
            <span className="text-[10px] font-bold text-red-200 uppercase block">Kendaraan Diblokir</span>
            <span className="text-base font-extrabold text-red-400">{blockedVehiclesCount} Unit</span>
          </div>
        </div>
      </div>

      {/* ================= MENU PENGISIAN CHECKSHEET YANG BELUM DIISI (KHUSUS DRIVER & OPERASIONAL) ================= */}
      {unfilledChecksheetsList.length > 0 && (
        <div className="bg-amber-50/90 border-2 border-amber-300 rounded-2xl p-4.5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-[#0F1B33]">
                    Pengisian Checksheet yang Belum Diisi ({unfilledChecksheetsList.length} Tugas Menunggu)
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#EE020E] text-white text-[10px] font-extrabold">
                    Wajib Diisi
                  </span>
                </div>
                <p className="text-xs text-[#5B6B85]">
                  {isDriver
                    ? 'Silakan lengkapi pemeriksaan Pre-Trip sebelum berangkat atau Post-Trip setelah kembali ke pangkalan.'
                    : 'Daftar checksheet driver yang belum diisi hari ini. Klik "Isi Checksheet" untuk mengisi langsung.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {unfilledChecksheetsList.map((pendingChk) => (
              <div
                key={pendingChk.id}
                className="bg-white rounded-xl p-3.5 border border-amber-300 shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        pendingChk.type === 'Pre-Trip'
                          ? 'bg-[#E6EEFB] text-[#013684]'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {pendingChk.type}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-[#013684]">
                      {pendingChk.tripCode}
                    </span>
                  </div>
                  <div>
                    <span className="font-extrabold text-xs text-[#0F1B33] block">
                      {pendingChk.vehicleNopol} · {pendingChk.vehicleName}
                    </span>
                    <span className="text-[11px] text-[#5B6B85] block">
                      Driver: <b>{pendingChk.driverName}</b> · Odo Awal: {pendingChk.startKm.toLocaleString('id-ID')} km
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E3E8F0]">
                  <span className="text-[10px] font-bold text-[#EE020E] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Status: Belum diisi
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenFillModal(pendingChk)}
                    className="px-3 py-1.5 rounded-lg bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Isi Checksheet Sekarang</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 4 MAIN TABS ================= */}
      <div className="bg-white p-1.5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'Pre-Trip', label: 'Pre-Trip', count: preTripCount, show: true },
            { id: 'Post-Trip', label: 'Post-Trip', count: postTripCount, show: true },
            { id: 'Kepatuhan', label: 'Kepatuhan', badge: '96,8%', show: !isDriver },
            { id: 'Template', label: 'Template', show: !isDriver },
          ]
            .filter((t) => t.show)
            .map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as ActiveMainTab)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#013684] text-white shadow-sm'
                      : 'text-[#5B6B85] hover:bg-[#F4F6FA] hover:text-[#0F1B33]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#E6EEFB] text-[#013684]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                  {tab.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? 'bg-emerald-500 text-white' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </div>

        {/* Critical Item Rule Banner */}
        <div className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-[11px] text-red-800">
          <ShieldAlert className="w-4 h-4 text-[#EE020E] shrink-0" />
          <span>
            <strong>Aturan Item Kritis:</strong> Rem, Ban, atau Lampu Rem berstatus <strong>NG</strong> otomatis memblokir kendaraan &amp; menonaktifkan tombol Mulai Trip driver.
          </span>
        </div>
      </div>

      {/* =====================================================================
          TAB 1 & TAB 2: PRE-TRIP DAN POST-TRIP TABLE
         ===================================================================== */}
      {(activeTab === 'Pre-Trip' || activeTab === 'Post-Trip') && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              {/* Search */}
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode trip, plat (L1394IJ, L8391AK, L1902UUI), driver..."
                  className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F4F6FA] text-[#0F1B33] focus:outline-none focus:border-[#013684]"
                />
              </div>

              {/* Filter Tanggal */}
              <div className="md:col-span-2">
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium"
                >
                  <option value="semua">Semua Tanggal (7 Hari)</option>
                  <option value="2026-10-21">21 Okt 2026 (Hari Ini)</option>
                  <option value="2026-10-20">20 Okt 2026</option>
                  <option value="2026-10-19">19 Okt 2026</option>
                  <option value="2026-10-18">18 Okt 2026</option>
                  <option value="2026-10-17">17 Okt 2026</option>
                  <option value="2026-10-16">16 Okt 2026</option>
                  <option value="2026-10-15">15 Okt 2026</option>
                </select>
              </div>

              {/* Filter Kelompok Kendaraan */}
              <div className="md:col-span-2">
                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium"
                >
                  <option value="semua">Semua Kelompok</option>
                  <option value="Mobil Operasional Umum">Mobil Operasional Umum</option>
                  <option value="Mobil Operasional Tamu">Mobil Operasional Tamu</option>
                  <option value="Truk">Truk</option>
                  <option value="Sepeda Motor">Sepeda Motor</option>
                </select>
              </div>

              {/* Filter Status */}
              <div className="md:col-span-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white text-[#0F1B33] font-medium"
                >
                  <option value="semua">Semua Status</option>
                  <option value="Lengkap">Status: Lengkap</option>
                  <option value="Terlambat">Status: Terlambat</option>
                  <option value="Belum diisi">Status: Belum diisi</option>
                </select>
              </div>

              {/* Toggle Hanya Temuan NG */}
              <div className="md:col-span-2 flex items-center justify-end">
                <label
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all select-none ${
                    onlyNgFilter
                      ? 'bg-[#EE020E] text-white border-[#EE020E] shadow-xs'
                      : 'bg-[#F8FAFC] text-[#0F1B33] border-[#E3E8F0] hover:border-red-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={onlyNgFilter}
                    onChange={(e) => setOnlyNgFilter(e.target.checked)}
                    className="sr-only"
                  />
                  <AlertTriangle className={`w-3.5 h-3.5 ${onlyNgFilter ? 'text-white' : 'text-[#EE020E]'}`} />
                  <span>Hanya Temuan NG</span>
                </label>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F1B33]">
                  Daftar Hasil Pemeriksaan {activeTab} ({filteredChecksheets.length} Catatan)
                </h2>
                <p className="text-[11px] text-[#5B6B85]">
                  Klik baris mana pun untuk membuka Drawer rincian pemeriksaan, foto temuan, foto odometer, dan aksi tindak lanjut.
                </p>
              </div>
              {(dateFilter !== 'semua' || groupFilter !== 'semua' || statusFilter !== 'semua' || onlyNgFilter || searchQuery) && (
                <button
                  onClick={() => {
                    setDateFilter('semua');
                    setGroupFilter('semua');
                    setStatusFilter('semua');
                    setOnlyNgFilter(false);
                    setSearchQuery('');
                  }}
                  className="text-xs font-bold text-[#013684] hover:underline cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3.5 px-4 font-semibold">Kode Trip</th>
                    <th className="py-3.5 px-4 font-semibold">Kendaraan (Nama &amp; Plat)</th>
                    <th className="py-3.5 px-4 font-semibold">Driver</th>
                    <th
                      onClick={() => toggleSort('date')}
                      className="py-3.5 px-4 font-semibold cursor-pointer hover:text-[#013684]"
                    >
                      <span className="inline-flex items-center gap-1">
                        Waktu Isi <ArrowUpDown className="w-3 h-3" />
                      </span>
                    </th>
                    <th
                      onClick={() => toggleSort('km')}
                      className="py-3.5 px-4 font-semibold cursor-pointer hover:text-[#013684]"
                    >
                      <span className="inline-flex items-center gap-1">
                        {activeTab === 'Pre-Trip' ? 'KM Awal' : 'KM Awal / Akhir & Jarak'} <ArrowUpDown className="w-3 h-3" />
                      </span>
                    </th>
                    <th className="py-3.5 px-4 font-semibold">Level BBM / Baterai</th>
                    <th
                      onClick={() => toggleSort('ng')}
                      className="py-3.5 px-4 font-semibold text-center cursor-pointer hover:text-[#013684]"
                    >
                      <span className="inline-flex items-center gap-1">
                        OK / Perhatian / NG <ArrowUpDown className="w-3 h-3" />
                      </span>
                    </th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {filteredChecksheets.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-[#5B6B85]">
                        Tidak ada data checksheet {activeTab} yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredChecksheets.map((chk) => {
                      const isEV = Boolean(
                        chk.isEV ||
                          chk.vehicleName.toLowerCase().includes('ev') ||
                          chk.vehicleName.toLowerCase().includes('jaecoo')
                      );

                      // Post-trip distance deviation check (> 20%)
                      const actualDist =
                        chk.type === 'Post-Trip' && chk.endKm !== undefined
                          ? chk.endKm - chk.startKm
                          : undefined;
                      const estDist = chk.estimatedKm || 0;
                      const distDeviationPct =
                        actualDist !== undefined && estDist > 0
                          ? Math.round(((actualDist - estDist) / estDist) * 100)
                          : 0;
                      const isDeviationHigh = Math.abs(distDeviationPct) > 20;

                      return (
                        <tr
                          key={chk.id}
                          onClick={() => onOpenChecksheet(chk)}
                          className={`hover:bg-[#F0F5FF] cursor-pointer transition-colors group ${
                            chk.hasCriticalNg ? 'bg-red-50/40' : ''
                          }`}
                        >
                          {/* Kode Trip */}
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-extrabold text-[#013684] block">
                              {chk.tripCode}
                            </span>
                            <span className="font-mono text-[10px] text-[#5B6B85]">{chk.code}</span>
                          </td>

                          {/* Kendaraan (Nama dan Plat) */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-extrabold text-[#0F1B33] group-hover:text-[#013684]">
                                {chk.vehicleName}
                              </span>
                              <span className="font-mono text-[11px] font-bold bg-[#E6EEFB] text-[#013684] px-2 py-0.5 rounded-md">
                                {chk.vehicleNopol}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              <span className="text-[10px] text-[#5B6B85]">{chk.vehicleGroup}</span>
                              {chk.hasCriticalNg && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EE020E] text-white text-[10px] font-extrabold shadow-2xs">
                                  <ShieldAlert className="w-3 h-3" />
                                  Kendaraan diblokir
                                </span>
                              )}
                              {chk.postTripDetail?.hasLeftBehindItems && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                                  Barang Tertinggal
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Driver */}
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-[#0F1B33] block">{chk.driverName}</span>
                            {chk.hasCriticalNg && (
                              <span className="text-[10px] font-bold text-[#EE020E] block mt-0.5">
                                Mulai Trip Nonaktif
                              </span>
                            )}
                          </td>

                          {/* Waktu Isi */}
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-[#0F1B33] block">{chk.date}</span>
                            <span
                              className={`text-[11px] font-medium ${
                                chk.status === 'Belum diisi'
                                  ? 'text-[#EE020E] font-bold'
                                  : chk.status === 'Terlambat'
                                  ? 'text-amber-700 font-bold'
                                  : 'text-[#5B6B85]'
                              }`}
                            >
                              {chk.submitTime}
                            </span>
                          </td>

                          {/* KM Awal / Akhir */}
                          <td className="py-3.5 px-4">
                            {chk.type === 'Pre-Trip' ? (
                              <div>
                                <span className="font-mono font-bold text-[#0F1B33]">
                                  {chk.startKm.toLocaleString('id-ID')} km
                                </span>
                                <span className="text-[10px] text-[#5B6B85] block">KM Awal</span>
                              </div>
                            ) : (
                              <div>
                                <span className="font-mono font-bold text-[#0F1B33] block">
                                  {chk.startKm.toLocaleString('id-ID')} ➔ {chk.endKm?.toLocaleString('id-ID')} km
                                </span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[10px] text-[#5B6B85]">
                                    Aktual: <strong>{actualDist} km</strong> (Est: {estDist} km)
                                  </span>
                                  {isDeviationHigh && (
                                    <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-300 text-[9px] font-extrabold">
                                      +{distDeviationPct}% (&gt;20%)
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* Level BBM / Baterai (Jaecoo J5 EV -> baterai %) */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              {isEV ? (
                                <BatteryCharging className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Fuel className="w-4 h-4 text-[#013684] shrink-0" />
                              )}
                              <div>
                                <span
                                  className={`font-extrabold block ${
                                    isEV ? 'text-emerald-700' : 'text-[#0F1B33]'
                                  }`}
                                >
                                  {isEV ? `Baterai ${chk.fuelPercent}%` : `${chk.fuelPercent}% BBM`}
                                </span>
                                <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                                  <div
                                    className={`h-full rounded-full ${
                                      isEV
                                        ? 'bg-emerald-500'
                                        : chk.fuelPercent < 35
                                        ? 'bg-red-500'
                                        : 'bg-[#013684]'
                                    }`}
                                    style={{ width: `${chk.fuelPercent}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Jumlah Item OK / Perlu perhatian / NG */}
                          <td className="py-3.5 px-4 text-center">
                            {chk.status === 'Belum diisi' ? (
                              <span className="text-[11px] text-[#5B6B85] italic">Belum diperiksa</span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <span
                                  title="Jumlah Item OK"
                                  className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold text-[11px]"
                                >
                                  {chk.okCount} OK
                                </span>
                                <span
                                  title="Jumlah Item Perlu Perhatian"
                                  className={`px-2 py-0.5 rounded-md font-extrabold text-[11px] border ${
                                    chk.attentionCount > 0
                                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                                      : 'bg-slate-50 text-slate-400 border-slate-200'
                                  }`}
                                >
                                  {chk.attentionCount} Perhatian
                                </span>
                                <span
                                  title="Jumlah Item NG (Not Good)"
                                  className={`px-2 py-0.5 rounded-md font-extrabold text-[11px] border ${
                                    chk.ngCount > 0
                                      ? 'bg-[#EE020E] text-white border-[#EE020E] shadow-2xs'
                                      : 'bg-slate-50 text-slate-400 border-slate-200'
                                  }`}
                                >
                                  {chk.ngCount} NG
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Status Lengkap, Terlambat, atau Belum diisi */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {chk.status === 'Lengkap' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Lengkap
                              </span>
                            )}
                            {chk.status === 'Terlambat' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-bold">
                                <Clock className="w-3.5 h-3.5" />
                                Terlambat
                              </span>
                            )}
                            {chk.status === 'Belum diisi' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-[#EE020E] border border-red-200 text-[11px] font-extrabold">
                                <XCircle className="w-3.5 h-3.5" />
                                Belum diisi
                              </span>
                            )}
                          </td>

                          {/* Detail Action */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {onFillChecksheet && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenFillModal(chk);
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer shadow-2xs ${
                                    chk.status === 'Belum diisi'
                                      ? 'bg-[#EE020E] text-white hover:bg-[#D0020C]'
                                      : 'bg-sky-50 text-[#013684] border border-sky-200 hover:bg-[#013684] hover:text-white'
                                  }`}
                                  title="Isi Checksheet & Upload Foto Dokumentasi"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>
                                    {chk.status === 'Belum diisi'
                                      ? 'Isi & Upload Foto'
                                      : `Upload Foto${
                                          (chk.photoAttachments?.length || 0) > 0
                                            ? ` (${chk.photoAttachments?.length})`
                                            : ''
                                        }`}
                                  </span>
                                </button>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenChecksheet(chk);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#E6EEFB] text-[#013684] hover:bg-[#013684] hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <span>Buka Drawer</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: KEPATUHAN
         ===================================================================== */}
      {activeTab === 'Kepatuhan' && (
        <div className="space-y-5">
          {/* Top Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 1. Grafik Garis Persentase Checksheet Selesai Tepat Waktu 14 Hari Terakhir */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#013684]" />
                    <span>Persentase Checksheet Selesai Tepat Waktu (14 Hari Terakhir)</span>
                  </h3>
                  <p className="text-xs text-[#5B6B85]">
                    Tren kepatuhan pengisian Pre-Trip &amp; Post-Trip tepat waktu (08 Okt – 21 Okt 2026). Arahkan kursor ke titik untuk detail.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                  Rata-rata 14 Hari: 93,4%
                </span>
              </div>

              {/* Interactive SVG Line Chart with Tooltip */}
              <div className="relative pt-4">
                {hoveredLineIdx !== null && COMPLIANCE_14_DAYS[hoveredLineIdx] && (
                  <div className="absolute top-0 right-2 z-20 bg-[#0F1B33] text-white text-[11px] rounded-xl px-3.5 py-2 shadow-xl border border-white/15 pointer-events-none">
                    <p className="font-bold text-sky-300">
                      Tanggal: {COMPLIANCE_14_DAYS[hoveredLineIdx].date} 2026
                    </p>
                    <p>
                      Tepat Waktu: <strong>{COMPLIANCE_14_DAYS[hoveredLineIdx].pct}%</strong> ({COMPLIANCE_14_DAYS[hoveredLineIdx].onTime}/{COMPLIANCE_14_DAYS[hoveredLineIdx].total} trip)
                    </p>
                    <p className="text-amber-300">
                      Terlambat: {COMPLIANCE_14_DAYS[hoveredLineIdx].late} • Belum Diisi: {COMPLIANCE_14_DAYS[hoveredLineIdx].missed}
                    </p>
                  </div>
                )}

                <svg viewBox="0 0 640 210" className="w-full h-56 overflow-visible">
                  {/* Horizontal Grid Lines (80% to 100%) */}
                  {[100, 95, 90, 85, 80].map((val, idx) => {
                    const y = 25 + idx * 35;
                    return (
                      <g key={val}>
                        <line x1="36" y1={y} x2="620" y2={y} stroke="#E3E8F0" strokeDasharray="3 3" />
                        <text x="4" y={y + 4} fontSize="10" fontWeight="bold" fill="#5B6B85">
                          {val}%
                        </text>
                      </g>
                    );
                  })}

                  {/* Area under curve */}
                  <polygon
                    fill="rgba(1, 54, 132, 0.08)"
                    points={`48,165 ${COMPLIANCE_14_DAYS.map(
                      (d, i) => `${48 + i * 43},${25 + (100 - d.pct) * 7}`
                    ).join(' ')} ${48 + 13 * 43},165`}
                  />

                  {/* Line Polyline */}
                  <polyline
                    fill="none"
                    stroke="#013684"
                    strokeWidth="3"
                    points={COMPLIANCE_14_DAYS.map(
                      (d, i) => `${48 + i * 43},${25 + (100 - d.pct) * 7}`
                    ).join(' ')}
                  />

                  {/* Interactive Points */}
                  {COMPLIANCE_14_DAYS.map((d, i) => {
                    const cx = 48 + i * 43;
                    const cy = 25 + (100 - d.pct) * 7;
                    const isHovered = hoveredLineIdx === i;
                    return (
                      <g
                        key={d.date}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredLineIdx(i)}
                        onMouseLeave={() => setHoveredLineIdx(null)}
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isHovered ? 7 : 4.5}
                          fill={d.pct < 90 ? '#EE020E' : '#013684'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x={cx}
                          y={cy - 10}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="bold"
                          fill={d.pct < 90 ? '#EE020E' : '#013684'}
                        >
                          {d.pct}%
                        </text>
                        <text
                          x={cx}
                          y="188"
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight={isHovered ? 'bold' : 'normal'}
                          fill="#5B6B85"
                        >
                          {d.date}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* 2. Grafik Batang Temuan NG per Kelompok Kendaraan */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#EE020E]" />
                  <span>Temuan NG per Kelompok Kendaraan</span>
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Distribusi temuan NG &amp; Perlu Perhatian pada 4 kelompok armada operasional
                </p>
              </div>

              <div className="space-y-4 py-2">
                {ngByGroupData.map((item) => {
                  const maxVal = 8;
                  const ngWidthPct = Math.min(100, Math.round((item.ngCount / maxVal) * 100));
                  const attWidthPct = Math.min(100, Math.round((item.attentionCount / maxVal) * 100));
                  const isHovered = hoveredBarGroup === item.group;

                  return (
                    <div
                      key={item.group}
                      onMouseEnter={() => setHoveredBarGroup(item.group)}
                      onMouseLeave={() => setHoveredBarGroup(null)}
                      className="p-3 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] hover:border-[#013684] transition-all relative cursor-pointer"
                    >
                      {isHovered && (
                        <div className="absolute -top-12 right-2 z-20 bg-[#0F1B33] text-white text-[10px] rounded-lg px-3 py-1.5 shadow-lg pointer-events-none">
                          <p className="font-bold text-amber-300">{item.group}</p>
                          <p>{item.sampleUnits}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-[#0F1B33]">{item.group}</span>
                        <div className="flex items-center gap-1.5">
                          {item.criticalNgCount > 0 && (
                            <span className="px-2 py-0.5 rounded bg-[#EE020E] text-white text-[10px] font-extrabold">
                              {item.criticalNgCount} NG Kritis (Blokir)
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold">
                            {item.ngCount} Total NG
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            {item.attentionCount} Perhatian
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden flex gap-0.5">
                        <div
                          className="h-full bg-[#EE020E] transition-all"
                          style={{ width: `${ngWidthPct}%` }}
                        />
                        <div
                          className="h-full bg-amber-400 transition-all"
                          style={{ width: `${attWidthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#5B6B85] pt-2 border-t border-[#E3E8F0]">
                <span className="flex items-center gap-1.5 font-bold text-[#EE020E]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#EE020E]" /> Temuan NG (Not Good)
                </span>
                <span className="flex items-center gap-1.5 font-bold text-amber-600">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" /> Perlu Perhatian
                </span>
              </div>
            </div>
          </div>

          {/* 3. Daftar Driver yang Terlambat atau Tidak Mengisi */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#EE020E]" />
                  <span>Daftar Driver yang Terlambat atau Tidak Mengisi Checksheet</span>
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Monitoring kedisiplinan driver terhadap batas waktu pengisian checksheet Pre-Trip (sebelum 07:30 WIB) &amp; Post-Trip
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-red-50 text-[#EE020E] border border-red-200 text-xs font-extrabold">
                {lateOrMissedChecksheets.length} Catatan Perlu Tindak Lanjut
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3 px-4 font-semibold">Driver</th>
                    <th className="py-3 px-4 font-semibold">Kendaraan &amp; Plat</th>
                    <th className="py-3 px-4 font-semibold">Kode Trip &amp; Jenis</th>
                    <th className="py-3 px-4 font-semibold">Tanggal &amp; Waktu Isi</th>
                    <th className="py-3 px-4 font-semibold">Kepatuhan Pagi Driver</th>
                    <th className="py-3 px-4 font-semibold">Status Keterlambatan</th>
                    <th className="py-3 px-4 font-semibold text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {lateOrMissedChecksheets.map((chk) => {
                    const drv = drivers.find((d) => d.id === chk.driverId || d.name === chk.driverName);
                    const compliancePct = drv?.checksheetCompliancePercent ?? 92;

                    return (
                      <tr key={chk.id} className="hover:bg-[#F4F6FA]">
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#0F1B33] block">{chk.driverName}</span>
                          <span className="text-[10px] font-mono text-[#5B6B85]">
                            {drv?.nik || 'DRV-1002'} • {drv?.phone || '0812-3456-7890'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#0F1B33] block">{chk.vehicleName}</span>
                          <span className="font-mono text-[11px] font-bold text-[#013684]">
                            {chk.vehicleNopol}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#013684] block">{chk.tripCode}</span>
                          <span className="text-[10px] text-[#5B6B85]">{chk.type}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-[#0F1B33] block">{chk.date}</span>
                          <span className="text-[11px] text-[#EE020E] font-bold">{chk.submitTime}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  compliancePct >= 95 ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${compliancePct}%` }}
                              />
                            </div>
                            <span className="font-extrabold text-[#0F1B33]">{compliancePct}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {chk.status === 'Belum diisi' ? (
                            <span className="px-2.5 py-1 rounded-full bg-red-100 text-[#EE020E] font-extrabold text-[11px]">
                              Belum Diisi &amp; Terlambat
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                              Terlambat Isi (&gt; 07:30 WIB)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            onClick={() =>
                              onSendReminderToast &&
                              onSendReminderToast(chk.driverName, chk.vehicleNopol)
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Bell className="w-3 h-3" />
                            <span>Tegur / Ingatkan</span>
                          </button>
                          <button
                            onClick={() => onOpenChecksheet(chk)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#013684] text-white hover:bg-[#0A2457] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Lihat</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: TEMPLATE (Hanya IRGA Mgmt yang bisa mengedit; Staf GA hanya melihat)
         ===================================================================== */}
      {activeTab === 'Template' && (
        <div className="space-y-4">
          {/* Header & Add Template Button (Only shown if canEditTemplate) */}
          <div className="p-4 rounded-2xl border bg-[#E6EEFB] border-[#013684]/30 text-[#013684] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <ClipboardCheck className="w-5 h-5 text-[#013684] shrink-0" />
              <div>
                <p className="font-extrabold">
                  Standar Parameter Template Checksheet Armada
                </p>
                <p className="text-[11px] opacity-85">
                  Daftar parameter pemeriksaan keselamatan per jenis kendaraan beserta penanda item kritis pemblokir otomatis.
                </p>
              </div>
            </div>

            {canEditTemplate && (
              <button
                onClick={handleOpenAddTemplate}
                className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all bg-[#013684] hover:bg-[#0A2457] text-white shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Item Checksheet</span>
              </button>
            )}
          </div>

          {/* 4 Sub-tabs for Vehicle Type: Mobil Penumpang, Pickup, Truk, Sepeda Motor */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              ['Mobil Penumpang', 'Pickup', 'Truk', 'Sepeda Motor'] as ChecksheetTemplateVehicleType[]
            ).map((vType) => {
              const count = templates.filter((t) => t.vehicleType === vType).length;
              const critCount = templates.filter(
                (t) => t.vehicleType === vType && t.isCritical
              ).length;
              const active = selectedTemplateVehicleType === vType;

              return (
                <button
                  key={vType}
                  onClick={() => setSelectedTemplateVehicleType(vType)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#013684] text-white border-[#013684] shadow-sm'
                      : 'bg-white text-[#0F1B33] border-[#E3E8F0] hover:border-[#013684]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">{vType}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#E6EEFB] text-[#013684]'
                      }`}
                    >
                      {count} Item
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-1 ${
                      active ? 'text-sky-100' : 'text-[#5B6B85]'
                    }`}
                  >
                    {critCount} Item Kritis (Blokir Otomatis)
                  </p>
                </button>
              );
            })}
          </div>

          {/* Template Items Table */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Daftar Item Checksheet — {selectedTemplateVehicleType}
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Item dengan penanda Kritis (Rem, Ban, Lampu Rem) otomatis memblokir unit jika berstatus NG
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E3E8F0] text-[#5B6B85]">
                    <th className="py-3 px-4 font-semibold">Kelompok Pemeriksaan</th>
                    <th className="py-3 px-4 font-semibold">Nama Item Checksheet</th>
                    <th className="py-3 px-4 font-semibold">Standar Kriteria Kelaikan</th>
                    <th className="py-3 px-4 font-semibold">Penanda Item Kritis</th>
                    {canEditTemplate && (
                      <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {templates
                    .filter((t) => t.vehicleType === selectedTemplateVehicleType)
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-[#F4F6FA]">
                        <td className="py-3.5 px-4 font-bold text-[#013684]">{item.group}</td>
                        <td className="py-3.5 px-4 font-extrabold text-[#0F1B33]">{item.name}</td>
                        <td className="py-3.5 px-4 text-[#5B6B85]">{item.standardCriteria}</td>
                        <td className="py-3.5 px-4">
                          {item.isCritical ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-[#EE020E] border border-red-200 text-[10px] font-extrabold">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Item Kritis ({item.criticalType?.replace('_', ' ').toUpperCase() || 'REM/BAN'}) — Blokir Unit
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-[#5B6B85] text-[10px] font-semibold">
                              Standar Non-Blokir
                            </span>
                          )}
                        </td>
                        {canEditTemplate && (
                          <td className="py-3.5 px-4 text-right space-x-1.5">
                            <button
                              onClick={() => handleOpenEditTemplate(item)}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 bg-[#E6EEFB] text-[#013684] hover:bg-[#013684] hover:text-white cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Ubah</span>
                            </button>
                            <button
                              onClick={() => onDeleteTemplateItem(item.id)}
                              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 bg-red-50 text-[#EE020E] hover:bg-[#EE020E] hover:text-white cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TAMBAH / UBAH TEMPLATE ITEM ================= */}
      {isTemplateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsTemplateModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingTemplateItem ? 'Ubah Item Template Checksheet' : 'Tambah Item Template Checksheet Baru'}
              </h3>
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplateForm} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Jenis Kendaraan</label>
                  <select
                    value={templateForm.vehicleType}
                    onChange={(e) =>
                      setTemplateForm({
                        ...templateForm,
                        vehicleType: e.target.value as ChecksheetTemplateVehicleType,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                  >
                    <option value="Mobil Penumpang">Mobil Penumpang</option>
                    <option value="Pickup">Pickup</option>
                    <option value="Truk">Truk</option>
                    <option value="Sepeda Motor">Sepeda Motor</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Kelompok Pemeriksaan</label>
                  <select
                    value={templateForm.group}
                    onChange={(e) =>
                      setTemplateForm({
                        ...templateForm,
                        group: e.target.value as ChecksheetCategoryGroup,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] bg-white font-semibold"
                  >
                    <option value="Mesin dan cairan">Mesin dan cairan</option>
                    <option value="Ban dan roda">Ban dan roda</option>
                    <option value="Kelistrikan">Kelistrikan</option>
                    <option value="Keselamatan">Keselamatan</option>
                    <option value="Kebersihan dan bodi">Kebersihan dan bodi</option>
                    <option value="Dokumen">Dokumen</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Nama Item Pemeriksaan *</label>
                <input
                  type="text"
                  required
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  placeholder="Contoh: Pemeriksaan Ketebalan Kanvas Rem & Selang Hidrolik"
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">Standar Kriteria Kelaikan *</label>
                <textarea
                  rows={2}
                  required
                  value={templateForm.standardCriteria}
                  onChange={(e) =>
                    setTemplateForm({ ...templateForm, standardCriteria: e.target.value })
                  }
                  placeholder="Contoh: Bebas rembesan minyak rem, ketebalan kanvas > 4 mm"
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 space-y-2">
                <label className="flex items-center gap-2 font-bold text-red-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={templateForm.isCritical}
                    onChange={(e) =>
                      setTemplateForm({ ...templateForm, isCritical: e.target.checked })
                    }
                    className="rounded text-[#EE020E]"
                  />
                  <span>Tandai sebagai Item Kritis (Blokir Kendaraan Otomatis jika NG)</span>
                </label>

                {templateForm.isCritical && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-bold text-red-800 mb-1">
                      Kategori Komponen Kritis:
                    </label>
                    <select
                      value={templateForm.criticalType}
                      onChange={(e) =>
                        setTemplateForm({
                          ...templateForm,
                          criticalType: e.target.value as 'rem' | 'ban' | 'lampu_rem',
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-red-300 bg-white text-red-900 font-bold"
                    >
                      <option value="rem">Sistem Rem (Minyak Rem / Rem Utama / Rem Tangan)</option>
                      <option value="ban">Sistem Ban &amp; Roda (Tekanan / Kembangan / Baut Roda)</option>
                      <option value="lampu_rem">Lampu Rem Belakang</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Template</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL PENGISIAN CHECKSHEET & UPLOAD FOTO KENDARAAN (PRE-TRIP / POST-TRIP)
         ===================================================================== */}
      {fillingChecksheet && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-[#E3E8F0] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-4 bg-[#0A2457] text-white flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#A6C4F4] block">
                  Formulir Inspeksi Kelaikan Jalan &amp; Upload Foto Dokumentasi ({fillingChecksheet.type})
                </span>
                <h3 className="text-sm font-extrabold">
                  {fillingChecksheet.vehicleNopol} · {fillingChecksheet.vehicleName} ({fillingChecksheet.tripCode})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFillingChecksheet(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitFilledChecksheet} className="p-5 overflow-y-auto space-y-5 text-xs flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] p-3.5 rounded-xl border border-[#E3E8F0]">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    {fillingChecksheet.type === 'Pre-Trip' ? 'Odometer Awal (KM) *' : 'Odometer Akhir (KM) *'}
                  </label>
                  <input
                    type="number"
                    required
                    value={fillKm}
                    onChange={(e) => setFillKm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#E3E8F0] bg-white font-mono font-bold text-[#013684]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    Level BBM / Baterai (%) *
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    required
                    value={fillFuel}
                    onChange={(e) => setFillFuel(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Driver Pemeriksa</label>
                  <input
                    type="text"
                    disabled
                    value={fillingChecksheet.driverName}
                    className="w-full px-3 py-2 rounded-lg border border-[#E3E8F0] bg-slate-100 text-[#5B6B85] font-semibold"
                  />
                </div>
              </div>

              {/* ===============================================================
                  BAGIAN UPLOAD FOTO & GAMBAR DOKUMENTASI CHECKSHEET
                 =============================================================== */}
              <div className="p-4 rounded-2xl bg-[#F0F6FF]/80 border-2 border-[#BFDBFE] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-[#013684] text-white flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-[#0F1B33]">
                        Upload Foto &amp; Gambar Dokumentasi Checksheet
                      </h4>
                      <p className="text-[11px] text-[#5B6B85]">
                        Unggah foto bukti odometer, kondisi fisik/bodi kendaraan, kelengkapan kabin, atau bukti temuan item NG.
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-[#BFDBFE] text-[#013684] font-extrabold text-[11px] shrink-0">
                    {(fillOdometerPhotoUrl ? 1 : 0) + fillPhotoAttachments.length} Foto Terlampir
                  </span>
                </div>

                {/* Sub-bagian 1: Upload Foto Odometer & BBM */}
                <div className="p-3.5 rounded-xl bg-white border border-[#E3E8F0] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-[#0F1B33] block">
                        1. Foto Panel Odometer &amp; Indikator BBM/Baterai
                      </span>
                      <span className="text-[11px] text-[#5B6B85]">
                        Pastikan angka KM ({fillKm.toLocaleString('id-ID')} km) terlihat jelas pada foto.
                      </span>
                    </div>
                    <label className="px-3 py-1.5 rounded-lg bg-[#013684] hover:bg-[#0A2457] text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{fillOdometerPhotoUrl ? 'Ganti Foto Odometer' : 'Pilih Foto Odometer'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleOdometerPhotoUpload(e.target.files?.[0])}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {fillOdometerPhotoUrl ? (
                    <div className="relative rounded-xl overflow-hidden border border-[#E3E8F0] h-36 bg-slate-900">
                      <img
                        src={fillOdometerPhotoUrl}
                        alt="Preview Foto Odometer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-2 left-2 right-2 bg-black/70 backdrop-blur-xs text-white px-3 py-1.5 rounded-lg flex items-center justify-between text-[11px]">
                        <span className="font-mono font-bold">
                          Foto Odometer · {fillKm.toLocaleString('id-ID')} KM ({fillFuel}%)
                        </span>
                        <button
                          type="button"
                          onClick={() => setFillOdometerPhotoUrl('')}
                          className="text-red-300 hover:text-red-200 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#CBD5E1] hover:border-[#013684] rounded-xl bg-[#F8FAFC] cursor-pointer transition-colors text-center">
                      <Camera className="w-5 h-5 text-[#013684] mb-1" />
                      <span className="font-bold text-[#013684] text-[11px]">
                        Klik untuk unggah foto odometer kendaraan
                      </span>
                      <span className="text-[10px] text-[#5B6B85]">Format JPG, PNG, atau WEBP</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleOdometerPhotoUpload(e.target.files?.[0])}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>

                {/* Sub-bagian 2: Upload Multi-Foto Kondisi Kendaraan / Temuan */}
                <div className="p-3.5 rounded-xl bg-white border border-[#E3E8F0] space-y-3">
                  <div>
                    <span className="font-bold text-[#0F1B33] block">
                      2. Upload Foto Fisik Kendaraan, Bodi, Kabin &amp; Bukti Pemeriksaan
                    </span>
                    <span className="text-[11px] text-[#5B6B85]">
                      Dapat memilih beberapa gambar sekaligus (tampak depan, belakang, samping, ban, atau temuan kerusakan).
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                        Kategori Foto Dokumentasi
                      </label>
                      <select
                        value={uploadPhotoCategory}
                        onChange={(e) =>
                          setUploadPhotoCategory(e.target.value as ChecksheetPhotoAttachment['category'])
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#E3E8F0] bg-[#F8FAFC] text-[#0F1B33] font-semibold"
                      >
                        <option value="Fisik & Bodi Kendaraan">Fisik &amp; Bodi Kendaraan</option>
                        <option value="Temuan Item NG / Perhatian">Temuan Item NG / Perhatian</option>
                        <option value="Kabin & Kelengkapan">Kabin &amp; Kelengkapan</option>
                        <option value="Odometer & BBM">Odometer &amp; BBM</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#0F1B33] mb-1">
                        Keterangan / Judul Foto (Opsional)
                      </label>
                      <input
                        type="text"
                        value={uploadPhotoCaption}
                        onChange={(e) => setUploadPhotoCaption(e.target.value)}
                        placeholder="Contoh: Kondisi ban depan kanan / Bodi samping..."
                        className="w-full px-3 py-2 rounded-lg border border-[#E3E8F0] bg-[#F8FAFC] text-[#0F1B33]"
                      />
                    </div>
                  </div>

                  {/* Dropzone / File Input */}
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOverPhoto(true);
                    }}
                    onDragLeave={() => setIsDragOverPhoto(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOverPhoto(false);
                      handleUploadAttachmentsFiles(e.dataTransfer.files);
                    }}
                    className={`flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl cursor-pointer transition-all text-center ${
                      isDragOverPhoto
                        ? 'border-[#013684] bg-[#E6EEFB]/70'
                        : 'border-[#93C5FD] bg-[#F8FAFC] hover:bg-[#EFF6FF] hover:border-[#013684]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#E6EEFB] text-[#013684] flex items-center justify-center mb-1.5">
                      <Upload className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-[#013684] text-xs">
                      Klik untuk Upload Foto / Gambar atau Tarik File ke Sini
                    </span>
                    <span className="text-[10px] text-[#5B6B85] mt-0.5">
                      Mendukung multi-upload gambar (JPG, PNG, WEBP) dari perangkat atau kamera
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        handleUploadAttachmentsFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  {/* Galeri Preview Foto yang Sudah Diupload */}
                  {fillPhotoAttachments.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-[#0F1B33] flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-[#013684]" />
                          <span>Daftar Foto Dokumentasi Terunggah ({fillPhotoAttachments.length})</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {fillPhotoAttachments.map((att) => (
                          <div
                            key={att.id}
                            className="group relative rounded-xl overflow-hidden border border-[#E3E8F0] bg-white shadow-2xs flex flex-col"
                          >
                            <div className="h-24 bg-slate-900 relative overflow-hidden">
                              <img
                                src={att.url}
                                alt={att.caption}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                                {att.category}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setFillPhotoAttachments((prev) => prev.filter((p) => p.id !== att.id))
                                }
                                className="absolute top-1.5 right-1.5 p-1 rounded-md bg-red-600 text-white hover:bg-red-700 cursor-pointer shadow-xs"
                                title="Hapus Foto"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="p-2 text-[10px]">
                              <p className="font-bold text-[#0F1B33] truncate">{att.caption}</p>
                              <p className="text-[#5B6B85] text-[9px]">{att.uploadedAt} WIB</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {fillingChecksheet.type === 'Pre-Trip' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#0F1B33]">
                      Daftar Item Pemeriksaan Pre-Trip ({fillItems.length} Titik Cek)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFillItems((prev) => prev.map((it) => ({ ...it, status: 'OK' })))
                      }
                      className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Set Semua OK (Normal)
                    </button>
                  </div>

                  <div className="divide-y divide-[#E3E8F0] border border-[#E3E8F0] rounded-xl max-h-72 overflow-y-auto">
                    {fillItems.map((item, idx) => (
                      <div key={item.id} className="p-2.5 space-y-2 bg-white hover:bg-[#F8FAFC]">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-[#0F1B33]">{item.name}</span>
                              {item.isCritical && (
                                <span className="px-1.5 py-0.2 rounded bg-red-100 text-[#EE020E] text-[9px] font-extrabold">
                                  KRITIS
                                </span>
                              )}
                              {item.photoUrl && (
                                <span className="px-1.5 py-0.2 rounded bg-sky-100 text-[#013684] text-[9px] font-bold inline-flex items-center gap-0.5">
                                  <Camera className="w-2.5 h-2.5" /> Foto Terlampir
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#5B6B85]">{item.group}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 flex-wrap">
                            {(['OK', 'Perlu perhatian', 'NG'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  const copy = [...fillItems];
                                  copy[idx] = { ...copy[idx], status: st };
                                  setFillItems(copy);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                  item.status === st
                                    ? st === 'OK'
                                      ? 'bg-emerald-600 text-white'
                                      : st === 'Perlu perhatian'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-[#EE020E] text-white'
                                    : 'bg-[#F4F6FA] text-[#5B6B85] hover:bg-slate-200'
                                }`}
                              >
                                {st}
                              </button>
                            ))}

                            {/* Tombol Upload Foto per Item */}
                            <label
                              title="Upload foto bukti untuk item ini"
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer border transition-colors ${
                                item.photoUrl
                                  ? 'bg-sky-50 text-[#013684] border-sky-300'
                                  : 'bg-white text-[#5B6B85] border-[#E3E8F0] hover:border-[#013684] hover:text-[#013684]'
                              }`}
                            >
                              <Camera className="w-3 h-3" />
                              <span>{item.photoUrl ? 'Ganti Foto' : 'Foto'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleItemPhotoFileChange(idx, e.target.files?.[0])}
                                className="sr-only"
                              />
                            </label>
                          </div>
                        </div>

                        {/* Jika ada foto pada item atau status Perlu perhatian / NG, tampilkan input catatan & preview foto */}
                        {(item.status !== 'OK' || item.photoUrl) && (
                          <div className="pt-1.5 border-t border-dashed border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                              type="text"
                              value={item.note || ''}
                              onChange={(e) => {
                                const copy = [...fillItems];
                                copy[idx] = { ...copy[idx], note: e.target.value };
                                setFillItems(copy);
                              }}
                              placeholder={`Catatan kondisi / temuan untuk ${item.name}...`}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-[#F8FAFC] text-[11px]"
                            />
                            {item.photoUrl && (
                              <div className="flex items-center gap-2 shrink-0 bg-[#F8FAFC] px-2 py-1 rounded-lg border border-[#E3E8F0]">
                                <img
                                  src={item.photoUrl}
                                  alt={item.name}
                                  className="w-10 h-8 object-cover rounded border border-[#CBD5E1]"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const copy = [...fillItems];
                                    copy[idx] = { ...copy[idx], photoUrl: undefined };
                                    setFillItems(copy);
                                  }}
                                  className="text-[10px] font-bold text-[#EE020E] hover:underline cursor-pointer"
                                >
                                  Hapus
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-[#0F1B33] mb-1">Lokasi Parkir Pengembalian Unit</label>
                    <input
                      type="text"
                      required
                      value={fillParkingLoc}
                      onChange={(e) => setFillParkingLoc(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F1B33] mb-1">Catatan Kebersihan &amp; Kondisi Akhir</label>
                    <input
                      type="text"
                      required
                      value={fillCleanlinessNote}
                      onChange={(e) => setFillCleanlinessNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#0F1B33] mb-1">Penerima Serah Terima Kunci &amp; STNK (Pos GA)</label>
                    <input
                      type="text"
                      required
                      value={fillKeyReceiver}
                      onChange={(e) => setFillKeyReceiver(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0]"
                    />
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFillingChecksheet(null)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan Checksheet &amp; Foto ({wibTimeStr.slice(0, 5)} WIB)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
