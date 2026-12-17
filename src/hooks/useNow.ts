import { useState, useEffect, useCallback, useRef } from 'react';
import { getWibParts, WibParts } from '../utils/prng';

export type SimulationSpeed = 1 | 60 | 300;

// Shared network time offset calibrated against server/Google HTTP Date header
let globalTimeOffsetMs = 0;
let hasCalibratedNetworkTime = false;

async function calibrateNetworkTimeOffset(): Promise<void> {
  if (hasCalibratedNetworkTime || typeof window === 'undefined') return;
  hasCalibratedNetworkTime = true;
  try {
    const t0 = Date.now();
    const res = await fetch(window.location.origin, {
      method: 'HEAD',
      cache: 'no-store',
    });
    const dateHeader = res.headers.get('Date');
    if (dateHeader) {
      const serverMs = Date.parse(dateHeader);
      const t1 = Date.now();
      if (!Number.isNaN(serverMs)) {
        const rttHalf = Math.round((t1 - t0) / 2);
        const drift = serverMs + rttHalf - t1;
        // Apply offset if drift is more than 2 seconds
        if (Math.abs(drift) > 2000) {
          globalTimeOffsetMs = drift;
        }
      }
    }
  } catch {
    // Fallback to client system clock synced with browser/OS NTP
  }
}

export function getSyncedNowMs(): number {
  return Date.now() + globalTimeOffsetMs;
}

export function getSyncedWibParts(customDate?: Date): WibParts {
  return getWibParts(customDate ?? new Date(getSyncedNowMs()));
}

export interface RealtimeClockState {
  now: Date;
  wib: WibParts;
  fullLabel: string; // e.g. "Sabtu, 31 Oktober 2026 · 08:34:12 WIB"
  shortLabel: string; // e.g. "Sabtu, 31 Okt 2026 · 08:34:12 WIB"
  dateIndo: string; // e.g. "Sabtu, 31 Oktober 2026"
  timeWib: string; // e.g. "08:34:12 WIB"
  timezoneLabel: string; // "Asia/Jakarta (UTC+7)"
}

