import type { CSSProperties } from "react";
import type { MessageLevel, SectorStatus } from "../../../types";

export const ACCENT_RED = "#E24A42";
export const SKY_BLUE = "#5CC8F5";

/** Fallback series title when the session has no name (older relays, or none set). */
export const RACE_NAME = "Pagurismo BRZx86 Series Race 2";

/** Top box of the leaderboard header and the results pages: the session name, else RACE_NAME. */
export function raceTitle(sessionName: string | null | undefined): string {
  return sessionName?.trim() || RACE_NAME;
}

/**
 * Sized for a 2560×1440 canvas (OverlayPage at /overlay/modern). Values were
 * scaled ×4/3 from the original 1080p layout and rounded to whole px.
 */
export const CANVAS_WIDTH = 2560;
export const CANVAS_HEIGHT = 1440;
/** Inset of every panel from the canvas edge. */
const SCREEN_MARGIN = 53;
/** Text size for anything that doesn't set its own. */
const BASE_FONT_SIZE = 21;

const LAP_BOX_OPACITY = 1;
export const RADIUS = 5;
const BOX_HEIGHT = 43;
const GAP_BETWEEN_HEADER_AND_LEADERBOARD = 11;

export const DARK_FILL = "rgba(0,0,0,0.6)";
export const POSITION_CELL_FILL = "rgba(0,0,0,0.85)";

