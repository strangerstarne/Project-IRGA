import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Fuel,
  Calendar,
  FileSpreadsheet,
  FileText,
  Mail,
  Filter,
  Car,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  ChevronDown,
  ChevronRight,
  Search,
  MapPin,
  Building2,
  X,
  Send,
  Sparkles,
  Activity,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { jsPDF } from 'jspdf';
import { UnexpectedTask } from '../types';
import { INITIAL_UNEXPECTED_TASKS } from '../data/unexpectedTasksData';

type AnalyticsTabId = 'semua_full' | 'pemanfaatan' | 'layanan' | 'biaya' | 'perawatan' | 'tugas_tak_terduga';

interface AnalyticsViewProps {
  fullDataMode?: boolean;
  unexpectedTasks?: UnexpectedTask[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  fullDataMode = false,
  unexpectedTasks = INITIAL_UNEXPECTED_TASKS,
}) => {
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>(
    fullDataMode ? 'semua_full' : 'pemanfaatan'
  );

  // Global Filters: Periode, Rentang Tanggal (Date Picker), Lokasi, Kendaraan, Departemen
  const [periodFilter, setPeriodFilter] = useState('Oktober 2026');
  const [startDate, setStartDate] = useState('2026-05-01');
  const [endDate, setEndDate] = useState('2026-10-31');
  const [trendGranularity, setTrendGranularity] = useState<'otomatis' | 'harian' | 'mingguan' | 'bulanan'>('otomatis');
  const [locationFilter, setLocationFilter] = useState('Semua Lokasi');
  const [vehicleFilter, setVehicleFilter] = useState('Semua Kendaraan');
  const [departmentFilter, setDepartmentFilter] = useState('Semua Departemen');
  const [drillSearch, setDrillSearch] = useState('');
  const [expandedRowId, setExpandedRowId] = useState<string | null>('row-1');
  const [orderChartMode, setOrderChartMode] = useState<'composed' | 'bar'>('composed');

  const handlePeriodPresetChange = (value: string) => {
    setPeriodFilter(value);
    if (value === 'Minggu Ini (14–21 Okt)') {
      setStartDate('2026-10-14');
      setEndDate('2026-10-21');
    } else if (value === 'Oktober 2026') {
      setStartDate('2026-10-01');
      setEndDate('2026-10-31');
    } else if (value === 'Kuartal 3 (Jul–Sep 2026)') {
      setStartDate('2026-07-01');
      setEndDate('2026-09-30');
    } else if (value === 'Tahun Berjalan 2026') {
      setStartDate('2026-01-01');
      setEndDate('2026-10-31');
    }
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val && endDate && val > endDate) {
      setEndDate(val);
    }
    setPeriodFilter('Rentang Kustom');
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    if (val && startDate && val < startDate) {
      setStartDate(val);
    }
    setPeriodFilter('Rentang Kustom');
  };

  const applyQuickDateRange = (start: string, end: string, label: string) => {
    setStartDate(start);
    setEndDate(end);
    setPeriodFilter(label);
  };

  // Export & Email Schedule Modals / Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isScheduleEmailOpen, setIsScheduleEmailOpen] = useState(false);
  const [emailRecipients, setEmailRecipients] = useState(
    'budi.santoso@indoprima.co.id, direksi@indoprima.co.id, finance@indoprima.co.id'
  );
  const [scheduleDay, setScheduleDay] = useState('Setiap Tanggal 1 (07:00 WIB)');
  const [scheduleFormat, setScheduleFormat] = useState<'Excel & PDF' | 'PDF Eksekutif' | 'Excel Raw Data'>('Excel & PDF');
  const [includedTabs, setIncludedTabs] = useState<string[]>([
    'Pemanfaatan',
    'Layanan',
    'Biaya',
    'Perawatan',
    'Tugas Tak Terduga',
  ]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Multiplier based on filter selections so charts & numbers respond dynamically to filters
  const filterMultiplier = useMemo(() => {
    let mult = 1;
    if (periodFilter === 'Minggu Ini (14–21 Okt)') mult *= 0.28;
    else if (periodFilter === 'Kuartal 3 (Jul–Sep 2026)') mult *= 2.85;
    else if (periodFilter === 'Tahun Berjalan 2026') mult *= 9.4;
    else if (periodFilter === 'Rentang Kustom' && startDate && endDate) {
      const s = new Date(`${startDate}T00:00:00`);
      const e = new Date(`${endDate}T00:00:00`);
      const days = Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1);
      mult *= Math.max(0.1, Number((days / 30).toFixed(2)));
    }

    if (locationFilter !== 'Semua Lokasi') mult *= 0.42;
    if (vehicleFilter !== 'Semua Kendaraan') mult *= 0.48;
    if (departmentFilter !== 'Semua Departemen') mult *= 0.35;
    return mult;
  }, [periodFilter, startDate, endDate, locationFilter, vehicleFilter, departmentFilter]);

  // Order Trend Data (Total Order vs Order Selesai) filtered by startDate..endDate & active filters
  const monthlyOrderTrendData = useMemo(() => {
    let filterScale = 1;
    if (locationFilter !== 'Semua Lokasi') filterScale *= 0.42;
    if (vehicleFilter !== 'Semua Kendaraan') filterScale *= 0.48;
    if (departmentFilter !== 'Semua Departemen') filterScale *= 0.35;

    const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const parsedStart = startDate ? new Date(`${startDate}T00:00:00`) : new Date('2026-05-01T00:00:00');
    const parsedEnd = endDate ? new Date(`${endDate}T00:00:00`) : new Date('2026-10-31T00:00:00');

    const validStart = isNaN(parsedStart.getTime()) ? new Date('2026-05-01T00:00:00') : parsedStart;
    const validEnd = isNaN(parsedEnd.getTime()) || parsedEnd < validStart ? validStart : parsedEnd;

    const diffDays = Math.max(
      1,
      Math.round((validEnd.getTime() - validStart.getTime()) / (1000 * 60 * 60 * 24)) + 1
    );

    const effectiveGranularity: 'harian' | 'mingguan' | 'bulanan' =
      trendGranularity !== 'otomatis'
        ? trendGranularity
        : diffDays <= 16
        ? 'harian'
        : diffDays <= 62
        ? 'mingguan'
        : 'bulanan';

    // Deterministic daily generator so any selected date range produces realistic consistent figures
    const getDailyBase = (dateObj: Date) => {
      const y = dateObj.getFullYear();
      const m = dateObj.getMonth();
      const d = dateObj.getDate();
      const dayOfWeek = dateObj.getDay(); // 0 Sun .. 6 Sat
      const seed = (y * 372 + m * 31 + d) % 17;
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const baseTotal = isWeekend ? 3 + (seed % 3) : 6 + (seed % 5) + Math.floor(m / 4);
      const uncompleted = seed % 5 === 0 ? 1 : 0;
      const baseCompleted = Math.max(1, baseTotal - uncompleted);
      return { baseTotal, baseCompleted };
    };

    if (effectiveGranularity === 'harian') {
      const points: {
        bulan: string;
        totalOrder: number;
        orderSelesai: number;
        selisihOrder: number;
        completionRate: number;
      }[] = [];
      const maxDays = Math.min(diffDays, 31);
      const step = diffDays > maxDays ? Math.ceil(diffDays / maxDays) : 1;

      for (let i = 0; i < diffDays; i += step) {
        const cur = new Date(validStart.getTime() + i * 86400000);
        const { baseTotal, baseCompleted } = getDailyBase(cur);
        const totalOrder = Math.max(1, Math.round(baseTotal * step * filterScale));
        const orderSelesai = Math.min(
          totalOrder,
          Math.max(1, Math.round(baseCompleted * step * filterScale))
        );
        const selisihOrder = Math.max(0, totalOrder - orderSelesai);
        const completionRate = Number(((orderSelesai / totalOrder) * 100).toFixed(1));
        const label = `${String(cur.getDate()).padStart(2, '0')} ${monthNamesShort[cur.getMonth()]}`;
        points.push({
          bulan: label,
          totalOrder,
          orderSelesai,
          selisihOrder,
          completionRate,
        });
      }
      return points;
    }

    if (effectiveGranularity === 'mingguan') {
      const points: {
        bulan: string;
        totalOrder: number;
        orderSelesai: number;
        selisihOrder: number;
        completionRate: number;
      }[] = [];
      let cursor = new Date(validStart.getTime());
      while (cursor <= validEnd) {
        const weekEnd = new Date(
          Math.min(validEnd.getTime(), cursor.getTime() + 6 * 86400000)
        );
        let sumTotal = 0;
        let sumCompleted = 0;
        let dayPtr = new Date(cursor.getTime());
        while (dayPtr <= weekEnd) {
          const { baseTotal, baseCompleted } = getDailyBase(dayPtr);
          sumTotal += baseTotal;
          sumCompleted += baseCompleted;
          dayPtr = new Date(dayPtr.getTime() + 86400000);
        }
        const totalOrder = Math.max(2, Math.round(sumTotal * filterScale));
        const orderSelesai = Math.min(
          totalOrder,
          Math.max(1, Math.round(sumCompleted * filterScale))
        );
        const selisihOrder = Math.max(0, totalOrder - orderSelesai);
        const completionRate = Number(((orderSelesai / totalOrder) * 100).toFixed(1));
        const label = `${String(cursor.getDate()).padStart(2, '0')} ${
          monthNamesShort[cursor.getMonth()]
        }–${String(weekEnd.getDate()).padStart(2, '0')} ${monthNamesShort[weekEnd.getMonth()]}`;
        points.push({
          bulan: label,
          totalOrder,
          orderSelesai,
          selisihOrder,
          completionRate,
        });
        cursor = new Date(weekEnd.getTime() + 86400000);
      }
      return points;
    }

    // Default 'bulanan' aggregation across validStart .. validEnd
    const canonicalMonthly: Record<string, { baseTotal: number; baseCompleted: number }> = {
      '2026-01': { baseTotal: 148, baseCompleted: 135 },
      '2026-02': { baseTotal: 154, baseCompleted: 142 },
      '2026-03': { baseTotal: 160, baseCompleted: 148 },
      '2026-04': { baseTotal: 158, baseCompleted: 146 },
      '2026-05': { baseTotal: 162, baseCompleted: 149 },
      '2026-06': { baseTotal: 175, baseCompleted: 163 },
      '2026-07': { baseTotal: 184, baseCompleted: 172 },
      '2026-08': { baseTotal: 190, baseCompleted: 179 },
      '2026-09': { baseTotal: 188, baseCompleted: 178 },
      '2026-10': { baseTotal: 196, baseCompleted: 189 },
      '2026-11': { baseTotal: 182, baseCompleted: 173 },
      '2026-12': { baseTotal: 192, baseCompleted: 183 },
    };

    const points: {
      bulan: string;
      totalOrder: number;
      orderSelesai: number;
      selisihOrder: number;
      completionRate: number;
    }[] = [];

    let y = validStart.getFullYear();
    let m = validStart.getMonth();
    const endY = validEnd.getFullYear();
    const endM = validEnd.getMonth();

    while (y < endY || (y === endY && m <= endM)) {
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const activeStartDay =
        y === validStart.getFullYear() && m === validStart.getMonth()
          ? validStart.getDate()
          : 1;
      const activeEndDay =
        y === endY && m === endM ? validEnd.getDate() : daysInMonth;
      const activeDays = Math.max(1, activeEndDay - activeStartDay + 1);
      const coverageRatio = activeDays / daysInMonth;

      const preset = canonicalMonthly[key] || {
        baseTotal: 165 + ((m * 7) % 25),
        baseCompleted: 154 + ((m * 7) % 22),
      };

      const totalOrder = Math.max(
        4,
        Math.round(preset.baseTotal * coverageRatio * filterScale)
      );
      const orderSelesai = Math.min(
        totalOrder,
        Math.max(3, Math.round(preset.baseCompleted * coverageRatio * filterScale))
      );
      const selisihOrder = Math.max(0, totalOrder - orderSelesai);
      const completionRate = Number(((orderSelesai / totalOrder) * 100).toFixed(1));

      points.push({
        bulan: `${monthNamesShort[m]} ${y}`,
        totalOrder,
        orderSelesai,
        selisihOrder,
        completionRate,
      });

      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
      if (points.length >= 24) break;
    }

    return points;
  }, [startDate, endDate, trendGranularity, locationFilter, vehicleFilter, departmentFilter]);

  const monthlyOrderSummary = useMemo(() => {
    const totalAll = monthlyOrderTrendData.reduce((acc, d) => acc + d.totalOrder, 0);
    const completedAll = monthlyOrderTrendData.reduce((acc, d) => acc + d.orderSelesai, 0);
    const avgRate = totalAll > 0 ? ((completedAll / totalAll) * 100).toFixed(1) : '0.0';
    const latest = monthlyOrderTrendData[monthlyOrderTrendData.length - 1];
    return {
      totalAll,
      completedAll,
      uncompletedAll: Math.max(0, totalAll - completedAll),
      avgRate,
      latestMonth: latest?.bulan || 'Okt 2026',
      latestTotal: latest?.totalOrder || 0,
      latestCompleted: latest?.orderSelesai || 0,
      latestRate: latest?.completionRate || 0,
      bucketCount: monthlyOrderTrendData.length,
    };
  }, [monthlyOrderTrendData]);

  // ===========================================================================
  // DATA TAB 1: PEMANFAATAN
  // (Utilisasi per kendaraan & driver, kendaraan jarang dipakai, permintaan tidak terlayani)
  // ===========================================================================
  const utilizationBarData = [
    { label: 'L 1024 IG (Zenix)', vehicleUtil: 92, driverUtil: 88, driverName: 'Agus Setiawan', group: 'Mobil Operasional Umum' },
    { label: 'L 1953 PG (Avanza)', vehicleUtil: 87, driverUtil: 85, driverName: 'Bambang Wahyudi', group: 'Mobil Operasional Umum' },
    { label: 'L 9412 IG (Canter Box)', vehicleUtil: 84, driverUtil: 82, driverName: 'Wahyu Hidayat', group: 'Truk' },
    { label: 'L 1026 EV (Jaecoo J5)', vehicleUtil: 79, driverUtil: 76, driverName: 'Dwi Kurniawan', group: 'Mobil Operasional Tamu' },
    { label: 'L 8110 PG (Traga Box)', vehicleUtil: 76, driverUtil: 80, driverName: 'Hendra Saputra', group: 'Truk' },
    { label: 'L 1088 VX (Voxy VIP)', vehicleUtil: 68, driverUtil: 71, driverName: 'Slamet Riyadi', group: 'Mobil Operasional Tamu' },
    { label: 'W 8921 UY (Carry PU)', vehicleUtil: 29, driverUtil: 40, driverName: 'Joko Susilo', group: 'Truk' },
    { label: 'AG 3901 VI (Supra X)', vehicleUtil: 22, driverUtil: 35, driverName: 'Kurir Internal', group: 'Sepeda Motor' },
  ];

  const utilizationLineTrend = [
    { period: 'Mgg 1', utilArmada: 74, utilDriver: 71, unserved: 4 },
    { period: 'Mgg 2', utilArmada: 79, utilDriver: 76, unserved: 3 },
    { period: 'Mgg 3', utilArmada: 84, utilDriver: 81, unserved: 2 },
    { period: 'Mgg 4', utilArmada: 86, utilDriver: 83, unserved: 1 },
    { period: 'Mgg 5', utilArmada: 82, utilDriver: 79, unserved: 2 },
    { period: 'Mgg 6', utilArmada: 88, utilDriver: 85, unserved: 1 },
  ];

  const utilizationDrillRows = [
    {
      id: 'row-1',
      nopol: 'L 1024 IG',
      model: 'Toyota Innova Zenix 2.0 V',
      driver: 'Agus Setiawan',
      location: 'Surabaya - Headquarter',
      utilVehicle: 92,
      utilDriver: 88,
      trips: Math.max(2, Math.round(38 * filterMultiplier)),
      hoursActive: Math.max(8, Math.round(164 * filterMultiplier)),
      categoryStatus: 'Optimal',
      unservedCount: 0,
      detailNote: 'Rute dominan Surabaya - Gresik - Bandara Juanda. Multi-trip 2,4 kali/hari.',
    },
    {
      id: 'row-2',
      nopol: 'L 9412 IG',
      model: 'Mitsubishi Canter FE 74 HD Box',
      driver: 'Wahyu Hidayat',
      location: 'Surabaya - Plant Breaklining',
      utilVehicle: 84,
      utilDriver: 82,
      trips: Math.max(2, Math.round(31 * filterMultiplier)),
      hoursActive: Math.max(6, Math.round(148 * filterMultiplier)),
      categoryStatus: 'Optimal',
      unservedCount: 1,
      detailNote: '1 permintaan kirim coil spring tertolak tanggal 14 Okt karena jadwal bentrok di Pelabuhan.',
    },
    {
      id: 'row-3',
      nopol: 'W 8921 UY',
      model: 'Suzuki Carry Pick Up Flat Deck',
      driver: 'Joko Susilo',
      location: 'Gresik - Plant Casting',
      utilVehicle: 29,
      utilDriver: 40,
      trips: Math.max(1, Math.round(6 * filterMultiplier)),
      hoursActive: Math.max(3, Math.round(28 * filterMultiplier)),
      categoryStatus: 'Jarang Dipakai',
      unservedCount: 0,
      detailNote: 'Kendaraan jarang dipakai (<35% utilisasi). Rekomendasi realokasi ke Surabaya - Plant Breaklining.',
    },
    {
      id: 'row-4',
      nopol: 'AG 3901 VI',
      model: 'Honda Supra X 125 FI',
      driver: 'Pool Kurir Nganjuk',
      location: 'Nganjuk - Plant Wearingharness Rubber',
      utilVehicle: 22,
      utilDriver: 35,
      trips: Math.max(1, Math.round(5 * filterMultiplier)),
      hoursActive: Math.max(2, Math.round(19 * filterMultiplier)),
      categoryStatus: 'Jarang Dipakai',
      unservedCount: 0,
      detailNote: 'Hanya dipakai pengantaran dokumen bank lokal Nganjuk 2 kali seminggu.',
    },
    {
      id: 'row-5',
      nopol: 'PERMINTAAN-TIDAK-TERLAYANI',
      model: 'Rekapitulasi Order Tidak Terlayani (Peak Hour)',
      driver: 'Slot Penuh / Sisa 0 Kandidat',
      location: 'Surabaya - Plant Breaklining',
      utilVehicle: 100,
      utilDriver: 100,
      trips: Math.max(1, Math.round(7 * filterMultiplier)),
      hoursActive: 0,
      categoryStatus: 'Tidak Terlayani',
      unservedCount: Math.max(1, Math.round(7 * filterMultiplier)),
      detailNote: 'Penyebab utama: 4 request mendadak <1 jam pada jam puncak 08:00–09:00, 3 request melebihi kapasitas truk tersedia (dialihkan ke opsi sewa vendor).',
    },
  ];

  // ===========================================================================
  // DATA TAB 2: LAYANAN
  // (Waktu request ke penugasan, ketepatan jemput, persentase disetujui)
  // ===========================================================================
  const serviceBarData = [
    { dept: 'Produksi Plant 1', reqToAssignMin: 14, onTimePickup: 98.4, approvalRate: 96.0 },
    { dept: 'Logistik & Gudang', reqToAssignMin: 18, onTimePickup: 96.2, approvalRate: 94.5 },
    { dept: 'QA/QC & Kalibrasi', reqToAssignMin: 12, onTimePickup: 99.1, approvalRate: 98.0 },
    { dept: 'Procurement', reqToAssignMin: 16, onTimePickup: 97.5, approvalRate: 93.2 },
    { dept: 'Sales Aftermarket', reqToAssignMin: 21, onTimePickup: 95.0, approvalRate: 89.5 },
    { dept: 'Direksi & Tamu VIP', reqToAssignMin: 6, onTimePickup: 100.0, approvalRate: 100.0 },
  ];

  const serviceLineTrend = [
    { period: 'Mei', avgAssignMin: 24, onTimePct: 94.2, approvedPct: 91.5 },
    { period: 'Jun', avgAssignMin: 21, onTimePct: 95.5, approvedPct: 92.8 },
    { period: 'Jul', avgAssignMin: 19, onTimePct: 96.4, approvedPct: 94.0 },
    { period: 'Agu', avgAssignMin: 16, onTimePct: 97.1, approvedPct: 95.2 },
    { period: 'Sep', avgAssignMin: 15, onTimePct: 97.8, approvedPct: 95.8 },
    { period: 'Okt', avgAssignMin: 13, onTimePct: 98.3, approvedPct: 96.4 },
  ];

  const serviceDrillRows = [
    {
      id: 'srv-1',
      dept: 'Direksi & Tamu VIP',
      location: 'Surabaya - Headquarter',
      totalReq: Math.max(3, Math.round(28 * filterMultiplier)),
      avgReqToAssign: '6,2 Menit',
      onTimePickupPct: 100.0,
      approvedPct: 100.0,
      rejectedCount: 0,
      detailNote: 'Prioritas VIP Denso & OEM Jepang menggunakan fitur Smart Assignment otomatis.',
    },
    {
      id: 'srv-2',
      dept: 'Produksi Plant 1 & 2',
      location: 'Surabaya - Plant Breaklining',
      totalReq: Math.max(5, Math.round(64 * filterMultiplier)),
      avgReqToAssign: '14,0 Menit',
      onTimePickupPct: 98.4,
      approvedPct: 96.0,
      rejectedCount: 2,
      detailNote: '1 keterlambatan jemput 10 menit karena kemacetan kontainer di Jl. Margomulyo.',
    },
    {
      id: 'srv-3',
      dept: 'Gudang & Logistik',
      location: 'Gresik - Plant Casting',
      totalReq: Math.max(4, Math.round(52 * filterMultiplier)),
      avgReqToAssign: '18,5 Menit',
      onTimePickupPct: 96.2,
      approvedPct: 94.5,
      rejectedCount: 3,
      detailNote: 'Verifikasi bobot muatan truk membutuhkan pengecekan surat jalan gudang sebelum penugasan.',
    },
    {
      id: 'srv-4',
      dept: 'Sales & Marketing Aftermarket',
      location: 'Surabaya - Headquarter',
      totalReq: Math.max(3, Math.round(34 * filterMultiplier)),
      avgReqToAssign: '21,0 Menit',
      onTimePickupPct: 95.0,
      approvedPct: 89.5,
      rejectedCount: 4,
      detailNote: '4 order digabungkan (Ride-Sharing) karena searah menuju area distributor Sidoarjo & Pasuruan.',
    },
  ];

  // ===========================================================================
  // DATA TAB 3: BIAYA
  // (Biaya per km & per trip, km/L per kendaraan, biaya BBM, tol, parkir per departemen)
  // ===========================================================================
  const costByDeptBarData = [
    { dept: 'Produksi Breaklining', bbmJt: 8.4, tolJt: 2.6, parkirJt: 0.45, costPerKm: 2450, costPerTrip: 185000 },
    { dept: 'Logistik & Gudang', bbmJt: 11.2, tolJt: 3.8, parkirJt: 0.65, costPerKm: 3200, costPerTrip: 265000 },
    { dept: 'Plant Casting Gresik', bbmJt: 6.8, tolJt: 2.4, parkirJt: 0.30, costPerKm: 2600, costPerTrip: 198000 },
    { dept: 'QA/QC & Engineering', bbmJt: 4.5, tolJt: 1.5, parkirJt: 0.25, costPerKm: 2150, costPerTrip: 142000 },
    { dept: 'Sales Aftermarket', bbmJt: 5.2, tolJt: 1.9, parkirJt: 0.40, costPerKm: 2300, costPerTrip: 164000 },
    { dept: 'Direksi & Tamu VIP', bbmJt: 2.9, tolJt: 1.4, parkirJt: 0.35, costPerKm: 1950, costPerTrip: 135000 },
  ];

  const vehicleFuelEfficiencyLine = [
    { unit: 'Jaecoo J5 EV', kml: 18.5, target: 16.0, note: 'Setara km/L (6.8 km/kWh)' },
    { unit: 'Camry Hybrid', kml: 16.4, target: 15.0, note: 'Hybrid Bensin' },
    { unit: 'XL-7 Hybrid', kml: 14.8, target: 14.0, note: 'Smart Hybrid' },
    { unit: 'Avanza 1.5 G', kml: 13.2, target: 12.5, note: 'Pertamax' },
    { unit: 'Innova Zenix', kml: 11.9, target: 11.5, note: 'Pertamax' },
    { unit: 'HiAce Premio', kml: 9.8, target: 9.5, note: 'Pertamina Dex' },
    { unit: 'Canter FE74', kml: 7.4, target: 7.2, note: 'Bio Solar B35' },
  ];

  const costDrillRows = [
    {
      id: 'cst-1',
      dept: 'Logistik & Gudang Osowilangun',
      unitSample: 'L 9412 IG (Canter Box) & L 8110 PG (Traga)',
      kmlActual: '7,4 – 10,2 km/L',
      bbmRp: Math.round(11200000 * filterMultiplier),
      tolRp: Math.round(3800000 * filterMultiplier),
      parkirRp: Math.round(650000 * filterMultiplier),
      costPerKm: 3200,
      costPerTrip: 265000,
      detailNote: 'Konsumsi solar truk rute tol Surabaya–Gresik–Pelabuhan Tanjung Perak.',
    },
    {
      id: 'cst-2',
      dept: 'Produksi Plant Breaklining',
      unitSample: 'L 1024 IG (Innova Zenix) & L 1492 IG (Reborn)',
      kmlActual: '11,9 km/L',
      bbmRp: Math.round(8400000 * filterMultiplier),
      tolRp: Math.round(2600000 * filterMultiplier),
      parkirRp: Math.round(450000 * filterMultiplier),
      costPerKm: 2450,
      costPerTrip: 185000,
      detailNote: 'Penghematan biaya tol 14% berkat penggabungan rute multi-trip antar plant.',
    },
    {
      id: 'cst-3',
      dept: 'Direksi & Tamu VIP (EV & Hybrid)',
      unitSample: 'L 1026 EV (Jaecoo J5 EV) & L 1188 IPG (Camry Hybrid)',
      kmlActual: '6,8 km/kWh & 16,4 km/L',
      bbmRp: Math.round(2900000 * filterMultiplier),
      tolRp: Math.round(1400000 * filterMultiplier),
      parkirRp: Math.round(350000 * filterMultiplier),
      costPerKm: 1950,
      costPerTrip: 135000,
      detailNote: 'Unit Jaecoo J5 EV menekan biaya energi per km hingga 58% dibanding sedan bensin konvensional.',
    },
    {
      id: 'cst-4',
      dept: 'Plant Casting Gresik & Nganjuk',
      unitSample: 'L 1953 PG (Avanza) & W 9102 UY (Elf NMR)',
      kmlActual: '13,2 km/L & 8,1 km/L',
      bbmRp: Math.round(6800000 * filterMultiplier),
      tolRp: Math.round(2400000 * filterMultiplier),
      parkirRp: Math.round(300000 * filterMultiplier),
      costPerKm: 2600,
      costPerTrip: 198000,
      detailNote: 'Termasuk e-Toll Trans Jawa koridor Surabaya–Mojokerto–Nganjuk PP.',
    },
  ];

  // ===========================================================================
  // DATA TAB 4: PERAWATAN
  // (Kepatuhan checksheet harian, jumlah temuan NG, backlog WO, jumlah jatuh tempo)
  // ===========================================================================
  const maintenanceBarData = [
    { pool: 'Surabaya - HQ', checksheetPct: 98.5, temuanNg: 2, backlogWo: 1, jatuhTempo: 2 },
    { pool: 'Surabaya - Breaklining', checksheetPct: 96.0, temuanNg: 5, backlogWo: 2, jatuhTempo: 3 },
    { pool: 'Gresik - Casting', checksheetPct: 94.2, temuanNg: 4, backlogWo: 2, jatuhTempo: 2 },
    { pool: 'Nganjuk - Rubber', checksheetPct: 97.0, temuanNg: 1, backlogWo: 0, jatuhTempo: 1 },
  ];

  const maintenanceLineTrend = [
    { period: 'Mei', compliance: 91.0, ngCount: 18, backlog: 9 },
    { period: 'Jun', compliance: 93.2, ngCount: 15, backlog: 8 },
    { period: 'Jul', compliance: 94.8, ngCount: 14, backlog: 7 },
    { period: 'Agu', compliance: 95.6, ngCount: 13, backlog: 6 },
    { period: 'Sep', compliance: 96.2, ngCount: 12, backlog: 5 },
    { period: 'Okt', compliance: 96.8, ngCount: 12, backlog: 5 },
  ];

  const maintenanceDrillRows = [
    {
      id: 'mnt-1',
      pool: 'Surabaya - Plant Breaklining',
      unitsCount: 10,
      checksheetCompliance: 96.0,
      ngFindings: 5,
      woBacklog: 2,
      dueItemsCount: 3,
      detailNote: 'Temuan NG tertinggi pada kategori Rem (2 unit) dan Ban (2 unit). 2 WO masih menunggu sparepart.',
    },
    {
      id: 'mnt-2',
      pool: 'Gresik - Plant Casting',
      unitsCount: 5,
      checksheetCompliance: 94.2,
      ngFindings: 4,
      woBacklog: 2,
      dueItemsCount: 2,
      detailNote: '1 unit Hino Dutro L 9804 IG diblokir otomatis karena temuan NG kritis selang hidrolik rem.',
    },
    {
      id: 'mnt-3',
      pool: 'Surabaya - Headquarter',
      unitsCount: 6,
      checksheetCompliance: 98.5,
      ngFindings: 2,
      woBacklog: 1,
      dueItemsCount: 2,
      detailNote: 'Kepatuhan checksheet pagi P2H terbaik (98,5%). Jatuh tempo STNK Zenix L 1024 IG pada H-7.',
    },
    {
      id: 'mnt-4',
      pool: 'Nganjuk - Plant Wearingharness Rubber',
      unitsCount: 3,
      checksheetCompliance: 97.0,
      ngFindings: 1,
      woBacklog: 0,
      dueItemsCount: 1,
      detailNote: 'Seluruh Work Order bulan berjalan telah selesai diverifikasi dan ditutup.',
    },
  ];

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsScheduleEmailOpen(false);
    triggerToast(
      `Jadwal pengiriman otomatis (${scheduleFormat}) ke ${
        emailRecipients.split(',').length
      } alamat email setiap bulan berhasil diaktifkan!`
    );
  };

  const handleExportAnalyticsPdf = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const formatRp = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;
    const tabLabels: Record<AnalyticsTabId, string> = {
      semua_full: 'Semua Analisa (5 Pilar Lengkap)',
      pemanfaatan: '1. Pemanfaatan Armada & Driver',
      layanan: '2. SLA & Kualitas Layanan',
      biaya: '3. Efisiensi Biaya Operasional',
      perawatan: '4. Kepatuhan Perawatan & Checksheet',
      tugas_tak_terduga: '5. Tugas Tak Terduga / Mendadak',
    };

    const docRefNo = `RPT/IPG-GA/IMOVE/${new Date().getFullYear()}/${String(
      new Date().getMonth() + 1
    ).padStart(2, '0')}/001`;

    // 1. CORPORATE HEADER BAND
    doc.setFillColor(10, 36, 87); // #0A2457
    doc.rect(0, 0, 210, 30, 'F');
    doc.setFillColor(238, 2, 14); // #EE020E
    doc.rect(0, 30, 210, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('PT INDOPRIMA GEMILANG', 14, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      'DIVISI IRGA — GA OPERATIONAL (I-MOVE VEHICLE MANAGEMENT SYSTEM)',
      14,
      18
    );
    doc.text(
      'Dokumen Arsip Manajerial: Ringkasan Analitik & Laporan Bulanan Armada',
      14,
      23.5
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`No. Arsip: ${docRefNo}`, 196, 12, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`Periode: ${periodFilter}`, 196, 18, { align: 'right' });
    doc.text(`Rentang: ${startDate} s/d ${endDate}`, 196, 23.5, { align: 'right' });

    let y = 38;

    // 2. PARAMETER FILTER & METADATA ARSIP MANAJERIAL
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, 182, 20, 2, 2, 'FD');

    doc.setTextColor(15, 27, 51);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('PARAMETER FILTER & CAKUPAN LAPORAN MANAJERIAL', 18, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Cakupan Pilar: ${tabLabels[activeTab]}`, 18, y + 12);
    doc.text(`Lokasi Basis: ${locationFilter}`, 18, y + 16.8);
    doc.text(`Kelompok Armada: ${vehicleFilter}`, 110, y + 12);
    doc.text(`Departemen: ${departmentFilter}`, 110, y + 16.8);

    y += 26;

    // 3. RINGKASAN EKSEKUTIF KPI UTAMA (4 KOTAK)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(1, 54, 132);
    doc.text('I. RINGKASAN EKSEKUTIF KINERJA ORDER & OPERASIONAL', 14, y);
    y += 3.5;

    const kpiCards = [
      {
        title: 'TOTAL ORDER',
        value: `${monthlyOrderSummary.totalAll} Order`,
        sub: `${monthlyOrderSummary.bucketCount} titik periode`,
      },
      {
        title: 'ORDER SELESAI',
        value: `${monthlyOrderSummary.completedAll} Order`,
        sub: `Bulan terakhir: ${monthlyOrderSummary.latestCompleted}`,
      },
      {
        title: 'BELUM SELESAI / BATAL',
        value: `${monthlyOrderSummary.uncompletedAll} Order`,
        sub: 'Termasuk reschedule',
      },
      {
        title: 'RASIO PENYELESAIAN',
        value: `${monthlyOrderSummary.avgRate}%`,
        sub: `Target SLA >= 95,0%`,
      },
    ];

    const cardW = 43.2;
    kpiCards.forEach((card, idx) => {
      const xPos = 14 + idx * (cardW + 3);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(xPos, y, cardW, 18, 1.8, 1.8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(card.title, xPos + 3, y + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 27, 51);
      doc.text(card.value, xPos + 3, y + 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(71, 85, 105);
      doc.text(card.sub, xPos + 3, y + 15.8);
    });

    y += 24;

    // 4. TABEL TREN ORDER BULANAN / PERIODE (TOTAL ORDER VS ORDER SELESAI)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(1, 54, 132);
    doc.text(
      `II. REKAPITULASI TREN ORDER (${startDate} s/d ${endDate})`,
      14,
      y
    );
    y += 3;

    // Header Tabel Tren Order
    doc.setFillColor(1, 54, 132);
    doc.rect(14, y, 182, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Periode / Bulan', 17, y + 4.5);
    doc.text('Total Order', 78, y + 4.5, { align: 'right' });
    doc.text('Order Selesai', 116, y + 4.5, { align: 'right' });
    doc.text('Selisih / Batal', 152, y + 4.5, { align: 'right' });
    doc.text('Rasio Selesai (%)', 192, y + 4.5, { align: 'right' });
    y += 6.5;

    const maxTrendRows = monthlyOrderTrendData.slice(0, 10);
    maxTrendRows.forEach((row, idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y, 182, 5.8, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(14, y + 5.8, 196, y + 5.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 27, 51);
      doc.text(row.bulan, 17, y + 4.1);

      doc.setFont('helvetica', 'normal');
      doc.text(`${row.totalOrder}`, 78, y + 4.1, { align: 'right' });
      doc.text(`${row.orderSelesai}`, 116, y + 4.1, { align: 'right' });
      doc.text(`${row.selisihOrder}`, 152, y + 4.1, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(row.completionRate >= 95 ? 5 : 180, row.completionRate >= 95 ? 150 : 83, row.completionRate >= 95 ? 105 : 9);
      doc.text(`${row.completionRate.toFixed(1)}%`, 192, y + 4.1, {
        align: 'right',
      });
      y += 5.8;
    });

    // Total Row
    doc.setFillColor(239, 246, 255);
    doc.rect(14, y, 182, 6.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(1, 54, 132);
    doc.text('TOTAL / RATA-RATA KUMULATIF', 17, y + 4.3);
    doc.text(`${monthlyOrderSummary.totalAll}`, 78, y + 4.3, { align: 'right' });
    doc.text(`${monthlyOrderSummary.completedAll}`, 116, y + 4.3, {
      align: 'right',
    });
    doc.text(`${monthlyOrderSummary.uncompletedAll}`, 152, y + 4.3, {
      align: 'right',
    });
    doc.text(`${monthlyOrderSummary.avgRate}%`, 192, y + 4.3, { align: 'right' });

    y += 11;

    // 5. IKHTISAR 5 PILAR ANALITIK MANAJERIAL
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(1, 54, 132);
    doc.text('III. IKHTISAR 5 PILAR EVALUASI KINERJA & BIAYA ARMADA', 14, y);
    y += 3.5;

    const totalBbmRp = costDrillRows.reduce((s, r) => s + r.bbmRp, 0);
    const totalTolRp = costDrillRows.reduce((s, r) => s + r.tolRp, 0);
    const totalParkirRp = costDrillRows.reduce((s, r) => s + r.parkirRp, 0);
    const avgVehicleUtil = Math.round(
      utilizationBarData.reduce((s, r) => s + r.vehicleUtil, 0) /
        utilizationBarData.length
    );
    const avgDriverUtil = Math.round(
      utilizationBarData.reduce((s, r) => s + r.driverUtil, 0) /
        utilizationBarData.length
    );
    const avgChecksheet = (
      maintenanceBarData.reduce((s, r) => s + r.checksheetPct, 0) /
      maintenanceBarData.length
    ).toFixed(1);
    const totalNgFindings = maintenanceBarData.reduce((s, r) => s + r.temuanNg, 0);

    const pillarSummaries = [
      {
        pilar: '1. Pemanfaatan Armada & Driver',
        metrikUtama: `Rata-rata Utilisasi Kendaraan: ${avgVehicleUtil}% | Utilisasi Driver: ${avgDriverUtil}%`,
        catatanManajerial:
          '2 unit teridentifikasi utilisasi rendah (<35%): W 8921 UY (29%) & AG 3901 VI (22%). Rekomendasi realokasi lintas plant.',
      },
      {
        pilar: '2. SLA & Kualitas Layanan',
        metrikUtama:
          'Rata-rata Waktu Penugasan: 13–15 Menit | Ketepatan Jemput: 98,3% | Approval Rate: 96,4%',
        catatanManajerial:
          'Layanan Direksi & Tamu VIP mencapai SLA 100% tepat waktu. Optimasi Ride-Sharing diterapkan pada koridor Sidoarjo–Pasuruan.',
      },
      {
        pilar: '3. Efisiensi Biaya Operasional',
        metrikUtama: `BBM: ${formatRp(totalBbmRp)} | Tol: ${formatRp(totalTolRp)} | Parkir: ${formatRp(totalParkirRp)}`,
        catatanManajerial:
          'Unit Jaecoo J5 EV (6,8 km/kWh) & Camry Hybrid (16,4 km/L) menekan biaya energi per km hingga 58% dibanding unit konvensional.',
      },
      {
        pilar: '4. Kepatuhan Perawatan & P2H',
        metrikUtama: `Kepatuhan Checksheet P2H: ${avgChecksheet}% | Temuan NG: ${totalNgFindings} Temuan | Backlog WO: 5 Unit`,
        catatanManajerial:
          '1 unit dengan temuan NG kritis sistem pengereman otomatis diblokir dari penugasan sampai Work Order selesai diverifikasi.',
      },
      {
        pilar: '5. Tugas Tak Terduga (Mendadak)',
        metrikUtama: `Total Tugas Mendadak Tercatat: ${unexpectedTasks.length} Kejadian | Tercover Internal: 100%`,
        catatanManajerial:
          'Seluruh kebutuhan mendadak berhasil ditangani melalui skema buffer pool HQ dan pengalihan rute multi-trip.',
      },
    ];

    pillarSummaries.forEach((item) => {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, y, 182, 14.5, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 27, 51);
      doc.text(item.pilar, 17, y + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(1, 54, 132);
      doc.text(item.metrikUtama, 78, y + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(71, 85, 105);
      doc.text(item.catatanManajerial, 17, y + 10.2, { maxWidth: 176 });

      y += 16.2;
    });

    // 6. FOOTER PENGESAHAN ARSIP MANAJERIAL
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.line(14, y, 196, y);
    y += 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dicetak otomatis oleh Sistem I-MOVE PT Indoprima Gemilang pada ${new Date().toLocaleDateString(
        'id-ID',
        { day: '2-digit', month: 'long', year: 'numeric' }
      )} untuk arsip manajerial.`,
      14,
      y
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 27, 51);
    doc.text('Disiapkan Oleh: Admin GA Operasional', 14, y + 8);
    doc.text('Diperiksa Oleh: Manajerial IRGA', 82, y + 8);
    doc.text('Disetujui Oleh: Direksi / Top Management', 145, y + 8);

    const safePeriod = periodFilter.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `Laporan_Analitik_Bulanan_IMOVE_${safePeriod}.pdf`;
    doc.save(filename);

    triggerToast(
      `Berhasil mengunduh Dokumen Laporan Resmi PDF (${filename}) untuk arsip manajerial`
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0F1B33] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Top Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#013684] uppercase tracking-wider">
            <BarChart3 className="w-4 h-4 text-[#EE020E]" />
            <span>Pusat Analitik Eksekutif &amp; Evaluasi Kinerja Armada</span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-[#0F1B33] mt-0.5">
            Laporan &amp; Analitik
          </h1>
          <p className="text-xs text-[#5B6B85]">
            Analisis menyeluruh pemanfaatan armada, SLA layanan, efisiensi biaya departemen, serta kepatuhan perawatan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Ekspor Excel */}
          <button
            onClick={() =>
              triggerToast(
                `Berhasil mengekspor Laporan ${activeTab.toUpperCase()} (${periodFilter}) ke format Microsoft Excel (.xlsx)`
              )
            }
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Excel</span>
          </button>

          {/* Tombol Ekspor PDF */}
          <button
            onClick={handleExportAnalyticsPdf}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-red-50 text-red-800 border border-red-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#EE020E]" />
            <span>Ekspor PDF</span>
          </button>

          {/* Tombol Jadwalkan Laporan Bulanan ke Email */}
          <button
            onClick={() => setIsScheduleEmailOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Mail className="w-4 h-4 text-amber-300" />
            <span>Jadwalkan Laporan Bulanan ke Email</span>
          </button>
        </div>
      </div>

      {/* =======================================================================
          GLOBAL FILTER BAR: PERIODE, LOKASI, KENDARAAN, DEPARTEMEN
         ======================================================================= */}
      <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#0F1B33] mb-3">
          <Filter className="w-3.5 h-3.5 text-[#013684]" />
          <span>Filter Parameter Analitik &amp; Drill-Down</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Filter Periode */}
          <div>
            <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
              Periode Laporan
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#013684] absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={periodFilter}
                onChange={(e) => handlePeriodPresetChange(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
              >
                <option value="Minggu Ini (14–21 Okt)">Minggu Ini (14–21 Okt)</option>
                <option value="Oktober 2026">Bulan Ini (Oktober 2026)</option>
                <option value="Kuartal 3 (Jul–Sep 2026)">Kuartal 3 (Jul–Sep 2026)</option>
                <option value="Tahun Berjalan 2026">Tahun Berjalan 2026</option>
                <option value="Rentang Kustom">Rentang Tanggal Kustom</option>
              </select>
            </div>
          </div>

          {/* Date Picker: Tanggal Mulai */}
          <div>
            <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
              Dari Tanggal (Mulai)
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#013684] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                aria-label="Dari Tanggal"
                value={startDate}
                max={endDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full text-xs pl-8 pr-2.5 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
              />
            </div>
          </div>

          {/* Date Picker: Tanggal Akhir */}
          <div>
            <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
              Sampai Tanggal (Akhir)
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#013684] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                aria-label="Sampai Tanggal"
                value={endDate}
                min={startDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="w-full text-xs pl-8 pr-2.5 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
              />
            </div>
          </div>

          {/* Filter Lokasi */}
          <div>
            <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
              Lokasi Basis / Plant
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-[#013684] absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
              >
                <option value="Semua Lokasi">Semua Lokasi Jawa Timur</option>
                <option value="Surabaya - Headquarter">Surabaya - Headquarter</option>
                <option value="Surabaya - Plant Breaklining">Surabaya - Plant Breaklining</option>
                <option value="Gresik - Plant Casting">Gresik - Plant Casting</option>
                <option value="Nganjuk - Plant Wearingharness Rubber">
                  Nganjuk - Plant Wearingharness Rubber
                </option>
              </select>
            </div>
          </div>

          {/* Filter Kendaraan */}
          <div>
            <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
              Kelompok Kendaraan
            </label>
            <div className="relative">
              <Car className="w-3.5 h-3.5 text-[#013684] absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
              >
                <option value="Semua Kendaraan">Semua Kendaraan (24 Unit)</option>
                <option value="Mobil Operasional Umum">Mobil Operasional Umum (8)</option>
                <option value="Mobil Operasional Tamu">Mobil Operasional Tamu (4)</option>
                <option value="Truk">Truk &amp; Pick Up (7)</option>
                <option value="Sepeda Motor">Sepeda Motor (5)</option>
              </select>
            </div>
          </div>

          {/* Filter Departemen */}
          <div>
            <label className="block text-[11px] font-bold text-[#5B6B85] mb-1">
              Departemen Pengguna
            </label>
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-[#013684] absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] font-bold text-[#0F1B33]"
              >
                <option value="Semua Departemen">Semua Departemen</option>
                <option value="Produksi Plant 1 & 2">Produksi Plant 1 &amp; 2</option>
                <option value="Logistik & Gudang">Logistik &amp; Gudang</option>
                <option value="QA/QC & Engineering">QA/QC &amp; Engineering</option>
                <option value="Procurement">Procurement &amp; Supply Chain</option>
                <option value="Sales Aftermarket">Sales &amp; Marketing</option>
                <option value="Direksi & Tamu VIP">Direksi &amp; Tamu VIP</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* =======================================================================
          MAIN ANALYTICS TABS NAVIGATION (WITH FULL DATA OPTION)
         ======================================================================= */}
      <div className="bg-white p-1.5 rounded-2xl border border-[#E3E8F0] shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-1.5">
        {[
          {
            id: 'semua_full' as AnalyticsTabId,
            title: 'Semua Analisa (Full Data)',
            subtitle: 'Seluruh 5 Pilar Analisa & Tabel Lengkap',
            icon: Sparkles,
          },
          {
            id: 'pemanfaatan' as AnalyticsTabId,
            title: '1. Pemanfaatan',
            subtitle: 'Utilisasi, Unit Jarang Dipakai & Tidak Terlayani',
            icon: Activity,
          },
          {
            id: 'layanan' as AnalyticsTabId,
            title: '2. Layanan',
            subtitle: 'Waktu Penugasan, Ketepatan Jemput & Approval',
            icon: Clock,
          },
          {
            id: 'biaya' as AnalyticsTabId,
            title: '3. Biaya',
            subtitle: 'Biaya/km, km/L, BBM, Tol & Parkir Departemen',
            icon: DollarSign,
          },
          {
            id: 'perawatan' as AnalyticsTabId,
            title: '4. Perawatan',
            subtitle: 'Checksheet Harian, Temuan NG, Backlog WO & Jatuh Tempo',
            icon: Wrench,
          },
          {
            id: 'tugas_tak_terduga' as AnalyticsTabId,
            title: '5. Tugas Tak Terduga',
            subtitle: 'Bulanan, Departemen Pemberi, Urgensi, Warna Dampak & Alasan',
            icon: Zap,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`p-3 rounded-xl text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                isActive
                  ? 'bg-[#013684] text-white shadow-xs'
                  : 'hover:bg-[#F4F6FA] text-[#0F1B33]'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  isActive ? 'bg-white/15 text-amber-300' : 'bg-[#E6EEFB] text-[#013684]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-extrabold block truncate">{tab.title}</span>
                <span
                  className={`text-[10px] block truncate mt-0.5 ${
                    isActive ? 'text-blue-100' : 'text-[#5B6B85]'
                  }`}
                >
                  {tab.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* =======================================================================
          RECHARTS VISUALIZATION: TREN ORDER (ORDER SELESAI VS TOTAL ORDER)
         ======================================================================= */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6EEFB] text-[#013684] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-extrabold text-[#0F1B33]">
                Tren Order: Perbandingan Order Selesai vs Total Order ({startDate} s/d {endDate})
              </h3>
            </div>
            <p className="text-xs text-[#5B6B85] mt-1">
              Visualisasi interaktif perbandingan volume pesanan masuk dengan pesanan terselesaikan berdasarkan rentang tanggal pilihan
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setOrderChartMode('composed')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  orderChartMode === 'composed'
                    ? 'bg-[#013684] text-white shadow-xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                Bar + Tren SLA (%)
              </button>
              <button
                type="button"
                onClick={() => setOrderChartMode('bar')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  orderChartMode === 'bar'
                    ? 'bg-[#013684] text-white shadow-xs'
                    : 'text-[#5B6B85] hover:text-[#0F1B33]'
                }`}
              >
                Perbandingan Bar
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Date Range Picker & Granularity Controls for Order Trend */}
        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F1B33]">
              <Calendar className="w-3.5 h-3.5 text-[#013684]" />
              <span>Rentang Tanggal Tren Order:</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Tanggal Mulai Tren Order"
                value={startDate}
                max={endDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
              />
              <span className="text-xs font-bold text-[#5B6B85]">s/d</span>
              <input
                type="date"
                aria-label="Tanggal Akhir Tren Order"
                value={endDate}
                min={startDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
              />
            </div>

            {/* Quick Date Range Presets */}
            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: '7 Hari', start: '2026-10-25', end: '2026-10-31', preset: 'Rentang Kustom' },
                { label: '1 Bulan', start: '2026-10-01', end: '2026-10-31', preset: 'Oktober 2026' },
                { label: '3 Bulan', start: '2026-08-01', end: '2026-10-31', preset: 'Rentang Kustom' },
                { label: '6 Bulan', start: '2026-05-01', end: '2026-10-31', preset: 'Rentang Kustom' },
                { label: 'YTD 2026', start: '2026-01-01', end: '2026-10-31', preset: 'Tahun Berjalan 2026' },
              ].map((q) => {
                const isSelected = startDate === q.start && endDate === q.end;
                return (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => applyQuickDateRange(q.start, q.end, q.preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#013684] text-white border-[#013684]'
                        : 'bg-white text-[#5B6B85] border-[#E3E8F0] hover:text-[#0F1B33]'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interval Grouping Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#5B6B85]">Interval:</span>
            <select
              value={trendGranularity}
              onChange={(e) =>
                setTrendGranularity(
                  e.target.value as 'otomatis' | 'harian' | 'mingguan' | 'bulanan'
                )
              }
              className="text-xs px-2.5 py-1.5 rounded-lg border border-[#E3E8F0] bg-white font-bold text-[#0F1B33]"
            >
              <option value="otomatis">Otomatis (Sesuai Rentang)</option>
              <option value="harian">Harian</option>
              <option value="mingguan">Mingguan</option>
              <option value="bulanan">Bulanan</option>
            </select>
          </div>
        </div>

        {/* Summary KPI Strip for Order Trend */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
            <span className="text-[11px] font-bold text-[#5B6B85] block">
              Total Order ({monthlyOrderSummary.bucketCount} Periode)
            </span>
            <span className="text-lg font-extrabold text-[#013684] font-mono">
              {monthlyOrderSummary.totalAll.toLocaleString('id-ID')} Order
            </span>
            <span className="text-[10px] text-[#5B6B85] block mt-0.5">
              Periode terakhir ({monthlyOrderSummary.latestMonth}): {monthlyOrderSummary.latestTotal} Order
            </span>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
            <span className="text-[11px] font-bold text-emerald-900 block">
              Order Selesai ({monthlyOrderSummary.bucketCount} Periode)
            </span>
            <span className="text-lg font-extrabold text-emerald-700 font-mono">
              {monthlyOrderSummary.completedAll.toLocaleString('id-ID')} Order
            </span>
            <span className="text-[10px] text-emerald-800 block mt-0.5">
              Periode terakhir ({monthlyOrderSummary.latestMonth}): {monthlyOrderSummary.latestCompleted} Selesai
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200">
            <span className="text-[11px] font-bold text-amber-900 block">
              Selisih / Batal &amp; Tertunda
            </span>
            <span className="text-lg font-extrabold text-amber-700 font-mono">
              {monthlyOrderSummary.uncompletedAll.toLocaleString('id-ID')} Order
            </span>
            <span className="text-[10px] text-amber-800 block mt-0.5">
              Termasuk penjadwalan ulang &amp; tidak terlayani
            </span>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-200">
            <span className="text-[11px] font-bold text-[#013684] block">
              Rasio Penyelesaian Rata-rata
            </span>
            <span className="text-lg font-extrabold text-[#013684] font-mono">
              {monthlyOrderSummary.avgRate}%
            </span>
            <span className="text-[10px] text-emerald-700 font-semibold block mt-0.5">
              Capaian {monthlyOrderSummary.latestMonth}: {monthlyOrderSummary.latestRate}%
            </span>
          </div>
        </div>

        {/* Recharts Container */}
        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            {orderChartMode === 'composed' ? (
              <ComposedChart
                data={monthlyOrderTrendData}
                margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" vertical={false} />
                <XAxis
                  dataKey="bulan"
                  tick={{ fontSize: 11, fill: '#5B6B85', fontWeight: 700 }}
                  axisLine={{ stroke: '#E3E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#5B6B85' }}
                  axisLine={false}
                  tickLine={false}
                  name="Jumlah Order"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[80, 100]}
                  unit="%"
                  tick={{ fontSize: 11, fill: '#D97706' }}
                  axisLine={false}
                  tickLine={false}
                  name="Rasio Selesai"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E3E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 4px 12px rgba(15, 27, 51, 0.08)',
                  }}
                  formatter={(value: any, name: any) => {
                    if (name === 'Rasio Penyelesaian (%)') return [`${value}%`, String(name)];
                    return [`${value} Order`, String(name)];
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '8px' }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="totalOrder"
                  name="Total Order"
                  fill="#013684"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
                <Bar
                  yAxisId="left"
                  dataKey="orderSelesai"
                  name="Order Selesai"
                  fill="#12A150"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="completionRate"
                  name="Rasio Penyelesaian (%)"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#F59E0B', strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            ) : (
              <BarChart
                data={monthlyOrderTrendData}
                margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" vertical={false} />
                <XAxis
                  dataKey="bulan"
                  tick={{ fontSize: 11, fill: '#5B6B85', fontWeight: 700 }}
                  axisLine={{ stroke: '#E3E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#5B6B85' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E3E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 4px 12px rgba(15, 27, 51, 0.08)',
                  }}
                  formatter={(value: any, name: any) => [`${value} Order`, String(name)]}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '8px' }}
                />
                <Bar
                  dataKey="totalOrder"
                  name="Total Order"
                  fill="#013684"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
                <Bar
                  dataKey="orderSelesai"
                  name="Order Selesai"
                  fill="#12A150"
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
                <Bar
                  dataKey="selisihOrder"
                  name="Batal / Tidak Terlayani"
                  fill="#EF4444"
                  radius={[6, 6, 0, 0]}
                  barSize={20}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* =======================================================================
          TAB 1 CONTENT: PEMANFAATAN
         ======================================================================= */}
      {(activeTab === 'semua_full' || activeTab === 'pemanfaatan') && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Rata-rata Utilisasi Kendaraan</span>
              <span className="text-2xl font-extrabold text-[#013684] block mt-1">83,4%</span>
              <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                Target Korporat: 80% – 85%
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Rata-rata Utilisasi Driver</span>
              <span className="text-2xl font-extrabold text-[#0F1B33] block mt-1">79,8%</span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                Rata-rata 35,2 jam/minggu
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-xs">
              <span className="text-xs font-bold text-amber-900">Kendaraan Jarang Dipakai</span>
              <span className="text-2xl font-extrabold text-amber-700 block mt-1">2 Unit</span>
              <span className="text-[11px] text-amber-800 font-semibold mt-1 block">
                W 8921 UY (29%) &amp; AG 3901 VI (22%)
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-red-200 bg-red-50/40 shadow-xs">
              <span className="text-xs font-bold text-red-900">Permintaan Tidak Terlayani</span>
              <span className="text-2xl font-extrabold text-[#EE020E] block mt-1">
                {Math.max(1, Math.round(7 * filterMultiplier))} Order
              </span>
              <span className="text-[11px] text-red-800 font-semibold mt-1 block">
                3,6% dari total permintaan masuk
              </span>
            </div>
          </div>

          {/* Charts Grid: Bar Chart & Line Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Grafik Batang: Utilisasi per Kendaraan & Driver */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F1B33]">
                    Grafik Batang: Utilisasi per Kendaraan &amp; Driver (%)
                  </h3>
                  <p className="text-xs text-[#5B6B85]">
                    Perbandingan jam operasional kendaraan terhadap beban jam kerja pengemudi utama
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 text-[#013684]">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#013684]" /> Kendaraan
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Driver
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {utilizationBarData.map((row) => {
                  const isLow = row.vehicleUtil < 35;
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#0F1B33]">{row.label}</span>
                          <span className="text-[11px] text-[#5B6B85]">• {row.driverName}</span>
                          {isLow && (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                              Jarang Dipakai
                            </span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-[#013684]">
                          Unit {row.vehicleUtil}% | Driver {row.driverUtil}%
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isLow ? 'bg-amber-500' : 'bg-[#013684]'
                            }`}
                            style={{ width: `${row.vehicleUtil}%` }}
                          />
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${row.driverUtil}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grafik Garis: Tren Utilisasi Mingguan & Permintaan Tidak Terlayani */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Grafik Garis: Tren Utilisasi &amp; Order Tidak Terlayani
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Pergerakan tingkat utilisasi 6 pekan terakhir vs permintaan tidak terlayani
                </p>

                {/* SVG Line Chart */}
                <div className="mt-4 pt-2">
                  <svg viewBox="0 0 360 170" className="w-full h-44 overflow-visible">
                    {[20, 55, 90, 125].map((y, idx) => (
                      <g key={y}>
                        <line x1="28" y1={y} x2="345" y2={y} stroke="#E3E8F0" strokeDasharray="3 3" />
                        <text x="4" y={y + 3} fontSize="9" fill="#5B6B85">
                          {100 - idx * 20}%
                        </text>
                      </g>
                    ))}

                    {/* Line 1: Utilisasi Armada */}
                    <polyline
                      fill="none"
                      stroke="#013684"
                      strokeWidth="3"
                      points={utilizationLineTrend
                        .map((d, i) => `${45 + i * 58},${140 - d.utilArmada * 1.15}`)
                        .join(' ')}
                    />
                    {/* Line 2: Utilisasi Driver */}
                    <polyline
                      fill="none"
                      stroke="#12A150"
                      strokeWidth="2.5"
                      strokeDasharray="5 3"
                      points={utilizationLineTrend
                        .map((d, i) => `${45 + i * 58},${140 - d.utilDriver * 1.15}`)
                        .join(' ')}
                    />

                    {utilizationLineTrend.map((d, i) => {
                      const cx = 45 + i * 58;
                      const cy1 = 140 - d.utilArmada * 1.15;
                      const cy2 = 140 - d.utilDriver * 1.15;
                      return (
                        <g key={d.period}>
                          <circle cx={cx} cy={cy1} r="4" fill="#013684" />
                          <text x={cx - 8} y={cy1 - 8} fontSize="9" fontWeight="bold" fill="#013684">
                            {d.utilArmada}%
                          </text>
                          <circle cx={cx} cy={cy2} r="3.5" fill="#12A150" />
                          <text x={cx - 12} y="158" fontSize="10" fontWeight="bold" fill="#5B6B85">
                            {d.period}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Unserved Requests Breakdown Box */}
              <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold text-red-900">
                  <span>Analisis Permintaan Tidak Terlayani (7 Order):</span>
                  <span className="font-mono">Turun 42%</span>
                </div>
                <p className="text-[11px] text-red-800">
                  • <b>4 Order:</b> Bentrok jam puncak 08:00 WIB (disarankan geser jadwal 30 menit).
                </p>
                <p className="text-[11px] text-red-800">
                  • <b>3 Order:</b> Muatan melebihi kapasitas truk tersedia (dialihkan ke vendor sewa).
                </p>
              </div>
            </div>
          </div>

          {/* Tabel Drill-Down Pemanfaatan */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC]">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Tabel Drill-Down Pemanfaatan Kendaraan, Driver &amp; Permintaan Tidak Terlayani
                </h3>
                <p className="text-[11px] text-[#5B6B85]">
                  Klik baris untuk membuka rincian drill-down rute, jam aktif, dan rekomendasi realokasi
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#5B6B85] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drillSearch}
                  onChange={(e) => setDrillSearch(e.target.value)}
                  placeholder="Cari plat, driver, atau status..."
                  className="w-full text-xs pl-8 pr-3 py-1.5 rounded-xl border border-[#E3E8F0] bg-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">Unit / Kategori</th>
                    <th className="py-3 px-4 font-semibold">Driver Utama</th>
                    <th className="py-3 px-4 font-semibold">Lokasi Basis</th>
                    <th className="py-3 px-4 font-semibold">Utilisasi Unit</th>
                    <th className="py-3 px-4 font-semibold">Utilisasi Driver</th>
                    <th className="py-3 px-4 font-semibold">Total Trip &amp; Jam</th>
                    <th className="py-3 px-4 font-semibold">Status Analitik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {utilizationDrillRows
                    .filter(
                      (r) =>
                        !drillSearch ||
                        r.nopol.toLowerCase().includes(drillSearch.toLowerCase()) ||
                        r.driver.toLowerCase().includes(drillSearch.toLowerCase()) ||
                        r.model.toLowerCase().includes(drillSearch.toLowerCase())
                    )
                    .map((row) => {
                      const isExpanded = expandedRowId === row.id;
                      return (
                        <React.Fragment key={row.id}>
                          <tr
                            onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
                            className="hover:bg-[#F4F6FA] cursor-pointer transition-colors"
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4 text-[#013684]" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-[#5B6B85]" />
                                )}
                                <div>
                                  <span className="font-mono font-extrabold text-[#013684] block">
                                    {row.nopol}
                                  </span>
                                  <span className="text-[11px] text-[#5B6B85]">{row.model}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{row.driver}</td>
                            <td className="py-3.5 px-4 text-[#5B6B85]">{row.location}</td>
                            <td className="py-3.5 px-4 font-mono font-extrabold text-[#013684]">
                              {row.utilVehicle}%
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                              {row.utilDriver}%
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-bold text-[#0F1B33]">{row.trips} Trip</span>
                              <span className="text-[11px] text-[#5B6B85] block">
                                {row.hoursActive} jam aktif
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  row.categoryStatus === 'Optimal'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : row.categoryStatus === 'Jarang Dipakai'
                                    ? 'bg-amber-50 text-amber-900 border border-amber-300'
                                    : 'bg-red-50 text-red-800 border border-red-200'
                                }`}
                              >
                                {row.categoryStatus}
                              </span>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-blue-50/40">
                              <td colSpan={7} className="px-6 py-3 text-xs text-[#0F1B33]">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <span>
                                    <strong className="text-[#013684]">Detail Drill-Down:</strong>{' '}
                                    {row.detailNote}
                                  </span>
                                  <span className="font-mono text-[11px] font-bold text-[#013684]">
                                    Order Tidak Terlayani Terkait: {row.unservedCount} Kasus
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 2 CONTENT: LAYANAN
         ======================================================================= */}
      {(activeTab === 'semua_full' || activeTab === 'layanan') && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">
                Rata-rata Waktu Request ke Penugasan
              </span>
              <span className="text-2xl font-extrabold text-[#013684] block mt-1">13,4 Menit</span>
              <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                Target SLA: &lt; 20 Menit
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Ketepatan Waktu Jemput</span>
              <span className="text-2xl font-extrabold text-emerald-700 block mt-1">98,3%</span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                Tiba di titik jemput ≥10 menit sebelum berangkat
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Persentase Order Disetujui</span>
              <span className="text-2xl font-extrabold text-[#0F1B33] block mt-1">96,4%</span>
              <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                3,6% Ditolak / Revisi Jadwal
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Penggabungan Rute (Multi-Trip)</span>
              <span className="text-2xl font-extrabold text-[#013684] block mt-1">18 Trip</span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                Menghemat 412 km jarak tempuh
              </span>
            </div>
          </div>

          {/* Charts Grid: Bar Chart & Line Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Grafik Batang: Waktu Request ke Penugasan & Ketepatan Jemput per Departemen */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Grafik Batang: Kecepatan Penugasan (Menit) &amp; Persentase Disetujui
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Rata-rata durasi sejak pemesan klik Ajukan hingga mendapatkan kendaraan &amp; driver
                </p>
              </div>

              <div className="space-y-3">
                {serviceBarData.map((row) => (
                  <div key={row.dept} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0F1B33]">{row.dept}</span>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="font-extrabold text-[#013684]">
                          SLA Penugasan: {row.reqToAssignMin} mnt
                        </span>
                        <span className="font-bold text-emerald-700">
                          Jemput: {row.onTimePickup}%
                        </span>
                        <span className="font-bold text-slate-700">
                          Disetujui: {row.approvalRate}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
                      <div
                        className="h-full bg-[#013684] rounded-l-full"
                        style={{ width: `${row.onTimePickup}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Grafik Garis: Tren Waktu Request ke Penugasan & Ketepatan Jemput */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Grafik Garis: Tren Waktu Penugasan (Menit) Mei–Okt 2026
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Penurunan waktu tunggu penugasan sejak implementasi Smart Assignment
                </p>

                <div className="mt-4 pt-2">
                  <svg viewBox="0 0 360 165" className="w-full h-44 overflow-visible">
                    {[25, 60, 95, 130].map((y, idx) => (
                      <g key={y}>
                        <line x1="30" y1={y} x2="345" y2={y} stroke="#E3E8F0" strokeDasharray="3 3" />
                        <text x="4" y={y + 3} fontSize="9" fill="#5B6B85">
                          {30 - idx * 7}m
                        </text>
                      </g>
                    ))}

                    <polyline
                      fill="none"
                      stroke="#EE020E"
                      strokeWidth="3"
                      points={serviceLineTrend
                        .map((d, i) => `${45 + i * 58},${140 - d.avgAssignMin * 4.2}`)
                        .join(' ')}
                    />

                    {serviceLineTrend.map((d, i) => {
                      const cx = 45 + i * 58;
                      const cy = 140 - d.avgAssignMin * 4.2;
                      return (
                        <g key={d.period}>
                          <circle cx={cx} cy={cy} r="4.5" fill="#EE020E" />
                          <text x={cx - 10} y={cy - 9} fontSize="9" fontWeight="bold" fill="#EE020E">
                            {d.avgAssignMin}m
                          </text>
                          <text x={cx - 10} y="155" fontSize="10" fontWeight="bold" fill="#5B6B85">
                            {d.period}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <strong>Peningkatan Layanan:</strong> Rata-rata waktu request ke penugasan membaik dari{' '}
                <strong>24 menit</strong> (Mei) menjadi <strong>13 menit</strong> (Oktober).
              </div>
            </div>
          </div>

          {/* Tabel Drill-Down Layanan */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC]">
              <h3 className="text-sm font-extrabold text-[#0F1B33]">
                Tabel Drill-Down SLA Layanan per Departemen &amp; Lokasi
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">Departemen</th>
                    <th className="py-3 px-4 font-semibold">Lokasi Basis</th>
                    <th className="py-3 px-4 font-semibold">Total Request</th>
                    <th className="py-3 px-4 font-semibold">Waktu Request ➔ Penugasan</th>
                    <th className="py-3 px-4 font-semibold">Ketepatan Jemput</th>
                    <th className="py-3 px-4 font-semibold">Persentase Disetujui</th>
                    <th className="py-3 px-4 font-semibold">Catatan Evaluasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {serviceDrillRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{row.dept}</td>
                      <td className="py-3.5 px-4 text-[#5B6B85]">{row.location}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#013684]">
                        {row.totalReq} Order
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#0F1B33]">
                        {row.avgReqToAssign}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                        {row.onTimePickupPct}%
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#013684]">
                        {row.approvedPct}% ({row.rejectedCount} ditolak)
                      </td>
                      <td className="py-3.5 px-4 text-[#5B6B85] max-w-xs">{row.detailNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 3 CONTENT: BIAYA
         ======================================================================= */}
      {(activeTab === 'semua_full' || activeTab === 'biaya') && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Rata-rata Biaya per KM</span>
              <span className="text-2xl font-extrabold text-[#013684] block mt-1">
                Rp 2.480 / km
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                Turun 6,2% berkat unit EV &amp; Hybrid
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Rata-rata Biaya per Trip</span>
              <span className="text-2xl font-extrabold text-[#0F1B33] block mt-1">
                Rp 182.500 / trip
              </span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                Termasuk BBM, E-Toll &amp; Parkir
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Total BBM, Tol &amp; Parkir</span>
              <span className="text-2xl font-extrabold text-[#EE020E] block mt-1">
                Rp {(54.8 * filterMultiplier).toFixed(1)} Jt
              </span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                BBM 71% • Tol 24% • Parkir 5%
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Konsumsi Rata-rata Armada</span>
              <span className="text-2xl font-extrabold text-emerald-700 block mt-1">
                12,4 km/L
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                Jaecoo J5 EV: 6,8 km/kWh
              </span>
            </div>
          </div>

          {/* Charts Grid: Bar Chart & Line Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Grafik Batang: Biaya BBM, Tol, Parkir per Departemen */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F1B33]">
                    Grafik Batang: Biaya BBM, Tol &amp; Parkir per Departemen (Juta Rp)
                  </h3>
                  <p className="text-xs text-[#5B6B85]">
                    Alokasi pengeluaran operasional berdasarkan Cost Center departemen pemesan
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 text-[#013684]">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#013684]" /> BBM
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Tol
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Parkir
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {costByDeptBarData.map((row) => {
                  const total = row.bbmJt + row.tolJt + row.parkirJt;
                  return (
                    <div key={row.dept} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0F1B33]">{row.dept}</span>
                        <span className="font-mono font-bold text-[#013684]">
                          Total Rp {total.toFixed(2)} Jt (Rp {row.costPerKm.toLocaleString('id-ID')}/km)
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                        <div
                          className="h-full bg-[#013684]"
                          style={{ width: `${(row.bbmJt / 16) * 100}%` }}
                          title={`BBM: Rp ${row.bbmJt} Jt`}
                        />
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${(row.tolJt / 16) * 100}%` }}
                          title={`Tol: Rp ${row.tolJt} Jt`}
                        />
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${(row.parkirJt / 16) * 100}%` }}
                          title={`Parkir: Rp ${row.parkirJt} Jt`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grafik Garis: km/L per Kendaraan vs Target Standar */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Grafik Garis: Efisiensi km/L per Kendaraan vs Target
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Perbandingan realisasi konsumsi bahan bakar per model terhadap standar pabrikan
                </p>

                <div className="mt-4 pt-2">
                  <svg viewBox="0 0 360 170" className="w-full h-44 overflow-visible">
                    {[20, 55, 90, 125].map((y, idx) => (
                      <g key={y}>
                        <line x1="28" y1={y} x2="348" y2={y} stroke="#E3E8F0" strokeDasharray="3 3" />
                        <text x="2" y={y + 3} fontSize="9" fill="#5B6B85">
                          {20 - idx * 5}
                        </text>
                      </g>
                    ))}

                    <polyline
                      fill="none"
                      stroke="#013684"
                      strokeWidth="3"
                      points={vehicleFuelEfficiencyLine
                        .map((d, i) => `${40 + i * 48},${140 - d.kml * 6.2}`)
                        .join(' ')}
                    />

                    {vehicleFuelEfficiencyLine.map((d, i) => {
                      const cx = 40 + i * 48;
                      const cy = 140 - d.kml * 6.2;
                      return (
                        <g key={d.unit}>
                          <circle cx={cx} cy={cy} r="4" fill="#013684" />
                          <text x={cx - 10} y={cy - 8} fontSize="8.5" fontWeight="bold" fill="#013684">
                            {d.kml}
                          </text>
                          <text x={cx - 16} y="156" fontSize="8.5" fontWeight="bold" fill="#5B6B85">
                            {d.unit.split(' ')[0]}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#013684]">
                <strong>Catatan Efisiensi:</strong> Seluruh unit memenuhi atau melampaui standar km/L pabrikan berkat kepatuhan servis preventif tepat waktu.
              </div>
            </div>
          </div>

          {/* Tabel Drill-Down Biaya */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC]">
              <h3 className="text-sm font-extrabold text-[#0F1B33]">
                Tabel Drill-Down Biaya per KM, per Trip, BBM, Tol &amp; Parkir per Departemen
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">Departemen &amp; Armada</th>
                    <th className="py-3 px-4 font-semibold">Realisasi km/L</th>
                    <th className="py-3 px-4 font-semibold">Biaya BBM</th>
                    <th className="py-3 px-4 font-semibold">Biaya Tol</th>
                    <th className="py-3 px-4 font-semibold">Biaya Parkir</th>
                    <th className="py-3 px-4 font-semibold">Biaya / KM</th>
                    <th className="py-3 px-4 font-semibold">Biaya / Trip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {costDrillRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#0F1B33] block">{row.dept}</span>
                        <span className="text-[11px] text-[#5B6B85]">{row.unitSample}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                        {row.kmlActual}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0F1B33]">
                        Rp {row.bbmRp.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#0F1B33]">
                        Rp {row.tolRp.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#5B6B85]">
                        Rp {row.parkirRp.toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#013684]">
                        Rp {row.costPerKm.toLocaleString('id-ID')}/km
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#0F1B33]">
                        Rp {row.costPerTrip.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 4 CONTENT: PERAWATAN
         ======================================================================= */}
      {(activeTab === 'semua_full' || activeTab === 'perawatan') && (
        <div className="space-y-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Kepatuhan Checksheet Harian</span>
              <span className="text-2xl font-extrabold text-emerald-700 block mt-1">96,8%</span>
              <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                Wajib P2H sebelum jam 07:30 WIB
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Jumlah Temuan NG (Not Good)</span>
              <span className="text-2xl font-extrabold text-[#EE020E] block mt-1">12 Temuan</span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                2 Kritis • 4 Berat • 6 Sedang/Ringan
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Backlog Work Order (WO)</span>
              <span className="text-2xl font-extrabold text-amber-600 block mt-1">5 SPK Aktif</span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                1 Menunggu Sparepart • 4 Dalam Proses
              </span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
              <span className="text-xs font-bold text-[#5B6B85]">Jumlah Jatuh Tempo (&lt;30 Hari)</span>
              <span className="text-2xl font-extrabold text-[#013684] block mt-1">8 Item</span>
              <span className="text-[11px] text-[#5B6B85] mt-1 block">
                STNK, KIR Dishub, Asuransi &amp; Servis KM
              </span>
            </div>
          </div>

          {/* Charts Grid: Bar Chart & Line Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Grafik Batang: Kepatuhan Checksheet, Temuan NG, Backlog WO per Lokasi */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Grafik Batang: Kepatuhan Checksheet Pagi (%) &amp; Distribusi Temuan NG per Plant
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Evaluasi kedisiplinan inspeksi P2H pengemudi dan jumlah temuan kerusakan
                </p>
              </div>

              <div className="space-y-3.5">
                {maintenanceBarData.map((row) => (
                  <div
                    key={row.pool}
                    title={`${row.pool}: Kepatuhan Checksheet Harian ${row.checksheetPct}% • Temuan NG: ${row.temuanNg} item • Backlog WO: ${row.backlogWo} SPK`}
                    className="space-y-1.5 p-2 -mx-2 rounded-xl hover:bg-[#F8FAFC] transition-colors group relative cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0F1B33] group-hover:text-[#013684]">{row.pool}</span>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="font-extrabold text-emerald-700">
                          Checksheet Harian: {row.checksheetPct}%
                        </span>
                        <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold">
                          Temuan NG: {row.temuanNg}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold">
                          Backlog WO: {row.backlogWo}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#013684] font-bold">
                          Jatuh Tempo: {row.jatuhTempo}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 group-hover:bg-[#013684] transition-colors rounded-full"
                        style={{ width: `${row.checksheetPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Daily Checksheet Pre-Trip & Post-Trip Summary Box */}
              <div className="pt-3 border-t border-[#E3E8F0] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 block">
                    Kepatuhan Harian Hari Ini
                  </span>
                  <span className="text-base font-extrabold text-emerald-900 mt-0.5 block">
                    21 / 24 Selesai (87,5%)
                  </span>
                  <span className="text-[10px] text-emerald-700">20 Tepat Waktu · 1 Terlambat</span>
                </div>
                <div className="p-3 rounded-xl bg-red-50/70 border border-red-200">
                  <span className="text-[10px] font-bold uppercase text-[#EE020E] block">
                    Temuan NG Kritis (Blokir)
                  </span>
                  <span className="text-base font-extrabold text-[#EE020E] mt-0.5 block">
                    2 Unit Diblokir
                  </span>
                  <span className="text-[10px] text-red-800">Colt FE71 (Ban NG) &amp; Hilux (Rem NG)</span>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                  <span className="text-[10px] font-bold uppercase text-[#013684] block">
                    Total Temuan NG (7 Hari)
                  </span>
                  <span className="text-base font-extrabold text-[#013684] mt-0.5 block">
                    12 Item NG Tercatat
                  </span>
                  <span className="text-[10px] text-[#5B6B85]">Otomatis terhubung ke Defect Ticket</span>
                </div>
              </div>
            </div>

            {/* Grafik Garis: Tren Penurunan Temuan NG & Backlog WO */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1B33]">
                  Grafik Garis: Tren Temuan NG &amp; Backlog WO (Mei–Okt)
                </h3>
                <p className="text-xs text-[#5B6B85]">
                  Penurunan insiden kerusakan mendadak seiring naiknya kepatuhan checksheet harian
                </p>

                <div className="mt-4 pt-2">
                  <svg viewBox="0 0 360 165" className="w-full h-44 overflow-visible">
                    {[25, 60, 95, 130].map((y, idx) => (
                      <g key={y}>
                        <line x1="28" y1={y} x2="345" y2={y} stroke="#E3E8F0" strokeDasharray="3 3" />
                        <text x="4" y={y + 3} fontSize="9" fill="#5B6B85">
                          {20 - idx * 5}
                        </text>
                      </g>
                    ))}

                    {/* Temuan NG Line */}
                    <polyline
                      fill="none"
                      stroke="#EE020E"
                      strokeWidth="3"
                      points={maintenanceLineTrend
                        .map((d, i) => `${45 + i * 58},${140 - d.ngCount * 5.5}`)
                        .join(' ')}
                    />
                    {/* Backlog WO Line */}
                    <polyline
                      fill="none"
                      stroke="#F5A524"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                      points={maintenanceLineTrend
                        .map((d, i) => `${45 + i * 58},${140 - d.backlog * 5.5}`)
                        .join(' ')}
                    />

                    {maintenanceLineTrend.map((d, i) => {
                      const cx = 45 + i * 58;
                      const cyNg = 140 - d.ngCount * 5.5;
                      const cyWo = 140 - d.backlog * 5.5;
                      return (
                        <g key={d.period} className="cursor-pointer">
                          <title>{`${d.period} 2026: Jumlah Temuan NG = ${d.ngCount} item | Backlog WO = ${d.backlog} SPK`}</title>
                          <circle cx={cx} cy={cyNg} r="4.5" fill="#EE020E" />
                          <text x={cx - 6} y={cyNg - 8} fontSize="9" fontWeight="bold" fill="#EE020E">
                            {d.ngCount}
                          </text>
                          <circle cx={cx} cy={cyWo} r="3.5" fill="#F5A524" />
                          <text x={cx - 10} y="155" fontSize="10" fontWeight="bold" fill="#5B6B85">
                            {d.period}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0]">
                <span className="text-[#EE020E]">● Garis Merah: Jumlah Temuan NG</span>
                <span className="text-amber-600">● Garis Kuning: Backlog Work Order</span>
              </div>
            </div>
          </div>

          {/* Tabel Drill-Down Perawatan */}
          <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC]">
              <h3 className="text-sm font-extrabold text-[#0F1B33]">
                Tabel Drill-Down Kepatuhan Checksheet, Temuan NG, Backlog WO &amp; Jatuh Tempo
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">Lokasi Pool / Plant</th>
                    <th className="py-3 px-4 font-semibold">Jumlah Unit</th>
                    <th className="py-3 px-4 font-semibold">Kepatuhan Checksheet</th>
                    <th className="py-3 px-4 font-semibold">Jumlah Temuan NG</th>
                    <th className="py-3 px-4 font-semibold">Backlog WO</th>
                    <th className="py-3 px-4 font-semibold">Jumlah Jatuh Tempo</th>
                    <th className="py-3 px-4 font-semibold">Rincian Drill-Down</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0]">
                  {maintenanceDrillRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F4F6FA]">
                      <td className="py-3.5 px-4 font-bold text-[#0F1B33]">{row.pool}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#013684]">
                        {row.unitsCount} Unit
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-emerald-700">
                        {row.checksheetCompliance}%
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#EE020E]">
                        {row.ngFindings} Temuan NG
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-700">
                        {row.woBacklog} WO
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#013684]">
                        {row.dueItemsCount} Dokumen/Servis
                      </td>
                      <td className="py-3.5 px-4 text-[#5B6B85] max-w-xs">{row.detailNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 5 CONTENT: TUGAS TAK TERDUGA
          (Jumlah per bulan, per departemen pemberi, per urgensi, per warna dampak,
           segmen terpisah KM/jam/biaya, dan alasan terbanyak)
         ======================================================================= */}
      {(activeTab === 'semua_full' || activeTab === 'tugas_tak_terduga') &&
        (() => {
          const totalUnexpected = unexpectedTasks.length;
          const greenCount = unexpectedTasks.filter((t) => t.impactColor === 'HIJAU').length;
          const yellowCount = unexpectedTasks.filter((t) => t.impactColor === 'KUNING').length;
          const redCount = unexpectedTasks.filter((t) => t.impactColor === 'MERAH').length;
          const emergencyCount = unexpectedTasks.filter((t) => t.isEmergencyLane).length;

          const totalSeparateKm = unexpectedTasks.reduce((s, t) => s + t.extraDistanceKm, 0);
          const totalSeparateMinutes = unexpectedTasks.reduce((s, t) => s + t.extraDurationMinutes, 0);
          const totalSeparateCostRp = unexpectedTasks.reduce(
            (s, t) => s + t.estimatedCostRp,
            0
          );

          const monthlyUnexpectedTrend = [
            { month: 'Mei 2026', total: 9, hijau: 6, kuning: 2, merah: 1 },
            { month: 'Jun 2026', total: 11, hijau: 7, kuning: 3, merah: 1 },
            { month: 'Jul 2026', total: 14, hijau: 9, kuning: 3, merah: 2 },
            { month: 'Agu 2026', total: 12, hijau: 8, kuning: 3, merah: 1 },
            { month: 'Sep 2026', total: 15, hijau: 10, kuning: 3, merah: 2 },
            { month: 'Okt 2026', total: totalUnexpected, hijau: greenCount, kuning: yellowCount, merah: redCount },
          ];

          const deptStats = [
            { dept: 'Produksi Casting & Breaklining', count: 5, pct: 31, extraKm: 64 },
            { dept: 'PPIC & Gudang Logistik', count: 4, pct: 25, extraKm: 82 },
            { dept: 'Quality Assurance (QA/QC)', count: 3, pct: 19, extraKm: 39 },
            { dept: 'Procurement & Purchasing', count: 2, pct: 13, extraKm: 28 },
            { dept: 'Direksi / Plant Manager (Darurat)', count: 2, pct: 12, extraKm: 33 },
          ];

          const urgencyStats = [
            {
              label: 'Biasa (Normal Searah)',
              count: unexpectedTasks.filter((t) => t.urgency === 'Biasa').length,
              badge: 'bg-blue-100 text-[#013684]',
              desc: 'Titipan sampel/dokumen searah rute pulang kendaraan',
            },
            {
              label: 'Mendesak (Urgent Operasional)',
              count: unexpectedTasks.filter((t) => t.urgency === 'Mendesak').length,
              badge: 'bg-amber-100 text-amber-900',
              desc: 'Kebutuhan sparepart/tooling lini produksi atau dokumen kepabeanan',
            },
            {
              label: 'Darurat (Jalur Darurat Manager+)',
              count: unexpectedTasks.filter((t) => t.urgency === 'Darurat').length,
              badge: 'bg-red-100 text-[#EE020E]',
              desc: 'Line-stop recovery atau penjemputan auditor/tamu OEM mendadak',
            },
          ];

          const topReasons = [
            {
              rank: 1,
              reason: 'Titip ambil sampel uji lab / produk dari Plant tujuan ke Surabaya',
              cases: 5,
              share: '31%',
              typicalColor: 'HIJAU',
              recommendation: 'Pertahankan sisipan searah karena menghemat pengiriman unit baru.',
            },
            {
              rank: 2,
              reason: 'Tambahan muatan produk jadi / bahan baku melebihi rencana manifest awal',
              cases: 4,
              share: '25%',
              typicalColor: 'MERAH',
              recommendation: 'Wajib alihkan ke unit truk kandidat terdekat jika melebihi kapasitas.',
            },
            {
              rank: 3,
              reason: 'Pengambilan sparepart / komponen mold mendadak dari vendor lokal',
              cases: 3,
              share: '19%',
              typicalColor: 'KUNING',
              recommendation: 'Koordinasikan jadwal pickup vendor sebelum pukul 10:00 WIB.',
            },
            {
              rank: 4,
              reason: 'Penjemputan mendadak tamu OEM / Direksi (Jalur Darurat)',
              cases: 2,
              share: '13%',
              typicalColor: 'KUNING',
              recommendation: 'Gunakan Jalur Darurat dengan pengakuan Manajerial IRGA Up < 24 jam.',
            },
            {
              rank: 5,
              reason: 'Pengantaran dokumen asli perbankan / bea cukai pelabuhan',
              cases: 2,
              share: '12%',
              typicalColor: 'HIJAU',
              recommendation: 'Dapat dialihkan ke unit kurir roda dua jika dokumen berukuran kecil.',
            },
          ];

          return (
            <div className="space-y-5">
              {/* Banner Pemisahan Perhitungan Segmen Tugas Tak Terduga */}
              <div className="bg-[#0A2457] text-white p-4 rounded-2xl border border-[#013684] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 block">
                    Akuntansi Operasional Terpisah (Prinsip Order Awal Terlindungi)
                  </span>
                  <h3 className="text-sm font-bold mt-0.5">
                    Pemisahan Beban KM, Jam Kerja &amp; Biaya Segmen Tugas Tak Terduga dari Order Utama
                  </h3>
                  <p className="text-xs text-blue-100 mt-0.5">
                    Seluruh segmen Tugas Tak Terduga dihitung tersendiri agar evaluasi SLA dan biaya Tugas Utama tidak terdistorsi.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs">
                    <span className="text-[10px] text-blue-200 block">Total KM Segmen Tambahan</span>
                    <strong className="text-sm font-mono text-amber-300">+{totalSeparateKm} km</strong>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs">
                    <span className="text-[10px] text-blue-200 block">Total Durasi Tambahan</span>
                    <strong className="text-sm font-mono text-white">
                      +{Math.floor(totalSeparateMinutes / 60)}j {totalSeparateMinutes % 60}m
                    </strong>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs">
                    <span className="text-[10px] text-blue-200 block">Biaya Segmen Tambahan</span>
                    <strong className="text-sm font-mono text-emerald-300">
                      Rp {totalSeparateCostRp.toLocaleString('id-ID')}
                    </strong>
                  </div>
                </div>
              </div>

              {/* KPI Row: Per Warna Dampak & Jalur Darurat */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-[#E3E8F0] shadow-xs">
                  <span className="text-xs font-bold text-[#5B6B85]">Total Tugas Tak Terduga (30 Hari)</span>
                  <span className="text-2xl font-extrabold text-[#013684] block mt-1">
                    {totalUnexpected} Kasus
                  </span>
                  <span className="text-[11px] text-[#5B6B85] mt-1 block">
                    4 aktif hari ini · 12 riwayat selesai/dialihkan
                  </span>
                </div>

                <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200 shadow-xs">
                  <span className="text-xs font-bold text-emerald-900">Dampak HIJAU (Searah / Aman)</span>
                  <span className="text-2xl font-extrabold text-emerald-700 block mt-1">
                    {greenCount} Kasus ({Math.round((greenCount / totalUnexpected) * 100)}%)
                  </span>
                  <span className="text-[11px] text-emerald-800 font-semibold mt-1 block">
                    ≤ 30 menit &amp; ≤ 15 km · Disetujui Staf/Admin GA
                  </span>
                </div>

                <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200 shadow-xs">
                  <span className="text-xs font-bold text-amber-900">Dampak KUNING (Geser Sebagian)</span>
                  <span className="text-2xl font-extrabold text-amber-700 block mt-1">
                    {yellowCount} Kasus ({Math.round((yellowCount / totalUnexpected) * 100)}%)
                  </span>
                  <span className="text-[11px] text-amber-800 font-semibold mt-1 block">
                    31–90 menit · Termasuk {emergencyCount} Jalur Darurat
                  </span>
                </div>

                <div className="bg-red-50/50 p-4 rounded-2xl border border-red-200 shadow-xs">
                  <span className="text-xs font-bold text-red-900">Dampak MERAH (Melebihi Kapasitas/Jam)</span>
                  <span className="text-2xl font-extrabold text-[#EE020E] block mt-1">
                    {redCount} Kasus ({Math.round((redCount / totalUnexpected) * 100)}%)
                  </span>
                  <span className="text-[11px] text-red-800 font-semibold mt-1 block">
                    Dialihkan ke kendaraan lain / keputusan Manajerial
                  </span>
                </div>
              </div>

              {/* Grid: Jumlah per Bulan + Jumlah per Departemen Pemberi + Per Urgensi */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Jumlah per Bulan */}
                <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F1B33]">
                      1. Jumlah Tugas Tak Terduga per Bulan
                    </h3>
                    <p className="text-xs text-[#5B6B85]">
                      Tren bulanan berdasarkan klasifikasi warna dampak (Mei – Oktober 2026)
                    </p>
                  </div>
                  <div className="space-y-3">
                    {monthlyUnexpectedTrend.map((m) => (
                      <div key={m.month} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#0F1B33]">{m.month}</span>
                          <span className="font-mono font-bold text-[#013684]">
                            {m.total} permintaan (H:{m.hijau} · K:{m.kuning} · M:{m.merah})
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-[#F4F6FA] overflow-hidden flex">
                          <div
                            style={{ width: `${(m.hijau / 18) * 100}%` }}
                            className="bg-emerald-500 h-full"
                            title={`HIJAU: ${m.hijau}`}
                          />
                          <div
                            style={{ width: `${(m.kuning / 18) * 100}%` }}
                            className="bg-amber-500 h-full"
                            title={`KUNING: ${m.kuning}`}
                          />
                          <div
                            style={{ width: `${(m.merah / 18) * 100}%` }}
                            className="bg-[#EE020E] h-full"
                            title={`MERAH: ${m.merah}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Per Departemen Pemberi */}
                <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F1B33]">
                      2. Per Departemen Pemberi Tugas
                    </h3>
                    <p className="text-xs text-[#5B6B85]">
                      Distribusi asal instruksi tugas mendadak ke lapangan
                    </p>
                  </div>
                  <div className="space-y-3">
                    {deptStats.map((d) => (
                      <div key={d.dept} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#0F1B33] truncate">{d.dept}</span>
                          <span className="font-mono font-bold text-[#013684]">
                            {d.count}x ({d.pct}%) · +{d.extraKm} km
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#F4F6FA] overflow-hidden">
                          <div
                            style={{ width: `${d.pct * 2.5}%` }}
                            className="h-full bg-[#013684] rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Per Urgensi */}
                <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-[#E3E8F0] shadow-xs space-y-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F1B33]">
                      3. Per Tingkat Urgensi
                    </h3>
                    <p className="text-xs text-[#5B6B85]">
                      Proporsi Biasa, Mendesak, dan Darurat
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {urgencyStats.map((u) => (
                      <div
                        key={u.label}
                        className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E3E8F0] space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${u.badge}`}>
                            {u.label}
                          </span>
                          <span className="text-sm font-extrabold text-[#0F1B33]">
                            {u.count} Kasus
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5B6B85]">{u.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tabel Alasan Terbanyak */}
              <div className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xs overflow-hidden">
                <div className="p-4 border-b border-[#E3E8F0] bg-[#F8FAFC] flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0F1B33]">
                      4. Analisis Alasan Terbanyak Tugas Tak Terduga &amp; Rekomendasi Pencegahan
                    </h3>
                    <p className="text-xs text-[#5B6B85]">
                      Evaluasi akar penyebab munculnya penugasan mendadak di tengah perjalanan
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E3E8F0] text-[#5B6B85] bg-[#F8FAFC]">
                        <th className="py-3 px-4 font-semibold">Peringkat</th>
                        <th className="py-3 px-4 font-semibold">Alasan / Keperluan Mendadak</th>
                        <th className="py-3 px-4 font-semibold">Frekuensi</th>
                        <th className="py-3 px-4 font-semibold">Porsi</th>
                        <th className="py-3 px-4 font-semibold">Dampak Dominan</th>
                        <th className="py-3 px-4 font-semibold">Rekomendasi Tindak Lanjut GA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8F0]">
                      {topReasons.map((r) => (
                        <tr key={r.rank} className="hover:bg-[#F4F6FA]">
                          <td className="py-3 px-4 font-mono font-extrabold text-[#013684]">
                            #{r.rank}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#0F1B33]">{r.reason}</td>
                          <td className="py-3 px-4 font-mono font-bold text-[#0F1B33]">
                            {r.cases} Kasus
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-[#013684]">
                            {r.share}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                r.typicalColor === 'HIJAU'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : r.typicalColor === 'KUNING'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {r.typicalColor}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#5B6B85]">{r.recommendation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

      {/* =======================================================================
          MODAL "JADWALKAN LAPORAN BULANAN KE EMAIL"
         ======================================================================= */}
      {isScheduleEmailOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsScheduleEmailOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E3E8F0] shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#013684] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-300" />
                <h3 className="text-sm font-bold">
                  Jadwalkan Pengiriman Laporan Bulanan ke Email
                </h3>
              </div>
              <button
                onClick={() => setIsScheduleEmailOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#0F1B33] mb-1">
                  Daftar Email Penerima (Pisahkan dengan koma)
                </label>
                <textarea
                  rows={2}
                  required
                  value={emailRecipients}
                  onChange={(e) => setEmailRecipients(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33] font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">
                    Waktu Pengiriman Otomatis
                  </label>
                  <select
                    value={scheduleDay}
                    onChange={(e) => setScheduleDay(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33] font-bold"
                  >
                    <option value="Setiap Tanggal 1 (07:00 WIB)">
                      Setiap Tanggal 1 (07:00 WIB)
                    </option>
                    <option value="Setiap Akhir Bulan (17:00 WIB)">
                      Setiap Akhir Bulan (17:00 WIB)
                    </option>
                    <option value="Setiap Hari Senin Pagi (Mingguan)">
                      Setiap Hari Senin Pagi (Mingguan)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#0F1B33] mb-1">Format Lampiran</label>
                  <select
                    value={scheduleFormat}
                    onChange={(e) =>
                      setScheduleFormat(
                        e.target.value as 'Excel & PDF' | 'PDF Eksekutif' | 'Excel Raw Data'
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E3E8F0] text-[#0F1B33] font-bold"
                  >
                    <option value="Excel & PDF">Bundel Lengkap (Excel &amp; PDF)</option>
                    <option value="PDF Eksekutif">Ringkasan Eksekutif (PDF)</option>
                    <option value="Excel Raw Data">Tabel Drill-Down (Excel .xlsx)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0F1B33] mb-1.5">
                  Modul Analitik yang Disertakan:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Pemanfaatan', 'Layanan', 'Biaya', 'Perawatan'].map((t) => {
                    const checked = includedTabs.includes(t);
                    return (
                      <label
                        key={t}
                        className="flex items-center gap-2 p-2.5 rounded-xl border border-[#E3E8F0] bg-[#F8FAFC] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setIncludedTabs((prev) =>
                              checked ? prev.filter((item) => item !== t) : [...prev, t]
                            )
                          }
                          className="rounded text-[#013684]"
                        />
                        <span className="font-bold text-[#0F1B33]">Tab {t}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-[#E3E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsScheduleEmailOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E3E8F0] text-[#5B6B85] font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#013684] hover:bg-[#0A2457] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Simpan Jadwal Email</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
