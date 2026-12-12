import { INPUT_COLORS as C, INPUT_TRACE_HEIGHT, INPUT_TRACE_WIDTH, inputStyles as I } from "../styles";
import { INPUT_HISTORY_MS, type InputSample } from "./useInputHistory";

const W = INPUT_TRACE_WIDTH;
const H = INPUT_TRACE_HEIGHT;
const GRID_LINES = [0, 0.25, 0.5, 0.75, 1];

type Channel = Exclude<keyof InputSample, "t">;

/** Drawn bottom to top: the throttle stays readable over the rest. */
const SERIES: { channel: Channel; color: string; width: number }[] = [
  { channel: "steering", color: C.steering, width: 4 },
  { channel: "brake", color: C.brake, width: 3.3 },
  { channel: "throttle", color: C.throttle, width: 3.3 },
];

/** Line path for one channel; the newest sample sits on the right edge. */
function pathFor(samples: InputSample[], channel: Channel): string {
  const newest = samples[samples.length - 1].t;
  let d = "";
  for (const s of samples) {
    const x = W - ((newest - s.t) / INPUT_HISTORY_MS) * W;
    const y = (1 - s[channel]) * H;
    d += `${d ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/** Scrolling throttle / brake / steering history over five gridlines. */
export function InputTrace({ samples }: { samples: InputSample[] }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={I.trace} aria-hidden>
      <defs>
        {/* Lines that run off the left edge are cut there; the top and bottom stay open so 0% and 100% show in full. */}
        <clipPath id="input-trace-clip">
          <rect x={0} y={-10} width={W} height={H + 20} />
        </clipPath>
      </defs>
      {GRID_LINES.map((f) => (
        <line key={f} x1={0} x2={W} y1={f * H} y2={f * H} stroke={C.grid} strokeWidth={1.3} />
      ))}
      {samples.length > 1 && (
        <g clipPath="url(#input-trace-clip)" fill="none" strokeLinejoin="round" strokeLinecap="round">
          {SERIES.map(({ channel, color, width }) => (
            <path key={channel} d={pathFor(samples, channel)} stroke={color} strokeWidth={width} />
          ))}
        </g>
      )}
    </svg>
  );
}
