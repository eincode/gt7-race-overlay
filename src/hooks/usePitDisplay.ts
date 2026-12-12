import { useEffect, useRef, useState } from "react";
import type { DriverState } from "../types";

/** How long the completed stop's time stays up after the car leaves the pits. */
export const PIT_RESULT_HOLD_MS = 5000;

/**
 * What to show for a driver's pit stop: "live" while in the pits (ticking
 * timer), "final" for PIT_RESULT_HOLD_MS after an observed pit exit.
 * Drivers with neither have no entry.
 */
export interface PitDisplay {
  kind: "live" | "final";
  /** Elapsed time of the stop in ms (live), or the completed stop's duration (final). */
  ms: number;
}

interface PitTrack {
  /** `pitted` on the last frame seen for this driver. */
  wasPitted: boolean;
  /** Set when pitted went true → false: when it happened and the stop's duration then. */
  exit: { at: number; ms: number } | null;
}

/**
 * Per-driver pit display, keyed by driver ID. The true → false transition of
 * `derived.pitted` is tracked here, so a stop that ended before the overlay
 * loaded (pitTimeMs > 0 but never seen pitted) shows nothing. A timer
 * re-renders when the earliest final result expires, so it clears even if
 * no new state frame arrives.
 */
export function usePitDisplay(drivers: Record<number, DriverState>): Map<number, PitDisplay> {
  const tracks = useRef(new Map<number, PitTrack>()).current;
  const [, setTick] = useState(0);

  const now = Date.now();
  const displays = new Map<number, PitDisplay>();
  let nextExpiry: number | null = null;

  // Forget drivers that left the session.
  for (const id of tracks.keys()) if (!drivers[id]) tracks.delete(id);

  // Idempotent per frame (a repeat render sees no new transition), so updating the ref during render is safe.
  for (const [key, d] of Object.entries(drivers)) {
    const id = Number(key);
    const pitted = d.derived?.pitted ?? false;
    const pitTimeMs = d.derived?.pitTimeMs ?? 0;
    const track = tracks.get(id);

    if (!track) {
      // First sight of this driver: no exit observed yet, whatever pitTimeMs says.
      tracks.set(id, { wasPitted: pitted, exit: null });
      if (pitted) displays.set(id, { kind: "live", ms: pitTimeMs });
      continue;
    }

    if (pitted) {
      track.exit = null;
    } else if (track.wasPitted) {
      track.exit = { at: now, ms: pitTimeMs };
    }
    track.wasPitted = pitted;

    if (pitted) {
      displays.set(id, { kind: "live", ms: pitTimeMs });
    } else if (track.exit) {
      const expiresAt = track.exit.at + PIT_RESULT_HOLD_MS;
      if (expiresAt <= now) {
        track.exit = null;
      } else {
        // Out of the pits the server sends the completed stop's duration; keep the exit value if it drops to 0.
        displays.set(id, { kind: "final", ms: pitTimeMs > 0 ? pitTimeMs : track.exit.ms });
        nextExpiry = nextExpiry === null ? expiresAt : Math.min(nextExpiry, expiresAt);
      }
    }
  }

  useEffect(() => {
    if (nextExpiry === null) return;
    const timer = setTimeout(() => setTick((t) => t + 1), Math.max(0, nextExpiry - Date.now()) + 16);
    return () => clearTimeout(timer);
  }, [nextExpiry]);

  return displays;
}

/** "12.3s" under a minute, "1:02.3" from a minute on. */
export function formatPitTime(ms: number): string {
  const tenths = Math.floor(Math.max(0, ms) / 100);
  if (tenths < 600) return `${(tenths / 10).toFixed(1)}s`;
  const m = Math.floor(tenths / 600);
  const rest = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
  return `${m}:${rest}`;
}
