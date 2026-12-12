import type { StandingsColumn } from "../../types";

/**
 * Leaderboard right-hand column choices (race mode only), in display order.
 * Shared by the Overlays tab and the director page so both use the same labels.
 * The three one-word labels come first so the Overlays card can lay them out
 * 3 + 2 (short row, then the two-word row) without wrapping in a narrow card.
 */
export const STANDINGS_COLUMNS: { value: StandingsColumn; label: string }[] = [
  { value: "gap", label: "Interval" },
  { value: "fuel", label: "Fuel" },
  { value: "pitStops", label: "Pits" },
  { value: "topSpeed", label: "Top speed" },
  { value: "bestLap", label: "Best lap" },
];
