import { AnimatePresence, motion } from "motion/react";
import { bytePct, msToKmh } from "../../../lib/utils";
import type { DriverTelemetry, OverlayData } from "../../../types";
import { shadowedBoxWipeFromLeft } from "./animations";
import { InputPedal } from "./input-telemetry/InputPedal";
import { InputTrace } from "./input-telemetry/InputTrace";
import { InputWheel } from "./input-telemetry/InputWheel";
import { ShiftLights } from "./input-telemetry/ShiftLights";
import { useInputHistory } from "./input-telemetry/useInputHistory";
import { INPUT_COLORS as C, INPUT_PANEL_WIDTH, INPUT_SHADOW_MARGIN, inputStyles as I } from "./styles";

const panelWipe = shadowedBoxWipeFromLeft(INPUT_PANEL_WIDTH, INPUT_SHADOW_MARGIN);

/**
 * Input telemetry for the driver picked in the control panel
 * (overlayState.inputTelemetry), lower centre: a scrolling trace of
 * throttle, brake and steering, then brake / throttle bars,
 * shift lights, gear, speed and the steering wheel.
 */
export function InputTelemetry({ state }: { state: OverlayData }) {
  const { visible = false, driverId = null } = state.overlayState.inputTelemetry ?? {};
  const driver = driverId != null ? state.drivers[driverId] : undefined;

  return (
    <div style={I.row}>
      {/* Keyed by driver: switching drivers wipes the old panel out and starts a fresh trace. */}
      <AnimatePresence mode="wait">
        {visible && driverId != null && driver && (
          <motion.div
            key={driverId}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={panelWipe}
            style={I.panel}
          >
            <Body telemetry={driver.telemetry} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Missing telemetry (driver not sending yet) reads as a stationary car in neutral. */
function Body({ telemetry: tel }: { telemetry: DriverTelemetry | null }) {
  const samples = useInputHistory(tel);
  const gear = tel?.currentGear ?? 0;
  // wheelRotation is radians; negated so the wheel turns the way the driver steers.
  const wheelDeg = (tel?.wheelRotation ?? 0) * (180 / Math.PI) * -1;

  return (
    <>
      <InputTrace samples={samples} />

      <div style={I.pedals}>
        <InputPedal pct={bytePct(tel?.brake ?? 0)} color={C.brake} />
        <InputPedal pct={bytePct(tel?.throttle ?? 0)} color={C.throttle} />
      </div>

      <div style={I.dash}>
        <ShiftLights
          rpm={tel?.EngineRPM ?? 0}
          minAlertRpm={tel?.minAlertRPM ?? 0}
          maxAlertRpm={tel?.maxAlertRPM ?? 0}
        />
        <div style={I.gear}>{gear === 0 ? "N" : gear}</div>
        <div style={I.speed}>{Math.round(msToKmh(tel?.speed ?? 0))}</div>
        <div style={I.speedUnit}>km/h</div>
      </div>

      <InputWheel rotationDeg={wheelDeg} />
    </>
  );
}
