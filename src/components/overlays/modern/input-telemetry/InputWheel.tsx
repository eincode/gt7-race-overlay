import { INPUT_COLORS as C, inputStyles as I } from "../styles";

/** Grey three-spoke wheel with an amber top marker, turned `rotationDeg` degrees clockwise (0 = centred). */
export function InputWheel({ rotationDeg }: { rotationDeg: number }) {
  return (
    <svg viewBox="0 0 100 100" style={I.wheel} aria-hidden>
      <g transform={`rotate(${rotationDeg} 50 50)`}>
        <circle cx={50} cy={50} r={43.5} fill="none" stroke={C.wheel} strokeWidth={9} />
        <path
          d="M8 55 C22 52 30 38 50 38 C70 38 78 52 92 55 L92 62 C78 61 66 61 59 65 L60 92 L40 92 L41 65 C34 61 22 61 8 62 Z"
          fill={C.wheel}
        />
        <circle cx={50} cy={51} r={9} fill={C.background} />
        <rect x={47} y={1.5} width={6} height={10} fill={C.gear} />
      </g>
    </svg>
  );
}
