/** Drivers on one results page: two columns of seven. */
export const RESULTS_PER_COLUMN = 7;
export const RESULTS_PER_PAGE = RESULTS_PER_COLUMN * 2;

/** Splits the classification into pages of at most 14 drivers. No rows → no pages. */
export function paginate<T>(rows: T[]): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < rows.length; i += RESULTS_PER_PAGE) {
    pages.push(rows.slice(i, i + RESULTS_PER_PAGE));
  }
  return pages;
}

/**
 * One page's columns. Up to seven drivers → a single column (centred by the
 * board); more → the left column fills to seven first, the rest go right.
 */
export function splitColumns<T>(page: T[]): T[][] {
  if (page.length <= RESULTS_PER_COLUMN) return [page];
  return [page.slice(0, RESULTS_PER_COLUMN), page.slice(RESULTS_PER_COLUMN)];
}
