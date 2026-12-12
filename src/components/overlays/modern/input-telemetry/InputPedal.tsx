import { inputPedalCapStyle, inputPedalLabelStyle, inputStyles as I } from "../styles";

/**
 * One pedal: value on top, then a cap that lights at 100%, the bar filling
 * from the bottom, and a cap that lights as soon as the pedal moves. `pct` is 0–100.
 */
export function InputPedal({ pct, color }: { pct: number; color: string }) {
  const value = Math.round(pct);

  return (
    <div style={I.pedal}>
      <div style={inputPedalLabelStyle(value > 0)}>{value}</div>
      <div style={inputPedalCapStyle(value >= 100, color)} />
      <div style={I.pedalBody}>
        <div style={{ ...I.pedalFill, height: `${Math.min(100, Math.max(0, pct))}%`, background: color }} />
      </div>
      <div style={inputPedalCapStyle(value > 0, color)} />
    </div>
  );
}
