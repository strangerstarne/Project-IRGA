import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { UserRole, ROLE_LABELS } from '../types';
import { useRealtimeClock } from '../hooks/useNow';
import {
  MY_IPG_INTEGRATED_ACCOUNTS,
  evaluateMyIpgSmartBrain,
} from '../utils/myIpgBrain';

interface LoginViewProps {
  onLogin?: (role: UserRole, username?: string) => void;
  onLoginSuccess?: (role: UserRole, username?: string) => void;
}

interface DemoAccount {
  username: string;
  email: string;
  nik: string;
  password: string;
  role: UserRole;
  roleLabel: string;
  personName: string;
  hasPettyCash: boolean;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  mute: () => void;
  playVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

export const DEMO_ACCOUNTS: DemoAccount[] = MY_IPG_INTEGRATED_ACCOUNTS.map((preset) => ({
  username: preset.username,
  email: preset.email,
  nik: preset.nik,
  password: preset.password,
  role: preset.role,
  roleLabel: `${preset.positionTitle} (${preset.levelBadge})`,
  personName: preset.personName,
  hasPettyCash: preset.pettyCashRole !== null,
}));

const REMEMBER_USER_STORAGE_KEY = 'my_ipg_remembered_identifier';
const YOUTUBE_VIDEO_ID = 'e4HFE2XAGkk';
const LOCAL_VIDEO_FALLBACK_SRC = '/assets/aistudio/indoprima_company_profile.mp4';

const START_SECONDS = 60; // Langsung mulai di menit ke-1 (60 detik)

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, onLoginSuccess }) => {
  const realtimeClock = useRealtimeClock();
  const [selectedRole, setSelectedRole] = useState<UserRole>('MANAJERIAL_IRGA_UP');
  const [username, setUsername] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBER_USER_STORAGE_KEY) || 'manager';
    } catch {
      return 'manager';
    }
  });
  const [password, setPassword] = useState('mgr12345');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_USER_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

  // Forgot Password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('');
  const [recoverySubmitted, setRecoverySubmitted] = useState(false);

  // Native-feeling video playback state (starts at 1:00 automatically without any click/button)
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [ytFailed, setYtFailed] = useState(false);

  const sendYtCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch {
      // Ignore postMessage errors
    }
  };

  useEffect(() => {
    let playerInstance: YTPlayerInstance | null = null;
    let loopCheckTimer: number | null = null;
    let revealTimeout: number | null = null;
    let isMounted = true;

    const handleMessage = (e: MessageEvent) => {
      if (!isMounted || typeof e.data !== 'string') return;
      try {
        const data = JSON.parse(e.data);
        if (data?.event === 'onReady') {
          sendYtCommand('mute');
          sendYtCommand('seekTo', [START_SECONDS, true]);
          sendYtCommand('playVideo');
        }
        if (
          data?.event === 'infoDelivery' &&
          data?.info &&
          (data.info.playerState === 1 ||
            (typeof data.info.currentTime === 'number' && data.info.currentTime > START_SECONDS + 0.3))
        ) {
          setIsVideoPlaying(true);
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    window.addEventListener('message', handleMessage);

    const initPlayer = () => {
      if (!isMounted || !iframeRef.current || !window.YT?.Player) return;

      try {
        playerInstance = new window.YT.Player(iframeRef.current, {
          videoId: YOUTUBE_VIDEO_ID,
          events: {
            onReady: (event) => {
              if (!isMounted) return;
              event.target.mute();
              event.target.seekTo(START_SECONDS, true);
              event.target.playVideo();

              // Seamless seek-before-end loop back to minute 1 (60s)
              loopCheckTimer = window.setInterval(() => {
                try {
                  const curr = event.target.getCurrentTime?.() || 0;
                  const dur = event.target.getDuration?.() || 0;
                  if (dur > START_SECONDS + 5 && curr >= dur - 2.2) {
                    event.target.seekTo(START_SECONDS, true);
                    event.target.playVideo();
                  } else if (curr > 0 && curr < START_SECONDS - 2) {
                    event.target.seekTo(START_SECONDS, true);
                    event.target.playVideo();
                  }
                } catch {
                  // Ignore transient player state queries
                }
              }, 400);
            },
            onStateChange: (event) => {
              if (!isMounted) return;
              if (event.data === 1) {
                // PLAYING: reveal smoothly once frames at minute 1 are actively rendering
                if (revealTimeout) window.clearTimeout(revealTimeout);
                revealTimeout = window.setTimeout(() => {
                  if (isMounted) setIsVideoPlaying(true);
                }, 300);
              } else if (event.data === 0 || event.data === 2 || event.data === -1 || event.data === 5) {
                // Auto-resume at minute 1 if ended, paused, or cued
                event.target.mute();
                const curr = event.target.getCurrentTime?.() || 0;
                if (curr < START_SECONDS || event.data === 0) {
                  event.target.seekTo(START_SECONDS, true);
                }
                event.target.playVideo();
              }
            },
            onError: () => {
              if (isMounted) setYtFailed(true);
            },
          },
        });
      } catch {
        // Fallback to postMessage autoplay if YT constructor fails
      }
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        initPlayer();
      };
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.head.appendChild(tag);
      }
    }

    return () => {
      isMounted = false;
      window.removeEventListener('message', handleMessage);
      if (loopCheckTimer) window.clearInterval(loopCheckTimer);
      if (revealTimeout) window.clearTimeout(revealTimeout);
      try {
        playerInstance?.destroy?.();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const resolveRoleByUserIdentifier = (inputUser: string): UserRole | null => {
    const u = inputUser.trim().toLowerCase();
    if (!u) return null;

    if (
      u === 'topmgmt' ||
      u === 'top management' ||
      u === 'direksi' ||
      u === 'dir.finance' ||
      u === 'dir.finance@indoprima.co.id' ||
      u === 'direksi@indoprima.co.id' ||
      u === 'ipg-0002' ||
      u === 'ipg-0005' ||
      u === 'gm' ||
      u === 'gm@indoprima.co.id' ||
      u === 'ipg-0015'
    ) {
      return 'TOP_MANAGEMENT';
    }
    if (
      u === 'manager' ||
      u === 'manajerial' ||
      u === 'manajerial irga up' ||
      u === 'manager@indoprima.co.id' ||
      u === 'ipg-0108' ||
      u === 'asman' ||
      u === 'asman.ga@indoprima.co.id' ||
      u === 'ipg-0214' ||
      u === 'kasi.keu' ||
      u === 'kasi keuangan' ||
      u === 'kasi.keu@indoprima.co.id' ||
      u === 'ipg-0312'
    ) {
      return 'MANAJERIAL_IRGA_UP';
    }
    if (
      u === 'irlegal' ||
      u === 'admin.irlegal' ||
      u === 'admin.irlegal@indoprima.co.id' ||
      u === 'ipg-21-0058' ||
      u === 'ir-legal' ||
      u === 'ir-legal staff' ||
      u === 'legal' ||
      u === 'ir.legal@indoprima.co.id' ||
      u === 'ipg-1420'
    ) {
      return 'IR_LEGAL_STAFF';
    }
    if (
      u === 'staf ga' ||
      u === 'siti.aminah' ||
      u === 'siti.aminah@indoprima.co.id' ||
      u === 'siti aminah' ||
      u === 'siti' ||
      u === 'eko.prasetyo' ||
      u === 'eko.prasetyo@indoprima.co.id' ||
      u === 'eko prasetyo' ||
      u === 'eko' ||
      u === 'ga' ||
      u === 'staf' ||
      u === 'staf.ga@indoprima.co.id' ||
      u === 'ipg-1890' ||
      u === 'ipg-1892'
    ) {
      return 'STAF_GA';
    }
    if (
      u === 'admin ga' ||
      u === 'admin' ||
      u === 'adminga' ||
      u === 'budi' ||
      u === 'budi.santoso' ||
      u === 'dedi.pratama' ||
      u === 'dedi.pratama@indoprima.co.id' ||
      u === 'dedi pratama' ||
      u === 'dedi' ||
      u === 'admin.ga@indoprima.co.id' ||
      u === 'ipg-0452' ||
      u === 'ipg-0455'
    ) {
      return 'ADMIN_GA';
    }
    if (
      u === 'driver' ||
      u === 'drv' ||
      u === 'driver@indoprima.co.id' ||
      u === 'drv-0891' ||
      u === 'nonstaf' ||
      u === 'hl' ||
      u === 'hl.slamet' ||
      u === 'hl.slamet@indoprima.co.id' ||
      u === 'hl-001' ||
      u === 'slamet' ||
      u === 'pekerjahl' ||
      u === 'ipg-9041'
    ) {
      return 'DRIVER';
    }
    if (
      u === 'purchasing' ||
      u === 'purchasing staff' ||
      u === 'procurement' ||
      u === 'indra' ||
      u === 'purchasing@indoprima.co.id' ||
      u === 'ipg-2104' ||
      u === 'pemesan' ||
      u === 'dimas' ||
      u === 'qa' ||
      u === 'user' ||
      u === 'pemesan@indoprima.co.id' ||
      u === 'ipg-3829'
    ) {
      return 'PEMESAN';
    }

    const exactAcct = DEMO_ACCOUNTS.find(
      (a) =>
        a.username.toLowerCase() === u ||
        a.email.toLowerCase() === u ||
        a.nik.toLowerCase() === u ||
        a.personName.toLowerCase().includes(u)
    );
    return exactAcct ? exactAcct.role : null;
  };

  const resolveRoleFromCredentials = (inputUser: string, inputPass: string): UserRole | null => {
    const p = inputPass.trim();
    if (!p) return null;
    return resolveRoleByUserIdentifier(inputUser);
  };

  const smartPreview = evaluateMyIpgSmartBrain(selectedRole, username);

  const triggerLogin = (roleToLogin: UserRole, userToUse?: string) => {
    const finalUser = (userToUse ?? username).trim() || 'manager';
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_USER_STORAGE_KEY, finalUser);
      } else {
        localStorage.removeItem(REMEMBER_USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }

    setTimeout(() => {
      setIsSubmitting(false);
      if (onLogin) {
        onLogin(roleToLogin, finalUser);
      } else if (onLoginSuccess) {
        onLoginSuccess(roleToLogin, finalUser);
      }
    }, 150);
  };

  const handleSelectDemoAccount = (acct: DemoAccount) => {
    setSelectedRole(acct.role);
    setUsername(acct.username);
    setPassword(acct.password);
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedRole = resolveRoleFromCredentials(username, password);
    if (!matchedRole) {
      setErrorMsg(
        'Username/Email atau kata sandi tidak sesuai. Silakan periksa kembali atau pilih akun resmi.'
      );
      return;
    }
    setSelectedRole(matchedRole);
    triggerLogin(matchedRole, username);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryIdentifier.trim()) return;
    setRecoverySubmitted(true);
  };

  return (
    <div className="min-h-screen w-full bg-[#1E2235] flex flex-col justify-between relative overflow-hidden select-none">
      {/* ================= NATIVE-LOOKING FULL-SCREEN BACKGROUND VIDEO LAYER ================= */}
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#1E2235]"
        aria-hidden="true"
      >
        {!ytFailed ? (
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.78vh] min-w-full h-[56.25vw] min-h-full scale-[1.38] [clip-path:inset(13%_5%_13%_5%)] pointer-events-none select-none transition-opacity duration-700 ease-out ${
              isVideoPlaying ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <iframe
              ref={iframeRef}
              id="ipg-native-bg-video"
              src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&disablekb=1&fs=0&start=${START_SECONDS}&loop=1&playlist=${YOUTUBE_VIDEO_ID}&enablejsapi=1`}
              title="PT Indoprima Gemilang Background"
              allow="autoplay; encrypted-media; picture-in-picture"
              tabIndex={-1}
              onLoad={() => {
                sendYtCommand('mute');
                sendYtCommand('seekTo', [START_SECONDS, true]);
                sendYtCommand('playVideo');
                window.setTimeout(() => {
                  sendYtCommand('mute');
                  sendYtCommand('playVideo');
                  setIsVideoPlaying(true);
                }, 650);
              }}
              onError={() => setYtFailed(true)}
              className="w-full h-full pointer-events-none border-0"
            />
          </div>
        ) : (
          <video
            src={LOCAL_VIDEO_FALLBACK_SRC}
            autoPlay
            loop
            muted
            playsInline
            onLoadedMetadata={(e) => {
              if (e.currentTarget.duration > START_SECONDS) {
                e.currentTarget.currentTime = START_SECONDS;
              }
              e.currentTarget.play().catch(() => {});
            }}
            className="w-full h-full object-cover"
          />
        )}

        {/* Deep Blue Contrast Scrim for WCAG AA Readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/80 via-[#0F2952]/65 to-[#0F172A]/90" />
      </div>

      {/* ================= MAIN CENTERED CONTENT ================= */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 sm:py-12 relative z-10 w-full">
        <div className="w-full max-w-md mx-auto flex flex-col items-center">
          {/* 1. Official PT Indoprima Gemilang Logo (Unchanged, Undistorted) */}
          <div className="bg-white px-5 py-3 rounded-2xl shadow-lg flex items-center justify-center mb-5">
            <img
              src="/assets/aistudio/logo_indoprima.png"
              alt="PT Indoprima Gemilang"
              className="h-10 sm:h-12 w-auto object-contain"
            />
          </div>

          {/* 2. Prominent Centered "MY IPG" Title */}
          <div className="text-center mb-6 sm:mb-8">
            <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)] leading-none">
              MY IPG
            </h1>
            <div className="h-1 w-16 bg-[#3B82F6] rounded-full mx-auto mt-3 mb-2.5" />
            <p className="text-xs sm:text-sm font-semibold text-white/90 tracking-wide">
              PT Indoprima Gemilang · Enterprise Employee Portal
            </p>
            <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] font-mono font-bold tabular-nums shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <Clock className="w-3.5 h-3.5 text-blue-200 shrink-0" />
              <span>{realtimeClock.fullLabel}</span>
            </div>
          </div>

          {/* 3. Simple, Clean & Professional Login Form Card */}
          <div className="w-full bg-white rounded-3xl shadow-[0_24px_60px_-12px_rgba(15,23,42,0.55)] border border-white/20 p-6 sm:p-8 text-[#0F172A]">
            <div className="mb-5 text-center">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0F172A]">
                Masuk ke Akun Anda
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Gunakan Username, Email Korporat, atau NIK Karyawan
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#2563EB]/30 text-[#1D4ED8] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Username / Email / NIK
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      const match = resolveRoleByUserIdentifier(e.target.value);
                      if (match) setSelectedRole(match);
                    }}
                    placeholder="username, email@indoprima.co.id, atau NIK"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-slate-600">Ingat Saya</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setRecoveryIdentifier(username);
                    setRecoverySubmitted(false);
                    setShowForgotModal(true);
                  }}
                  className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Lupa Kata Sandi?
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#1E40AF] via-[#1D4ED8] to-[#2563EB] hover:opacity-95 text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider shadow-[0_10px_24px_-6px_rgba(37,99,235,0.45)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                <span>
                  {isSubmitting
                    ? 'Memproses Autentikasi...'
                    : `Masuk (${smartPreview.matchedPreset.positionTitle})`}
                </span>
                <ArrowRight className="w-4 h-4 text-white" />
              </button>
            </form>

            {/* Supported Role / Demo Account Switcher */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDemoAccounts((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs font-bold text-[#0F172A] hover:text-[#2563EB] transition-colors cursor-pointer"
              >
                <span>Pilih Akun Karyawan Resmi ({DEMO_ACCOUNTS.length} Akses)</span>
                {showDemoAccounts ? (
                  <ChevronUp className="w-4 h-4 text-[#2563EB]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {showDemoAccounts && (
                <div className="mt-3 space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {DEMO_ACCOUNTS.map((acct) => {
                    const isSelected =
                      selectedRole === acct.role &&
                      username.trim().toLowerCase() === acct.username.toLowerCase();
                    return (
                      <div
                        key={acct.username}
                        onClick={() => handleSelectDemoAccount(acct)}
                        className={`min-w-0 px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer box-border ${
                          isSelected
                            ? 'bg-[#EFF6FF] border-[#2563EB] text-[#0F172A]'
                            : 'bg-slate-50 border-slate-200 hover:bg-[#EFF6FF]/60 text-[#0F172A]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono font-bold text-[#0F172A] shrink-0">
                              {acct.username}
                            </span>
                            <span className="text-slate-300 shrink-0">·</span>
                            <span className="text-[11px] font-semibold text-[#2563EB] truncate">
                              {acct.roleLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">{acct.personName}</p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 text-[#2563EB] shrink-0 transition-opacity ${
                              isSelected ? 'opacity-100 visible' : 'opacity-0 invisible'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectDemoAccount(acct);
                              triggerLogin(acct.role, acct.username);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[10px] font-bold transition-colors cursor-pointer shrink-0"
                          >
                            Masuk
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ================= FORGOT PASSWORD MODAL ================= */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#1E40AF] via-[#1D4ED8] to-[#2563EB] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-white" />
                <div>
                  <h3 className="text-sm font-extrabold">Pemulihan Kata Sandi MY IPG</h3>
                  <p className="text-[11px] text-white/85">
                    PT Indoprima Gemilang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {recoverySubmitted ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs leading-relaxed">
                    <p className="font-extrabold">Permintaan Reset Kata Sandi Terkirim</p>
                    <p className="mt-1">
                      Instruksi pemulihan untuk akun{' '}
                      <span className="font-mono font-bold">{recoveryIdentifier}</span> telah
                      diteruskan ke email korporat PT Indoprima Gemilang.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    Kembali ke Halaman Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="space-y-3.5">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Masukkan Username, Email Korporat (<span className="font-mono">@indoprima.co.id</span>),
                    atau Nomor Induk Karyawan (NIK) Anda untuk menerima tautan pengaturan ulang kata sandi.
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-[#0F172A] mb-1">
                      Username / Email / NIK Karyawan
                    </label>
                    <input
                      type="text"
                      required
                      value={recoveryIdentifier}
                      onChange={(e) => setRecoveryIdentifier(e.target.value)}
                      placeholder="Contoh: IPG-0108 atau manager@indoprima.co.id"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Kirim Tautan Reset
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= FOOTER ================= */}
      <footer className="w-full py-3.5 px-6 text-center text-xs font-semibold text-white/80 relative z-10">
        © PT Indoprima Gemilang · MY IPG Portal
      </footer>
    </div>
  );
};
