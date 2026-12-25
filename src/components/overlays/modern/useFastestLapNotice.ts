import { useEffect, useRef, useState } from "react";
import type { DriverState } from "../../../types";

/**
 * Lap 1 isn't a flying lap (its time is meaningless), so only a session best
 * set on lap 2 or later is announced; lap 1 still counts toward the best to
 * beat. Set to 3 to also skip lap 2, everyone's first flying lap (a new best
 * every few seconds).
 */
export const MIN_NOTICE_LAP = 2;
/** How long a notice stays up, entrance included. */
export const NOTICE_HOLD_MS = 7000;

export interface FastestLapNotice {
  /** Unique per notice, so a newer one replaces the old with a fresh animation. */
  id: number;
  driverId: number;
  lapMs: number;
  /** The lap the time was set on (1-based). */
  lap: number;
  /** How much faster than the previous session best (ms), or null if there wasn't one. */
  improvementMs: number | null;
}

interface Tracker {
  resetKey: string;
  /** Fastest lap of the session so far (ms), any lap, announced or not. */
  sessionBestMs: number | null;
  /** Each driver's `bestLaptime` as last seen (0 / -1 included), to spot changes. */
  driverBest: Map<number, number>;
}

type Candidate = Omit<FastestLapNotice, "id">;

/**
 * Folds one state frame into the tracker and returns the notice it calls for,
 * if any. A driver seen for the first time (overlay reload, late join) only
 * sets the baseline: a lap is announced only when the change is seen live.
 */
function step(t: Tracker, drivers: Record<number, DriverState>): Candidate | null {
  let baseline = t.sessionBestMs;
  let fastest: { driverId: number; ms: number; lap: number } | null = null;

  for (const [key, d] of Object.entries(drivers)) {
    const driverId = Number(key);
    const best = d.telemetry?.bestLaptime ?? 0;
    const prev = t.driverBest.get(driverId);
    t.driverBest.set(driverId, best);
    if (best <= 0) continue;

    if (prev === undefined) {
      if (baseline === null || best < baseline) baseline = best;
    } else if (prev <= 0 || best < prev) {
      // `lapCount` has already moved on to the next lap when the time comes in.
      const lap = (d.telemetry?.lapCount ?? 0) - 1;
      if (!fastest || best < fastest.ms) fastest = { driverId, ms: best, lap };
    }
  }

  if (!fastest || (baseline !== null && fastest.ms >= baseline)) {
    t.sessionBestMs = baseline;
    return null;
  }
  t.sessionBestMs = fastest.ms;
  if (fastest.lap < MIN_NOTICE_LAP) return null;
  return {
    driverId: fastest.driverId,
    lapMs: fastest.ms,
    lap: fastest.lap,
    improvementMs: baseline === null ? null : baseline - fastest.ms,
  };
}

/**
 * The current "new fastest lap" notice (null when none is up). Watches every
 * state frame; a notice clears itself after NOTICE_HOLD_MS, and a newer one
 * replaces it. `resetKey` (session + mode) starts the session best over.
 */
export function useFastestLapNotice(
  drivers: Record<number, DriverState>,
  resetKey: string,
): FastestLapNotice | null {
  const tracker = useRef<Tracker>({ resetKey, sessionBestMs: null, driverBest: new Map() });
  const nextId = useRef(1);
  const [notice, setNotice] = useState<FastestLapNotice | null>(null);

  useEffect(() => {
    if (tracker.current.resetKey !== resetKey) {
      tracker.current = { resetKey, sessionBestMs: null, driverBest: new Map() };
      setNotice(null);
    }
    const found = step(tracker.current, drivers);
    if (found) setNotice({ id: nextId.current++, ...found });
  }, [drivers, resetKey]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_HOLD_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return notice;
}
