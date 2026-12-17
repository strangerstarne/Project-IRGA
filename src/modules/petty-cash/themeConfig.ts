// =============================================================================
// KONFIGURASI TERPUSAT PALET WARNA & IDENTITAS PERUSAHAAN
// Sistem Kas Kecil (Petty Cash) — PT Indoprima Gemilang
// =============================================================================

export const PETTY_CASH_THEME = {
  primaryNavy: '#1E40AF', // MY IPG Primary Hover / Deep Corporate Blue (--lpro-primary-hover)
  brandBlue: '#1D4ED8', // MY IPG Primary Corporate Blue (--lpro-primary)
  sidebarBg: '#FFFFFF', // MY IPG Surface (--lpro-surface)
  sidebarActiveBg: '#1D4ED8', // MY IPG Active Pill (--lpro-primary)
  sidebarHoverBg: '#EFF6FF', // MY IPG Primary Tint (--lpro-primary-tint)
  appCanvasBg: '#F4F7FB', // MY IPG Canvas Background (--lpro-bg)
  headerGradient: 'linear-gradient(135deg, #1E40AF 0%, #1D4ED8 60%, #0284C7 100%)',
  company: {
    name: 'PT Indoprima Gemilang',
    shortName: 'MY IPG',
    appTitle: 'Sistem Kas Kecil (Petty Cash)',
    appSubtitle: 'MY IPG — General Affairs (GA Operational) & Finance Accounting',
    address: 'Jl. Gardu Induk PLN No. 5, Margomulyo, Surabaya — Jawa Timur',
    logoText: 'IPG',
    defaultToday: '02/11/2026', // DD/MM/YYYY
    defaultTodayIso: '2026-11-02', // YYYY-MM-DD
  },
  colors: {
    primary: '#1D4ED8', // --lpro-primary
    primaryHover: '#1E40AF', // --lpro-primary-hover
    primaryLight: '#EFF6FF', // --lpro-primary-tint
    primaryBorder: '#E5E9F2', // --lpro-border
    secondary: '#0F172A', // --lpro-text-title
    surface: '#FFFFFF', // --lpro-surface
    background: '#F4F7FB', // --lpro-bg
    border: '#E5E9F2', // --lpro-border
    textMain: '#0F172A', // --lpro-text-title
    textBody: '#334155', // --lpro-text-body
    textMuted: '#64748B', // --lpro-text-muted
    info: '#0284C7', // --lpro-info
    infoBg: '#E0F2FE', // --lpro-info-tint
    debitPositive: '#047857', // --lpro-success
    debitBg: '#ECFDF5', // --lpro-success-tint
    kreditWarning: '#B45309', // --lpro-warning
    kreditBg: '#FFFBEB', // --lpro-warning-tint
    danger: '#B91C1C', // --lpro-danger
    dangerBg: '#FEF2F2', // --lpro-danger-tint
  },
} as const;

export const COMPANY_METADATA = {
  companyName: PETTY_CASH_THEME.company.name,
  appTitle: PETTY_CASH_THEME.company.appTitle,
  logoPlaceholderText: PETTY_CASH_THEME.company.logoText,
  defaultSystemDate: PETTY_CASH_THEME.company.defaultToday,
  defaultDemoPassword: 'demo123',
} as const;
