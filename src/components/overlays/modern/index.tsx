import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  UNKNOWN_DRIVER_NAME,
  UNKNOWN_GAP_TEXT,
  useSessionBestLaps,
  useStandingsSnapshot,
} from "../../../hooks/useStandings";
import { useFuelPerLap } from "../../../hooks/useFuelPerLap";
import { formatPitTime, usePitDisplay } from "../../../hooks/usePitDisplay";
import { createRosterLookup, fmtDuration } from "../../../lib/utils";
import { DEFAULT_STANDINGS_COLUMN, DEFAULT_STANDINGS_SOURCE, isRaceLike, type OverlayData } from "../../../types";
import { formatLap } from "../../../lib/utils";
import {
  leaderboardColumnTitleSlide as columnTitleSlide,
  leaderboardCounterSlide as counterSlide,
  leaderboardHeaderBoxWipe as headerBoxWipe,
  leaderboardHeaderExitDelay,
} from "./animations";
import { Battle } from "./Battle";
import { DriverShowcase } from "./DriverShowcase";
import { DriverTelemetry } from "./DriverTelemetry";
import { FastestLap } from "./FastestLap";
import { FuelCompare } from "./FuelCompare";
import { InputTelemetry } from "./InputTelemetry";
import { LastLaps } from "./LastLaps";
import { Leaderboard, type LeaderboardEntry, type LeaderboardRowClick } from "./Leaderboard";
import { MessageNotice } from "./MessageNotice";
import { SectorCompare } from "./SectorCompare";
import { intervalDebugEnabled, intervalDebugReason } from "./intervalDebug";
import { columnTitle, formatDetail } from "./standingsDetail";
import { TrackMap } from "./TrackMap";
import { raceTitle, S, topCentreStyles } from "./styles";
import { useEnduranceCountdown } from "./useEnduranceCountdown";
import { WipeSwapText } from "./WipeSwapText";

/**
 * Session label, and what follows it in the red box: the "N of M" lap counter
 * (race), the time left (endurance), or nothing.
 */
function headerLabel({ mode, phase }: OverlayData["raceState"]): { label: string; counter: "laps" | "time" | null } {
  if (!isRaceLike(mode)) return { label: mode.toUpperCase(), counter: null };
  if (phase === "finished") return { label: "FINISH", counter: null };
  if (phase === "finalLap") return { label: "FINAL LAP", counter: null };
  return mode === "endurance" ? { label: "TIME", counter: "time" } : { label: "LAP", counter: "laps" };
}

/** Litres for the leaderboard's in-pit fuel box ("23.4"), or null without fuel data. */
function pitFuelText(driver: OverlayData["drivers"][number] | undefined): string | null {
  const t = driver?.telemetry;
  if (!t || !(t.fuelCapacity > 0) || !Number.isFinite(t.fuelLevel)) return null;
  return Math.max(0, t.fuelLevel).toFixed(1);
}

