import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  AuditAksiLPro,
  AuditEntitasLPro,
  AuditLogLProItem,
  DemoEmployeeUser,
  PublishNotificationPayload,
  SharedPersonalNotification,
  SlipGaji,
} from '../types/lpro';
import {
  DEMO_EMPLOYEE_USERS,
  INITIAL_SLIP_GAJI_SEED,
  getSlipUntukPengguna as getSlipUntukPenggunaFromSeed,
} from '../data/lproSeed';

export interface SessionContextValue {
  currentUser: DemoEmployeeUser | null;
  users: DemoEmployeeUser[];
  login: (nik: string) => void;
  logout: () => void;
  updateUsersList: React.Dispatch<React.SetStateAction<DemoEmployeeUser[]>>;
  // Layanan Payroll & Personel (Mandiri Pegawai) & Layanan Bersama
  slipGajiList: SlipGaji[];
  getSlipUntukPengguna: (nik: string | null | undefined) => SlipGaji[];
  sharedNotifications: SharedPersonalNotification[];
  publishNotification: (payload: PublishNotificationPayload) => SharedPersonalNotification;
  markPersonalNotificationRead: (id: string) => void;
  publishNewPeriodSlipForCurrentUser: () => SlipGaji | null;
  sharedAuditLogs: AuditLogLProItem[];
  recordSharedAuditLog: (params: {
    aksi: AuditAksiLPro;
    entitas: AuditEntitasLPro;
    id_entitas: string;
    ringkasan_perubahan: string;
  }) => void;
  // State global Mode Fokus untuk modul L-PRO
  isFocusMode: boolean;
  setIsFocusMode: React.Dispatch<React.SetStateAction<boolean>>;
}

const SESSION_STORAGE_KEY = 'lpro_demo_session_user_nik';

const INITIAL_PERSONAL_NOTIFICATIONS: SharedPersonalNotification[] = DEMO_EMPLOYEE_USERS.map(
  (user) => ({
    id: `notif-slip-${user.nik}-2026-10`,
    modul: 'payroll_personel_saya',
    ke_nik: user.nik,
    judul: 'Slip Gaji Periode Oktober 2026 Tersedia',
    isi: `Slip gaji periode 2026-10 untuk ${user.nama} (${user.nik}) telah terbit dan siap diunduh.`,
    tautan: '/payroll-personel-saya/slip-gaji-saya',
    waktu: '2026-10-25 09:00',
    sudah_dibaca: false,
  })
);