/** Three grey bands with a white "no" sign over them, 3:2 like a flag. */
const NO_FLAG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20">
<rect width="30" height="6.67" fill="#bdbdbd"/>
<rect y="6.67" width="30" height="6.67" fill="#d4d4d4"/>
<rect y="13.33" width="30" height="6.67" fill="#e4e4e4"/>
<circle cx="15" cy="10" r="5.8" fill="none" stroke="#fff" stroke-width="1.8"/>
<line x1="10.9" y1="5.9" x2="19.1" y2="14.1" stroke="#fff" stroke-width="1.8"/>
</svg>`;
const NO_FLAG_IMAGE = `url("data:image/svg+xml,${encodeURIComponent(NO_FLAG_SVG)}")`;

const LEADERBOARD_FLAG_WIDTH = 32;
const LEADERBOARD_FLAG_GAP = 13;
/** Fits the widest column title ("TOP SPEED") at the value text's size. */
const LEADERBOARD_GAP_WIDTH = 160;
/** Widened by the flag and its gap, and by the value box past its original 128px, so the name keeps its room. */
const LEADERBOARD_WIDTH = 480 + LEADERBOARD_FLAG_WIDTH + LEADERBOARD_FLAG_GAP + (LEADERBOARD_GAP_WIDTH - 128);
const LEADERBOARD_ROW_GAP = 3;
const POSITION_CELL_WIDTH = 64;
const SLANT = 11;
const SLASH_THICKNESS = 7;

export function withOpacity(hex: string, opacity: number) {
  const alphaHex = Math.round(opacity * 255).toString(16).padStart(2, "0");
  return `${hex}${alphaHex}`;
}

const accentFill = withOpacity(ACCENT_RED, LAP_BOX_OPACITY);

const box: CSSProperties = {
  display: "flex",
  alignItems: "center",
  height: BOX_HEIGHT,
  padding: "5px 21px",
  color: "#fff",
};

const largeNumber: CSSProperties = {
  fontSize: 24,
  lineHeight: 1.75 / 1.125,
  fontWeight: 700,
};

export const S = {
  root: {
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
    padding: SCREEN_MARGIN,
    position: "relative",
    background: "transparent",
    fontFamily: "Montserrat, system-ui, sans-serif",
    fontSize: BASE_FONT_SIZE,
    fontWeight: 600,
  },
  panel: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: GAP_BETWEEN_HEADER_AND_LEADERBOARD,
  },
  /** Session row and leaderboard rows, spaced like the rows themselves. */
  table: {
    display: "flex",
    flexDirection: "column",
    gap: LEADERBOARD_ROW_GAP,
  },
  /** Second header row: session state over the driver boxes, column title over the value boxes. */
  sessionRow: {
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
    width: LEADERBOARD_WIDTH,
    height: BOX_HEIGHT,
  },
  /** Red session box (label + lap counter), as wide as a driver box (position cell through name). */
  session: {
    ...box,
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    background: accentFill,
    borderRadius: RADIUS,
  },
  /** Holds the counter, hiding it until it slides past the label's edge. Sized to the counter so label + counter centre together. */
  counterSlot: {
    minWidth: 0,
    overflow: "hidden",
  },
  /** Holds the column title box, hiding it until it slides past the session box's edge. */
  columnTitleSlot: {
    flexShrink: 0,
    width: LEADERBOARD_GAP_WIDTH,
    overflow: "hidden",
  },
  lap: {
    flexShrink: 0,
  },
  /** "N of M" after the label, on the same red. */
  counter: {
    display: "flex",
    alignItems: "center",
    gap: 11,
    paddingLeft: 11,
  },
  counterNum: largeNumber,
  /** Endurance countdown in the counter slot: tabular digits so the box doesn't jitter as they tick. */
  counterTime: { ...largeNumber, fontVariantNumeric: "tabular-nums" },
  /** Title of the value column below it ("INTERVAL", "FUEL"…), right-aligned and sized like the values. */
  columnTitle: {
    position: "relative",
    height: BOX_HEIGHT,
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingRight: 16,
    background: DARK_FILL,
    borderRadius: RADIUS,
    color: "#fff",
    whiteSpace: "nowrap",
  },
  raceName: {
    ...box,
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
} satisfies Record<string, CSSProperties>;

export const leaderboardStyles = {
  list: {
    display: "flex",
    flexDirection: "column",
    gap: LEADERBOARD_ROW_GAP,
    width: LEADERBOARD_WIDTH,
  },
  row: {
    position: "relative",
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
    height: BOX_HEIGHT,
    color: "#fff",
  },
  /** Position cell, slash and name joined into one box; the gap sits in its own box beside it. */
  driver: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    borderRadius: RADIUS,
    overflow: "hidden",
  },
  nameCell: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    marginLeft: -SLANT,
    paddingLeft: SLANT + 13,
    paddingRight: 19,
    gap: LEADERBOARD_FLAG_GAP,
    background: DARK_FILL,
    clipPath: `polygon(${SLANT}px 0, 100% 0, 100% 100%, 0 100%)`,
  },
  /** Fixed slot for the flag (or its placeholder) before the name. */
  flagSlot: {
    flexShrink: 0,
    width: LEADERBOARD_FLAG_WIDTH,
    display: "flex",
  },
  flag: {
    width: LEADERBOARD_FLAG_WIDTH,
    height: 21,
    borderRadius: 3,
    objectFit: "cover",
  },
  /** Grey "no flag" sign for unknown drivers and drivers with no (or no known) country. */
  flagPlaceholder: {
    display: "block",
    backgroundImage: NO_FLAG_IMAGE,
    backgroundSize: "100% 100%",
  },
  name: {
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  gap: {
    position: "relative",
    flexShrink: 0,
    width: LEADERBOARD_GAP_WIDTH,
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingRight: 16,
    background: DARK_FILL,
    borderRadius: RADIUS,
    fontVariantNumeric: "tabular-nums",
  },
  /** Unit after a race-column value ("L", "km/h", "PITS"), smaller than the number. */
  gapUnit: {
    marginLeft: 4,
    fontSize: 15,
  },
  /** Column switch only: a layer over the whole gap box holding the old or new value. */
  gapSwapLayer: {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
  },
  /** Column switch only: the value in a swap layer, right-aligned like the gap box's own text. */
  gapSwapText: {
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingRight: 16,
  },
} satisfies Record<string, CSSProperties>;

// ── Pit stop (leaderboard rows and the telemetry header) ────────────────────

const PIT_YELLOW = "#FFD200";
const PIT_TEXT = "#000";
/** Tag fill once the stop is over, so the held result reads differently from the live timer. */
const PIT_RESULT_COLOR = SKY_BLUE;

const pitTimerText: CSSProperties = {
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
  color: PIT_TEXT,
};

export const pitStyles = {
  /** Leaderboard: yellow layer wiping in over the gap box. */
  timerOverGap: {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    background: PIT_YELLOW,
    borderRadius: RADIUS,
  },
  /** Leaderboard: the timer text, right-aligned like the gap it covers. */
  timerOverGapText: {
    ...pitTimerText,
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingRight: 16,
  },
  /** Leaderboard: holds the PIT tag (then the fuel box) just past the row's right edge, hiding them until they clear the box before. */
  tagSlotPastRow: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: `calc(100% + ${LEADERBOARD_ROW_GAP}px)`,
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
    overflow: "hidden",
  },
  /** Leaderboard, in the pits only: the driver's fuel beside the PIT tag (slides out from behind it). */
  fuelBox: {
    height: "100%",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "0 14px",
    background: POSITION_CELL_FILL,
    borderRadius: RADIUS,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
    color: "#fff",
  },
  fuelBoxIcon: {
    flexShrink: 0,
    height: 22,
    width: "auto",
    display: "block",
    color: PIT_YELLOW,
  },
  fuelBoxUnit: {
    marginLeft: 4,
    fontSize: 15,
  },
  /** Telemetry header: the slot opening beside the name box for the timer and tag. */
  slotBesideName: {
    flexShrink: 0,
    overflow: "hidden",
  },
  slotBesideNameInner: {
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
    paddingLeft: LEADERBOARD_ROW_GAP,
    height: BOX_HEIGHT,
  },
  /** Telemetry header: standalone yellow timer box. Min width so the box doesn't jitter as the digits tick. */
  timerBox: {
    ...pitTimerText,
    minWidth: 96,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    padding: "0 16px",
    background: PIT_YELLOW,
    borderRadius: RADIUS,
    overflow: "hidden",
  },
  tagSlot: {
    overflow: "hidden",
  },
} satisfies Record<string, CSSProperties>;

// ── Finish (leaderboard rows) ───────────────────────────────────────────────

/** Whole px so the pattern stays crisp; four rows fill the box (the last loses 1px to its 43px height). */
const FINISH_SQUARE = Math.ceil(BOX_HEIGHT / 4);
const FINISH_BOX_WIDTH = FINISH_SQUARE * 6;

export const finishStyles = {
  /** Holds the checkerboard box just past the row's right edge, hiding it until it clears the gap box. Over the PIT tag's slot. */
  slotPastRow: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: `calc(100% + ${LEADERBOARD_ROW_GAP}px)`,
    zIndex: 2,
    overflow: "hidden",
  },
  /** Nothing but the pattern, edge to edge. */
  box: {
    width: FINISH_BOX_WIDTH,
    height: "100%",
    borderRadius: RADIUS,
    background: `repeating-conic-gradient(#000 0 25%, #fff 0 50%) 0 0 / ${FINISH_SQUARE * 2}px ${FINISH_SQUARE * 2}px`,
  },
} satisfies Record<string, CSSProperties>;

