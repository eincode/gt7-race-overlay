import { useEffect, useRef, useState } from "react";

/** How often the countdown re-renders on its own between server frames. */
const TICK_MS = 250;
/** A server value this little above the local estimate is network jitter: keep counting rather than step back up. */
const JITTER_MS = 250;
/** Stop counting this long after the last new server value, so a stalled relay freezes the clock instead of running it out. */
const MAX_EXTRAPOLATE_MS = 2000;

interface Anchor {
  /** Remaining time at `at` (performance.now()). */
  ms: number;
  at: number;
  /** Last server value seen, and when it arrived. */
  server: number;
  serverAt: number;
}

const anchorAt = (ms: number, now: number): Anchor => ({ ms, at: now, server: ms, serverAt: now });

function estimate(a: Anchor, now: number): number {
  const t = Math.min(now, a.serverAt + MAX_EXTRAPOLATE_MS);
  return Math.max(0, a.ms - (t - a.at));
}

/**
 * Endurance time left (ms), ticking down locally between the relay's state
 * frames. Re-syncs to each new `remainingMs`; never below 0; holds still at
 * `remainingMs` while the clock hasn't started.
 */
export function useEnduranceCountdown(remainingMs: number, started: boolean): number {
  const now = performance.now();
  const ref = useRef<Anchor>(anchorAt(remainingMs, now));

  if (!started) {
    ref.current = anchorAt(remainingMs, now);
  } else if (remainingMs !== ref.current.server) {
    // New server value: re-sync, unless it's only slightly above what's already shown.
    const diff = remainingMs - estimate(ref.current, now);
    ref.current =
      diff > 0 && diff < JITTER_MS
        ? { ...ref.current, server: remainingMs, serverAt: now }
        : anchorAt(remainingMs, now);
  }

  const value = started ? estimate(ref.current, now) : remainingMs;

  const [, setTick] = useState(0);
  const running = started && value > 0;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((n) => n + 1), TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  return value;
}
