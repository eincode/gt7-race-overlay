import { INPUT_COLORS as C, inputShiftLightStyle, inputStyles as I } from "../styles";

const GREEN_LIGHTS = 4;
const RED_LIGHTS = 2;
const LIGHTS = GREEN_LIGHTS + RED_LIGHTS;

interface Props {
  rpm: number;
  minAlertRpm: number;
  maxAlertRpm: number;
}

/**
 * Six lights, one per even step up to the car's maxAlertRPM. The two red ones
 * start at minAlertRPM (the game's shift point), so the greens cover the same
 * span again below it.
 */
export function ShiftLights({ rpm, minAlertRpm, maxAlertRpm }: Props) {
  const hasRange = maxAlertRpm > minAlertRpm && minAlertRpm > 0;
  const step = hasRange ? (maxAlertRpm - minAlertRpm) / RED_LIGHTS : 0;
  const first = minAlertRpm - step * GREEN_LIGHTS;

  return (
    <div style={I.shiftLights}>
      {Array.from({ length: LIGHTS }, (_, i) => (
        <div
          key={i}
          style={inputShiftLightStyle(hasRange && rpm >= first + step * i, i < GREEN_LIGHTS ? C.shiftGreen : C.shiftRed)}
        />
      ))}
    </div>
  );
}
