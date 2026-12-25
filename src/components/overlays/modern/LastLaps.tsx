import { AnimatePresence, motion } from "motion/react";
import { memo, useMemo } from "react";
import type { StandingRow } from "../../../hooks/useStandings";
import { createRosterLookup, formatLap } from "../../../lib/utils";
import { DEFAULT_LAST_LAPS, LAST_LAPS_MAX_DRIVERS, type CompletedLap, type OverlayData } from "../../../types";
import { MOVE, panelPieces, rowReorder, type Move } from "./animations";
import { Flag } from "./Flag";
import {
  FASTER_GREEN,
  lastLapsRowStyle,
  lastLapsStyles as LL,
  leaderboardStyles as L,
  positionCellStyle,
  positionSlashStyle,
} from "./styles";
import { WipeSwapText } from "./WipeSwapText";

/** Shown for a lap the driver hasn't completed (or the relay didn't see). */
const NO_TIME = "--";

interface Cell {
  text: string;
  /** A gap to the top driver's lap that is quicker than it. */
  faster: boolean;
}

interface DriverLaps {
  id: number;
  /** Race position; 0 when unknown. */
  position: number;
  name: string;
  country: string;
  cells: Cell[];
}

interface LastLapsTable {
  laps: number;
  lapNumbers: number[];
  drivers: DriverLaps[];
}

/** The driver's newest completed lap; 0 when they have none. */
function latestLap(laps: CompletedLap[]): number {
  return laps.length > 0 ? laps[laps.length - 1].lap : 0;
}

function signedSeconds(ms: number): string {
  return `${ms < 0 ? "-" : "+"}${(Math.abs(ms) / 1000).toFixed(3)}`;
}

/**
 * What the panel shows. Drivers go in race order; the columns are the top
 * driver's most recent laps (laps 1–N until they have done N). The top driver
 * gets lap times, the others their gap to the top driver on the same lap, or
 * their own time when the top driver has none for it.
 */
function buildTable(state: OverlayData, standings: StandingRow[]): LastLapsTable {
  const { driverIds = [], laps = DEFAULT_LAST_LAPS } = state.overlayState.lastLaps ?? {};
  const rosterById = createRosterLookup(state.roster);
  const positionOf = (id: number) => standings.find((s) => s.id === id)?.rank ?? 0;
  const lapsOf = (id: number) => state.drivers[id]?.derived.recentLaps ?? [];

  const ids = [...new Set(driverIds)]
    .slice(0, LAST_LAPS_MAX_DRIVERS)
    .sort((a, b) => (positionOf(a) || Infinity) - (positionOf(b) || Infinity) || a - b);

  const topLaps = ids.length > 0 ? lapsOf(ids[0]) : [];
  const topTimes = new Map(topLaps.map((l) => [l.lap, l.timeMs]));
  // Before the top driver has a lap (joined late, say), follow whoever has the most recent one.
  const latest = latestLap(topLaps) || Math.max(0, ...ids.map((id) => latestLap(lapsOf(id))));
  const first = Math.max(1, latest - laps + 1);
  const lapNumbers = Array.from({ length: laps }, (_, i) => first + i);

  return {
    laps,
    lapNumbers,
    drivers: ids.map((id, row) => {
      const times = new Map(lapsOf(id).map((l) => [l.lap, l.timeMs]));
      return {
        id,
        position: positionOf(id),
        name: rosterById[id]?.name ?? `#${id}`,
        country: rosterById[id]?.country ?? "",
        cells: lapNumbers.map((lap) => {
          const time = times.get(lap);
          const top = topTimes.get(lap);
          if (time === undefined) return { text: NO_TIME, faster: false };
          if (row === 0 || top === undefined) return { text: formatLap(time / 1000), faster: false };
          return { text: signedSeconds(time - top), faster: time < top };
        }),
      };
    }),
  };
}

interface Props {
  state: OverlayData;
  /** The leaderboard's 1 Hz snapshot, so positions match it. */
  standings: StandingRow[];
}

/**
 * Lap-by-lap comparison, lower centre, for the drivers picked in the control
 * panel (overlayState.lastLaps: up to three, over the last 1–10 laps).
 */
export function LastLaps({ state, standings }: Props) {
  const built = buildTable(state, standings);
  // Same object until something shown changes, so the 60 Hz state frames don't
  // re-measure the rows' layout animation every tick.
  const signature = JSON.stringify(built);
  const table = useMemo(() => built, [signature]);
  const visible = (state.overlayState.lastLaps?.visible ?? false) && table.drivers.length > 0;

  return (
    // Keyed by lap count: another count changes the width, so the old table plays out before the new one comes in.
    <AnimatePresence mode="wait">{visible && <Table key={table.laps} table={table} />}</AnimatePresence>
  );
}

/**
 * Pieces in the order they come in (PANEL_STAGGER apart): title, lap numbers,
 * then the drivers' rows from the top. They leave in reverse. One set per
 * number of drivers, so a shorter table doesn't wait on rows it hasn't got.
 */
const PIECES = Array.from({ length: LAST_LAPS_MAX_DRIVERS + 1 }, (_, driverCount) => {
  const rows = Array.from({ length: driverCount }, (): Move => MOVE.rowWipe);
  const [title, lapNumbers, ...driverRows] = panelPieces([MOVE.boxWipeDown, MOVE.slideFromBehind, ...rows]);
  return { title, lapNumbers, driverRows };
});

const Table = memo(function Table({ table }: { table: LastLapsTable }) {
  const { laps, lapNumbers, drivers } = table;
  const pieces = PIECES[drivers.length];
  const rowStyle = lastLapsRowStyle(laps);

  return (
    <div style={LL.panel}>
      {/*
        The header is in here with the rows so it re-measures, and glides, when a removed row is gone.
        A row added on air comes in on its own slot's delay, by when the rows above have made room.
        propagate: hiding the panel plays every piece's exit.
      */}
      <AnimatePresence propagate>
        <motion.div
          key="header"
          layout="position"
          transition={rowReorder}
          initial="hidden"
          animate="visible"
          exit="exit"
          style={rowStyle}
        >
          <motion.div variants={pieces.title} style={LL.title}>
            {laps === 1 ? "LAST LAP" : `LAST ${laps} LAPS`}
          </motion.div>
          <div style={LL.lapNumbersSlot}>
            <motion.div variants={pieces.lapNumbers} style={LL.lapNumbers}>
              {lapNumbers.map((lap, i) => (
                <div key={i} style={LL.lapNumber}>
                  <WipeSwapText text={`LAP ${lap}`} />
                </div>
              ))}
            </motion.div>
          </div>
        </motion.div>

        {drivers.map((driver, row) => {
          const isLeader = driver.position === 1;
          return (
            <motion.div
              key={driver.id}
              layout="position"
              transition={rowReorder}
              variants={pieces.driverRows[row]}
              initial="hidden"
              animate="visible"
              exit="exit"
              style={rowStyle}
            >
              <div style={L.driver}>
                <div style={positionCellStyle(isLeader)}>{driver.position > 0 ? driver.position : "–"}</div>
                <div style={positionSlashStyle(isLeader)} />
                <div style={L.nameCell}>
                  <span style={L.flagSlot}>
                    <Flag country={driver.country} style={L.flag} placeholderStyle={L.flagPlaceholder} />
                  </span>
                  <span style={L.name}>{driver.name}</span>
                </div>
              </div>
              {driver.cells.map((cell, i) => (
                <div key={i} style={L.gap}>
                  <WipeSwapText text={cell.text} color={cell.faster ? FASTER_GREEN : undefined} />
                </div>
              ))}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
});
