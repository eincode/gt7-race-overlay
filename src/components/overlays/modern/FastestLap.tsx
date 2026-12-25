import { AnimatePresence, motion } from "motion/react";
import { formatLap } from "../../../lib/utils";
import type { OverlayData } from "../../../types";
import { MOVE, panelPieces } from "./animations";
import { Flag } from "./Flag";
import { fastestLapStyles as F } from "./styles";
import { useFastestLapNotice } from "./useFastestLapNotice";

/** Pieces in the order they come in (PANEL_STAGGER apart); they leave in reverse (bar first). */
const [labelWipe, nameSlide, timeSlide, barDrop] = panelPieces([
  MOVE.boxWipeDown,
  MOVE.slideFromBehind,
  MOVE.slideFromBehindSlow,
  MOVE.barDrop,
]);

/**
 * Top-centre notice when a driver sets a new session-best lap on lap 2 or
 * later (see useFastestLapNotice). Automatic: no control panel toggle.
 */
export function FastestLap({ state }: { state: OverlayData }) {
  const notice = useFastestLapNotice(state.drivers, `${state.session?.id}:${state.raceState.mode}`);
  const entry = notice ? state.roster.find((r) => r.id === notice.driverId) : undefined;

  return (
    // mode="wait": a newer fastest lap plays the old notice out before its own comes in.
    <AnimatePresence mode="wait">
      {notice && (
        <motion.div key={notice.id} initial="hidden" animate="visible" exit="exit" style={F.panel}>
          <div style={F.row}>
            <motion.div variants={labelWipe} style={F.label}>
              FASTEST LAP
            </motion.div>
            <div style={F.slot}>
              <motion.div variants={nameSlide} style={F.nameBox}>
                <Flag country={entry?.country ?? ""} style={F.flag} />
                <span style={F.name}>{entry?.name ?? `#${notice.driverId}`}</span>
              </motion.div>
            </div>
            <div style={F.slot}>
              <motion.div variants={timeSlide} style={F.timeBox}>
                {formatLap(notice.lapMs / 1000)}
              </motion.div>
            </div>
          </div>

          <motion.div variants={barDrop} style={F.bar}>
            <span>LAP {notice.lap}</span>
            {notice.improvementMs != null && (
              <>
                <span>·</span>
                <span>-{(notice.improvementMs / 1000).toFixed(3)}</span>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
