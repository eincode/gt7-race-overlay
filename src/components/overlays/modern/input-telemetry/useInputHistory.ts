import { useEffect, useRef } from "react";
import type { DriverTelemetry } from "../../../../types";

/** How much history the trace shows, newest at the right edge. */
export const INPUT_HISTORY_MS = 6000;

/** Wheel rotation (radians) that puts the steering trace on the top or bottom gridline. */
const STEERING_FULL_SCALE_RAD = Math.PI / 2;

/** One telemetry frame, every channel 0–1. Steering 0.5 is centred, higher is turned left. */
export interface InputSample {
  /** performance.now() when the frame arrived. */
  t: number;
  throttle: number;
  brake: number;
  steering: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function toSample(tel: DriverTelemetry, t: number): InputSample {
  return {
    t,
    throttle: clamp01(tel.throttle / 255),
    brake: clamp01(tel.brake / 255),
    steering: clamp01(0.5 + (tel.wheelRotation ?? 0) / STEERING_FULL_SCALE_RAD / 2),
  };
}

/**
 * The last INPUT_HISTORY_MS of a driver's inputs, one sample per state frame
 * (each frame brings a new telemetry object). Starts empty when the panel
 * mounts and fills in from the right. Reads one frame behind, since the
 * sample is stored after render; at ~60 Hz that can't be seen.
 */
export function useInputHistory(tel: DriverTelemetry | null): InputSample[] {
  const samples = useRef<InputSample[]>([]);

  useEffect(() => {
    if (!tel) return;
    const now = performance.now();
    const buf = samples.current;
    buf.push(toSample(tel, now));
    // Keep one sample past the left edge so the lines reach it.
    let drop = 0;
    while (drop < buf.length - 2 && buf[drop + 1].t < now - INPUT_HISTORY_MS) drop++;
    if (drop > 0) buf.splice(0, drop);
  }, [tel]);

  return samples.current;
}
