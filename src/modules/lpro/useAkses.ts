import { useMemo } from 'react';
import { useSession } from '../../context/SessionContext';
import {
  hasLProAction,
  hasLProPermission,
  LevelJabatan,
  LProActionType,
  LProPermissionKey,
  LProRole,
} from '../../types/lpro';

export type KategoriAksesLPro = 'penuh' | 'dashboard_saja' | 'kontrak_saya_saja';

export interface HasilUseAkses {
  nik: string;
  nama: string;
  jabatan: string;
  departemen: string;
  plant: string;
  role: LProRole;
  levelJabatan: LevelJabatan;
  isLoggedIn: boolean;
  isSanitized: boolean;
  levelAkses: KategoriAksesLPro;
  aksesPenuh: boolean;
  hanyaDashboard: boolean;
  hanyaKontrakSaya: boolean;
  canTambah: boolean;
  canPerpanjang: boolean;
  canRead: (fitur?: LProPermissionKey) => boolean;
  canCreate: (fitur?: LProPermissionKey) => boolean;
  canUpdate: (fitur?: LProPermissionKey) => boolean;
  canArchive: () => boolean;
  canRenew: () => boolean;
  canAcknowledge: () => boolean;
  canConfigurePolicy: () => boolean;
  canManageRoles: () => boolean;
  hasAction: (fitur: LProPermissionKey, aksi: LProActionType) => boolean;
}

/**
 * Evaluasi murni hak akses berdasarkan role dan levelJabatan (dapat diuji tanpa React DOM).
 */
export function evaluasiAksesLPro(
  role: LProRole = 'KARYAWAN',
  levelJabatan: LevelJabatan = 'OPERATOR'
): {
  levelAkses: KategoriAksesLPro;
  aksesPenuh: boolean;
  hanyaDashboard: boolean;
  hanyaKontrakSaya: boolean;
  canTambah: boolean;
  canPerpanjang: boolean;
} {
  const isIrLegalOperasional =
    (role === 'STAFF_IRLEGAL' || role === 'ADMIN_IRLEGAL') &&
    levelJabatan !== 'OPERATOR';
  const isManajerialAtauTop =
    role === 'MANAJERIAL_IRGA' ||
    role === 'TOP_MANAGEMENT' ||
    levelJabatan === 'MANAJER' ||
    levelJabatan === 'TOP';

  let levelAkses: KategoriAksesLPro = 'kontrak_saya_saja';
  if (isIrLegalOperasional) {
    levelAkses = 'penuh';
  } else if (isManajerialAtauTop) {
    levelAkses = 'dashboard_saja';
  }

  const aksesPenuh = levelAkses === 'penuh';
  const hanyaDashboard = levelAkses === 'dashboard_saja';
  const hanyaKontrakSaya = levelAkses === 'kontrak_saya_saja';
  const canTambah =
    aksesPenuh &&
    hasLProPermission(role, 'inventory_dokumen') &&
    hasLProAction(role, 'inventory_dokumen', 'create');
  const canPerpanjang =
    aksesPenuh &&
    hasLProPermission(role, 'inventory_dokumen') &&
    hasLProAction(role, 'inventory_dokumen', 'update');

  return {
    levelAkses,
    aksesPenuh,
    hanyaDashboard,
    hanyaKontrakSaya,
    canTambah,
    canPerpanjang,
  };
}

/**
 * 5) useAkses() membaca guard role + level yang sudah ada:
 *    - Staff/Admin IR-Legal = penuh
 *    - Manajerial & Top = Dashboard saja
 *    - Level pekerja = Kontrak Saya saja
 */
export function useAkses(): HasilUseAkses {
  const session = useSession();
  const user = session.currentUser;
  const role: LProRole = user?.role ?? 'KARYAWAN';
  const levelJabatan: LevelJabatan = user?.level_jabatan ?? 'OPERATOR';

  return useMemo<HasilUseAkses>(() => {
    const {
      levelAkses,
      aksesPenuh,
      hanyaDashboard,
      hanyaKontrakSaya,
      canTambah,
      canPerpanjang,
    } = evaluasiAksesLPro(role, levelJabatan);

    return {
      nik: user?.nik ?? '',
      nama: user?.nama ?? 'Pengguna Sesi',
      jabatan: user?.jabatan ?? '-',
      departemen: user?.departemen ?? '-',
      plant: user?.plant ?? 'Korporat',
      role,
      levelJabatan,
      isLoggedIn: Boolean(user),
      isSanitized: hanyaDashboard,
      levelAkses,
      aksesPenuh,
      hanyaDashboard,
      hanyaKontrakSaya,
      canTambah,
      canPerpanjang,
      canRead: (fitur: LProPermissionKey = 'inventory_dokumen') =>
        aksesPenuh ||
        (hasLProPermission(role, fitur) && hasLProAction(role, fitur, 'view')),
      canCreate: (fitur: LProPermissionKey = 'inventory_dokumen') =>
        aksesPenuh &&
        hasLProPermission(role, fitur) &&
        hasLProAction(role, fitur, 'create'),
      canUpdate: (fitur: LProPermissionKey = 'inventory_dokumen') =>
        aksesPenuh &&
        hasLProPermission(role, fitur) &&
        hasLProAction(role, fitur, 'update'),
      canArchive: () =>
        aksesPenuh &&
        hasLProPermission(role, 'hapus_arsip_dokumen') &&
        hasLProAction(role, 'hapus_arsip_dokumen', 'archive'),
      canRenew: () => canPerpanjang,
      canAcknowledge: () =>
        hasLProPermission(role, 'notifikasi_tenggat') &&
        hasLProAction(role, 'notifikasi_tenggat', 'acknowledge'),
      canConfigurePolicy: () =>
        aksesPenuh &&
        hasLProPermission(role, 'pengaturan_audit') &&
        hasLProAction(role, 'pengaturan_audit', 'update'),
      canManageRoles: () =>
        aksesPenuh &&
        hasLProPermission(role, 'kelola_role') &&
        hasLProAction(role, 'kelola_role', 'manage_role'),
      hasAction: (fitur: LProPermissionKey, aksi: LProActionType) =>
        hasLProPermission(role, fitur) && hasLProAction(role, fitur, aksi),
    };
  }, [user, role, levelJabatan]);
}
