import type { CSSProperties } from "react";
import { ACCENT_RED, CANVAS_HEIGHT, CANVAS_WIDTH, DARK_FILL, POSITION_CELL_FILL, RADIUS } from "../styles";
import { RESULTS_PER_COLUMN } from "./paging";

/**
 * Results pages (/result/qualifying, /result/race): the Modern leaderboard's
 * boxes, colours and font, sized to be read at a glance on a TV mounted high.
 * Two columns use nearly the whole 2560px width, so the extra size goes into
 * row height and text; the board fills most of the 1440px height.
 */
const ROW_HEIGHT = 118;
const ROW_GAP = 4;
/** Race name and title row. */
const HEADER_BOX_HEIGHT = 84;
const HEADER_GAP = 12;
/** "DRIVER / TOTAL TIME / GAP" row over each column: shorter than a driver row. */
const COLUMN_HEADER_HEIGHT = 64;
const COLUMN_WIDTH = 1220;
const COLUMN_GAP = 40;
const POSITION_WIDTH = 132;
const SLANT = 26;
const SLASH_THICKNESS = 14;
const TIME_WIDTH = 290;
const GAP_WIDTH = 250;
const FLAG_WIDTH = 66;
const VALUE_PADDING = 26;
const VALUE_FONT_SIZE = 42;
const DIM_TEXT = "rgba(255,255,255,0.6)";
/** Column header plus a full column: the board keeps this height so the header never moves between pages. */
const BOARD_HEIGHT = COLUMN_HEADER_HEIGHT + (ROW_HEIGHT + ROW_GAP) * RESULTS_PER_COLUMN;

const box: CSSProperties = {
  display: "flex",
  alignItems: "center",
  height: HEADER_BOX_HEIGHT,
  boxSizing: "border-box",
  padding: "0 36px",
  borderRadius: RADIUS,
  color: "#fff",
  whiteSpace: "nowrap",
};

/** Right-aligned value box (time, gap, and their column titles). */
const valueBox: CSSProperties = {
  height: "100%",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  paddingRight: VALUE_PADDING,
  background: DARK_FILL,
  borderRadius: RADIUS,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
};

export const R = {
  root: {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    position: "relative",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "Montserrat, system-ui, sans-serif",
    fontSize: 36,
    fontWeight: 600,
    color: "#fff",
  },
  frame: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: HEADER_GAP,
  },
  raceName: {
    ...box,
    background: DARK_FILL,
  },
  titleRow: {
    display: "flex",
    gap: ROW_GAP,
    height: HEADER_BOX_HEIGHT,
  },
  /** Red title box ("RACE RESULTS"), the results' counterpart of the Modern lap box. */
  title: {
    ...box,
    background: ACCENT_RED,
    fontSize: 42,
    fontWeight: 700,
    letterSpacing: "0.04em",
  },
  /** Hides a header box until it slides out past the box before it. */
  slot: {
    flexShrink: 0,
    overflow: "hidden",
  },
  info: {
    ...box,
    background: DARK_FILL,
  },
  /** Page counter; `position: relative` and the 16px right padding are what WipeSwapText expects. */
  page: {
    ...box,
    position: "relative",
    paddingRight: 16,
    background: DARK_FILL,
    fontVariantNumeric: "tabular-nums",
  },
  boardArea: {
    width: COLUMN_WIDTH * 2 + COLUMN_GAP,
    height: BOARD_HEIGHT,
    marginTop: 24,
  },
  /** Columns side by side; a lone column sits in the middle. */
  board: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    gap: COLUMN_GAP,
  },
  column: {
    width: COLUMN_WIDTH,
    display: "flex",
    flexDirection: "column",
    gap: ROW_GAP,
  },
  row: {
    display: "flex",
    gap: ROW_GAP,
    height: ROW_HEIGHT,
    color: "#fff",
  },
  headerRow: {
    display: "flex",
    gap: ROW_GAP,
    height: COLUMN_HEADER_HEIGHT,
    color: "#fff",
    fontSize: 28,
  },
  headerDriver: {
    ...box,
    height: "100%",
    flex: 1,
    minWidth: 0,
    paddingLeft: POSITION_WIDTH + SLASH_THICKNESS + 22,
    background: DARK_FILL,
  },
  timeSlot: { flexShrink: 0, width: TIME_WIDTH, overflow: "hidden" },
  gapSlot: { flexShrink: 0, width: GAP_WIDTH, overflow: "hidden" },
  headerTitle: valueBox,
  /** Position cell, slash and name joined into one box, as on the Modern leaderboard. */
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
    paddingLeft: SLANT + 22,
    paddingRight: 24,
    gap: 20,
    background: DARK_FILL,
    clipPath: `polygon(${SLANT}px 0, 100% 0, 100% 100%, 0 100%)`,
  },
  flagSlot: {
    flexShrink: 0,
    width: FLAG_WIDTH,
    display: "flex",
  },
  flag: {
    width: FLAG_WIDTH,
    height: 44,
    borderRadius: 4,
    objectFit: "cover",
  },
  /** Name over car, both clipped with an ellipsis. */
  nameStack: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 4,
  },
  name: {
    fontSize: 44,
    lineHeight: 1.1,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.01em",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  car: {
    fontSize: 26,
    lineHeight: 1.15,
    fontWeight: 500,
    color: DIM_TEXT,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  time: {
    ...valueBox,
    flexShrink: 0,
    width: TIME_WIDTH,
    fontSize: VALUE_FONT_SIZE,
  },
  empty: {
    ...box,
    height: ROW_HEIGHT,
    flex: 1,
    justifyContent: "center",
    background: DARK_FILL,
    color: DIM_TEXT,
  },
} satisfies Record<string, CSSProperties>;

/** Gap box: the winner's / pole sitter's label sits on the accent red. */
export function gapStyle(isLeader: boolean): CSSProperties {
  return {
    ...valueBox,
    flexShrink: 0,
    width: GAP_WIDTH,
    fontSize: VALUE_FONT_SIZE,
    ...(isLeader && { background: ACCENT_RED, fontWeight: 700, letterSpacing: "0.02em" }),
  };
}

export function positionCellStyle(isLeader: boolean): CSSProperties {
  return {
    flexShrink: 0,
    width: POSITION_WIDTH,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    paddingRight: SLANT,
    fontSize: 60,
    fontWeight: 700,
    background: isLeader ? ACCENT_RED : POSITION_CELL_FILL,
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
