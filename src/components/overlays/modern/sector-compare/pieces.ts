import { MOVE, panelPieces } from "../animations";

/**
 * Sector compare pieces in the order they come in (PANEL_STAGGER apart):
 * the centre column, then both driver headers, then both bodies. They leave
 * in reverse.
 */
export const [centreWipe, headerSlide, bodyWipe] = panelPieces([
  MOVE.boxWipeDown,
  MOVE.sideSlideFromCentre,
  MOVE.sideWipeFromCentre,
]);
