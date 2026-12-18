import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  lapBoxWipe,
  lapCounterSlideFromBehindLapBox,
  leaderboardDuration,
  leaderboardRowWipe,
  raceNameSlideFromBehindLapCounter,
  type RowPosition,
} from "../animations";
import { Flag } from "../Flag";
import { leaderboardStyles as L, raceTitle } from "../styles";
import { WipeSwapText } from "../WipeSwapText";
import { paginate, RESULTS_PER_COLUMN, splitColumns } from "./paging";
import { gapStyle, positionCellStyle, positionSlashStyle, R } from "./styles";

export interface ResultRow {
  /** Stable React key (driver id). */
  key: string;
  /** 1-based classified position. */
  pos: number;
  name: string;
  /** ISO alpha-2; empty shows the placeholder flag. */
  country: string;
  /** Car label under the name; null hides the line. */
  car: string | null;
  /** Best lap (qualifying) or total time (race). */
  time: string;
  /** "POLE" / "WINNER" for P1, then the gap. */
  gap: string;
}

interface Props {
  /** Session name for the top box; falls back to RACE_NAME when empty. */
  sessionName?: string;
  /** Red title box, e.g. "RACE RESULTS". */
  title: string;
  /** Dark box beside the title (track, laps). */
  info: string;
  /** Title over the time column, e.g. "BEST LAP". */
  timeTitle: string;
  rows: ResultRow[];
}

/** Seconds each page stays up before the next wipes in (`?seconds=` overrides). */
const DEFAULT_PAGE_SECONDS = 12;
/**
 * Hold before anything animates, so the entrance plays after the OBS stinger
 * transition instead of under it (3× the old results pages' 520ms). `?delay=` (ms) overrides.
 */
const DEFAULT_START_DELAY_MS = 1560;

function readPageParams() {
  const params = new URLSearchParams(window.location.search);
  const page = Number(params.get("page"));
  const seconds = Number(params.get("seconds"));
  const delay = params.get("delay");
  const delayMs = delay === null ? NaN : Number(delay);
  return {
    /** `?page=N` (1-based) pins that page instead of cycling. */
    pinned: Number.isInteger(page) && page >= 1 ? page - 1 : null,
    holdMs: (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_PAGE_SECONDS) * 1000,
    startDelayMs: Number.isFinite(delayMs) && delayMs >= 0 ? delayMs : DEFAULT_START_DELAY_MS,
  };
}

/** False until the start hold is over; the board stays hidden until then. */
function useStarted() {
  const [{ startDelayMs }] = useState(readPageParams);
  const [started, setStarted] = useState(startDelayMs === 0);
  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setStarted(true), startDelayMs);
    return () => clearTimeout(timer);
  }, [started, startDelayMs]);
  return started;
}

/** Index of the page on screen: cycles through the pages, unless one is pinned in the URL. */
function usePageCycle(pageCount: number) {
  const [{ pinned, holdMs }] = useState(readPageParams);
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (pinned !== null || pageCount <= 1) return;
    const timer = setInterval(() => setPage((p) => (p + 1) % pageCount), holdMs);
    return () => clearInterval(timer);
  }, [pinned, pageCount, holdMs]);

  return Math.min(pinned ?? page, Math.max(pageCount - 1, 0));
}

/**
 * Full-screen classification in the Modern overlay's style: header boxes wipe
 * down and slide out from behind each other like the leaderboard header, rows
 * wipe in from the left with the leaderboard's stagger (left column first),
 * and a page change plays the leaderboard exit before the next page comes in.
 */
export function ResultsBoard({ sessionName, title, info, timeTitle, rows }: Props) {
  const started = useStarted();
  const pages = paginate(rows);
  const page = usePageCycle(pages.length);
  const pageRows = pages[page] ?? [];
  const exitDuration = leaderboardDuration(pageRows.length);

  return (
    <div className="overlay-root" style={R.root}>
      <motion.div initial="hidden" animate={started ? "visible" : "hidden"} style={R.frame}>
        <motion.div custom={0} variants={lapBoxWipe} style={R.raceName}>
          {raceTitle(sessionName)}
        </motion.div>

        <div style={R.titleRow}>
          <motion.div custom={0} variants={lapBoxWipe} style={R.title}>
            {title}
          </motion.div>
          <div style={R.slot}>
            <motion.div custom={0} variants={lapCounterSlideFromBehindLapBox} style={R.info}>
              {info}
            </motion.div>
          </div>
          {pages.length > 1 && (
            <div style={R.slot}>
              <motion.div custom={0} variants={raceNameSlideFromBehindLapCounter} style={R.page}>
                <WipeSwapText text={`PAGE ${page + 1} / ${pages.length}`} />
              </motion.div>
            </div>
          )}
        </div>

        <div style={R.boardArea}>
          <AnimatePresence mode="wait">
            {started && (
              <motion.div key={page} initial="hidden" animate="visible" exit="exit" style={R.board}>
                {splitColumns(pageRows).map((column, ci) => (
                  <div key={ci} style={R.column}>
                    <ColumnHeader timeTitle={timeTitle} exitDuration={exitDuration} />
                    {column.length === 0 && <div style={R.empty}>Waiting for classified drivers</div>}
                    {column.map((row, ri) => {
                      const index = ci * RESULTS_PER_COLUMN + ri;
                      const position: RowPosition = { fromTop: index, fromBottom: pageRows.length - 1 - index };
                      return <ResultRowView key={row.key} row={row} position={position} />;
                    })}
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

/** Column titles: the driver box wipes down like the lap box, the value titles slide out from behind it. */
function ColumnHeader({ timeTitle, exitDuration }: { timeTitle: string; exitDuration: number }) {
  return (
    <div style={R.headerRow}>
      <motion.div custom={exitDuration} variants={lapBoxWipe} style={R.headerDriver}>
        DRIVER
      </motion.div>
      <div style={R.timeSlot}>
        <motion.div custom={exitDuration} variants={lapCounterSlideFromBehindLapBox} style={R.headerTitle}>
          {timeTitle}
        </motion.div>
      </div>
      <div style={R.gapSlot}>
        <motion.div custom={exitDuration} variants={raceNameSlideFromBehindLapCounter} style={R.headerTitle}>
          GAP
        </motion.div>
      </div>
    </div>
  );
}

function ResultRowView({ row, position }: { row: ResultRow; position: RowPosition }) {
  const isLeader = row.pos === 1;
  return (
    <motion.div custom={position} variants={leaderboardRowWipe} style={R.row}>
      <div style={R.driver}>
        <div style={positionCellStyle(isLeader)}>{row.pos}</div>
        <div style={positionSlashStyle(isLeader)} />
        <div style={R.nameCell}>
          <span style={R.flagSlot}>
            <Flag country={row.country} style={R.flag} placeholderStyle={L.flagPlaceholder} />
          </span>
          <span style={R.nameStack}>
            <span style={R.name}>{row.name}</span>
            {row.car && <span style={R.car}>{row.car}</span>}
          </span>
        </div>
      </div>
      <div style={R.time}>{row.time}</div>
      <div style={gapStyle(isLeader)}>{row.gap}</div>
    </motion.div>
  );
}