export function useRealtimeClock(): RealtimeClockState {
  const [nowMs, setNowMs] = useState<number>(() => getSyncedNowMs());

  useEffect(() => {
    calibrateNetworkTimeOffset();
    const interval = window.setInterval(() => {
      setNowMs(getSyncedNowMs());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const now = new Date(nowMs);
  const wib = getWibParts(now);
  return {
    now,
    wib,
    fullLabel: wib.fullDisplayLabel,
    shortLabel: `${wib.weekdayName}, ${wib.day} ${wib.monthShortName} ${wib.year} · ${wib.timeStr} WIB`,
    dateIndo: `${wib.weekdayName}, ${wib.day} ${wib.monthName} ${wib.year}`,
    timeWib: `${wib.timeStr} WIB`,
    timezoneLabel: 'Asia/Jakarta (UTC+7)',
  };
}

export interface UseNowReturn {
  now: Date;
  evaluatedNow: Date;
  wib: WibParts;
  evaluatedWib: WibParts;
  lastEvaluatedTimeStr: string;
  speed: SimulationSpeed;
  setSpeed: (s: SimulationSpeed) => void;
  isSimulated: boolean;
  isOutsideOperationalHours: boolean;
  jumpToTimeWib: (hour: number, minute?: number) => void;
  resetToRealTime: () => void;
}

export function useNow(operationalStartHour = 7, operationalEndHour = 17): UseNowReturn {
  const [speed, setSpeedState] = useState<SimulationSpeed>(1);
  const [isSimulated, setIsSimulated] = useState<boolean>(false);

  // Reference points so we can advance simulated time smoothly at 1x, 60x, or 300x
  const baseRealMsRef = useRef<number>(getSyncedNowMs());
  const baseSimMsRef = useRef<number>(getSyncedNowMs());

  const [nowMs, setNowMs] = useState<number>(() => getSyncedNowMs());
  const [evaluatedMs, setEvaluatedMs] = useState<number>(() => getSyncedNowMs());
  const lastEvalRealMsRef = useRef<number>(getSyncedNowMs());

  useEffect(() => {
    calibrateNetworkTimeOffset();
  }, []);

  const computeCurrentSimMs = useCallback(
    (realNow: number, currentSpeed: SimulationSpeed, simulated: boolean) => {
      if (!simulated && currentSpeed === 1) {
        return realNow;
      }
      const elapsedReal = realNow - baseRealMsRef.current;
      return baseSimMsRef.current + elapsedReal * currentSpeed;
    },
    []
  );

  const setSpeed = useCallback(
    (newSpeed: SimulationSpeed) => {
      const realNow = getSyncedNowMs();
      const currentSim = computeCurrentSimMs(realNow, speed, isSimulated);
      baseRealMsRef.current = realNow;
      baseSimMsRef.current = currentSim;
      setSpeedState(newSpeed);
      if (newSpeed !== 1) {
        setIsSimulated(true);
      }
      setNowMs(currentSim);
      setEvaluatedMs(currentSim);
      lastEvalRealMsRef.current = realNow;
    },
    [computeCurrentSimMs, speed, isSimulated]
  );

  const jumpToTimeWib = useCallback(
    (targetHour: number, targetMinute = 0) => {
      const realNow = getSyncedNowMs();
      const currentSim = computeCurrentSimMs(realNow, speed, isSimulated);
      const currentWib = getWibParts(new Date(currentSim));

      // Calculate difference in ms to reach targetHour:targetMinute on the same WIB date
      const currentTotalSec =
        currentWib.hour * 3600 + currentWib.minute * 60 + currentWib.second;
      const targetTotalSec = targetHour * 3600 + targetMinute * 60;
      const deltaMs = (targetTotalSec - currentTotalSec) * 1000;
      const nextSimMs = currentSim + deltaMs;

      baseRealMsRef.current = realNow;
      baseSimMsRef.current = nextSimMs;
      setIsSimulated(true);
      setNowMs(nextSimMs);
      setEvaluatedMs(nextSimMs);
      lastEvalRealMsRef.current = realNow;
    },
    [computeCurrentSimMs, speed, isSimulated]
  );

  const resetToRealTime = useCallback(() => {
    const realNow = getSyncedNowMs();
    baseRealMsRef.current = realNow;
    baseSimMsRef.current = realNow;
    setSpeedState(1);
    setIsSimulated(false);
    setNowMs(realNow);
    setEvaluatedMs(realNow);
    lastEvalRealMsRef.current = realNow;
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const realNow = getSyncedNowMs();
      const nextSimMs = computeCurrentSimMs(realNow, speed, isSimulated);
      setNowMs(nextSimMs);

      // Evaluate status lifecycle every 15 real seconds (or every 1 second when running at 60x/300x)
      const evalThresholdMs = speed > 1 ? 1000 : 15000;
      if (realNow - lastEvalRealMsRef.current >= evalThresholdMs) {
        lastEvalRealMsRef.current = realNow;
        setEvaluatedMs(nextSimMs);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [computeCurrentSimMs, speed, isSimulated]);

  const now = new Date(nowMs);
  const evaluatedNow = new Date(evaluatedMs);
  const wib = getWibParts(now);
  const evalWib = getWibParts(evaluatedNow);

  const isOutsideOperationalHours =
    wib.hourFloat < operationalStartHour || wib.hourFloat >= operationalEndHour;

  return {
    now,
    evaluatedNow,
    wib,
    evaluatedWib: evalWib,
    lastEvaluatedTimeStr: evalWib.timeStr,
    speed,
    setSpeed,
    isSimulated,
    isOutsideOperationalHours,
    jumpToTimeWib,
    resetToRealTime,
  };
}

