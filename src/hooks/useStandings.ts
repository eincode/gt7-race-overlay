import { useEffect, useRef, useState } from "react";
import type { DriverState, StandingsRow, StandingsSource } from "../types";

/**
 * Order and gap numbers refresh together at most this often, so gaps stay
 * readable and a battle for position doesn't replay the swap every frame.
 */
const STANDINGS_REFRESH_MS = 1000;

/** Name and gap label for a position the game reported no driver for. */
export const UNKNOWN_DRIVER_NAME = "Unknown driver";
export const UNKNOWN_GAP_TEXT = "---";
/** Opacity of an unknown-driver row's name and gap text, so it reads as a placeholder. */
export const UNKNOWN_TEXT_OPACITY = 0.55;

/** One standings row: rank, and seconds behind the leader / the car ahead (null when there is no gap). */
export interface StandingRow {
  /** Driver ID; negative (-rank) for an unknown-driver row, so it never matches a real driver. */
  id: number;
  rank: number;
  toLeader: number | null;
  toAhead: number | null;
  /** The server's own gap label from standingsV2 ("+2.986", "Leader", "--" behind an unknown row…); null when it sends none for this driver. */
  gapText: string | null;
  /** The server's interval to the car ahead in seconds (what gapText shows), from standingsV2; null with no time gap ("+1 Lap", "--", leader, unknown row). */
  gapSeconds: number | null;
  /** A position the relay sent as an unknown-driver row (no connected driver reports it). */
  unknown: boolean;
  /** Fuel left (L); null for an unknown row or a driver with no telemetry yet. */
  fuelLevel: number | null;
  /** Tank size (L); 0 when unknown. */
  fuelCapacity: number;
  /** Session top speed (m/s); 0 until seen (or from a relay that doesn't send it). */
  topSpeed: number;
  /** Pit entries this session; 0 when unknown. */
  pitStops: number;
  /**
   * The relay's standingsV2 row this snapshot was built from; null for an unknown row or a
   * driver it has none for. Debug only (`?debug` interval reasons): not compared in
   * sameStandings, so it refreshes only along with the fields that are.
   */
  relay: StandingsRow | null;
}

/** A slot in the base order: a driver ID, or null for an unknown-driver row. */
type Slot = number | null;

/**
 * The ordered slots (leader first) for the chosen source: the game's
 * standings (standingsV2), or the server-inferred raceState.order. In game
 * order the relay already seats drivers at their game-reported positions and
 * sends unknown-driver rows (driverId null) for the rest of the field.
 * Falls back to raceState.order while standingsV2 is empty.
 */
function baseOrder(
  source: StandingsSource,
  order: readonly number[],
  standingsV2: readonly StandingsRow[],
): readonly Slot[] {
  if (source === "inferred" || standingsV2.length === 0) return order;
  return [...standingsV2]
    .sort((a, b) => a.position - b.position)
    .map((row) => (row.driverId === null ? null : Number(row.driverId)));
}

/** Base order (leader first), then every driver it leaves out. Rank = index + 1. */
function rankedIds(
  order: readonly Slot[],
  drivers: Record<number, DriverState>,
): Slot[] {
  return [
    ...order,
    ...Object.keys(drivers)
      .map(Number)
      .filter((id) => !order.includes(id)),
  ];
}

/** The server sends 0 where it has no gap; only a positive one is real. */
const gapOrNull = (ranked: boolean, gap: number | undefined) =>
  ranked && gap && gap > 0 ? gap : null;

/**
 * Same as the phone app's toStandings: base order, then everyone it leaves
 * out; rank is the place in that list, drivers with no state entry are
 * skipped, and only drivers behind the leader and in the base order get a gap.
 * A null slot becomes an unknown-driver row.
 */
