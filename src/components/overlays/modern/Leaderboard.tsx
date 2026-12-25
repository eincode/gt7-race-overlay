import { AnimatePresence, motion } from "motion/react";
import { memo, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { UNKNOWN_TEXT_OPACITY } from "../../../hooks/useStandings";
import { Flag } from "./Flag";
import { FuelIcon } from "./fuel-compare/FuelIcon";
import {
  finishSlideFromBehindRow,
  leaderboardRowWipeThenUnclip,
  pitFuelSlideFromBehindTag,
  pitTagSlideFromBehindTimer,
  pitTimerTextSlide,
  pitTimerWipe,
  rowReorder,
  wipedAwayUnderPitTimerWipe,
  type RowPosition,
} from "./animations";
import {
  finishStyles as F,
  leaderboardStyles as L,
  pitStyles as P,
  intervalDebugStyle,
  pitTagStyle,
  positionCellStyle,
  positionSlashStyle,
  SKY_BLUE,
} from "./styles";

export interface LeaderboardEntry {
  id: number;
  name: string;
  /** ISO alpha-2 code for the flag before the name; empty shows a placeholder flag. */
  country: string;
  /** Gap box text: the race column's value (the relay's interval by default, "--" for the leader), best lap otherwise. */
  detail: string;
  /** Smaller unit after `detail` ("L", "km/h", "PITS"…); absent in gap mode and outside a race. */
  unit?: string;
  /**
   * What kind of value `detail` is (the race column, or the mode outside a race). When it
   * changes the new value wipes in over the old one; value updates under the same key don't.
   * Absent on unknown rows, which never animate.
   */
  detailKey?: string;
  /** A position no driver reported: name and gap text are dimmed. */
  unknown?: boolean;
  /**
   * Set while in the pits, or while a completed stop's time is held: the gap box shows `pit.time` over `detail`, with a PIT tag past the row's right edge.
   * `fuel` (litres, e.g. "23.4"): only while in the pits with fuel data; a fuel box beside the PIT tag.
   */
  pit?: { time: string; final: boolean; fuel?: string };
  /** Race/endurance only: has taken the chequered flag; a checkerboard box sits past the row's right edge. */
  finished?: boolean;
  /** Debug only (`?debug`): why the Interval box shows no time, drawn past the row's right edge. */
  debug?: string;
}

/** Click on a known (non-unknown) driver row; `position` is the displayed 1-based position (index + 1). */
export type LeaderboardRowClick = (driverId: number, position: number, e: MouseEvent<HTMLDivElement>) => void;

export interface LeaderboardProps {
  entries: LeaderboardEntry[];
  /** Opt-in (director mirror): makes known-driver rows clickable. Unknown rows never are. */
  onRowClick?: LeaderboardRowClick;
  /** Opt-in (director mirror): outlines this driver's row. */
  highlightedDriverId?: number | null;
}

function sameEntries(a: LeaderboardProps, b: LeaderboardProps) {
  return (
    a.onRowClick === b.onRowClick &&
    a.highlightedDriverId === b.highlightedDriverId &&
    a.entries.length === b.entries.length &&
    a.entries.every((x, i) => {
      const y = b.entries[i];
      return (
        x.id === y.id &&
        x.name === y.name &&
        x.country === y.country &&
        x.detail === y.detail &&
        x.unit === y.unit &&
        x.detailKey === y.detailKey &&
        x.unknown === y.unknown &&
        x.pit?.time === y.pit?.time &&
        x.pit?.final === y.pit?.final &&
        x.pit?.fuel === y.pit?.fuel &&
        x.finished === y.finished &&
        x.debug === y.debug
      );
    })
  );
}

/**
 * Row style. Without the opt-in props this is exactly `L.row` (same object),
 * so the OBS overlay is untouched. The highlight is an outline, which never
 * affects layout; it fills the 3px row gap.
 */
function rowStyle(clickable: boolean, highlighted: boolean): CSSProperties {
  if (!clickable && !highlighted) return L.row;
  return {
    ...L.row,
    ...(clickable && { cursor: "pointer" }),
    ...(highlighted && { outline: `4px solid ${SKY_BLUE}`, outlineOffset: 0, borderRadius: 4 }),
  };
}

/** The gap box's value, with its smaller unit. */
function DetailText({ detail, unit }: { detail: string; unit?: string }) {
  return (
    <>
      {detail}
      {unit && <span style={L.gapUnit}>{unit}</span>}
    </>
  );
}

/**
 * The gap box's text. When `detailKey` changes (another race column, or a mode
 * change) the new value wipes in over the old one exactly like the pit timer
 * does (pitTimerWipe + pitTimerTextSlide), with the old value clipped away
 * along the same edge; once done, the plain span is back. In the pits the pit
 * timer has priority: the switch happens silently underneath it, so the timer
 * leaving reveals the current column. With no switch the DOM is the plain span.
 */
function DetailValue({ entry, textOpacity }: { entry: LeaderboardEntry; textOpacity: number }) {
  const { detail, unit, detailKey } = entry;
  const inPit = entry.pit !== undefined;
  // `id` keys the animation layer, so re-pointing an in-flight swap at a new detailKey doesn't restart it.
  const [swap, setSwap] = useState<{ id: number; key: string; from: { detail: string; unit?: string } } | null>(null);
  const last = useRef({ detail, unit, detailKey });
  const nextSwapId = useRef(0);

  // Layout effect: the swap starts before the new value is ever painted on its own.
  useLayoutEffect(() => {
    const prev = last.current;
    last.current = { detail, unit, detailKey };
    if (prev.detailKey === detailKey) return;
    if (prev.detailKey === undefined || detailKey === undefined || inPit) setSwap(null);
    else if (prev.detail === detail && prev.unit === unit) {
      // Same text under a new key (e.g. race bestLap -> qualifying): no wipe. A swap already
      // running keeps going untouched; it just follows the new key.
      setSwap((s) => (s !== null && s.key === prev.detailKey ? { ...s, key: detailKey } : s));
    } else setSwap({ id: nextSwapId.current++, key: detailKey, from: { detail: prev.detail, unit: prev.unit } });
  }, [detail, unit, detailKey, inPit]);

  // Until the effect re-points it, a running swap whose key just changed to the same text
  // must stay mounted for this render too, or it would unmount and replay from the start.
  const prev = last.current;
  const keptAcrossSameText =
    swap !== null &&
    swap.key === prev.detailKey &&
    detailKey !== undefined &&
    !inPit &&
    detail === prev.detail &&
    unit === prev.unit;
  const swapping = swap !== null && (swap.key === detailKey || keptAcrossSameText);
  return (
    <>
      <span style={swapping ? { opacity: textOpacity, visibility: "hidden" } : { opacity: textOpacity }}>
        <DetailText detail={detail} unit={unit} />
      </span>
      {swapping && (
        <motion.div
          key={swap.id}
          initial="hidden"
          animate="visible"
          style={L.gapSwapLayer}
          onAnimationComplete={() => setSwap(null)}
        >
          <motion.div variants={wipedAwayUnderPitTimerWipe} style={L.gapSwapLayer}>
            <div style={L.gapSwapText}>
              <span>
                <DetailText {...swap.from} />
              </span>
            </div>
          </motion.div>
          <motion.div variants={pitTimerWipe} style={L.gapSwapLayer}>
            <motion.div variants={pitTimerTextSlide} style={L.gapSwapText}>
              <span>
                <DetailText detail={detail} unit={unit} />
              </span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}

// Memoised so the 60 Hz state frames don't re-measure the layout animation every tick.
export const Leaderboard = memo(function Leaderboard({ entries, onRowClick, highlightedDriverId }: LeaderboardProps) {
  return (
    <div style={L.list}>
      {entries.map((entry, index) => {
        const isLeader = index === 0;
        const position: RowPosition = { fromTop: index, fromBottom: entries.length - 1 - index, finished: entry.finished };
        const textOpacity = entry.unknown ? UNKNOWN_TEXT_OPACITY : 1;
        const onClick =
          onRowClick && !entry.unknown
            ? (e: MouseEvent<HTMLDivElement>) => onRowClick(entry.id, index + 1, e)
            : undefined;
        const highlighted = highlightedDriverId != null && !entry.unknown && entry.id === highlightedDriverId;

        return (
          <motion.div
            key={entry.id}
            layout="position"
            transition={rowReorder}
            custom={position}
            variants={leaderboardRowWipeThenUnclip}
            style={rowStyle(onClick !== undefined, highlighted)}
            {...(onClick && { onClick })}
          >
            <div style={L.driver}>
              <div style={positionCellStyle(isLeader)}>{index + 1}</div>
              <div style={positionSlashStyle(isLeader)} />
              <div style={L.nameCell}>
                <span style={L.flagSlot}>
                  <Flag country={entry.country} style={L.flag} placeholderStyle={L.flagPlaceholder} />
                </span>
                <span style={{ ...L.name, opacity: textOpacity }}>{entry.name}</span>
              </div>
            </div>
            <div style={L.gap}>
              <DetailValue entry={entry} textOpacity={textOpacity} />
              <AnimatePresence>
                {entry.pit && (
                  <motion.div
                    key="pit-timer"
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    variants={pitTimerWipe}
                    style={P.timerOverGap}
                  >
                    <motion.div variants={pitTimerTextSlide} style={P.timerOverGapText}>
                      {entry.pit.time}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div style={P.tagSlotPastRow}>
              <AnimatePresence>
                {entry.pit && (
                  <motion.div
                    key="pit-tag"
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    variants={pitTagSlideFromBehindTimer}
                    style={pitTagStyle(entry.pit.final)}
                  >
                    PIT
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {entry.pit?.fuel !== undefined && (
                  <motion.div
                    key="pit-fuel"
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    variants={pitFuelSlideFromBehindTag}
                    style={P.fuelBox}
                  >
                    <FuelIcon style={P.fuelBoxIcon} />
                    <span>
                      {entry.pit.fuel}
                      <span style={P.fuelBoxUnit}>L</span>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div style={F.slotPastRow}>
              {/* initial={false}: a row that comes in already finished has its box in place, under the row's own wipe. */}
              <AnimatePresence initial={false}>
                {entry.finished && (
                  <motion.div
                    key="finish"
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    variants={finishSlideFromBehindRow}
                    style={F.box}
                  />
                )}
              </AnimatePresence>
            </div>
            {entry.debug && <div style={intervalDebugStyle}>{entry.debug}</div>}
          </motion.div>
        );
      })}
    </div>
  );
}, sameEntries);
