import type { CSSProperties } from "react";

/** Fuel pump glyph, filled in `currentColor`. */
export function FuelIcon({ style }: { style: CSSProperties }) {
  return (
    <svg viewBox="0 0 26 30" style={style} aria-hidden="true">
      {/* Pump body with its display window cut out, on a base. */}
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M4 2h11a2 2 0 0 1 2 2v22H2V4a2 2 0 0 1 2-2Zm2 3a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H6Z"
      />
      <rect x="0" y="26" width="19" height="4" rx="1" fill="currentColor" />
      {/* Hose down the side to the nozzle holder. */}
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17 13h2a2 2 0 0 1 2 2v7a2 2 0 0 0 4 0V9l-3.5-3.5"
      />
    </svg>
  );
}
