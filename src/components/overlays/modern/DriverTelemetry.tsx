import { AnimatePresence, motion } from "motion/react";
import { formatPitTime, type PitDisplay } from "../../../hooks/usePitDisplay";
import type { StandingRow } from "../../../hooks/useStandings";
import { bytePct, msToKmh } from "../../../lib/utils";
import type { DriverTelemetry as Telemetry, OverlayData } from "../../../types";
import {
  lapBoxWipe,
  lapCounterSlideFromBehindLapBox,
  leaderboardDuration,
  leaderboardRowWipe,
  pitSlotOpen,
  pitTagSlideFromBehindTimer,
  pitTimerTextSlide,
  pitTimerWipe,
  shortHeaderExitDelay,
  type RowPosition,
} from "./animations";
import { GearStrip } from "./driver-telemetry/GearStrip";
import { Flag } from "./Flag";
import { PedalBar } from "./driver-telemetry/PedalBar";
import { RpmBar } from "./driver-telemetry/RpmBar";
import { SteeringWheel } from "./driver-telemetry/SteeringWheel";
import { ACCENT_RED, SKY_BLUE, pitStyles as P, pitTagStyle, telemetryStyles as T } from "./styles";

/** The body is a single row wiping in after the header, like the leaderboard's first row. */
const BODY_POSITION: RowPosition = { fromTop: 0, fromBottom: 0 };
const HEADER_EXIT_DELAY = shortHeaderExitDelay(leaderboardDuration(1));

interface Props {
  state: OverlayData;
  /** The leaderboard's 1 Hz snapshot, so the position matches it and doesn't flicker in a close battle. */
  standings: StandingRow[];
  /** Per-driver pit state from usePitDisplay, shared with the leaderboard. */
  pits: Map<number, PitDisplay>;
}

/** Live telemetry for the driver picked in the control panel (overlayState.driverTelemetry). */
export function DriverTelemetry({ state, standings, pits }: Props) {
  const { drivers, roster, overlayState } = state;
  const { visible, driverId } = overlayState.driverTelemetry;
  const driver = driverId != null ? drivers[driverId] : undefined;
  const entry = roster.find((r) => r.id === driverId);

  return (
    // mode="wait": switching drivers plays the old panel out before the new one comes in.
    <AnimatePresence mode="wait">
      {visible && driverId != null && driver && (
        <motion.div key={driverId} initial="hidden" animate="visible" exit="exit" style={T.panel}>
          <Header
            position={standings.find((s) => s.id === driverId)?.rank ?? 0}
            name={entry?.name ?? `#${driverId}`}
            country={entry?.country ?? ""}
            pit={pits.get(driverId)}
          />
          <motion.div custom={BODY_POSITION} variants={leaderboardRowWipe} style={T.body}>
            <Body telemetry={driver.telemetry} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface HeaderProps {
  position: number;
  name: string;
  country: string;
  pit: PitDisplay | undefined;
}

function Header({ position, name, country, pit }: HeaderProps) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <motion.div custom={HEADER_EXIT_DELAY} variants={lapBoxWipe} style={T.position}>
        {position > 0 ? position : "–"}
      </motion.div>
      <div style={T.nameSlot}>
        <motion.div custom={HEADER_EXIT_DELAY} variants={lapCounterSlideFromBehindLapBox} style={T.nameRow}>
          <div style={T.nameBox}>
            <Flag country={country} style={T.flag} />
            <span style={T.name}>{name}</span>
          </div>
          {/* Own presence so pit entry/exit animates on its own; it rides the name row's slide when the panel hides. */}
          <AnimatePresence>
            {pit && (
              <motion.div
                key="pit"
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={pitSlotOpen}
                style={P.slotBesideName}
              >
                <div style={P.slotBesideNameInner}>
                  <motion.div variants={pitTimerWipe} style={P.timerBox}>
                    <motion.span variants={pitTimerTextSlide} style={{ display: "block" }}>
                      {formatPitTime(pit.ms)}
                    </motion.span>
                  </motion.div>
                  <div style={P.tagSlot}>
                    <motion.div variants={pitTagSlideFromBehindTimer} style={pitTagStyle(pit.kind === "final")}>
                      PIT
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}

/** Missing telemetry (driver not sending yet) reads as a stationary car in neutral. */
function Body({ telemetry: tel }: { telemetry: Telemetry | null }) {
  // wheelRotation is radians; negated so the wheel turns the way the driver steers.
  const steeringWheelAngle = (tel?.wheelRotation ?? 0) * (180 / Math.PI) * -1;

  return (
    <>
      <div style={T.inputs}>
        <PedalBar pct={bytePct(tel?.brake ?? 0)} color={ACCENT_RED} />
        <SteeringWheel rotationDeg={steeringWheelAngle} />
        <PedalBar pct={bytePct(tel?.throttle ?? 0)} color={SKY_BLUE} />
      </div>

      <div style={T.divider} />

      <div style={T.dash}>
        <RpmBar
          rpm={tel?.EngineRPM ?? 0}
          minAlertRpm={tel?.minAlertRPM ?? 0}
          maxAlertRpm={tel?.maxAlertRPM ?? 0}
        />
        <GearStrip current={tel?.currentGear ?? 0} gears={tel?.gears ?? 0} />
        <div style={T.speed}>{Math.round(msToKmh(tel?.speed ?? 0))}</div>
        <div style={T.speedUnit}>km/h</div>
      </div>
    </>
  );
}