function computeStandings(
  raceOrder: readonly number[],
  drivers: Record<number, DriverState>,
  standingsV2: readonly StandingsRow[],
  source: StandingsSource,
): StandingRow[] {
  const order = baseOrder(source, raceOrder, standingsV2);
  const serverGaps = new Map(
    standingsV2.flatMap((s) => (s.driverId === null ? [] : [[Number(s.driverId), s] as const])),
  );
  return rankedIds(order, drivers).flatMap((id, i): StandingRow[] => {
    if (id === null) {
      return [
        {
          id: -(i + 1),
          rank: i + 1,
          toLeader: null,
          toAhead: null,
          gapText: UNKNOWN_GAP_TEXT,
          gapSeconds: null,
          unknown: true,
          fuelLevel: null,
          fuelCapacity: 0,
          topSpeed: 0,
          pitStops: 0,
          relay: null,
        },
      ];
    }
    const d = drivers[id];
    if (!d) return [];
    const ranked = i > 0 && i < order.length;
    // The server's derived gap is to the car ahead in its inferred order, not
    // the unknown car ahead here. (The relay already blanks gapText for this.)
    const aheadUnknown = i > 0 && order[i - 1] === null;
    return [
      {
        id,
        rank: i + 1,
        toLeader: gapOrNull(ranked, d.derived?.gapToLeader),
        toAhead: aheadUnknown ? null : gapOrNull(ranked, d.derived?.gapToAhead),
        gapText: serverGaps.get(id)?.gapText ?? null,
        gapSeconds: serverGaps.get(id)?.gapSeconds ?? null,
        unknown: false,
        fuelLevel: d.telemetry?.fuelLevel ?? null,
        fuelCapacity: d.telemetry?.fuelCapacity ?? 0,
        topSpeed: d.derived?.topSpeed ?? 0,
        pitStops: d.derived?.pitStops ?? 0,
        relay: serverGaps.get(id) ?? null,
      },
    ];
  });
}

function sameStandings(a: StandingRow[], b: StandingRow[]): boolean {
  return (
    a.length === b.length &&
    a.every((x, i) => {
      const y = b[i];
      return (
        x.id === y.id &&
        x.rank === y.rank &&
        x.toLeader === y.toLeader &&
        x.toAhead === y.toAhead &&
        x.gapText === y.gapText &&
        x.gapSeconds === y.gapSeconds &&
        x.fuelLevel === y.fuelLevel &&
        x.fuelCapacity === y.fuelCapacity &&
        x.topSpeed === y.topSpeed &&
        x.pitStops === y.pitStops
      );
    })
  );
}

/**
 * Standings snapshot (order + gaps, taken together) refreshed once a second
 * from the latest state frame. Drivers who join, and a change of `source`,
 * show up at the next snapshot.
 */
export function useStandingsSnapshot(
  order: readonly number[],
  drivers: Record<number, DriverState>,
  standingsV2: readonly StandingsRow[],
  source: StandingsSource,
): StandingRow[] {
  const [standings, setStandings] = useState(() =>
    computeStandings(order, drivers, standingsV2, source),
  );
  const latestRef = useRef({ order, drivers, standingsV2, source });

  useEffect(() => {
    latestRef.current = { order, drivers, standingsV2, source };
  }, [order, drivers, standingsV2, source]);

  useEffect(() => {
    const timer = setInterval(() => {
      const { order, drivers, standingsV2, source } = latestRef.current;
      const next = computeStandings(order, drivers, standingsV2, source);
      // Keep the old array when nothing changed so the panel doesn't re-render.
      setStandings((prev) => (sameStandings(prev, next) ? prev : next));
    }, STANDINGS_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return standings;
}

/**
 * Each driver's fastest valid lap (ms) this session. GT7 resets bestLaptime
 * to -1 on a new outlap, so once a driver has set a lap we keep their fastest
 * instead of dropping back to "OUTLAP". Forgotten when the session or mode
 * changes.
 */
export function useSessionBestLaps(
  drivers: Record<number, DriverState>,
  resetKey: string,
): Map<number, number> {
  const ref = useRef({ resetKey, laps: new Map<number, number>() });
  if (ref.current.resetKey !== resetKey) {
    ref.current = { resetKey, laps: new Map() };
  }
  // Idempotent per frame, so updating the ref during render is safe.
  const { laps } = ref.current;
  for (const [id, d] of Object.entries(drivers)) {
    const best = d.telemetry?.bestLaptime ?? 0;
    const kept = laps.get(Number(id));
    if (best > 0 && (kept === undefined || best < kept)) {
      laps.set(Number(id), best);
    }
  }
  return laps;
}

/** "+0.412" under a minute, "+1:02.345" above; "--" when there is no gap. */
export function formatGap(s: number | null | undefined): string {
  if (s == null) return "--";
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(3);
  return m > 0 ? `+${m}:${rest.padStart(6, "0")}` : `+${rest}`;
}