/** Debug only (`?debug`): the interval reason, past the row's right edge and clear of the PIT tag and fuel box. */
export const intervalDebugStyle: CSSProperties = {
  position: "absolute",
  top: "50%",
  left: `calc(100% + ${LEADERBOARD_ROW_GAP}px + 260px)`,
  transform: "translateY(-50%)",
  padding: "4px 10px",
  borderRadius: 4,
  background: "rgba(0,0,0,0.85)",
  color: "#ffd84a",
  fontFamily: '"JetBrains Mono", monospace',
  fontSize: 15,
  fontWeight: 500,
  letterSpacing: 0,
  whiteSpace: "nowrap",
  pointerEvents: "none",
};

/** "PIT" tag box: red while in the pits, sky blue while the completed stop's time is held. */
export function pitTagStyle(final: boolean): CSSProperties {
  return {
    height: "100%",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    padding: "0 14px",
    borderRadius: RADIUS,
    fontWeight: 700,
    letterSpacing: "0.08em",
    // Above the leaderboard fuel box, which tucks in behind it.
    position: "relative",
    zIndex: 1,
    background: final ? PIT_RESULT_COLOR : accentFill,
    color: final ? POSITION_CELL_FILL : "#fff",
  };
}

export function positionCellStyle(isLeader: boolean): CSSProperties {
  return {
    ...largeNumber,
    flexShrink: 0,
    width: POSITION_CELL_WIDTH,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    paddingRight: SLANT,
    background: isLeader ? accentFill : POSITION_CELL_FILL,
    clipPath: `polygon(0 0, 100% 0, calc(100% - ${SLANT}px) 100%, 0 100%)`,
  };
}

export function positionSlashStyle(isLeader: boolean): CSSProperties {
  return {
    flexShrink: 0,
    width: SLASH_THICKNESS + SLANT,
    marginLeft: -SLANT,
    background: isLeader ? POSITION_CELL_FILL : ACCENT_RED,
    clipPath: `polygon(${SLANT}px 0, 100% 0, calc(100% - ${SLANT}px) 100%, 0 100%)`,
  };
}

const TELEMETRY_WIDTH = 507;
const PEDAL_SEGMENT_HEIGHT = 8;
const PEDAL_SEGMENT_GAP = 3;
export const GEAR_CELL_WIDTH = 32;

export const telemetryStyles = {
  panel: {
    position: "absolute",
    // Raised well clear of the bottom edge: the bottom-right corner is left for a sponsor slideshow added in OBS.
    bottom: 320,
    right: SCREEN_MARGIN,
    width: TELEMETRY_WIDTH,
    display: "flex",
    flexDirection: "column",
    gap: GAP_BETWEEN_HEADER_AND_LEADERBOARD,
  },
  position: {
    ...box,
    ...largeNumber,
    minWidth: POSITION_CELL_WIDTH,
    justifyContent: "center",
    background: accentFill,
    borderRadius: `${RADIUS}px 0 0 ${RADIUS}px`,
  },
  nameSlot: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
  },
  /** Slides out from behind the position box, carrying the name box and the pit slot beside it. */
  nameRow: {
    display: "flex",
  },
  nameBox: {
    ...box,
    flex: 1,
    minWidth: 0,
    gap: 13,
    background: DARK_FILL,
    borderRadius: `0 ${RADIUS}px ${RADIUS}px 0`,
  },
  flag: {
    width: 32,
    height: 21,
    borderRadius: 3,
    objectFit: "cover",
  },
  name: {
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  body: {
    display: "flex",
    alignItems: "center",
    padding: "21px 27px",
    background: DARK_FILL,
    borderRadius: RADIUS,
    color: "#fff",
  },
  inputs: {
    display: "flex",
    alignItems: "center",
    gap: 19,
  },
  divider: {
    alignSelf: "stretch",
    width: 1,
    margin: "0 27px",
    background: "rgba(255,255,255,0.3)",
  },
  dash: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  pedal: {
    display: "flex",
    flexDirection: "column-reverse",
    gap: PEDAL_SEGMENT_GAP,
    width: 19,
  },
  pedalSegment: {
    height: PEDAL_SEGMENT_HEIGHT,
    borderRadius: 1,
  },
  wheel: {
    width: 128,
    height: 128,
    display: "block",
  },
  rpmRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  rpmTrack: {
    flex: 1,
    height: 11,
    borderRadius: RADIUS,
    background: "rgba(255,255,255,0.15)",
    overflow: "hidden",
  },
  rpmFill: {
    height: "100%",
    background: "#fff",
    borderRadius: RADIUS,
  },
  shiftLight: {
    width: 19,
    height: 11,
    borderRadius: 3,
  },
  gearWindow: {
    overflow: "hidden",
    // Gears below the current one fade out to the left, as on the GT7 dash.
    maskImage: "linear-gradient(to right, transparent 0, #000 45%, #000 85%, transparent 100%)",
    WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 45%, #000 85%, transparent 100%)",
  },
  gearStrip: {
    display: "flex",
    alignItems: "center",
    height: 48,
    transition: "transform 180ms ease-out",
  },
  gear: {
    flexShrink: 0,
    width: GEAR_CELL_WIDTH,
    textAlign: "center",
    fontSize: 24,
    fontWeight: 600,
    color: "rgba(255,255,255,0.55)",
  },
  speed: {
    fontSize: 75,
    fontWeight: 700,
    lineHeight: 1,
    textAlign: "center",
    fontVariantNumeric: "tabular-nums",
  },
  speedUnit: {
    fontSize: 17,
    textAlign: "center",
    color: "rgba(255,255,255,0.8)",
  },
} satisfies Record<string, CSSProperties>;

