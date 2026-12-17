import React, { useState, useEffect, useCallback } from 'react';
import {
  Maximize2,
  Minimize2,
  Eye,
  ExternalLink,
  PanelTopClose,
  Monitor,
  ChevronDown,
  ZoomIn,
} from 'lucide-react';

export type PrototypeViewLayoutMode = 'NORMAL' | 'NO_TOP_HEADER' | 'CANVAS_ONLY';
export type PrototypeRatioScaleMode = 'AUTO_FIT' | '100' | '92' | '85';

function detectAspectRatioLabel(w: number, h: number): string {
  if (!w || !h) return '16:9';
  const ratio = w / h;
  if (ratio >= 2.1) return '21:9 Ultrawide';
  if (ratio >= 1.7) return '16:9 Widescreen';
  if (ratio >= 1.55) return '16:10 Laptop';
  if (ratio >= 1.25) return '4:3 Proyektor';
  if (ratio >= 0.95) return '1:1 Split';
  return 'Portrait / Mobile';
}

export const FullscreenPresentationBar: React.FC = () => {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<PrototypeViewLayoutMode>('NORMAL');
  const [scaleMode, setScaleMode] = useState<PrototypeRatioScaleMode>('AUTO_FIT');
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [viewportInfo, setViewportInfo] = useState<{
    width: number;
    height: number;
    ratioLabel: string;
    effectiveZoomPct: number;
  }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
    ratioLabel: '16:9 Widescreen',
    effectiveZoomPct: 100,
  });

  // Hitung zoom proporsional & tinggi viewport presisi setiap kali ukuran/rasio layar berubah
  const syncViewportAndRatio = useCallback(() => {
    if (typeof window === 'undefined') return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratioLabel = detectAspectRatioLabel(w, h);

    let zoomFactor = 1;
    if (scaleMode === '92') {
      zoomFactor = 0.92;
    } else if (scaleMode === '85') {
      zoomFactor = 0.85;
    } else if (scaleMode === 'AUTO_FIT') {
      // Pada rasio sempit / layar laptop kecil / proyektor 4:3, sesuaikan skala otomatis (85% - 100%)
      // Pada layar lebar atau mobile (< 768px yang sudah punya breakpoint mobile sendiri), gunakan 100%
      if (w >= 768 && w < 1366) {
        zoomFactor = Math.max(0.85, Math.min(1, Number((w / 1380).toFixed(2))));
      } else if (w >= 1024 && h < 740) {
        zoomFactor = Math.max(0.86, Math.min(1, Number((h / 760).toFixed(2))));
      } else {
        zoomFactor = 1;
      }
    }

    const rootEl = document.getElementById('root');
    if (rootEl) {
      (rootEl.style as unknown as Record<string, string>).zoom = String(
        zoomFactor
      );
    }

    const compensatedHeightPx = Math.ceil(h / zoomFactor);
    document.documentElement.style.setProperty(
      '--app-zoom',
      String(zoomFactor)
    );
    document.documentElement.style.setProperty(
      '--app-viewport-h',
      `${compensatedHeightPx}px`
    );

    setViewportInfo({
      width: w,
      height: h,
      ratioLabel,
      effectiveZoomPct: Math.round(zoomFactor * 100),
    });
  }, [scaleMode]);

  useEffect(() => {
    syncViewportAndRatio();
    window.addEventListener('resize', syncViewportAndRatio);
    window.addEventListener('orientationchange', syncViewportAndRatio);
    return () => {
      window.removeEventListener('resize', syncViewportAndRatio);
      window.removeEventListener('orientationchange', syncViewportAndRatio);
    };
  }, [syncViewportAndRatio]);

  // Sinkronkan status Fullscreen browser
  useEffect(() => {
    const handleFullscreenChange = () => {
      const fsElement =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element })
          .webkitFullscreenElement;
      setIsNativeFullscreen(Boolean(fsElement));
      setTimeout(syncViewportAndRatio, 60);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange
      );
    };
  }, [syncViewportAndRatio]);

  // Sinkronkan class CSS pada <body> untuk menyembunyikan header atas / sidebar tanpa memotong konten
  useEffect(() => {
    document.body.classList.remove(
      'prototype-hide-top-header',
      'prototype-canvas-only'
    );
    if (layoutMode === 'NO_TOP_HEADER') {
      document.body.classList.add('prototype-hide-top-header');
    } else if (layoutMode === 'CANVAS_ONLY') {
      document.body.classList.add('prototype-canvas-only');
    }
    setTimeout(syncViewportAndRatio, 30);
  }, [layoutMode, syncViewportAndRatio]);

  // Shortcut keyboard Alt + F untuk Fullscreen & Alt + H untuk Mode Fokus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        toggleNativeFullscreen();
      } else if (e.altKey && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setLayoutMode((prev) =>
          prev === 'NORMAL'
            ? 'NO_TOP_HEADER'
            : prev === 'NO_TOP_HEADER'
            ? 'CANVAS_ONLY'
            : 'NORMAL'
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const showTempNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const toggleNativeFullscreen = async () => {
    try {
      const fsElement =
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element })
          .webkitFullscreenElement;

      if (!fsElement) {
        const docEl = document.documentElement as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void>;
        };
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        }
        if (layoutMode === 'NORMAL') {
          setLayoutMode('NO_TOP_HEADER');
        }
        showTempNotice(
          'Layar Penuh 100% Aktif & Rasio Otomatis Disesuaikan. Tekan ESC untuk keluar.'
        );
      } else {
        const doc = document as Document & {
          webkitExitFullscreen?: () => Promise<void>;
        };
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        showTempNotice('Keluar dari Mode Layar Penuh.');
      }
    } catch {
      setLayoutMode('CANVAS_ONLY');
      showTempNotice(
        'Mode Fokus 100% diaktifkan (Auto-Fit Rasio Aktif). Klik "Tab Penuh" untuk layar penuh mandiri.'
      );
    }
  };

  const handleToggleFocus100 = () => {
    if (layoutMode === 'CANVAS_ONLY') {
      setLayoutMode('NORMAL');
      showTempNotice('Menu Header & Sidebar ditampilkan kembali.');
    } else {
      setLayoutMode('CANVAS_ONLY');
      setScaleMode('AUTO_FIT');
      showTempNotice(
        'Mode Fokus 100% Aktif — Rasio layar disesuaikan otomatis tanpa bagian yang terpotong.'
      );
    }
  };

  const standaloneHref =
    typeof window !== 'undefined' ? window.location.href : '/';

  // Default to compact bubble / slim pill so it never takes up wide screen space
  if (isMinimized) {
    return (
      <div
        style={{ zoom: 1 / (viewportInfo.effectiveZoomPct / 100) }}
        className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2"
      >
        {layoutMode !== 'NORMAL' && (
          <button
            type="button"
            onClick={() => setLayoutMode('NORMAL')}
            className="px-2.5 py-1.5 rounded-full bg-white/65 hover:bg-white/85 text-[#1E3A8A] border border-white/80 shadow-[0_8px_24px_rgba(29,78,216,0.22),inset_0_1px_2px_rgba(255,255,255,0.95)] backdrop-blur-2xl backdrop-saturate-180 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition-all"
            title="Tampilkan Kembali Menu Header & Sidebar"
          >
            <Eye className="w-3 h-3 text-[#0284C7]" />
            <span>Menu</span>
          </button>
        )}

        {/* iPhone AssistiveTouch-style Translucent Bubble Button */}
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="group relative flex items-center gap-1.5 rounded-full bg-white/55 hover:bg-white/80 text-[#1E3A8A] px-2.5 py-2 border border-white/80 shadow-[0_10px_28px_rgba(29,78,216,0.25),inset_0_1px_3px_rgba(255,255,255,0.95)] backdrop-blur-2xl backdrop-saturate-200 transition-all duration-300 cursor-pointer hover:scale-105"
          title="Buka Menu Rasio Layar (iPhone Bubble Mode)"
        >
          {/* Inner iPhone AssistiveTouch concentric translucent orb */}
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#1D4ED8]/85 to-[#0284C7]/85 text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.65)]">
            <Monitor className="w-3.5 h-3.5" />
          </span>
          <span className="font-mono text-[10px] font-extrabold tracking-tight text-[#1E3A8A] pr-1 tabular-nums">
            {viewportInfo.effectiveZoomPct}%
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      style={{ zoom: 1 / (viewportInfo.effectiveZoomPct / 100) }}
      className="fixed bottom-4 right-4 z-[9999] flex flex-col items-end gap-2 max-w-[270px] sm:max-w-[295px]"
    >
      {statusNotice && (
        <div className="bg-white/75 text-[#0F172A] px-3 py-1.5 rounded-2xl shadow-[0_8px_24px_rgba(29,78,216,0.18),inset_0_1px_2px_rgba(255,255,255,0.9)] border border-white/80 backdrop-blur-2xl text-[10px] font-bold">
          {statusNotice}
        </div>
      )}

      {/* Compact iPhone-Bubble Glassmorphic Ratio Controller (Not wide, translucent, collapsible) */}
      <div className="relative overflow-hidden rounded-[24px] bg-white/60 hover:bg-white/70 text-[#0F172A] p-2.5 shadow-[0_14px_36px_rgba(29,78,216,0.22),inset_0_1px_2px_rgba(255,255,255,0.95)] border border-white/80 backdrop-blur-2xl backdrop-saturate-200 w-full transition-all duration-300">
        {/* Specular top highlight like iOS glass bubble */}
        <div className="pointer-events-none absolute inset-x-3 top-0 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent" />
        <div className="pointer-events-none absolute -top-8 -right-8 w-20 h-20 rounded-full bg-gradient-to-br from-[#38BDF8]/30 to-[#1D4ED8]/20 blur-xl" />

        {/* Header Row: Ratio Info + Minimize to Bubble Button */}
        <div className="relative flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#DBEAFE]/70">
          <div className="flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] to-[#0284C7] text-white shadow-xs">
              <Monitor className="w-3 h-3" />
            </span>
            <div>
              <div className="text-[10px] font-extrabold text-[#1E3A8A] leading-none">
                Rasio Layar MyIPG
              </div>
              <div className="text-[9px] font-mono font-bold text-[#0284C7] tabular-nums mt-0.5">
                {viewportInfo.ratioLabel} · {viewportInfo.effectiveZoomPct}%
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="flex items-center gap-1 rounded-full bg-[#EFF6FF]/90 hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] px-2 py-0.5 text-[9px] font-extrabold cursor-pointer transition-all"
            title="Kecilkan menjadi Bubble iPhone"
          >
            <span>Kecilkan</span>
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>

        {/* Scale Ratio Selector Pills (Compact 4-grid) */}
        <div className="relative grid grid-cols-4 gap-1 mb-2">
          {(
            [
              { id: 'AUTO_FIT', label: 'Auto' },
              { id: '100', label: '100%' },
              { id: '92', label: '92%' },
              { id: '85', label: '85%' },
            ] as { id: PrototypeRatioScaleMode; label: string }[]
          ).map((opt) => {
            const active = scaleMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScaleMode(opt.id)}
                className={`rounded-xl py-1 text-[10px] font-extrabold font-mono tabular-nums transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] text-white shadow-[0_3px_10px_rgba(29,78,216,0.3)]'
                    : 'bg-white/60 hover:bg-white/90 text-[#1E3A8A] border border-white/80'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Compact Action Buttons Grid (2x2) */}
        <div className="relative grid grid-cols-2 gap-1.5 text-[10px]">
          <button
            type="button"
            onClick={toggleNativeFullscreen}
            className={`px-2 py-1.5 rounded-xl font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all ${
              isNativeFullscreen
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] hover:from-[#1E3A8A] hover:to-[#1D4ED8] text-white shadow-xs'
            }`}
            title="Full Screen 1 Layar (Alt+F)"
          >
            {isNativeFullscreen ? (
              <>
                <Minimize2 className="w-3 h-3 shrink-0" />
                <span className="truncate">Keluar Full</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3 shrink-0" />
                <span className="truncate">Full Layar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleFocus100}
            className={`px-2 py-1.5 rounded-xl font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
              layoutMode === 'CANVAS_ONLY'
                ? 'bg-[#0284C7] text-white font-extrabold'
                : 'bg-white/75 hover:bg-white text-[#1E3A8A] border border-[#BFDBFE]/80'
            }`}
            title="Mode Fokus 100%"
          >
            {layoutMode === 'CANVAS_ONLY' ? (
              <>
                <Eye className="w-3 h-3 shrink-0" />
                <span className="truncate">Tampil Menu</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3 h-3 shrink-0 text-[#1D4ED8]" />
                <span className="truncate">Fokus 100%</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setLayoutMode((prev) =>
                prev === 'NO_TOP_HEADER' ? 'NORMAL' : 'NO_TOP_HEADER'
              )
            }
            className={`px-2 py-1.5 rounded-xl font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
              layoutMode === 'NO_TOP_HEADER'
                ? 'bg-amber-500 text-slate-950 font-extrabold'
                : 'bg-white/75 hover:bg-white text-[#1E3A8A] border border-[#BFDBFE]/80'
            }`}
            title="Sembunyikan Header Atas"
          >
            <PanelTopClose className="w-3 h-3 shrink-0 text-[#0284C7]" />
            <span className="truncate">
              {layoutMode === 'NO_TOP_HEADER' ? 'Buka Header' : 'Tanpa Header'}
            </span>
          </button>

          <a
            href={standaloneHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-1.5 rounded-xl bg-white/75 hover:bg-white text-[#1D4ED8] border border-[#BFDBFE]/80 font-bold flex items-center justify-center gap-1 cursor-pointer transition-all"
            title="Buka di Tab Baru"
          >
            <ExternalLink className="w-3 h-3 shrink-0" />
            <span className="truncate">Tab Penuh</span>
          </a>
        </div>
      </div>
    </div>
  );
};