export function Modern({
  state,
  onLeaderboardRowClick,
  highlightedDriverId,
}: {
  state: OverlayData;
  /** Opt-in (director mirror only): click on a known driver's leaderboard row. Keep it referentially stable. */
  onLeaderboardRowClick?: LeaderboardRowClick;
  /** Opt-in (director mirror only): outline this driver's leaderboard row. */
  highlightedDriverId?: number | null;
}) {
  const { roster, raceState, drivers, overlayState } = state;
  const { mode, lap, totalLaps, order } = raceState;
  const isRace = isRaceLike(mode);
  // Endurance: time left, ticking between frames (the full duration until the clock starts).
  const timeLeftMs = useEnduranceCountdown(raceState.endurance?.remainingMs ?? 0, raceState.endurance?.started ?? false);

  // Order and gaps refresh together once a second, same as the stencil standings.
  // Shared with the telemetry panel so its position changes with the leaderboard.
  const standings = useStandingsSnapshot(
    order,
    drivers,
    state.standingsV2,
    state.overlayState.standings.source ?? DEFAULT_STANDINGS_SOURCE,
  );
  const bestLaps = useSessionBestLaps(drivers, `${state.session?.id}:${mode}`);
  const rosterById = createRosterLookup(roster);
  // Live from every state frame (not the 1 Hz snapshot), so the pit timer ticks.
  const pits = usePitDisplay(drivers);
  // Tracked every frame, panel shown or not, so the per-lap figure is ready when it appears.
  const fuelPerLap = useFuelPerLap(drivers);

  // Race only: what the box beside each name shows (the director picks it).
  const column = overlayState.standings.column ?? DEFAULT_STANDINGS_COLUMN;
  const standingsSource = overlayState.standings.source ?? DEFAULT_STANDINGS_SOURCE;
  // `?debug` in the URL: say beside each row why its Interval box shows no time.
  const [debug] = useState(intervalDebugEnabled);
  const debugInterval = debug && isRace && column === "gap";
  const debugCtx = { standingsV2: state.standingsV2, drivers, source: standingsSource };

  // Live, so the finish box comes out as the driver crosses the line. Only ever set in a race.
  const finishedIds = new Set(
    isRace ? state.standingsV2.flatMap((s) => (s.finished && s.driverId !== null ? [Number(s.driverId)] : [])) : [],
  );

  const entries: LeaderboardEntry[] = standings.map((row, i) => {
    const { id, unknown } = row;
    if (unknown) {
      const reason = debugInterval ? intervalDebugReason(row, UNKNOWN_GAP_TEXT, standings[i - 1], debugCtx) : null;
      return {
        id,
        name: UNKNOWN_DRIVER_NAME,
        country: "",
        detail: UNKNOWN_GAP_TEXT,
        unknown: true,
        ...(reason && { debug: reason }),
      };
    }
    const bestLapMs = bestLaps.get(id) ?? drivers[id]?.telemetry?.bestLaptime ?? 0;
    const finished = finishedIds.has(id);
    // The finish box takes the PIT tag's place: nothing that happens on the cooldown lap is a stop.
    const pit = finished ? undefined : pits.get(id);
    // Live fuel (every frame, so it climbs while refuelling); shown only while actually in the pits.
    const fuel = pit?.kind === "live" ? pitFuelText(drivers[id]) : null;
    // Race: the chosen column (interval by default, "--" for the leader); otherwise each driver's best lap.
    const { text, unit } = isRace
      ? formatDetail(column, { ...row, bestLapMs })
      : { text: formatLap(bestLapMs / 1000), unit: undefined };
    const reason = debugInterval ? intervalDebugReason(row, text, standings[i - 1], debugCtx) : null;
    return {
      id,
      name: rosterById[id]?.name ?? `#${id}`,
      country: rosterById[id]?.country ?? "",
      detail: text,
      ...(unit && { unit }),
      // A column switch (or a mode change) wipes the box over to the new values.
      detailKey: isRace ? column : mode,
      pit: pit && {
        time: formatPitTime(pit.ms),
        final: pit.kind === "final",
        ...(pit.kind === "live" && fuel !== null && { fuel }),
      },
      ...(finished && { finished }),
      ...(reason && { debug: reason }),
    };
  });

  const { label, counter } = headerLabel(raceState);
  const headerExitDelay = leaderboardHeaderExitDelay(entries.length);

  return (
    <div style={S.root}>
      <AnimatePresence>
        {overlayState.standings.visible && (
          <motion.div key="panel" initial="hidden" animate="visible" exit="exit" style={S.panel}>
            <motion.div custom={headerExitDelay} variants={headerBoxWipe} style={S.raceName}>
              {raceTitle(state.session?.name)}
            </motion.div>

            <div style={S.table}>
              <div style={S.sessionRow}>
                <motion.div custom={headerExitDelay} variants={headerBoxWipe} style={S.session}>
                  <span style={S.lap}>{label}</span>
                  {counter && (
                    <div style={S.counterSlot}>
                      <motion.div
                        custom={headerExitDelay}
                        variants={counterSlide}
                        style={S.counter}
                      >
                        {counter === "time" ? (
                          <span style={S.counterTime}>{fmtDuration(timeLeftMs)}</span>
                        ) : (
                          <>
                            <span style={S.counterNum}>{lap}</span>
                            {totalLaps > 0 && (
                              <>
                                <span>of</span>
                                <span style={S.counterNum}>{totalLaps}</span>
                              </>
                            )}
                          </>
                        )}
                      </motion.div>
                    </div>
                  )}
                </motion.div>

                <div style={S.columnTitleSlot}>
                  <motion.div
                    custom={headerExitDelay}
                    variants={columnTitleSlide}
                    style={S.columnTitle}
                  >
                    <WipeSwapText text={columnTitle(isRace, column)} />
                  </motion.div>
                </div>
              </div>

              <Leaderboard
                entries={entries}
                onRowClick={onLeaderboardRowClick}
                highlightedDriverId={highlightedDriverId}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SectorCompare state={state} standings={standings} bestLaps={bestLaps} />
      <DriverTelemetry state={state} standings={standings} pits={pits} />
      <DriverShowcase state={state} standings={standings} />
      <TrackMap state={state} standings={standings} />
      <Battle state={state} standings={standings} />
      <FuelCompare state={state} standings={standings} fuelPerLap={fuelPerLap} />
      <InputTelemetry state={state} />
      <LastLaps state={state} standings={standings} />
      <div style={topCentreStyles.stack}>
        <FastestLap state={state} />
        <MessageNotice state={state} />
      </div>
    </div>
  );
}