export function pedalSegmentStyle(lit: boolean, color: string): CSSProperties {
  return {
    ...telemetryStyles.pedalSegment,
    background: lit ? color : withOpacity(color, 0.18),
  };
}

export function currentGearStyle(): CSSProperties {
  return { ...telemetryStyles.gear, fontSize: 40, fontWeight: 700, color: SKY_BLUE };
}

export function shiftLightStyle(lit: boolean): CSSProperties {
  return {
    ...telemetryStyles.shiftLight,
    background: lit ? ACCENT_RED : withOpacity(ACCENT_RED, 0.3),
    boxShadow: lit ? `0 0 11px ${ACCENT_RED}` : "none",
  };
}

// ── Sector compare ──────────────────────────────────────────────────────────

const SECTOR_PANEL_WIDTH = 1173;
const SECTOR_CENTRE_WIDTH = 160;
const SECTOR_BODY_HEIGHT = 128;
const SECTOR_GAP = 3;

export const FASTEST_PURPLE = "#A970FF";
const PERSONAL_BEST_GREEN = "#4CD964";
/** Last laps: a lap quicker than the top driver's. */
export const FASTER_GREEN = PERSONAL_BEST_GREEN;

const SECTOR_STATUS_FILL: Record<SectorStatus, string> = {
  purple: FASTEST_PURPLE,
  green: PERSONAL_BEST_GREEN,
  red: ACCENT_RED,
  neutral: "rgba(255,255,255,0.15)",
};

const DIM_TEXT = "rgba(255,255,255,0.55)";

