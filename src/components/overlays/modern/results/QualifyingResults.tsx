import { useMemo } from "react";
import { useOverlayWS } from "../../../../hooks/useOverlayWS";
import { fmtTrackName, formatLap } from "../../../../lib/utils";
import { carName } from "../car";
import { ResultsBoard, type ResultRow } from "./ResultsBoard";

/** /result/qualifying: every connected roster driver with a best lap, fastest first. */
export default function QualifyingResults() {
  const { state } = useOverlayWS();
  const { roster, drivers, raceState } = state;

  const rows = useMemo<ResultRow[]>(() => {
    const rosterById = new Map(roster.map((d) => [d.id, d]));
    const laps: { id: number; name: string; country: string; car: string | null; lap: number }[] = [];
    for (const [id, d] of Object.entries(drivers)) {
      const entry = rosterById.get(Number(id));
      const bestMs = d.telemetry?.bestLaptime ?? 0;
      if (!entry || bestMs <= 0) continue;
      laps.push({
        id: entry.id,
        name: entry.name,
        country: entry.country,
        car: carName(d.telemetry?.carCode),
        lap: bestMs / 1000,
      });
    }
    laps.sort((a, b) => a.lap - b.lap);
    const pole = laps.length ? laps[0].lap : 0;
    return laps.map((d, i) => ({
      key: String(d.id),
      pos: i + 1,
      name: d.name,
      country: d.country,
      car: d.car,
      time: formatLap(d.lap),
      gap: i === 0 ? "POLE" : `+${(d.lap - pole).toFixed(3)}`,
    }));
  }, [drivers, roster]);

  return (
    <ResultsBoard
      sessionName={state.session?.name}
      title="QUALIFYING RESULTS"
      info={fmtTrackName(raceState.trackId)}
      timeTitle="BEST LAP"
      rows={rows}
    />
  );
}