export const SessionContext = createContext<SessionContextValue | undefined>(
  undefined
);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [users, setUsers] = useState<DemoEmployeeUser[]>(DEMO_EMPLOYEE_USERS);
  const [slipGajiList, setSlipGajiList] = useState<SlipGaji[]>(INITIAL_SLIP_GAJI_SEED);
  const [allPersonalNotifications, setAllPersonalNotifications] = useState<
    SharedPersonalNotification[]
  >(INITIAL_PERSONAL_NOTIFICATIONS);
  const [sharedAuditLogs, setSharedAuditLogs] = useState<AuditLogLProItem[]>([]);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);

  const [currentUserNik, setCurrentUserNik] = useState<string | null>(() => {
    try {
      const savedNik = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (savedNik && DEMO_EMPLOYEE_USERS.some((u) => u.nik === savedNik)) {
        return savedNik;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const currentUser =
    currentUserNik !== null
      ? users.find((u) => u.nik === currentUserNik) || null
      : null;

  useEffect(() => {
    try {
      if (currentUserNik) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, currentUserNik);
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUserNik]);

  const login = (nik: string) => {
    const found = users.find((u) => u.nik === nik);
    if (found) {
      setCurrentUserNik(found.nik);
    }
  };

  const logout = () => {
    setCurrentUserNik(null);
  };

  // Satu-satunya fungsi akses slip gaji pengguna (tanpa fallback ke pengguna lain)
  const getSlipUntukPengguna = useCallback(
    (nik: string | null | undefined): SlipGaji[] => {
      return getSlipUntukPenggunaFromSeed(nik, slipGajiList);
    },
    [slipGajiList]
  );

  // Layanan notifikasi bersama: hanya ke nik pemilik
  const publishNotification = useCallback(
    (payload: PublishNotificationPayload): SharedPersonalNotification => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const waktu = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate()
      )} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const newNotif: SharedPersonalNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        modul: payload.modul,
        ke_nik: payload.ke_nik,
        judul: payload.judul,
        isi: payload.isi,
        tautan: payload.tautan,
        waktu,
        sudah_dibaca: false,
      };
      setAllPersonalNotifications((prev) => [newNotif, ...prev]);
      return newNotif;
    },
    []
  );

  const markPersonalNotificationRead = useCallback((id: string) => {
    setAllPersonalNotifications((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, sudah_dibaca: true } : item
      )
    );
  }, []);

  // Filter notifikasi hanya untuk ke_nik milik sesi aktif
  const sharedNotifications = useMemo(() => {
    if (!currentUser?.nik) return [];
    return allPersonalNotifications.filter((n) => n.ke_nik === currentUser.nik);
  }, [allPersonalNotifications, currentUser?.nik]);

  // Terbitkan slip periode baru untuk pengguna aktif dan panggil publishNotification
  const publishNewPeriodSlipForCurrentUser = useCallback((): SlipGaji | null => {
    if (!currentUser) return null;
    const existing = getSlipUntukPenggunaFromSeed(currentUser.nik, slipGajiList);
    const latest = existing[0];
    const nextPeriode = existing.some((s) => s.periode === '2026-11')
      ? '2026-12'
      : '2026-11';
    const nextLabel =
      nextPeriode === '2026-11' ? 'November 2026' : 'Desember 2026';

    if (existing.some((s) => s.periode === nextPeriode)) {
      publishNotification({
        modul: 'payroll_personel_saya',
        ke_nik: currentUser.nik,
        judul: `Pengingat Slip Gaji Periode ${nextLabel}`,
        isi: `Slip gaji periode ${nextPeriode} untuk NIK ${currentUser.nik} tersedia di menu Slip Gaji Saya.`,
        tautan: '/payroll-personel-saya/slip-gaji-saya',
      });
      return existing.find((s) => s.periode === nextPeriode) || null;
    }

    const gaji_pokok = latest ? latest.gaji_pokok : 6750000;
    const tunjangan = latest ? latest.tunjangan : 1650000;
    const lembur = latest ? latest.lembur : 750000;
    const potongan_bpjs = latest ? latest.potongan_bpjs : 270000;
    const potongan_pph21 = latest ? latest.potongan_pph21 : 320000;
    const take_home_pay =
      gaji_pokok + tunjangan + lembur - potongan_bpjs - potongan_pph21;

    const newSlip: SlipGaji = {
      id: `slip-${currentUser.nik}-${nextPeriode}`,
      nik: currentUser.nik,
      periode: nextPeriode,
      periode_label: nextLabel,
      gaji_pokok,
      tunjangan,
      lembur,
      potongan_bpjs,
      potongan_pph21,
      take_home_pay,
      status: 'Terbit',
      tanggal_terbit: `${nextPeriode}-25`,
      label_demo: 'DATA DEMO',
    };

    setSlipGajiList((prev) => [newSlip, ...prev]);

    publishNotification({
      modul: 'payroll_personel_saya',
      ke_nik: currentUser.nik,
      judul: `Slip Gaji Periode ${nextLabel} Tersedia`,
      isi: `Slip gaji periode ${nextPeriode} milik ${currentUser.nama} (${currentUser.nik}) telah diterbitkan.`,
      tautan: '/payroll-personel-saya/slip-gaji-saya',
    });

    return newSlip;
  }, [currentUser, slipGajiList, publishNotification]);

  // Layanan audit_log bersama (termasuk pencatatan AKSES_DITOLAK oleh route guard)
  const recordSharedAuditLog = useCallback(
    (params: {
      aksi: AuditAksiLPro;
      entitas: AuditEntitasLPro;
      id_entitas: string;
      ringkasan_perubahan: string;
    }) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const waktu = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate()
      )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
        now.getSeconds()
      )}`;
      const entry: AuditLogLProItem = {
        id: `audit-shared-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        waktu,
        nik_pengguna: currentUser?.nik ?? 'ANONIM',
        nama_pengguna: currentUser?.nama ?? 'Pengguna Tidak Dikenal',
        role_pengguna: currentUser?.role ?? 'KARYAWAN',
        aksi: params.aksi,
        entitas: params.entitas,
        id_entitas: params.id_entitas,
        ringkasan_perubahan: params.ringkasan_perubahan,
      };
      setSharedAuditLogs((prev) => [entry, ...prev]);
    },
    [currentUser]
  );

  return (
    <SessionContext.Provider
      value={{
        currentUser,
        users,
        login,
        logout,
        updateUsersList: setUsers,
        slipGajiList,
        getSlipUntukPengguna,
        sharedNotifications,
        publishNotification,
        markPersonalNotificationRead,
        publishNewPeriodSlipForCurrentUser,
        sharedAuditLogs,
        recordSharedAuditLog,
        isFocusMode,
        setIsFocusMode,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = (): SessionContextValue => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};