export const sectorStyles = {
  panel: {
    position: "absolute",
    bottom: SCREEN_MARGIN,
    // Centred with auto margins: motion owns `transform` on its elements.
    left: 0,
    right: 0,
    margin: "0 auto",
    width: SECTOR_PANEL_WIDTH,
    display: "grid",
    gridTemplateColumns: `1fr ${SECTOR_CENTRE_WIDTH}px 1fr`,
    gridTemplateRows: `${BOX_HEIGHT}px ${SECTOR_BODY_HEIGHT}px`,
    columnGap: SECTOR_GAP,
    rowGap: SECTOR_GAP,
    color: "#fff",
  },
  centre: {
    gridColumn: 2,
    gridRow: "1 / 3",
    display: "flex",
    flexDirection: "column",
    borderRadius: RADIUS,
    overflow: "hidden",
  },
  centreLabel: {
    ...box,
    justifyContent: "center",
    flexShrink: 0,
    background: accentFill,
    fontSize: 17,
    letterSpacing: "0.12em",
  },
  centreBody: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    marginTop: SECTOR_GAP,
    background: DARK_FILL,
  },
  sectorNumber: {
    fontSize: 64,
    fontWeight: 700,
    lineHeight: 1,
  },
  sectorOf: {
    fontSize: 16,
    color: DIM_TEXT,
    marginTop: 3,
  },
  headerSlot: {
    overflow: "hidden",
  },
  header: {
    ...box,
    gap: 13,
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
  headerPosition: {
    ...largeNumber,
    minWidth: 27,
    textAlign: "center",
  },
  headerDivider: {
    width: 1,
    height: 24,
    flexShrink: 0,
    background: "rgba(255,255,255,0.3)",
  },
  category: {
    flexShrink: 0,
    padding: "1px 8px",
    borderRadius: 3,
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: "0.04em",
  },
  name: {
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  body: {
    display: "flex",
    alignItems: "center",
    gap: 21,
    padding: "16px 27px",
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
  info: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 11,
  },
  carName: {
    fontSize: 17,
    color: "rgba(255,255,255,0.8)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  chips: {
    display: "flex",
    gap: 4,
  },
  chip: {
    width: 45,
    padding: "3px 0",
    borderRadius: 3,
    fontSize: 13,
    fontWeight: 700,
    textAlign: "center",
  },
  best: {
    fontSize: 16,
    color: DIM_TEXT,
    fontVariantNumeric: "tabular-nums",
  },
  times: {
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  time: {
    fontSize: 51,
    fontWeight: 700,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  },
  delta: {
    fontSize: 27,
    fontWeight: 700,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  },
} satisfies Record<string, CSSProperties>;

/** Coloured like the sector's status; the sector being compared gets a white outline. */
export function sectorChipStyle(status: SectorStatus, compared: boolean): CSSProperties {
  return {
    ...sectorStyles.chip,
    background: SECTOR_STATUS_FILL[status],
    color: status === "neutral" ? DIM_TEXT : "#fff",
    boxShadow: compared ? "inset 0 0 0 2px #fff" : "none",
  };
}

export function sectorTimeStyle(live: boolean): CSSProperties {
  return { ...sectorStyles.time, color: live ? DIM_TEXT : "#fff" };
}

export function sectorDeltaStyle(gained: boolean): CSSProperties {
  return { ...sectorStyles.delta, color: gained ? SKY_BLUE : ACCENT_RED };
}

export function bestLapStyle(fastest: boolean): CSSProperties {
  return { ...sectorStyles.best, color: fastest ? FASTEST_PURPLE : DIM_TEXT };
}

// ── Driver showcase ─────────────────────────────────────────────────────────

const SHOWCASE_WIDTH = 613;
const SHOWCASE_NAME_HEIGHT = 59;
const SHOWCASE_SUBTITLE_HEIGHT = 37;
const SHOWCASE_POSITION_WIDTH = 75;
const SHOWCASE_PHOTO_SIZE = 293;
const SHOWCASE_HEIGHT =
  SHOWCASE_PHOTO_SIZE + SHOWCASE_NAME_HEIGHT + SHOWCASE_SUBTITLE_HEIGHT + 2 * LEADERBOARD_ROW_GAP;

export const showcaseStyles = {
  panel: {
    position: "absolute",
    right: SCREEN_MARGIN,
    // Vertically centred with auto margins (motion owns `transform`), which needs a fixed height.
    top: 0,
    bottom: 0,
    margin: "auto 0",
    height: SHOWCASE_HEIGHT,
    width: SHOWCASE_WIDTH,
    display: "flex",
    flexDirection: "column",
    gap: LEADERBOARD_ROW_GAP,
    color: "#fff",
  },
  photo: {
    alignSelf: "flex-end",
    width: SHOWCASE_PHOTO_SIZE,
    height: SHOWCASE_PHOTO_SIZE,
    objectFit: "cover",
    objectPosition: "center top",
    display: "block",
    borderRadius: RADIUS,
  },
  nameRow: {
    display: "flex",
    height: SHOWCASE_NAME_HEIGHT,
  },
  position: {
    width: SHOWCASE_POSITION_WIDTH,
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: accentFill,
    borderRadius: `${RADIUS}px 0 0 ${RADIUS}px`,
    fontSize: 37,
    fontWeight: 700,
  },
  nameSlot: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
  },
  nameBox: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    gap: 16,
    padding: "0 19px 0 24px",
    background: DARK_FILL,
    borderRadius: `0 ${RADIUS}px ${RADIUS}px 0`,
  },
  name: {
    flex: 1,
    fontSize: 29,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  flag: {
    width: 48,
    height: 32,
    flexShrink: 0,
    borderRadius: 3,
    objectFit: "cover",
  },
  subtitleRow: {
    display: "flex",
    height: SHOWCASE_SUBTITLE_HEIGHT,
    borderRadius: RADIUS,
    overflow: "hidden",
    fontSize: 17,
  },
  psnId: {
    ...box,
    height: "100%",
    flexShrink: 0,
    minWidth: SHOWCASE_POSITION_WIDTH,
    justifyContent: "center",
    paddingRight: 21 + SLANT,
    background: POSITION_CELL_FILL,
    clipPath: `polygon(0 0, 100% 0, calc(100% - ${SLANT}px) 100%, 0 100%)`,
  },
  carName: {
    ...box,
    height: "100%",
    flex: 1,
    minWidth: 0,
    marginLeft: -SLANT,
    paddingLeft: SLANT + 16,
    background: DARK_FILL,
    clipPath: `polygon(${SLANT}px 0, 100% 0, 100% 100%, 0 100%)`,
  },
  subtitleText: {
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
} satisfies Record<string, CSSProperties>;

// ── Track map ───────────────────────────────────────────────────────────────

export const TRACK_MAP_WIDTH = 613;
export const TRACK_MAP_HEIGHT = 427;

/** Map colours: no panel behind it, so the road is solid white edge to edge to read over the game. */
export const trackMapColors = {
  road: "#ffffff",
  /** Applied to the road group as a whole, so overlapping road quads don't stack up if this drops below 1. */
  roadOpacity: 1,
  edge: "#ffffff",
  sector: ACCENT_RED,
  /** Dark, so the start/finish line shows across the white road. */
  start: "#111114",
  /** Car arrows: white, the focused car's (else the leader's) ACCENT_RED (set in TrackMap), with a black outline to read over the road. */
  car: "#ffffff",
  carStroke: "#000000",
};

export const trackMapStyles = {
  map: {
    position: "absolute",
    top: SCREEN_MARGIN,
    right: SCREEN_MARGIN,
    width: TRACK_MAP_WIDTH,
    height: TRACK_MAP_HEIGHT,
  },
  layer: {
    position: "absolute",
    inset: 0,
  },
  svg: {
    display: "block",
    overflow: "visible",
  },
} satisfies Record<string, CSSProperties>;

// ── Battle (car telemetry toggle) ───────────────────────────────────────────

const BATTLE_WIDTH = 1013;
const BATTLE_ROW_HEIGHT = 53;
const BATTLE_LABEL_HEIGHT = 35;
const BATTLE_POSITION_WIDTH = 96;
const BATTLE_GAP_WIDTH = 171;
const BATTLE_LABEL_FILL = "rgba(64,64,70,0.9)";

export const battleStyles = {
  panel: {
    position: "absolute",
    bottom: SCREEN_MARGIN,
    // Centred with auto margins: motion owns `transform` on its elements.
    left: 0,
    right: 0,
    margin: "0 auto",
    width: BATTLE_WIDTH,
    display: "grid",
    gridTemplateColumns: `${BATTLE_POSITION_WIDTH}px 1fr ${BATTLE_GAP_WIDTH}px 1fr ${BATTLE_POSITION_WIDTH}px`,
    gridTemplateRows: `${BATTLE_ROW_HEIGHT}px ${BATTLE_LABEL_HEIGHT}px`,
    columnGap: LEADERBOARD_ROW_GAP,
    rowGap: LEADERBOARD_ROW_GAP,
    color: "#fff",
  },
  position: {
    gridRow: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS,
  },
  positionText: {
    display: "flex",
    alignItems: "baseline",
  },
  positionNumber: {
    fontSize: 32,
    fontWeight: 700,
    lineHeight: 1,
  },
  positionSuffix: {
    fontSize: 17,
    fontWeight: 700,
    marginLeft: 1,
  },
  nameSlot: {
    gridRow: 1,
    overflow: "hidden",
  },
  nameBox: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    gap: 13,
    padding: "0 24px",
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
  flag: {
    width: 36,
    height: 24,
    flexShrink: 0,
    borderRadius: 3,
    objectFit: "cover",
  },
  name: {
    fontSize: 24,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  gap: {
    gridColumn: 3,
    gridRow: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: POSITION_CELL_FILL,
    borderRadius: RADIUS,
    color: ACCENT_RED,
    fontSize: 32,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  label: {
    gridColumn: "2 / 5",
    gridRow: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    // Grey, a step lighter than the black boxes above, so the label reads as its own bar over any footage.
    background: BATTLE_LABEL_FILL,
    borderRadius: RADIUS,
    color: "#fff",
    fontSize: 17,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  },
} satisfies Record<string, CSSProperties>;

export function battlePositionStyle(column: 1 | 5, isLeader: boolean): CSSProperties {
  return {
    ...battleStyles.position,
    gridColumn: column,
    background: isLeader ? accentFill : POSITION_CELL_FILL,
  };
}

// ── Fuel compare ────────────────────────────────────────────────────────────

const FUEL_CARD_WIDTH = 427;
const FUEL_CARD_GAP = 16;
export const FUEL_GAUGE_SEGMENTS = 20;

/** Below this share of the tank, the gauge turns red. */
export const FUEL_CRITICAL_FRACTION = 0.1;
const FUEL_COLOR = PIT_YELLOW;
/** Height of the pump icon, about the percentage digits' cap height. */
const FUEL_ICON_HEIGHT = 40;

export type FuelLevel = "ok" | "critical";

const FUEL_LEVEL_COLOR: Record<FuelLevel, string> = {
  ok: FUEL_COLOR,
  critical: ACCENT_RED,
};

export const fuelStyles = {
  /** Full canvas width, so the cards stay centred however many there are. */
  row: {
    position: "absolute",
    bottom: SCREEN_MARGIN,
    left: 0,
    right: 0,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-end",
    gap: FUEL_CARD_GAP,
  },
  slot: {
    flexShrink: 0,
    width: FUEL_CARD_WIDTH,
  },
  card: {
    display: "flex",
    flexDirection: "column",
    gap: LEADERBOARD_ROW_GAP,
    color: "#fff",
  },
  /** Header spacing matches the telemetry panel's; the rows under it sit a row gap apart. */
  header: {
    display: "flex",
    alignItems: "center",
    marginBottom: GAP_BETWEEN_HEADER_AND_LEADERBOARD - LEADERBOARD_ROW_GAP,
  },
  body: {
    display: "flex",
    flexDirection: "column",
    gap: 13,
    padding: "16px 21px 19px",
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
  readout: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  /** Pump icon and percentage, side by side. */
  pctGroup: {
    display: "flex",
    // The icon's bottom edge sits on the digits' baseline, so the litres beside it still line up.
    alignItems: "baseline",
    gap: 11,
  },
  fuelIcon: {
    flexShrink: 0,
    height: FUEL_ICON_HEIGHT,
    width: "auto",
    display: "block",
    color: FUEL_COLOR,
  },
  pct: {
    fontSize: 51,
    fontWeight: 700,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  },
  pctUnit: {
    fontSize: 24,
    fontWeight: 700,
    marginLeft: 3,
    color: DIM_TEXT,
  },
  litres: {
    fontSize: 24,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  capacity: {
    fontSize: 17,
    marginLeft: 5,
    color: DIM_TEXT,
    fontVariantNumeric: "tabular-nums",
  },
  gauge: {
    display: "flex",
    gap: 3,
  },
  gaugeSegment: {
    flex: 1,
    height: 13,
    borderRadius: 1,
  },
  stats: {
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
  },
  stat: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 3,
    padding: "8px 0 9px",
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
  statLabel: {
    fontSize: 13,
    letterSpacing: "0.12em",
    color: DIM_TEXT,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 700,
    lineHeight: 1.2,
    fontVariantNumeric: "tabular-nums",
  },
} satisfies Record<string, CSSProperties>;

export function fuelGaugeSegmentStyle(lit: boolean, level: FuelLevel): CSSProperties {
  const color = FUEL_LEVEL_COLOR[level];
  return { ...fuelStyles.gaugeSegment, background: lit ? color : withOpacity(color, 0.18) };
}

/** Fuel left at the flag: blue with some to spare, red when it runs out first. */
export function fuelAtFinishStyle(litres: number | null): CSSProperties {
  if (litres == null) return fuelStyles.statValue;
  return { ...fuelStyles.statValue, color: litres >= 0 ? SKY_BLUE : ACCENT_RED };
}

// ── Input telemetry ─────────────────────────────────────────────────────────
// A solid black strip, lower centre: scrolling input trace, pedal bars, shift
// lights, gear and speed, steering wheel. Sizes are the reference design's
// 1080p pixels ×4/3, like the rest of the Modern overlay.

export const INPUT_PANEL_WIDTH = 820;
const INPUT_PANEL_HEIGHT = 168;
/** Much rounder than the other Modern boxes (RADIUS). */
const INPUT_PANEL_RADIUS = 20;
/** Room the drop shadow needs past the panel's edges; the wipe's clip leaves this much free. */
export const INPUT_SHADOW_MARGIN = 48;
/** Height of the trace; its top and bottom gridlines are 0% and 100%. */
export const INPUT_TRACE_HEIGHT = 140;
/** What's left of the panel beside the pedals, dash and wheel. */
export const INPUT_TRACE_WIDTH = 497;
const INPUT_PEDAL_WIDTH = 25;
const INPUT_PEDAL_CAP_HEIGHT = 5;
const INPUT_PEDAL_BODY_HEIGHT = 109;
const INPUT_PEDAL_GAP = 4;
const INPUT_SHIFT_LIGHT_SIZE = 13;
export const INPUT_WHEEL_SIZE = 128;

export const INPUT_COLORS = {
  background: "#080808",
  border: "#1c1c1c",
  grid: "#4a4a4a",
  throttle: "#4FD84F",
  brake: "#F25C3B",
  steering: "#8A8A8A",
  pedalEmpty: "#131313",
  labelIdle: "#7a7a7a",
  gear: "#E8A600",
  wheel: "#808080",
  shiftGreen: "#22E02A",
  shiftRed: "#FF2A2A",
  shiftOff: "#262626",
} as const;

export const inputStyles = {
  /** Full canvas width so the panel stays centred. */
  row: {
    position: "absolute",
    bottom: SCREEN_MARGIN,
    left: 0,
    right: 0,
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
  },
  panel: {
    width: INPUT_PANEL_WIDTH,
    height: INPUT_PANEL_HEIGHT,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "stretch",
    padding: "0 7px 0 5px",
    background: INPUT_COLORS.background,
    border: `1px solid ${INPUT_COLORS.border}`,
    borderRadius: INPUT_PANEL_RADIUS,
    // Fits inside INPUT_SHADOW_MARGIN: 10px down + 28px blur.
    boxShadow: "0 10px 28px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.5)",
    color: "#fff",
  },
  trace: {
    width: INPUT_TRACE_WIDTH,
    flexShrink: 0,
    alignSelf: "center",
    height: INPUT_TRACE_HEIGHT,
    display: "block",
    overflow: "visible",
  },
  pedals: {
    display: "flex",
    gap: 11,
    marginLeft: 8,
  },
  pedal: {
    width: INPUT_PEDAL_WIDTH,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: INPUT_PEDAL_GAP,
    paddingTop: 4,
  },
  pedalLabel: {
    height: 19,
    fontSize: 14,
    fontWeight: 700,
    lineHeight: "19px",
    textAlign: "center",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.02em",
  },
  pedalCap: {
    height: INPUT_PEDAL_CAP_HEIGHT,
  },
  pedalBody: {
    height: INPUT_PEDAL_BODY_HEIGHT,
    position: "relative",
    background: INPUT_COLORS.pedalEmpty,
  },
  pedalFill: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  /** Shift lights over gear, speed and unit. */
  dash: {
    width: 88,
    marginLeft: 16,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingTop: 10,
  },
  shiftLights: {
    display: "flex",
    gap: 2,
  },
  shiftLight: {
    width: INPUT_SHIFT_LIGHT_SIZE,
    height: INPUT_SHIFT_LIGHT_SIZE,
    borderRadius: "50%",
  },
  gear: {
    marginTop: 7,
    height: 68,
    fontSize: 84,
    fontWeight: 800,
    lineHeight: "68px",
    color: INPUT_COLORS.gear,
  },
  speed: {
    marginTop: 11,
    fontSize: 25,
    fontWeight: 700,
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
  },
  speedUnit: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: 700,
    lineHeight: 1,
  },
  wheel: {
    width: INPUT_WHEEL_SIZE,
    height: INPUT_WHEEL_SIZE,
    alignSelf: "center",
    marginLeft: 8,
    display: "block",
  },
} satisfies Record<string, CSSProperties>;

export function inputPedalCapStyle(lit: boolean, color: string): CSSProperties {
  return { ...inputStyles.pedalCap, background: lit ? color : INPUT_COLORS.pedalEmpty };
}

export function inputPedalLabelStyle(active: boolean): CSSProperties {
  return { ...inputStyles.pedalLabel, color: active ? "#fff" : INPUT_COLORS.labelIdle };
}

export function inputShiftLightStyle(lit: boolean, color: string): CSSProperties {
  return {
    ...inputStyles.shiftLight,
    background: lit ? color : INPUT_COLORS.shiftOff,
    boxShadow: lit ? `0 0 6px ${color}` : "none",
  };
}

// ── Fastest lap notice ──────────────────────────────────────────────────────

const FASTEST_LAP_ROW_HEIGHT = 53;
const FASTEST_LAP_BAR_HEIGHT = 35;
const FASTEST_LAP_NAME_MAX_WIDTH = 560;
const FASTEST_LAP_TIME_WIDTH = 171;

/**
 * Top-centre column holding the fastest lap notice and the message notice:
 * whichever is up sits at the top, and a second one stacks below it.
 */
export const topCentreStyles = {
  stack: {
    position: "absolute",
    top: SCREEN_MARGIN,
    left: 0,
    right: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 13,
    pointerEvents: "none",
  },
} satisfies Record<string, CSSProperties>;

export const fastestLapStyles = {
  panel: {
    width: "fit-content",
    display: "flex",
    flexDirection: "column",
    gap: LEADERBOARD_ROW_GAP,
    color: "#fff",
  },
  row: {
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
    height: FASTEST_LAP_ROW_HEIGHT,
  },
  /** Purple "FASTEST LAP" box, the purple of a fastest sector. */
  label: {
    ...box,
    height: "100%",
    flexShrink: 0,
    padding: "0 24px",
    background: FASTEST_PURPLE,
    borderRadius: RADIUS,
    fontSize: 21,
    fontWeight: 700,
    letterSpacing: "0.08em",
  },
  /** Holds a box, hiding it until it slides past the previous box's edge. */
  slot: {
    minWidth: 0,
    overflow: "hidden",
  },
  nameBox: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    gap: 13,
    maxWidth: FASTEST_LAP_NAME_MAX_WIDTH,
    padding: "0 24px",
    boxSizing: "border-box",
    background: DARK_FILL,
    borderRadius: RADIUS,
  },
  flag: {
    width: 36,
    height: 24,
    flexShrink: 0,
    borderRadius: 3,
    objectFit: "cover",
  },
  name: {
    fontSize: 24,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  timeBox: {
    height: "100%",
    width: FASTEST_LAP_TIME_WIDTH,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: POSITION_CELL_FILL,
    borderRadius: RADIUS,
    color: FASTEST_PURPLE,
    fontSize: 28,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  /** "LAP 5 · -0.412" under the row, like the battle label bar. */
  bar: {
    height: FASTEST_LAP_BAR_HEIGHT,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 13,
    background: BATTLE_LABEL_FILL,
    borderRadius: RADIUS,
    fontSize: 17,
    fontWeight: 700,
    letterSpacing: "0.08em",
    fontVariantNumeric: "tabular-nums",
  },
} satisfies Record<string, CSSProperties>;

// ── Director message notice (top centre) ────────────────────────────────────

/** Level colours, the same as the control panel's `message-*` tokens (src/index.css). */
export const MESSAGE_LEVEL_COLORS: Record<MessageLevel, string> = {
  info: "#9ca3af",
  warning: "#fbbf24",
  penalty: "#ff9e9e",
};
const MESSAGE_LABEL_TEXT = "#0a0a0d";
const MESSAGE_ROW_HEIGHT = 53;
const MESSAGE_MAX_WIDTH = 1280;
const MESSAGE_RECIPIENTS_MAX_WIDTH = 1000;

export const messageNoticeStyles = {
  panel: {
    width: "fit-content",
    maxWidth: MESSAGE_MAX_WIDTH,
    display: "flex",
    flexDirection: "column",
    gap: LEADERBOARD_ROW_GAP,
    color: "#fff",
  },
  row: {
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
    height: MESSAGE_ROW_HEIGHT,
  },
  /** "INFO" / "WARNING" / "PENALTY" box in the level's colour (background set per level). */
  label: {
    ...box,
    height: "100%",
    flexShrink: 0,
    padding: "0 24px",
    borderRadius: RADIUS,
    color: MESSAGE_LABEL_TEXT,
    fontSize: 21,
    fontWeight: 800,
    letterSpacing: "0.08em",
  },
  /** Holds the recipients box, hiding it until it slides past the label's edge; grows to the body's width. */
  slot: {
    flex: "1 1 auto",
    minWidth: 0,
    overflow: "hidden",
  },
  recipients: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    gap: 26,
    maxWidth: MESSAGE_RECIPIENTS_MAX_WIDTH,
    minWidth: "100%",
    padding: "0 24px",
    boxSizing: "border-box",
    background: DARK_FILL,
    borderRadius: RADIUS,
    overflow: "hidden",
  },
  recipient: {
    display: "flex",
    alignItems: "center",
    gap: 13,
    flexShrink: 0,
  },
  flag: {
    width: 36,
    height: 24,
    flexShrink: 0,
    borderRadius: 3,
    objectFit: "cover",
  },
  name: {
    fontSize: 24,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
  },
  /** "+3 MORE" after the names shown. */
  more: {
    fontSize: 19,
    fontWeight: 700,
    letterSpacing: "0.06em",
    color: "rgba(255,255,255,0.7)",
    whiteSpace: "nowrap",
    flexShrink: 0,
  },
  /** The message itself, under the row (left border in the level's colour, set per level). */
  body: {
    padding: "11px 24px",
    boxSizing: "border-box",
    background: POSITION_CELL_FILL,
    borderRadius: RADIUS,
    borderLeft: "6px solid",
    fontSize: 24,
    fontWeight: 600,
    lineHeight: 1.35,
    overflowWrap: "anywhere",
  },
} satisfies Record<string, CSSProperties>;

// ── Last laps ───────────────────────────────────────────────────────────────

/** As wide as a leaderboard driver box (position cell through name). */
const LAST_LAPS_DRIVER_WIDTH = LEADERBOARD_WIDTH - LEADERBOARD_ROW_GAP - LEADERBOARD_GAP_WIDTH;

export const lastLapsStyles = {
  /** Full canvas width, so the table stays centred however many laps it shows. */
  panel: {
    position: "absolute",
    bottom: SCREEN_MARGIN,
    left: 0,
    right: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: LEADERBOARD_ROW_GAP,
    color: "#fff",
    pointerEvents: "none",
  },
  /** Red like the leaderboard's session box, over the driver boxes. */
  title: {
    ...S.session,
    // Above the lap numbers, which slide out from behind it.
    position: "relative",
    zIndex: 1,
  },
  /** Holds the lap number boxes, hiding them until they slide past the title's edge. */
  lapNumbersSlot: {
    flexShrink: 0,
    overflow: "hidden",
  },
  lapNumbers: {
    display: "flex",
    gap: LEADERBOARD_ROW_GAP,
  },
  /** One lap's column title, over (and sized like) the leaderboard-style value boxes. */
  lapNumber: {
    ...S.columnTitle,
    boxSizing: "border-box",
    width: LEADERBOARD_GAP_WIDTH,
    fontVariantNumeric: "tabular-nums",
  },
} satisfies Record<string, CSSProperties>;

/** A row of the table: the driver box, then one leaderboard value box per lap. */
export function lastLapsRowStyle(laps: number): CSSProperties {
  return {
    ...leaderboardStyles.row,
    width: LAST_LAPS_DRIVER_WIDTH + laps * (LEADERBOARD_ROW_GAP + LEADERBOARD_GAP_WIDTH),
  };
}
