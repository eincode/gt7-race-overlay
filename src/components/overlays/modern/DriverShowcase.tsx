import { AnimatePresence, motion } from "motion/react";
import placeholderPhoto from "../../../assets/driver-placeholder.png";
import type { StandingRow } from "../../../hooks/useStandings";
import { driverPhotoUrl } from "../../../lib/photos";
import type { RosterEntry } from "../../../types";
import type { OverlayData } from "../../../types";
import { MOVE, panelPieces } from "./animations";
import { carName } from "./car";
import { Flag } from "./Flag";
import { showcaseStyles as C } from "./styles";

/** Pieces in the order they come in (PANEL_STAGGER apart); they leave in reverse. */
const [positionWipe, nameSlide, carWipe, photoRise] = panelPieces([
  MOVE.boxWipeDown,
  MOVE.slideFromBehind,
  MOVE.rowWipe,
  MOVE.riseFromBelow,
]);

interface Props {
  state: OverlayData;
  /** The leaderboard's 1 Hz snapshot, so the position matches it. */
  standings: StandingRow[];
}

/** Lower-third spotlight for the driver picked in the control panel (overlayState.driverShowcase). */
export function DriverShowcase({ state, standings }: Props) {
  const { roster, drivers, overlayState } = state;
  const { visible, driverId } = overlayState.driverShowcase;
  const entry = roster.find((r) => r.id === driverId);

  return (
    // mode="wait": switching drivers plays the old card out before the new one comes in.
    <AnimatePresence mode="wait">
      {visible && driverId != null && entry && (
        <motion.div key={driverId} initial="hidden" animate="visible" exit="exit" style={C.panel}>
          <Photo entry={entry} />

          <div style={C.nameRow}>
            <motion.div variants={positionWipe} style={C.position}>
              {standings.find((s) => s.id === driverId)?.rank ?? "–"}
            </motion.div>
            <div style={C.nameSlot}>
              <motion.div variants={nameSlide} style={C.nameBox}>
                <span style={C.name}>{entry.name}</span>
                <Flag country={entry.country} style={C.flag} />
              </motion.div>
            </div>
          </div>

          <motion.div variants={carWipe} style={C.subtitleRow}>
            {entry.psnId && (
              <div style={C.psnId}>
                <span style={C.subtitleText}>{entry.psnId}</span>
              </div>
            )}
            <div style={C.carName}>
              <span style={C.subtitleText}>{carName(drivers[driverId]?.telemetry?.carCode) ?? ""}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The photo uploaded in the control panel (served by the relay), else the helmet placeholder. */
function Photo({ entry }: { entry: RosterEntry }) {
  return (
    <motion.img
      variants={photoRise}
      src={driverPhotoUrl(entry) ?? placeholderPhoto}
      alt={entry.name}
      style={C.photo}
    />
  );
}
