import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Lock, CheckCircle2, Timer, Activity, Sparkles, ShieldCheck, PlayCircle } from 'lucide-react';
import { getSyncedNowMs, getSyncedWibParts } from '../../hooks/useNow';

export interface TimeLockSnapshot {
  taskCode: string;
  taskType: 'ORDER_PEMESANAN' | 'LAPORAN_PROGRES_MANDOR' | 'SOK_PEMESANAN' | 'CHECKSHEET_INSPEKSI';
  frozenStartMs: number;
  frozenStartWib: string;
  frozenEndMs: number | null;
  frozenEndWib: string | null;
  elapsedSeconds: number;
  elapsedFormatted: string; // HH:MM:SS
  proportionalRealtimePct: number;
  isFrozenComplete: boolean;
}

export interface TaskTimeTrackerProps {
  taskTitle: string;
  taskCode?: string;
  taskType: 'ORDER_PEMESANAN' | 'LAPORAN_PROGRES_MANDOR' | 'SOK_PEMESANAN' | 'CHECKSHEET_INSPEKSI';
  actorName?: string;
  actorRole?: string;
  /** Optional pre-frozen start timestamp in WIB (e.g. "2026-03-31 08:15:22 WIB") */
  initialStartTimeWib?: string;
  /** Optional pre-frozen start epoch ms */
  initialStartMs?: number;
  /** Optional frozen completion timestamp in WIB */
  completedTimeWib?: string | null;
  /** Optional frozen completion epoch ms */
  completedMs?: number | null;
  /** Whether the task is already completed & frozen */
  isFrozenCompleted?: boolean;
  /** Target proportional duration in minutes (default: 15 min for order creation, 30 min for progress report) */
  proportionalTargetMinutes?: number;
  /** Optional physical progress percentage (0-100) to compare against proportional time */
  currentProgressPct?: number;
  /** Callback fired when time lock initializes or updates */
  onTimeLockChange?: (snapshot: TimeLockSnapshot) => void;
  /** Compact mode for tighter drawers/headers */
  compact?: boolean;
  /** Visual variant matching L-Pro / MyIPG glass-morphism bubble */
  variant?: 'glass-light' | 'glass-blue' | 'glass-dark';
  /** Allow manual freeze trigger button inside widget if needed */
  onManualFreeze?: (snapshot: TimeLockSnapshot) => void;
}

export function formatDurationHhMmSs(totalSeconds: number): string {
  const safeSecs = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safeSecs / 3600);
  const mins = Math.floor((safeSecs % 3600) / 60);
  const secs = safeSecs % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseWibStringToMs(wibStr?: string | null): number | null {
  if (!wibStr) return null;
  const cleaned = wibStr.replace(/\s*WIB$/i, '').trim();
  // Match YYYY-MM-DD HH:mm:ss or YYYY-MM-DD HH:mm
  const match = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const [, y, m, d, hh, mm, ss = '00'] = match;
  // WIB is UTC+7
  const utcMs = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh) - 7,
    Number(mm),
    Number(ss)
  );
  return Number.isNaN(utcMs) ? null : utcMs;
}

