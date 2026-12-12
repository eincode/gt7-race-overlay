import type { StandingRow } from "../../../hooks/useStandings";
import type { DriverState, StandingsRow, StandingsSource } from "../../../types";

/**
 * Debug-only (`?debug` in the overlay URL): why a race-mode Interval box shows
 * no time. Never used without the flag, so the OBS overlay is unchanged.
 */
export function intervalDebugEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has("debug");
}

/** A shown interval that is an actual time: "+0.412", "+1:02.345". */
const IS_TIME = /^\+[\d:.]+$/;

const fmtNum = (n: number | null | undefined) =>
  n == null ? String(n) : Number.isFinite(n) ? String(Math.round(n * 1000) / 1000) : String(n);

/**
 * Reasons the Interval box of `row` shows `shownText` instead of a time, plus
 * the raw relay numbers; null when it shows a time. `prev` is the row above
 * (leaderboard order). Relay numbers come from the row's snapshot; `standingsV2`
 * (only its length) and `drivers` (connection, derived gaps) are the live frame.
 */
export function intervalDebugReason(
  row: StandingRow,
  shownText: string,
  prev: StandingRow | undefined,
  ctx: {
    standingsV2: readonly StandingsRow[];
    drivers: Record<number, DriverState>;
    source: StandingsSource;
  },
): string | null {
  if (IS_TIME.test(shownText)) return null;

  if (row.unknown) return `unknown driver: relay sent driverId null for P${row.rank}`;

  const reasons: string[] = [];
  // The relay row from the same 1 Hz snapshot the leaderboard shows, not the live frame.
  const v2 = row.relay;
  const d = ctx.drivers[row.id];

  if (row.rank === 1) reasons.push("leader: no interval by design");
  if (ctx.standingsV2.length === 0) {
    reasons.push("relay sent empty standingsV2 (older relay or no game standings yet)");
  } else if (!v2) {
    reasons.push(
      `#${row.id} not in standingsV2 (${ctx.standingsV2.length} rows${ctx.source === "inferred" ? ", source=inferred" : ""})`,
    );
  }
  if (v2 && row.rank > 1) {
    if (v2.gapText == null || v2.gapText === "") reasons.push("relay row has no gapText");
    if ((v2.lapsDown ?? 0) > 0) reasons.push(`lapped: ${v2.lapsDown} lap(s) down`);
    if (v2.finished) reasons.push("finished");
    if (v2.gapSeconds == null) {
      reasons.push(
        v2.gapMetres != null
          ? `relay has distance gap (${fmtNum(v2.gapMetres)} m) but no time gap (gapSeconds null)`
          : "relay has no time or distance gap",
      );
    }
  }
  if (prev?.unknown) reasons.push("car ahead is an unknown driver");
  if (!d) reasons.push(`#${row.id} has no driver state`);
  else if (!d.connected) reasons.push(`#${row.id} disconnected`);
  if (row.rank > 1 && reasons.length === 0) reasons.push("relay gapText is not a time");

  const raw = v2
    ? `gapText=${JSON.stringify(v2.gapText)} s=${fmtNum(v2.gapSeconds)} m=${fmtNum(v2.gapMetres)} pos=${v2.position}`
    : "no V2 row";
  const derived = d?.derived
    ? ` | live derived toAhead=${fmtNum(d.derived.gapToAhead)} toLeader=${fmtNum(d.derived.gapToLeader)}`
    : "";
  return `${reasons.join(" · ")} | ${raw}${derived}`;
}
