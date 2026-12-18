import { useMemo } from "react";
import { useOverlayWS } from "../../../../hooks/useOverlayWS";
import { fmtTrackName, formatLap } from "../../../../lib/utils";
import { carName } from "../car";
import { ResultsBoard, type ResultRow } from "./ResultsBoard";

/** Endurance length for the info line: "1H 00M", "2H 30M", "45M". */
function fmtHoursMinutes(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}H ${String(m).padStart(2, "0")}M` : `${m}M`;
}

/** /result/race: classification in the relay's standingsV2 order (endurance too). */
export default function RaceResults() {
  const { state } = useOverlayWS();
  const { roster, drivers, raceState, standingsV2 } = state;

  const rows = useMemo<ResultRow[]>(() => {
    const rosterById = new Map(roster.map((d) => [d.id, d]));
    const results: { id: number; name: string; country: string; car: string | null; total: number | null; lapsDown: number }[] =
      [];
    // Server orders by finish order, then position — a lapped driver can have
    // a shorter total time than the winner, so never re-sort by time.
    const ordered = [...standingsV2].sort((a, b) => a.position - b.position);
    for (const d of ordered) {
      if (d.driverId === null) continue; // unknown-driver row
      const id = Number(d.driverId);
      const entry = rosterById.get(id);
      if (!entry) continue;
      results.push({
        id,
        name: entry.name,
        country: entry.country,
        car: carName(drivers[id]?.telemetry?.carCode),
        // totalTime is already in seconds (server clock is performance.now() / 1000)
        total: d.totalTime,
        lapsDown: d.lapsDown ?? 0,
      });
    }
    const winner = results[0]?.total ?? null;
    const gap = (d: (typeof results)[number], i: number) => {
      if (i === 0) return "WINNER";
      // A lapped driver's time-to-winner is meaningless — they ran fewer laps.
      if (d.lapsDown > 0) return `+${d.lapsDown} LAP${d.lapsDown > 1 ? "S" : ""}`;
      return d.total !== null && winner !== null ? `+${(d.total - winner).toFixed(3)}` : "--";
    };
    return results.map((d, i) => ({
      key: String(d.id),
      pos: i + 1,
      name: d.name,
      country: d.country,
      car: d.car,
      time: d.total !== null ? formatLap(d.total) : "--",
      gap: gap(d, i),
    }));
  }, [drivers, roster, standingsV2]);

  const track = fmtTrackName(raceState.trackId);
  const { endurance } = raceState;
  const info = endurance
    ? `${track} · ${fmtHoursMinutes(endurance.durationMs)}`
    : raceState.totalLaps > 0
      ? `${track} · ${raceState.totalLaps} LAPS`
      : track;

  return (
    <ResultsBoard
      sessionName={state.session?.name}
      title={endurance ? "ENDURANCE RESULTS" : "RACE RESULTS"}
      info={info}
      timeTitle="TOTAL TIME"
      rows={rows}
    />
  );
}
