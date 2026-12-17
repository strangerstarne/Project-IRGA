import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSignature,
  FileText,
  IdCard,
  LayoutDashboard,
  Lock,
  MapPin,
  Printer,
  Receipt,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { useRealtimeClock } from '../hooks/useNow';
import {
  DemoEmployeeUser,
  LPRO_ROLE_LABELS,
  PAYROLL_PERSONEL_MENU_REGISTRY,
  PayrollPersonelPageId,
  SlipGaji,
  hasLProPermission,
} from '../types/lpro';
import {
  getKontrakUntukPengguna,
  hitungSisaMasaKontrak,
} from '../data/lproSeed';

import { UserProfile } from '../types';

export interface PayrollPersonelSayaViewProps {
  initialPage?: PayrollPersonelPageId;
  embedded?: boolean;
  userProfile?: UserProfile;
  onBackToPortal?: () => void;
  onOpenKontrakSaya?: () => void;
  deepLinkSlipId?: string | null;
  onClearDeepLinkSlip?: () => void;
}

function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nominal);
}

export const PayrollPersonelSayaView: React.FC<PayrollPersonelSayaViewProps> = ({
  initialPage = 'ringkasan',
  embedded = false,
  userProfile,
  onBackToPortal,
  onOpenKontrakSaya,
  deepLinkSlipId = null,
  onClearDeepLinkSlip,
}) => {
  const realtimeClock = useRealtimeClock();
  const {
    currentUser: sessionUser,
    users,
    login,
    slipGajiList,
    getSlipUntukPengguna,
    sharedNotifications,
    markPersonalNotificationRead,
    publishNewPeriodSlipForCurrentUser,
    recordSharedAuditLog,
  } = useSession();

  const baseSessionUser = sessionUser ?? users[0] ?? null;

  const currentUser: DemoEmployeeUser | null = useMemo(() => {
    if (!userProfile || !baseSessionUser) return baseSessionUser;
    const matchedInSeed = users.find((u) => u.nik === userProfile.nik);
    if (matchedInSeed) return matchedInSeed;
    return {
      ...baseSessionUser,
      id: `user-${userProfile.nik.toLowerCase()}`,
      nik: userProfile.nik,
      nama: userProfile.name,
      jabatan: userProfile.roleTitle || baseSessionUser.jabatan,
      departemen: userProfile.department || baseSessionUser.departemen,
      email: userProfile.email || `${userProfile.nik.toLowerCase()}@indoprima.co.id`,
    };
  }, [userProfile, baseSessionUser, users]);

  useEffect(() => {
    if (!sessionUser && users.length > 0) {
      login(users[0].nik);
    }
  }, [sessionUser, users, login]);

  const [activePage, setActivePage] = useState<PayrollPersonelPageId>(initialPage);
  const [showNominal, setShowNominal] = useState<boolean>(false);
  const [selectedSlipId, setSelectedSlipId] = useState<string | null>(null);
  const [pdfPreviewSlip, setPdfPreviewSlip] = useState<SlipGaji | null>(null);
  const [routeGuardAlert, setRouteGuardAlert] = useState<{
    targetSlipId: string;
    ownerNik: string;
    message: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setActivePage(initialPage);
  }, [initialPage]);

  // Daftar menu dibangun dari satu sumber pusat (registry) + PERMISSIONS global tanpa cek role di komponen
  const visibleMenuItems = useMemo(() => {
    if (!currentUser) return [];
    return PAYROLL_PERSONEL_MENU_REGISTRY.filter((item) =>
      hasLProPermission(currentUser.role, item.permissionKey)
    );
  }, [currentUser]);

  // Satu-satunya sumber data slip gaji pengguna aktif (berdasarkan session.nik, tanpa fallback)
  const mySlips = useMemo(() => {
    if (!currentUser?.nik) return [];
    return getSlipUntukPengguna(currentUser.nik);
  }, [currentUser?.nik, getSlipUntukPengguna]);

  // Kontrak kerja milik pengguna aktif untuk ringkasan tautan ke Layanan Saya
  const myContracts = useMemo(() => {
    if (!currentUser?.nik) return [];
    return getKontrakUntukPengguna(currentUser.nik);
  }, [currentUser?.nik]);

  const latestSlip: SlipGaji | null = mySlips[0] ?? null;

  const activeSlip: SlipGaji | null = useMemo(() => {
    if (mySlips.length === 0) return null;
    if (selectedSlipId) {
      const found = mySlips.find((s) => s.id === selectedSlipId);
      if (found) return found;
    }
    return mySlips[0];
  }, [mySlips, selectedSlipId]);

  // Route Guard: validasi kepemilikan slip gaji (baik dari prop deepLinkSlipId maupun query ?slip=...)
  const verifyAndOpenSlipId = (targetId: string) => {
    if (!currentUser) return;
    const targetInAll = slipGajiList.find((s) => s.id === targetId);
    if (!targetInAll) {
      setRouteGuardAlert({
        targetSlipId: targetId,
        ownerNik: 'TIDAK_DIKETAHUI',
        message: `Slip gaji dengan ID "${targetId}" tidak ditemukan atau tidak valid.`,
      });
      return;
    }

    if (targetInAll.nik !== currentUser.nik) {
      recordSharedAuditLog({
        aksi: 'AKSES_DITOLAK',
        entitas: 'SLIP_GAJI',
        id_entitas: targetId,
        ringkasan_perubahan: `Route Guard memblokir percobaan akses deep link slip gaji ${targetId} milik NIK ${targetInAll.nik} oleh sesi ${currentUser.nama} (${currentUser.nik} / ${currentUser.role}).`,
      });
      setRouteGuardAlert({
        targetSlipId: targetId,
        ownerNik: targetInAll.nik,
        message: `Akses Ditolak oleh Route Guard: Slip gaji "${targetId}" adalah milik pegawai dengan NIK ${targetInAll.nik}. Sesuai kebijakan privasi Payroll & Personel (session.nik = ${currentUser.nik}), percobaan akses lintas NIK ini telah diblokir dan dicatat ke audit_log.`,
      });
      return;
    }

    setRouteGuardAlert(null);
    setSelectedSlipId(targetInAll.id);
    setActivePage('slip-gaji-saya');
  };

  useEffect(() => {
    if (deepLinkSlipId && currentUser) {
      verifyAndOpenSlipId(deepLinkSlipId);
      onClearDeepLinkSlip?.();
    }
  }, [deepLinkSlipId, currentUser?.nik]);

  useEffect(() => {
    if (!currentUser) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const slipParam = params.get('slip');
      if (slipParam) {
        verifyAndOpenSlipId(slipParam);
      }
    } catch {
      // ignore URL parse error
    }
  }, [currentUser?.nik]);

  // Reset pilihan slip saat ganti akun/NIK
  useEffect(() => {
    setSelectedSlipId(null);
    setShowNominal(false);
    setRouteGuardAlert(null);
  }, [currentUser?.nik]);

  // Cari contoh slip milik NIK lain untuk simulasi uji Route Guard (keamanan deep link)
  const otherUserSampleSlip = useMemo(() => {
    if (!currentUser?.nik) return null;
    return slipGajiList.find((s) => s.nik !== currentUser.nik) ?? null;
  }, [slipGajiList, currentUser?.nik]);

  const unreadPayrollNotifs = useMemo(() => {
    return sharedNotifications.filter(
      (n) => n.modul === 'payroll_personel_saya' && !n.sudah_dibaca
    );
  }, [sharedNotifications]);

  if (!currentUser || !hasLProPermission(currentUser.role, 'payroll_personel_saya')) {
    return null;
  }

  const renderMaskedAmount = (amount: number) => {
    return showNominal ? formatRupiah(amount) : 'Rp ••••••';
  };

  const handlePublishNewSlip = () => {
    const created = publishNewPeriodSlipForCurrentUser();
    if (created) {
      setSelectedSlipId(created.id);
      setToastMessage(
        `Slip gaji periode ${created.periode_label} (${created.periode}) diterbitkan & notifikasi dikirim ke NIK ${currentUser.nik}.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  const menuIconMap: Record<PayrollPersonelPageId, React.ReactNode> = {
    ringkasan: <LayoutDashboard className="w-4 h-4" />,
    'slip-gaji-saya': <Receipt className="w-4 h-4" />,
    'data-personel-saya': <IdCard className="w-4 h-4" />,
    'kehadiran-cuti': <CalendarClock className="w-4 h-4" />,
  };

  return (
    <div
      id="payroll_personel_saya"
      className={embedded ? 'lpro-theme space-y-6' : 'lpro-theme min-h-screen bg-lpro-bg pb-24'}
    >
      {/* Header Korporat saat dibuka mandiri dari Beranda MY IPG */}
      {!embedded && (
        <div className="bg-lpro-surface border-b border-lpro-border px-5 py-5 shadow-lpro-card">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                {onBackToPortal && (
                  <button
                    type="button"
                    onClick={onBackToPortal}
                    className="w-10 h-10 rounded-xl lpro-btn-secondary flex items-center justify-center"
                    title="Kembali ke Beranda MY IPG"
                  >
                    <ArrowLeft className="w-5 h-5 text-lpro-title" />
                  </button>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary">
                      MY IPG • LAYANAN MANDIRI PEGAWAI
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning">
                      DATA DEMO
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-semibold text-lpro-title tracking-tight mt-1">
                    Payroll &amp; Personel Saya
                  </h1>
                  <p className="text-sm text-lpro-muted mt-0.5">
                    Layanan mandiri slip gaji, profil personel, dan kehadiran khusus untuk sesi NIK{' '}
                    <span className="font-mono font-semibold text-lpro-title">{currentUser.nik}</span>
                  </p>
                </div>
              </div>

              {/* Simulasi Sesi Pengguna & Jam Realtime */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lpro-bg border border-lpro-border text-xs font-mono font-bold text-lpro-primary tabular-nums"
                  title={`Zona Waktu: ${realtimeClock.timezoneLabel}`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
                  <Clock className="w-3.5 h-3.5 text-lpro-primary shrink-0" />
                  <span>{realtimeClock.fullLabel}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 bg-lpro-bg border border-lpro-border rounded-xl px-3.5 py-2">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-lpro-title leading-tight">
                      {currentUser.nama}
                    </p>
                    <p className="text-xs text-lpro-muted font-mono">
                      {currentUser.nik} • {LPRO_ROLE_LABELS[currentUser.role]}
                    </p>
                  </div>
                  <AccountQuickSwitcher light />
                </div>
              </div>
            </div>

            {/* Navigasi Sub-Halaman dari Registry PAYROLL & PERSONEL */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-lpro-border">
              {visibleMenuItems.map((item) => {
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePage(item.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border transition-colors box-border ${
                      isActive
                        ? 'bg-lpro-primary-tint text-lpro-primary border-lpro-primary/20'
                        : 'text-lpro-body border-transparent hover:bg-lpro-bg'
                    }`}
                  >
                    <span className="shrink-0">{menuIconMap[item.id]}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sub-navigasi saat dirender di dalam L-PRO */}
      {embedded && (
        <div className="lpro-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-lpro-primary-tint flex items-center justify-center text-lpro-primary">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-lpro-primary bg-lpro-primary-tint px-2.5 py-0.5 rounded-full">
                  PAYROLL &amp; PERSONEL (MANDIRI)
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-lpro-warning bg-lpro-warning-tint px-2.5 py-0.5 rounded-full">
                  DATA DEMO
                </span>
              </div>
              <h2 className="text-base font-semibold text-lpro-title mt-0.5">
                Layanan Mandiri Pegawai — {currentUser.nama} ({currentUser.nik})
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AccountQuickSwitcher light />
            <div className="flex flex-wrap items-center gap-1.5">
              {visibleMenuItems.map((item) => {
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePage(item.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border transition-colors box-border ${
                      isActive
                        ? 'bg-lpro-primary-tint text-lpro-primary border-lpro-primary/25'
                        : 'lpro-btn-secondary'
                    }`}
                  >
                    <span className="shrink-0">{menuIconMap[item.id]}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className={embedded ? 'space-y-6' : 'max-w-6xl mx-auto px-4 sm:px-6 mt-6 space-y-6'}>
        {/* Toast feedback */}
        {toastMessage && (
          <div className="bg-lpro-success-tint border border-lpro-border text-lpro-success rounded-xl p-4 flex items-center justify-between gap-3 shadow-lpro-card">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4 text-lpro-success shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-lpro-success hover:opacity-80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Peringatan Route Guard jika ada percobaan deep link ke slip gaji NIK lain */}
        {routeGuardAlert && (
          <div className="bg-lpro-danger-tint border border-lpro-border rounded-xl p-4 sm:p-5 text-lpro-danger shadow-lpro-card">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-lpro-surface text-lpro-danger border border-lpro-border flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lpro-surface text-lpro-danger border border-lpro-border">
                      ROUTE GUARD • AKSES DITOLAK &amp; DICATAT KE AUDIT_LOG
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-lpro-danger mt-1">
                    Proteksi Kepemilikan Slip Gaji ({routeGuardAlert.targetSlipId})
                  </h3>
                  <p className="text-sm text-lpro-body mt-1 leading-relaxed">
                    {routeGuardAlert.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRouteGuardAlert(null)}
                className="p-1.5 rounded-lg text-lpro-danger hover:bg-lpro-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Banner Notifikasi Personal Payroll & Personel (Hanya untuk ke_nik === session.nik) */}
        {unreadPayrollNotifs.length > 0 && (
          <div className="bg-lpro-primary-tint border border-lpro-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-lpro-primary text-white flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-lpro-primary">
                    Notifikasi Pribadi ({unreadPayrollNotifs[0].ke_nik})
                  </span>
                  <span className="text-xs text-lpro-muted">
                    {unreadPayrollNotifs[0].waktu}
                  </span>
                </div>
                <p className="text-sm font-semibold text-lpro-title mt-0.5">
                  {unreadPayrollNotifs[0].judul}
                </p>
                <p className="text-sm text-lpro-body mt-0.5">
                  {unreadPayrollNotifs[0].isi}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  markPersonalNotificationRead(unreadPayrollNotifs[0].id);
                  setActivePage('slip-gaji-saya');
                }}
                className="px-3.5 py-2 rounded-lg lpro-btn-primary text-sm"
              >
                Buka Slip Gaji
              </button>
              <button
                type="button"
                onClick={() => markPersonalNotificationRead(unreadPayrollNotifs[0].id)}
                className="px-3 py-2 rounded-lg lpro-btn-secondary text-sm"
              >
                Tandai Dibaca
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* HALAMAN A: RINGKASAN                                              */}
        {/* ================================================================= */}
        {activePage === 'ringkasan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {/* 1. Kartu Slip Gaji Terbaru */}
              <div className="h-full min-w-0 lpro-kpi-card border-t-[3px] border-t-lpro-primary p-5 flex flex-col justify-between box-border">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center">
                        <Receipt className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                          SLIP GAJI TERBARU
                        </span>
                        <h3 className="text-base font-semibold text-lpro-title">
                          {latestSlip ? latestSlip.periode_label : 'Belum Ada Slip'}
                        </h3>
                      </div>
                    </div>
                    {latestSlip && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning">
                          {latestSlip.label_demo}
                        </span>
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-success-tint text-lpro-success">
                          {latestSlip.status}
                        </span>
                      </div>
                    )}
                  </div>

                  {latestSlip ? (
                    <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border space-y-2.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-lpro-muted">Periode Gaji</span>
                        <span className="font-mono font-semibold text-lpro-title">
                          {latestSlip.periode} ({latestSlip.periode_label})
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-lpro-muted">Status Pembayaran</span>
                        <span className="font-semibold text-lpro-success">
                          {latestSlip.status} • {latestSlip.tanggal_terbit}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-lpro-border flex items-center justify-between">
                        <div>
                          <span className="text-xs text-lpro-muted block">
                            Take Home Pay
                          </span>
                          <span className="text-lg font-semibold text-lpro-title lpro-kpi-value">
                            {renderMaskedAmount(latestSlip.take_home_pay)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowNominal((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg lpro-btn-secondary text-xs"
                        >
                          {showNominal ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Sembunyikan
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              Tampilkan
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-lpro-muted py-4">
                      Belum ada data slip gaji untuk NIK {currentUser.nik}.
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-lpro-border flex items-center justify-between gap-2">
                  <span className="text-xs text-lpro-muted">
                    Total {mySlips.length} periode tersedia
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePage('slip-gaji-saya')}
                    className="px-3.5 py-2 rounded-lg lpro-btn-primary text-sm"
                  >
                    Lihat Semua Slip Gaji
                  </button>
                </div>
              </div>

              {/* 2. Kartu Data Personel Singkat */}
              <div className="h-full min-w-0 lpro-kpi-card border-t-[3px] border-t-lpro-info p-5 flex flex-col justify-between box-border">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-lpro-info-tint text-lpro-info flex items-center justify-center">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                          DATA PERSONEL SINGKAT
                        </span>
                        <h3 className="text-base font-semibold text-lpro-title">
                          {currentUser.nama}
                        </h3>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary">
                      {currentUser.status_kerja}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between py-1.5 border-b border-lpro-border">
                      <span className="text-lpro-muted">NIK Pegawai</span>
                      <span className="font-mono font-semibold text-lpro-title">
                        {currentUser.nik}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-lpro-border">
                      <span className="text-lpro-muted">Jabatan / Level</span>
                      <span className="font-medium text-lpro-body text-right">
                        {currentUser.jabatan} ({currentUser.level_jabatan})
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-lpro-border">
                      <span className="text-lpro-muted">Departemen / Plant</span>
                      <span className="font-medium text-lpro-body">
                        {currentUser.departemen} • {currentUser.plant}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-lpro-muted">Tanggal Masuk</span>
                      <span className="font-mono font-medium text-lpro-body">
                        {currentUser.tanggal_masuk}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-lpro-border flex items-center justify-between gap-2">
                  <span className="text-xs text-lpro-muted">
                    Sumber: SessionContext ({currentUser.nik})
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePage('data-personel-saya')}
                    className="px-3.5 py-2 rounded-lg lpro-btn-secondary text-sm"
                  >
                    Detail Data Personel
                  </button>
                </div>
              </div>

              {/* 3. Kartu Tautan ke Kontrak Kerja di Layanan Saya */}
              <div className="h-full min-w-0 lpro-kpi-card border-t-[3px] border-t-lpro-success p-5 flex flex-col justify-between box-border">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-lpro-success-tint text-lpro-success flex items-center justify-center">
                        <FileSignature className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                          TAUTAN LAYANAN SAYA
                        </span>
                        <h3 className="text-base font-semibold text-lpro-title">
                          Kontrak Kerja Saya
                        </h3>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-success-tint text-lpro-success">
                      TERINTEGRASI
                    </span>
                  </div>

                  {myContracts[0] ? (
                    <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-lpro-muted">Nomor Kontrak</span>
                        <span className="font-mono font-semibold text-lpro-title">
                          {myContracts[0].nomor_kontrak}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-lpro-muted">Jenis &amp; Status</span>
                        <span className="font-semibold text-lpro-title">
                          {myContracts[0].jenis_kontrak} • {myContracts[0].status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-lpro-muted">Masa Berlaku</span>
                        <span className="font-medium text-lpro-body">
                          {hitungSisaMasaKontrak(myContracts[0]).label}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-lpro-muted py-3">
                      Lihat dokumen kontrak kerja resmi Anda pada menu Kontrak Saya di Layanan Saya.
                    </p>
                  )}
                  <p className="text-xs text-lpro-muted mt-3 leading-relaxed">
                    Dokumen perjanjian kerja dikelola terpusat pada menu{' '}
                    <span className="font-semibold text-lpro-body">Layanan Saya &rarr; Kontrak Saya</span>{' '}
                    tanpa duplikasi halaman.
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-lpro-border flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenKontrakSaya) {
                        onOpenKontrakSaya();
                      }
                    }}
                    className="w-full sm:w-auto px-4 py-2 rounded-lg lpro-btn-primary text-sm flex items-center justify-center gap-2"
                  >
                    <FileSignature className="w-4 h-4" />
                    <span>Buka Kontrak Saya di Layanan Saya</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* HALAMAN B: SLIP GAJI SAYA                                         */}
        {/* ================================================================= */}
        {activePage === 'slip-gaji-saya' && (
          <div className="space-y-6">
            {/* Bar Kontrol Privasi Nominal, Simulasi Notifikasi Slip Baru, dan Uji Route Guard */}
            <div className="lpro-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-lpro-title">
                    Daftar &amp; Rincian Slip Gaji Saya
                  </h3>
                  <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning">
                    DATA DEMO
                  </span>
                </div>
                <p className="text-sm text-lpro-muted mt-0.5">
                  Menampilkan khusus data slip gaji milik{' '}
                  <span className="font-semibold text-lpro-title">{currentUser.nama}</span> (
                  <span className="font-mono font-semibold text-lpro-primary">{currentUser.nik}</span>)
                  melalui <code className="text-xs bg-lpro-bg px-1.5 py-0.5 rounded border border-lpro-border">getSlipUntukPengguna(session.nik)</code>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowNominal((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg lpro-btn-secondary text-sm"
                >
                  {showNominal ? (
                    <>
                      <EyeOff className="w-4 h-4 text-lpro-muted" />
                      <span>Sembunyikan Nominal</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4 text-lpro-primary" />
                      <span>Tampilkan</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePublishNewSlip}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg lpro-btn-primary text-sm"
                  title="Simulasikan terbitnya slip gaji periode baru dan kirim notifikasi pribadi via publishNotification"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Simulasi Terbit Slip Periode Baru</span>
                </button>

                {otherUserSampleSlip && (
                  <button
                    type="button"
                    onClick={() => verifyAndOpenSlipId(otherUserSampleSlip.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-lpro-warning-tint text-lpro-warning text-xs font-bold transition-colors"
                    title="Uji Route Guard dengan mencoba mengakses deep link slip milik NIK lain"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Uji Deep Link NIK Lain ({otherUserSampleSlip.nik})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Kolom Kiri: Daftar Slip per Periode (Terbaru di Atas) */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted">
                    Periode Slip Gaji ({mySlips.length} Periode)
                  </span>
                  <span className="text-xs text-lpro-muted">Terbaru di atas</span>
                </div>

                {mySlips.map((slip) => {
                  const isSelected = activeSlip?.id === slip.id;
                  return (
                    <div
                      key={slip.id}
                      onClick={() => setSelectedSlipId(slip.id)}
                      className={`cursor-pointer lpro-card p-4 transition-colors box-border ${
                        isSelected
                          ? 'border-lpro-primary bg-lpro-primary-tint/35 ring-2 ring-lpro-primary/15'
                          : 'hover:border-lpro-primary'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-lpro-title lpro-heading">
                              {slip.periode_label}
                            </span>
                            <span className="text-xs font-mono font-medium text-lpro-muted bg-lpro-bg px-2 py-0.5 rounded border border-lpro-border">
                              {slip.periode}
                            </span>
                          </div>
                          <p className="text-xs text-lpro-muted mt-0.5">
                            NIK: <span className="font-mono font-semibold text-lpro-body">{slip.nik}</span> • Terbit:{' '}
                            {slip.tanggal_terbit}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-success-tint text-lpro-success">
                            {slip.status}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning">
                            {slip.label_demo}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-lpro-border flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-lpro-muted block">
                            Take Home Pay
                          </span>
                          <span className="text-base font-semibold text-lpro-title lpro-kpi-value">
                            {renderMaskedAmount(slip.take_home_pay)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPdfPreviewSlip(slip);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg lpro-btn-secondary text-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh PDF</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Kolom Kanan: Detail Slip Gaji */}
              <div className="lg:col-span-7">
                {activeSlip ? (
                  <div className="lpro-kpi-card border-t-[3px] border-t-lpro-primary overflow-hidden">
                    <div className="bg-lpro-surface border-b border-lpro-border p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lpro-primary-tint text-lpro-primary">
                            RINCIAN SLIP GAJI RESMI
                          </span>
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lpro-warning-tint text-lpro-warning">
                            {activeSlip.label_demo}
                          </span>
                        </div>
                        <h4 className="text-lg font-semibold text-lpro-title mt-1">
                          Periode {activeSlip.periode_label} ({activeSlip.periode})
                        </h4>
                        <p className="text-sm text-lpro-muted">
                          {currentUser.nama} • NIK {activeSlip.nik} • {currentUser.jabatan}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowNominal((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg lpro-btn-secondary text-sm"
                        >
                          {showNominal ? (
                            <>
                              <EyeOff className="w-4 h-4" />
                              <span>Sembunyikan</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4" />
                              <span>Tampilkan</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPdfPreviewSlip(activeSlip)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg lpro-btn-primary text-sm"
                        >
                          <Download className="w-4 h-4" />
                          <span>Unduh PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6 space-y-6">
                      {/* Komponen Penghasilan */}
                      <div>
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-lpro-muted mb-3">
                          A. Komponen Penghasilan (Penerimaan)
                        </h5>
                        <div className="bg-lpro-bg rounded-xl border border-lpro-border divide-y divide-lpro-border text-sm">
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-lpro-body font-medium">
                              Gaji Pokok (<code className="text-xs">gaji_pokok</code>)
                            </span>
                            <span className="font-mono font-semibold text-lpro-title">
                              {renderMaskedAmount(activeSlip.gaji_pokok)}
                            </span>
                          </div>
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-lpro-body font-medium">
                              Tunjangan Jabatan &amp; Operasional (<code className="text-xs">tunjangan</code>)
                            </span>
                            <span className="font-mono font-semibold text-lpro-title">
                              {renderMaskedAmount(activeSlip.tunjangan)}
                            </span>
                          </div>
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-lpro-body font-medium">
                              Insentif / Lembur (<code className="text-xs">lembur</code>)
                            </span>
                            <span className="font-mono font-semibold text-lpro-title">
                              {renderMaskedAmount(activeSlip.lembur)}
                            </span>
                          </div>
                          <div className="p-3.5 flex items-center justify-between bg-lpro-primary-tint">
                            <span className="font-semibold text-lpro-title">
                              Total Penghasilan Bruto
                            </span>
                            <span className="font-mono font-bold text-lpro-primary">
                              {renderMaskedAmount(
                                activeSlip.gaji_pokok +
                                  activeSlip.tunjangan +
                                  activeSlip.lembur
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Komponen Potongan */}
                      <div>
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-lpro-muted mb-3">
                          B. Komponen Potongan
                        </h5>
                        <div className="bg-lpro-bg rounded-xl border border-lpro-border divide-y divide-lpro-border text-sm">
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-lpro-body font-medium">
                              Potongan BPJS Kesehatan &amp; Ketenagakerjaan (
                              <code className="text-xs">potongan_bpjs</code>)
                            </span>
                            <span className="font-mono font-semibold text-lpro-danger">
                              - {renderMaskedAmount(activeSlip.potongan_bpjs)}
                            </span>
                          </div>
                          <div className="p-3.5 flex items-center justify-between">
                            <span className="text-lpro-body font-medium">
                              Potongan Pajak Penghasilan PPh 21 (
                              <code className="text-xs">potongan_pph21</code>)
                            </span>
                            <span className="font-mono font-semibold text-lpro-danger">
                              - {renderMaskedAmount(activeSlip.potongan_pph21)}
                            </span>
                          </div>
                          <div className="p-3.5 flex items-center justify-between bg-lpro-danger-tint">
                            <span className="font-semibold text-lpro-title">
                              Total Potongan
                            </span>
                            <span className="font-mono font-bold text-lpro-danger">
                              -{' '}
                              {renderMaskedAmount(
                                activeSlip.potongan_bpjs + activeSlip.potongan_pph21
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Take Home Pay */}
                      <div className="bg-lpro-primary-tint border border-lpro-border rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-lpro-primary block">
                            GAJI BERSIH DITERIMA (TAKE HOME PAY)
                          </span>
                          <p className="text-sm text-lpro-body mt-0.5">
                            Status: <span className="font-semibold text-lpro-success">{activeSlip.status}</span> •
                            ID Slip: <span className="font-mono">{activeSlip.id}</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xl sm:text-2xl font-semibold text-lpro-title lpro-kpi-value">
                            {renderMaskedAmount(activeSlip.take_home_pay)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* HALAMAN C: DATA PERSONEL SAYA (READ-ONLY)                         */}
        {/* ================================================================= */}
        {activePage === 'data-personel-saya' && (
          <div className="lpro-card overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-lpro-border flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-lpro-primary-tint text-lpro-primary flex items-center justify-center">
                  <IdCard className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-lpro-title">
                      Data Personel Saya
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-lpro-bg text-lpro-muted border border-lpro-border">
                      <Lock className="w-3 h-3" />
                      Read-Only
                    </span>
                  </div>
                  <p className="text-sm text-lpro-muted mt-0.5">
                    Data diambil langsung dari SessionContext / tabel pengguna aktif ({currentUser.nik}).
                  </p>
                </div>
              </div>

              <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-lpro-primary-tint text-lpro-primary">
                Role Sesi: {LPRO_ROLE_LABELS[currentUser.role]}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    1. Nomor Induk Karyawan (nik)
                  </span>
                  <p className="text-sm font-mono font-semibold text-lpro-primary mt-1">
                    {currentUser.nik}
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    2. Nama Lengkap (nama)
                  </span>
                  <p className="text-sm font-semibold text-lpro-title mt-1">
                    {currentUser.nama}
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    3. Jabatan (jabatan)
                  </span>
                  <p className="text-sm font-semibold text-lpro-title mt-1 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-lpro-muted shrink-0" />
                    <span>{currentUser.jabatan}</span>
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    4. Level Jabatan (level_jabatan)
                  </span>
                  <p className="text-sm font-semibold text-lpro-title mt-1">
                    {currentUser.level_jabatan}
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    5. Departemen (departemen)
                  </span>
                  <p className="text-sm font-semibold text-lpro-title mt-1 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-lpro-muted shrink-0" />
                    <span>{currentUser.departemen}</span>
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    6. Plant / Lokasi Kerja (plant)
                  </span>
                  <p className="text-sm font-semibold text-lpro-title mt-1 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-lpro-muted shrink-0" />
                    <span>{currentUser.plant}</span>
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    7. Status Kerja (status_kerja)
                  </span>
                  <p className="text-sm font-semibold text-lpro-success mt-1 flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-lpro-success shrink-0" />
                    <span>{currentUser.status_kerja}</span>
                  </p>
                </div>

                <div className="bg-lpro-bg rounded-xl p-4 border border-lpro-border">
                  <span className="text-xs font-semibold uppercase tracking-wider text-lpro-muted block">
                    8. Tanggal Masuk (tanggal_masuk)
                  </span>
                  <p className="text-sm font-mono font-semibold text-lpro-title mt-1">
                    {currentUser.tanggal_masuk}
                  </p>
                </div>
              </div>

              <div className="mt-5 bg-lpro-primary-tint border border-lpro-border rounded-xl p-4 text-sm text-lpro-body flex flex-wrap items-center justify-between gap-3">
                <span>
                  Perubahan data administrasi kepegawaian diproses melalui Sub-Divisi Payroll &amp; Personnel IRGA berdasarkan dokumen resmi.
                </span>
                {onOpenKontrakSaya && (
                  <button
                    type="button"
                    onClick={onOpenKontrakSaya}
                    className="px-3.5 py-2 rounded-lg lpro-btn-secondary text-sm font-semibold"
                  >
                    Lihat Kontrak Kerja Saya &rarr;
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* HALAMAN D: KEHADIRAN & CUTI (EMPTY STATE "SEGERA HADIR")          */}
        {/* ================================================================= */}
        {activePage === 'kehadiran-cuti' && (
          <div className="lpro-card p-8 sm:p-12 text-center max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-xl bg-lpro-primary-tint text-lpro-primary flex items-center justify-center mx-auto mb-4">
              <CalendarClock className="w-8 h-8" />
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-lpro-primary-tint text-lpro-primary">
              <Sparkles className="w-3.5 h-3.5" />
              Segera hadir
            </span>
            <h3 className="text-lg font-semibold text-lpro-title mt-3">
              Modul Kehadiran &amp; Cuti Mandiri
            </h3>
            <p className="text-sm text-lpro-muted mt-2 leading-relaxed">
              Fitur rekapitulasi presensi harian, saldo cuti tahunan, dan pengajuan izin mandiri untuk{' '}
              <span className="font-semibold text-lpro-body">
                {currentUser.nama} ({currentUser.nik})
              </span>{' '}
              sedang dalam tahap integrasi mesin presensi korporat MY IPG.
            </p>
            <div className="mt-6 pt-5 border-t border-lpro-border flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setActivePage('ringkasan')}
                className="px-4 py-2 rounded-lg lpro-btn-primary text-sm"
              >
                Kembali ke Ringkasan
              </button>
              <button
                type="button"
                onClick={() => setActivePage('slip-gaji-saya')}
                className="px-4 py-2 rounded-lg lpro-btn-secondary text-sm"
              >
                Buka Slip Gaji Saya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Unduh / Cetak PDF Slip Gaji Resmi */}
      {pdfPreviewSlip && (
        <div className="fixed inset-0 z-50 bg-lpro-title/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="lpro-card max-w-lg w-full overflow-hidden">
            <div className="bg-lpro-surface border-b border-lpro-border px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-lpro-primary-tint text-lpro-primary flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-lpro-title">
                    Dokumen PDF Slip Gaji — {pdfPreviewSlip.periode_label}
                  </h4>
                  <p className="text-xs text-lpro-muted font-mono">
                    {pdfPreviewSlip.id}.pdf • {pdfPreviewSlip.label_demo}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPdfPreviewSlip(null)}
                className="p-1.5 rounded-lg text-lpro-muted hover:bg-lpro-bg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-lpro-border pb-3">
                <div>
                  <p className="font-semibold text-lpro-title">
                    PT INDOPRIMA GEMILANG — MY IPG PAYROLL
                  </p>
                  <p className="text-xs text-lpro-muted">
                    Slip Gaji Elektronik Pegawai (Rahasia &amp; Pribadi)
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-lpro-warning-tint text-lpro-warning font-bold text-[11px]">
                  {pdfPreviewSlip.label_demo}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-lpro-bg p-3 rounded-xl border border-lpro-border text-xs">
                <div>
                  <span className="text-lpro-muted block">Nama / NIK</span>
                  <span className="font-semibold text-lpro-title">
                    {currentUser.nama} ({pdfPreviewSlip.nik})
                  </span>
                </div>
                <div>
                  <span className="text-lpro-muted block">Periode</span>
                  <span className="font-semibold text-lpro-title">
                    {pdfPreviewSlip.periode_label} ({pdfPreviewSlip.periode})
                  </span>
                </div>
                <div>
                  <span className="text-lpro-muted block">Jabatan</span>
                  <span className="font-medium text-lpro-body">
                    {currentUser.jabatan} ({currentUser.level_jabatan})
                  </span>
                </div>
                <div>
                  <span className="text-lpro-muted block">Departemen / Plant</span>
                  <span className="font-medium text-lpro-body">
                    {currentUser.departemen} • {currentUser.plant}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-b border-lpro-border py-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-lpro-body">Gaji Pokok</span>
                  <span className="font-mono font-semibold text-lpro-title">
                    {formatRupiah(pdfPreviewSlip.gaji_pokok)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-lpro-body">Tunjangan</span>
                  <span className="font-mono font-semibold text-lpro-title">
                    {formatRupiah(pdfPreviewSlip.tunjangan)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-lpro-body">Lembur</span>
                  <span className="font-mono font-semibold text-lpro-title">
                    {formatRupiah(pdfPreviewSlip.lembur)}
                  </span>
                </div>
                <div className="flex justify-between text-lpro-danger pt-1">
                  <span>Potongan BPJS</span>
                  <span className="font-mono font-semibold">
                    - {formatRupiah(pdfPreviewSlip.potongan_bpjs)}
                  </span>
                </div>
                <div className="flex justify-between text-lpro-danger">
                  <span>Potongan PPh 21</span>
                  <span className="font-mono font-semibold">
                    - {formatRupiah(pdfPreviewSlip.potongan_pph21)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between bg-lpro-primary-tint p-3.5 rounded-xl border border-lpro-border">
                <span className="font-semibold text-lpro-title">TAKE HOME PAY</span>
                <span className="text-lg font-semibold text-lpro-primary lpro-kpi-value">
                  {formatRupiah(pdfPreviewSlip.take_home_pay)}
                </span>
              </div>
            </div>

            <div className="bg-lpro-bg px-5 py-3.5 border-t border-lpro-border flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPdfPreviewSlip(null)}
                className="px-4 py-2 rounded-lg lpro-btn-secondary text-sm"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg lpro-btn-primary text-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const AccountQuickSwitcher: React.FC<{ light?: boolean }> = () => {
  const { currentUser, users, login } = useSession();
  const active = currentUser ?? users[0];
  if (!active) return null;

  return (
    <select
      aria-label="Ganti Sesi Akun Demo"
      value={active.nik}
      onChange={(e) => login(e.target.value)}
      className="bg-lpro-surface text-lpro-title text-xs font-medium rounded-lg px-2.5 py-2 border border-lpro-border"
    >
      {users.map((u) => (
        <option key={u.nik} value={u.nik} className="text-lpro-title bg-lpro-surface">
          {u.nama} ({u.nik}) — {u.role}
        </option>
      ))}
    </select>
  );
};

