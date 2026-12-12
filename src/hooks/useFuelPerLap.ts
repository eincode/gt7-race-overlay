import { useRef } from "react";
import type { DriverState } from "../types";

/** Clean laps averaged into the per-lap figure. */
const LAPS_AVERAGED = 3;
/** A rise bigger than this between frames is a refuel, not sensor noise. */
const REFUEL_THRESHOLD_L = 0.05;

interface FuelTrack {
  lap: number;
  /** Fuel when the current lap began; null when the lap wasn't seen from its start or was refuelled during. */
  atLapStart: number | null;
  /** Litres used on recent clean laps, oldest first. */
  recent: number[];
  /** Fuel on the last frame seen, to catch a refuel mid-lap. */
  last: number;
}

/**
 * Litres used per lap for each driver, averaged over their last few clean
 * laps; drivers with no complete, refuel-free lap seen yet have no entry.
 * A lap is only counted if the overlay saw it from its start, so the first
 * figure appears one full lap after the overlay loads.
 */
export function useFuelPerLap(drivers: Record<number, DriverState>): Map<number, number> {
  const tracks = useRef(new Map<number, FuelTrack>()).current;
  const perLap = new Map<number, number>();

  // Forget drivers that left the session.
  for (const id of tracks.keys()) if (!drivers[id]) tracks.delete(id);

  for (const driver of Object.values(drivers)) {
    const tel = driver.telemetry;
    if (!tel) continue;
    const { lapCount, fuelLevel } = tel;

    let track = tracks.get(driver.id);
    if (!track) {
      track = { lap: lapCount, atLapStart: null, recent: [], last: fuelLevel };
      tracks.set(driver.id, track);
    }

    if (fuelLevel > track.last + REFUEL_THRESHOLD_L) track.atLapStart = null;

    if (lapCount !== track.lap) {
      if (lapCount === track.lap + 1 && track.atLapStart != null) {
        const used = track.atLapStart - fuelLevel;
        if (used > 0) track.recent = [...track.recent, used].slice(-LAPS_AVERAGED);
      }
      // Back to an earlier lap: a restart, so earlier laps no longer apply.
      if (lapCount < track.lap) track.recent = [];
      track.lap = lapCount;
      track.atLapStart = lapCount >= 1 ? fuelLevel : null;
    }
    track.last = fuelLevel;

    if (track.recent.length > 0) {
      perLap.set(driver.id, track.recent.reduce((a, b) => a + b, 0) / track.recent.length);
    }
  }

  return perLap;
}
