import { msToKmh } from "../../../lib/utils";
import type { StandingsColumn } from "../../../types";
import { formatLap } from "../../../lib/utils";

/** Shown when a column has no value for the driver yet. */
const NO_VALUE = "--";

/** What one known driver's row knows, for the race-mode leaderboard box. */
export interface DetailInput {
  rank: number;
  /** The server's gap label; null when it sends none. */
  gapText: string | null;
  /** Litres; null with no telemetry. */
  fuelLevel: number | null;
  /** Litres; 0 when unknown. */
  fuelCapacity: number;
  /** m/s, session max; 0 until seen. */
  topSpeed: number;
  /** Session-best lap (ms); 0 or less when none. */
  bestLapMs: number;
  pitStops: number;
}

/** Box text, plus an optional smaller unit drawn after it. */
export interface Detail {
  text: string;
  unit?: string;
}

/**
 * Race-mode text for a known driver's leaderboard box in the chosen column.
 * Interval (the `gap` column) shows "--" for the leader and never has a unit; every other column
 * shows the leader's own value. (Non-race modes and unknown rows are handled
 * by the caller.)
 */
export function formatDetail(column: StandingsColumn, row: DetailInput): Detail {
  switch (column) {
    case "fuel":
      return row.fuelLevel === null || row.fuelCapacity <= 0
        ? { text: NO_VALUE }
        : { text: row.fuelLevel.toFixed(1), unit: "L" };
    case "topSpeed":
      return row.topSpeed > 0
        ? { text: String(Math.round(msToKmh(row.topSpeed))), unit: "km/h" }
        : { text: NO_VALUE };
    case "bestLap":
      return { text: row.bestLapMs > 0 ? formatLap(row.bestLapMs / 1000) : NO_VALUE };
    case "pitStops":
      // "0 PIT", "1 PIT", "2 PITS".
      return { text: String(row.pitStops), unit: row.pitStops > 1 ? "PITS" : "PIT" };
    case "gap":
    default:
      // The leader has no interval to show.
      return { text: row.rank === 1 ? NO_VALUE : (row.gapText ?? NO_VALUE) };
  }
}

const COLUMN_TITLES: Record<StandingsColumn, string> = {
  gap: "INTERVAL",
  fuel: "FUEL",
  topSpeed: "TOP SPEED",
  bestLap: "BEST LAP",
  pitStops: "PITS",
};

/** Title over the leaderboard's value boxes: the race column, or best lap outside a race. */
export function columnTitle(isRace: boolean, column: StandingsColumn): string {
  return isRace ? (COLUMN_TITLES[column] ?? COLUMN_TITLES.gap) : COLUMN_TITLES.bestLap;
}