export const TaskTimeTracker: React.FC<TaskTimeTrackerProps> = ({
  taskTitle,
  taskCode = 'TASK-ACTIVE',
  taskType,
  actorName = 'Petugas Aktif',
  actorRole = 'Pemesan / Mandor',
  initialStartTimeWib,
  initialStartMs,
  completedTimeWib = null,
  completedMs = null,
  isFrozenCompleted = false,
  proportionalTargetMinutes,
  currentProgressPct,
  onTimeLockChange,
  compact = false,
  variant = 'glass-light',
  onManualFreeze,
}) => {
  // 1. Freeze start timestamp immediately when task begins (Time Lock initiation)
  const [frozenStart] = useState<{ ms: number; wib: string }>(() => {
    const parsedMs = initialStartMs ?? parseWibStringToMs(initialStartTimeWib);
    const nowMs = parsedMs ?? getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(nowMs));
    return {
      ms: nowMs,
      wib: initialStartTimeWib && initialStartTimeWib.includes(':')
        ? (initialStartTimeWib.endsWith('WIB') ? initialStartTimeWib : `${initialStartTimeWib} WIB`)
        : `${parts.dateStr} ${parts.timeStr} WIB`,
    };
  });

  // 2. Local state for live current time & frozen completion state
  const [nowMs, setNowMs] = useState<number>(() => getSyncedNowMs());
  const [localFrozenEnd, setLocalFrozenEnd] = useState<{ ms: number; wib: string } | null>(() => {
    if (isFrozenCompleted || completedTimeWib || completedMs) {
      const endMs = completedMs ?? parseWibStringToMs(completedTimeWib) ?? getSyncedNowMs();
      const parts = getSyncedWibParts(new Date(endMs));
      return {
        ms: endMs,
        wib: completedTimeWib
          ? (completedTimeWib.endsWith('WIB') ? completedTimeWib : `${completedTimeWib} WIB`)
          : `${parts.dateStr} ${parts.timeStr} WIB`,
      };
    }
    return null;
  });

  // Sync external completion props if parent freezes task on form submission
  useEffect(() => {
    if (isFrozenCompleted || completedTimeWib || completedMs) {
      setLocalFrozenEnd(prev => {
        if (prev && (!completedTimeWib || prev.wib === completedTimeWib)) return prev;
        const endMs = completedMs ?? parseWibStringToMs(completedTimeWib) ?? getSyncedNowMs();
        const parts = getSyncedWibParts(new Date(endMs));
        return {
          ms: endMs,
          wib: completedTimeWib
            ? (completedTimeWib.endsWith('WIB') ? completedTimeWib : `${completedTimeWib} WIB`)
            : `${parts.dateStr} ${parts.timeStr} WIB`,
        };
      });
    } else {
      setLocalFrozenEnd(null);
    }
  }, [isFrozenCompleted, completedTimeWib, completedMs]);

  const isLockedComplete = Boolean(localFrozenEnd);

  // 3. Live 1-second tick when task is active and not yet frozen completed
  useEffect(() => {
    if (isLockedComplete) return;
    const interval = setInterval(() => {
      setNowMs(getSyncedNowMs());
    }, 1000);
    return () => clearInterval(interval);
  }, [isLockedComplete]);

  // 4. Calculate elapsed duration & proportional real-time metrics using useMemo
  const timeMetrics = useMemo<TimeLockSnapshot>(() => {
    const effectiveEndMs = localFrozenEnd ? localFrozenEnd.ms : nowMs;
    const rawDiffSeconds = Math.max(0, Math.floor((effectiveEndMs - frozenStart.ms) / 1000));
    const elapsedFormatted = formatDurationHhMmSs(rawDiffSeconds);

    const defaultTargetMins =
      proportionalTargetMinutes ??
      (taskType === 'ORDER_PEMESANAN' || taskType === 'SOK_PEMESANAN' ? 10 : 20);
    const targetSeconds = Math.max(60, defaultTargetMins * 60);

    // Proportional real-time calculation:
    // If currentProgressPct is provided (e.g. Mandor WBS daily report), blend actual progress & time efficiency
    const timeRatioPct = Math.min(100, Math.round((rawDiffSeconds / targetSeconds) * 100));
    const proportionalRealtimePct =
      typeof currentProgressPct === 'number'
        ? Math.min(100, Math.max(0, Math.round(currentProgressPct)))
        : isLockedComplete
        ? 100
        : Math.max(8, timeRatioPct);

    return {
      taskCode,
      taskType,
      frozenStartMs: frozenStart.ms,
      frozenStartWib: frozenStart.wib,
      frozenEndMs: localFrozenEnd ? localFrozenEnd.ms : null,
      frozenEndWib: localFrozenEnd ? localFrozenEnd.wib : null,
      elapsedSeconds: rawDiffSeconds,
      elapsedFormatted,
      proportionalRealtimePct,
      isFrozenComplete: isLockedComplete,
    };
  }, [
    nowMs,
    frozenStart,
    localFrozenEnd,
    taskCode,
    taskType,
    proportionalTargetMinutes,
    currentProgressPct,
    isLockedComplete,
  ]);

  // Notify parent when snapshot state changes significantly (start or completion)
  useEffect(() => {
    if (onTimeLockChange) {
      onTimeLockChange(timeMetrics);
    }
  }, [
    timeMetrics.frozenStartWib,
    timeMetrics.frozenEndWib,
    timeMetrics.isFrozenComplete,
    timeMetrics.elapsedSeconds,
  ]);

  const handleFreezeNow = () => {
    if (localFrozenEnd) return;
    const freezeMs = getSyncedNowMs();
    const parts = getSyncedWibParts(new Date(freezeMs));
    const endObj = {
      ms: freezeMs,
      wib: `${parts.dateStr} ${parts.timeStr} WIB`,
    };
    setLocalFrozenEnd(endObj);
    if (onManualFreeze) {
      onManualFreeze({
        ...timeMetrics,
        frozenEndMs: endObj.ms,
        frozenEndWib: endObj.wib,
        isFrozenComplete: true,
      });
    }
  };

  const taskTypeBadgeLabel = useMemo(() => {
    switch (taskType) {
      case 'ORDER_PEMESANAN':
        return 'TIME LOCK PEMESANAN';
      case 'LAPORAN_PROGRES_MANDOR':
        return 'TIME LOCK LAPORAN MANDOR';
      case 'SOK_PEMESANAN':
        return 'TIME LOCK SOK IRGA';
      case 'CHECKSHEET_INSPEKSI':
        return 'TIME LOCK INSPEKSI';
    }
  }, [taskType]);

  // Glass-morphism iPhone bubble styling matching L-Pro & MyIPG theme
  const containerClasses =
    variant === 'glass-dark'
      ? 'bg-gradient-to-br from-[#0F172A]/85 via-[#1E3A8A]/80 to-[#1D4ED8]/75 text-white border-white/25 shadow-[0_12px_32px_rgba(15,23,42,0.35),inset_0_1px_1px_rgba(255,255,255,0.35)] backdrop-blur-2xl'
      : variant === 'glass-blue'
      ? 'bg-gradient-to-br from-[#EFF6FF]/90 via-white/85 to-[#E0F2FE]/90 text-[#0F172A] border-[#93C5FD]/70 shadow-[0_10px_28px_rgba(29,78,216,0.14),inset_0_1px_2px_rgba(255,255,255,0.95)] backdrop-blur-2xl'
      : 'bg-white/80 text-[#0F172A] border-white/80 shadow-[0_10px_30px_rgba(29,78,216,0.12),inset_0_1px_2px_rgba(255,255,255,0.95)] backdrop-blur-2xl';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border transition-all duration-300 ${containerClasses} ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      {/* Subtle iPhone bubble specular top sheen */}
      <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-gradient-to-br from-[#38BDF8]/25 to-[#1D4ED8]/10 blur-xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/90 to-transparent" />

      {/* Top Header Row: Status Badge + Live/Frozen Counter */}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border shadow-inner ${
              isLockedComplete
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-600'
                : 'bg-[#1D4ED8]/15 border-[#3B82F6]/40 text-[#1D4ED8]'
            } ${variant === 'glass-dark' ? 'text-white border-white/30 bg-white/15' : ''}`}
          >
            {isLockedComplete ? (
              <Lock className="h-4 w-4" />
            ) : (
              <Timer className="h-4 w-4 animate-pulse" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${
                  isLockedComplete
                    ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30'
                    : 'bg-[#1D4ED8] text-white shadow-xs'
                }`}
              >
                {!isLockedComplete && (
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-300 animate-ping" />
                )}
                {taskTypeBadgeLabel}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
                  isLockedComplete
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-sky-50 text-[#0284C7] border border-sky-200'
                }`}
              >
                {isLockedComplete ? (
                  <>
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                    <span>TER-FREEZE OTOMATIS</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3 text-[#0284C7] shrink-0" />
                    <span>AUTO-DETECT WIB AKTIF</span>
                  </>
                )}
              </span>
            </div>

            <p
              className={`mt-0.5 text-xs font-bold leading-tight ${
                variant === 'glass-dark' ? 'text-white' : 'text-[#0F172A]'
              }`}
            >
              {taskTitle}
              {taskCode ? (
                <span
                  className={`ml-1.5 font-mono text-[11px] font-semibold ${
                    variant === 'glass-dark' ? 'text-sky-200' : 'text-[#1D4ED8]'
                  }`}
                >
                  ({taskCode})
                </span>
              ) : null}
            </p>
          </div>
        </div>

        {/* Live / Frozen Elapsed Duration Counter Pill (HH:MM:SS) */}
        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 shadow-xs ${
            isLockedComplete
              ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-800'
              : variant === 'glass-dark'
              ? 'bg-black/30 border-white/25 text-white'
              : 'bg-gradient-to-r from-[#1E3A8A] to-[#1D4ED8] border-[#3B82F6]/50 text-white shadow-[0_4px_12px_rgba(29,78,216,0.25)]'
          }`}
        >
          <Clock
            className={`h-3.5 w-3.5 ${
              isLockedComplete
                ? 'text-emerald-600'
                : variant === 'glass-dark'
                ? 'text-sky-300'
                : 'text-sky-200 animate-spin'
            }`}
            style={{ animationDuration: '8s' }}
          />
          <div className="text-right">
            <div className="text-[9px] font-bold uppercase tracking-wider opacity-80 leading-none">
              {isLockedComplete ? 'Durasi Aktual (Frozen)' : 'Durasi Berjalan (Live)'}
            </div>
            <div className="font-mono text-sm font-black tracking-wider tabular-nums leading-tight mt-0.5">
              {timeMetrics.elapsedFormatted}
            </div>
          </div>
        </div>
      </div>

      {/* Timestamps Grid: Frozen Start Time & Frozen/Live Completion Time */}
      <div
        className={`mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        {/* Start Timestamp (Frozen on initiation) */}
        <div
          className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
            variant === 'glass-dark'
              ? 'bg-white/10 border-white/15 text-white'
              : 'bg-[#F8FAFC]/90 border-[#DBEAFE] text-[#0F172A]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <PlayCircle
              className={`h-3.5 w-3.5 shrink-0 ${
                variant === 'glass-dark' ? 'text-sky-300' : 'text-[#1D4ED8]'
              }`}
            />
            <div>
              <div
                className={`text-[10px] font-bold uppercase tracking-wide ${
                  variant === 'glass-dark' ? 'text-sky-200' : 'text-[#475569]'
                }`}
              >
                Waktu Mulai (Ter-Freeze)
              </div>
              <div className="font-mono text-[11px] font-extrabold tabular-nums">
                {timeMetrics.frozenStartWib}
              </div>
            </div>
          </div>
          <span className="rounded bg-[#DBEAFE] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1E3A8A]">
            LOCKED
          </span>
        </div>

        {/* Completion Timestamp (Auto-stops when finished) */}
        <div
          className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
            isLockedComplete
              ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
              : variant === 'glass-dark'
              ? 'bg-white/10 border-white/15 text-white'
              : 'bg-[#F8FAFC]/90 border-slate-200/80 text-[#0F172A]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <ShieldCheck
              className={`h-3.5 w-3.5 shrink-0 ${
                isLockedComplete
                  ? 'text-emerald-600'
                  : variant === 'glass-dark'
                  ? 'text-amber-300'
                  : 'text-[#0284C7]'
              }`}
            />
            <div>
              <div
                className={`text-[10px] font-bold uppercase tracking-wide ${
                  isLockedComplete
                    ? 'text-emerald-700'
                    : variant === 'glass-dark'
                    ? 'text-sky-200'
                    : 'text-[#475569]'
                }`}
              >
                {isLockedComplete ? 'Waktu Selesai (Berhenti)' : 'Target Selesai / Pelaporan'}
              </div>
              <div className="font-mono text-[11px] font-extrabold tabular-nums">
                {timeMetrics.frozenEndWib
                  ? timeMetrics.frozenEndWib
                  : 'Menunggu Submit (Auto-Stop)...'}
              </div>
            </div>
          </div>
          <span
            className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
              isLockedComplete
                ? 'bg-emerald-200/80 text-emerald-900'
                : 'bg-sky-100 text-[#0284C7]'
            }`}
          >
            {isLockedComplete ? 'FROZEN' : 'LIVE'}
          </span>
        </div>
      </div>

      {/* Proportional Real-Time Progress Bar & Actor Metadata */}
      <div className="mt-2.5 pt-2 border-t border-[#DBEAFE]/60 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span
            className={`flex items-center gap-1 font-semibold ${
              variant === 'glass-dark' ? 'text-sky-100' : 'text-[#334155]'
            }`}
          >
            <Activity className="h-3 w-3 text-[#0284C7]" />
            Proporsi Waktu & Progres Aktual ({actorName} · {actorRole})
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-extrabold tabular-nums text-[#1D4ED8]">
              {timeMetrics.proportionalRealtimePct}% Proporsional
            </span>
            {onManualFreeze && !isLockedComplete && (
              <button
                type="button"
                onClick={handleFreezeNow}
                className="rounded-lg bg-[#1D4ED8] hover:bg-[#1E3A8A] text-white px-2 py-0.5 text-[10px] font-bold transition cursor-pointer shadow-xs"
              >
                Freeze Waktu
              </button>
            )}
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isLockedComplete
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                : 'bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0284C7]'
            }`}
            style={{ width: `${ Math.max(5, Math.min(100, timeMetrics.proportionalRealtimePct)) }%` }}
          />
        </div>
      </div>
    </div>
  );
};
