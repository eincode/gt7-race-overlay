import type { TargetAndTransition, Transition, Variant, Variants } from "motion/react";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const COLLAPSED_TO_TOP_EDGE = "inset(0% 0% 100% 0%)";
const COLLAPSED_TO_LEFT_EDGE = "inset(0% 100% 0% 0%)";
const COLLAPSED_TO_RIGHT_EDGE = "inset(0% 0% 0% 100%)";
const COLLAPSED_TO_BOTTOM_EDGE = "inset(100% 0% 0% 0%)";
const UNCLIPPED = "inset(0% 0% 0% 0%)";
/** Open past a leaderboard row's right edge, far enough to show the finish box there (69px past a 557px row). */
const UNCLIPPED_PAST_ROW = "inset(0% -13% 0% 0%)";
const TUCKED_BEHIND_PREVIOUS_BOX = "-100%";
const TUCKED_BEHIND_NEXT_BOX = "100%";

const LAP_BOX_WIPE_DURATION = 0.5;
const ROW_WIPE_DURATION = 0.7;
const ROW_STAGGER = 0.05;

interface Timing {
  duration: number;
  ease: readonly [number, number, number, number];
  delay: number;
}

const lapBoxTiming: Timing = { duration: LAP_BOX_WIPE_DURATION, ease: EASE_OUT_EXPO, delay: 0 };
const lapCounterTiming: Timing = { duration: 0.55, ease: EASE_OUT_EXPO, delay: 0.4 };
const raceNameTiming: Timing = { duration: 0.65, ease: EASE_OUT_EXPO, delay: 0.7 };

const headerDuration = Math.max(
  ...[lapBoxTiming, lapCounterTiming, raceNameTiming].map((timing) => timing.delay + timing.duration),
);

function playedBackwards(timing: Timing): Timing {
  return { ...timing, delay: headerDuration - (timing.delay + timing.duration) };
}

export interface RowPosition {
  fromTop: number;
  fromBottom: number;
  /** The row has a finish box past its right edge: its wipe runs on over it. */
  finished?: boolean;
}

function leaderboardRowTiming(staggerSlot: number): Timing {
  return { duration: ROW_WIPE_DURATION, ease: EASE_OUT_EXPO, delay: staggerSlot * ROW_STAGGER };
}

function delayedBy(timing: Timing, seconds: number): Transition {
  return { ...timing, delay: timing.delay + seconds };
}

export function leaderboardDuration(rowCount: number) {
  if (rowCount === 0) return 0;
  return (rowCount - 1) * ROW_STAGGER + ROW_WIPE_DURATION;
}

export const lapBoxWipe: Variants = {
  hidden: { clipPath: COLLAPSED_TO_TOP_EDGE },
  visible: { clipPath: UNCLIPPED, transition: lapBoxTiming },
  exit: (leaderboardExitDuration: number) => ({
    clipPath: COLLAPSED_TO_TOP_EDGE,
    transition: delayedBy(playedBackwards(lapBoxTiming), leaderboardExitDuration),
  }),
};

export const lapCounterSlideFromBehindLapBox: Variants = {
  hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX },
  visible: { x: 0, transition: lapCounterTiming },
  exit: (leaderboardExitDuration: number) => ({
    x: TUCKED_BEHIND_PREVIOUS_BOX,
    transition: delayedBy(playedBackwards(lapCounterTiming), leaderboardExitDuration),
  }),
};

export const raceNameSlideFromBehindLapCounter: Variants = {
  hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX },
  visible: { x: 0, transition: raceNameTiming },
  exit: (leaderboardExitDuration: number) => ({
    x: TUCKED_BEHIND_PREVIOUS_BOX,
    transition: delayedBy(playedBackwards(raceNameTiming), leaderboardExitDuration),
  }),
};

export const leaderboardRowWipe: Variants = {
  hidden: { clipPath: COLLAPSED_TO_LEFT_EDGE },
  visible: ({ fromTop }: RowPosition) => ({
    clipPath: UNCLIPPED,
    transition: delayedBy(leaderboardRowTiming(fromTop), LAP_BOX_WIPE_DURATION),
  }),
  exit: ({ fromBottom }: RowPosition) => ({
    clipPath: COLLAPSED_TO_LEFT_EDGE,
    transition: leaderboardRowTiming(fromBottom),
  }),
};

/**
 * The leaderboard's own row wipe: like leaderboardRowWipe, but the clip is
 * dropped once the row is in, so the PIT tag hanging off the row's right
 * edge isn't clipped. The exit starts from an explicit unclipped inset,
 * since "none" can't be interpolated. A finished driver's wipe runs on over
 * the finish box, so it comes and goes with the row. The rows come in as the slot after the
 * leaderboard's staggered header (see LEADERBOARD_HEADER_SLOTS), keeping
 * their own ROW_STAGGER between rows.
 */
export const leaderboardRowWipeThenUnclip: Variants = {
  hidden: { clipPath: COLLAPSED_TO_LEFT_EDGE },
  visible: ({ fromTop, finished }: RowPosition) => ({
    clipPath: finished ? UNCLIPPED_PAST_ROW : UNCLIPPED,
    transition: delayedBy(leaderboardRowTiming(fromTop), LEADERBOARD_HEADER_SLOTS * PANEL_STAGGER),
    transitionEnd: { clipPath: "none" },
  }),
  exit: ({ fromBottom, finished }: RowPosition) => ({
    clipPath: [finished ? UNCLIPPED_PAST_ROW : UNCLIPPED, COLLAPSED_TO_LEFT_EDGE],
    transition: leaderboardRowTiming(fromBottom),
  }),
};

const REORDER_DURATION = 0.65;

/** Rows slide to their new slot when the order changes (an overtake). */
export const rowReorder: Transition = {
  layout: { duration: REORDER_DURATION, ease: [0.65, 0, 0.35, 1] },
};

// ── Staggered panels ────────────────────────────────────────────────────────
// Every Modern panel but the results pages is built from pieces that start
// PANEL_STAGGER apart, in the order the panel lists them, and leave in reverse
// (the last piece in is the first out). Each piece keeps the duration and
// easing of the move it makes. Mirrored pieces either side of a centre box
// share a slot.

/** Seconds between the starts of a panel's consecutive pieces. */
export const PANEL_STAGGER = 0.2;

export type Side = "left" | "right";

/** How one piece comes in: its hidden and shown poses, and its timing (the delay is set by its slot). */
export interface Move {
  hidden: TargetAndTransition;
  shown: TargetAndTransition;
  timing: Timing;
}

const tuckedBehindCentre = (side: Side) =>
  side === "left" ? TUCKED_BEHIND_NEXT_BOX : TUCKED_BEHIND_PREVIOUS_BOX;
const collapsedTowardCentre = (side: Side) =>
  side === "left" ? COLLAPSED_TO_RIGHT_EDGE : COLLAPSED_TO_LEFT_EDGE;
const bothSides = (move: (side: Side) => Move): Record<Side, Move> => ({ left: move("left"), right: move("right") });

const rowTiming = leaderboardRowTiming(0);

export const MOVE = {
  /** Wipes down from its top edge (the leaderboard's lap box). */
  boxWipeDown: { hidden: { clipPath: COLLAPSED_TO_TOP_EDGE }, shown: { clipPath: UNCLIPPED }, timing: lapBoxTiming },
  /** Slides out from behind the box on its left (the lap counter). */
  slideFromBehind: { hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX }, shown: { x: 0 }, timing: lapCounterTiming },
  /** The same slide, a touch slower (the race name, third in the header). */
  slideFromBehindSlow: { hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX }, shown: { x: 0 }, timing: raceNameTiming },
  /** Wipes in from its left edge (a leaderboard row). */
  rowWipe: { hidden: { clipPath: COLLAPSED_TO_LEFT_EDGE }, shown: { clipPath: UNCLIPPED }, timing: rowTiming },
  /** A bar under a header, dropping down from its top edge. */
  barDrop: { hidden: { clipPath: COLLAPSED_TO_TOP_EDGE }, shown: { clipPath: UNCLIPPED }, timing: raceNameTiming },
  /** Rises out of the bar below it (the showcase photo). */
  riseFromBelow: { hidden: { clipPath: COLLAPSED_TO_BOTTOM_EDGE }, shown: { clipPath: UNCLIPPED }, timing: raceNameTiming },
  /** Slides out either way from behind a centre box. */
  sideSlideFromCentre: bothSides((side) => ({
    hidden: { x: tuckedBehindCentre(side) },
    shown: { x: 0 },
    timing: lapCounterTiming,
  })),
  /** Wipes outward from a centre box on either side. */
  sideWipeFromCentre: bothSides((side) => ({
    hidden: { clipPath: collapsedTowardCentre(side) },
    shown: { clipPath: UNCLIPPED },
    timing: rowTiming,
  })),
} satisfies Record<string, Move | Record<Side, Move>>;

type SlotMove = Move | Record<Side, Move>;
type SlotVariants<M> = M extends Move ? Variants : Record<Side, Variants>;

/**
 * A piece in `slot` of a `slotCount`-slot panel. Its `custom` (seconds,
 * optional) holds the exit back, for a panel whose exit first waits on
 * something else (the leaderboard rows).
 */
function staggeredPiece({ hidden, shown, timing }: Move, slot: number, slotCount: number): Variants {
  return {
    hidden,
    visible: { ...shown, transition: { ...timing, delay: slot * PANEL_STAGGER } },
    exit: (exitAfter: number = 0) => ({
      ...hidden,
      transition: { ...timing, delay: exitAfter + (slotCount - 1 - slot) * PANEL_STAGGER },
    }),
  };
}

/**
 * Variants for a panel's pieces, one slot per move, in the order they come
 * in. A mirrored move gives `{left, right}` variants sharing its slot.
 */
export function panelPieces<T extends readonly SlotMove[]>(moves: readonly [...T]): { [K in keyof T]: SlotVariants<T[K]> } {
  return moves.map((move, slot) =>
    "timing" in move
      ? staggeredPiece(move as Move, slot, moves.length)
      : {
          left: staggeredPiece(move.left, slot, moves.length),
          right: staggeredPiece(move.right, slot, moves.length),
        },
  ) as { [K in keyof T]: SlotVariants<T[K]> };
}

/**
 * The leaderboard header's pieces in the order they come in: race title +
 * session box, lap counter, column title. The rows come in as the next slot,
 * keeping their own ROW_STAGGER between rows (leaderboardRowWipeThenUnclip).
 */
const LEADERBOARD_HEADER_MOVES = [MOVE.boxWipeDown, MOVE.slideFromBehind, MOVE.slideFromBehindSlow] as const;
const LEADERBOARD_HEADER_SLOTS = LEADERBOARD_HEADER_MOVES.length;
export const [leaderboardHeaderBoxWipe, leaderboardCounterSlide, leaderboardColumnTitleSlide] =
  panelPieces(LEADERBOARD_HEADER_MOVES);

/**
 * Exit hold (the header pieces' `custom`) for a leaderboard of `rowCount`
 * rows: the header starts leaving one PANEL_STAGGER after the top row,
 * which leaves last.
 */
export function leaderboardHeaderExitDelay(rowCount: number) {
  return rowCount === 0 ? 0 : (rowCount - 1) * ROW_STAGGER + PANEL_STAGGER;
}

// ── Pit stop ────────────────────────────────────────────────────────────────
// In: the yellow timer wipes in from the left with its text sliding in behind
// the wipe, then the PIT tag slides out from behind the timer. Out: the same
// played backwards (tag first, then the timer). Used with
// initial="hidden" animate="visible" exit="hidden".

const PIT_TAG_SLIDE_DURATION = 0.45;
const pitTimerTiming: Timing = { duration: LAP_BOX_WIPE_DURATION, ease: EASE_OUT_EXPO, delay: 0 };
const pitTextTiming: Timing = { duration: 0.55, ease: EASE_OUT_EXPO, delay: 0.08 };
const pitTagTiming: Timing = { duration: PIT_TAG_SLIDE_DURATION, ease: EASE_OUT_EXPO, delay: 0.35 };
/** The timer starts leaving once the tag has mostly tucked back in. */
const PIT_TIMER_EXIT_DELAY = PIT_TAG_SLIDE_DURATION * 0.6;

/** Yellow timer box wiping in from its left edge. */
export const pitTimerWipe: Variants = {
  hidden: { clipPath: COLLAPSED_TO_LEFT_EDGE, transition: { ...pitTimerTiming, delay: PIT_TIMER_EXIT_DELAY } },
  visible: { clipPath: UNCLIPPED, transition: pitTimerTiming },
};

/** The timer's text, sliding in from the left behind the wipe (child of pitTimerWipe). */
export const pitTimerTextSlide: Variants = {
  hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX, transition: { ...pitTextTiming, delay: PIT_TIMER_EXIT_DELAY } },
  visible: { x: 0, transition: pitTextTiming },
};

/**
 * Leaderboard column switch: the old value under a pitTimerWipe of the new
 * one, clipped away from its left edge on the same timing so the two share
 * the wipe's edge (the box fill is translucent, so the new value can't just
 * cover it the way the yellow timer does). Same labels as pitTimerWipe.
 */
export const wipedAwayUnderPitTimerWipe: Variants = {
  hidden: { clipPath: UNCLIPPED },
  visible: { clipPath: COLLAPSED_TO_RIGHT_EDGE, transition: pitTimerTiming },
};

/** PIT tag sliding out from behind the timer box on its left. */
export const pitTagSlideFromBehindTimer: Variants = {
  hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX, transition: { ...pitTagTiming, delay: 0 } },
  visible: { x: 0, transition: pitTagTiming },
};

/** Leaderboard: the fuel box sliding out from behind the PIT tag once the tag has landed; leaves first. */
export const pitFuelSlideFromBehindTag: Variants = {
  hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX, transition: { ...pitTagTiming, delay: 0 } },
  visible: { x: 0, transition: { ...pitTagTiming, delay: pitTagTiming.delay + PIT_TAG_SLIDE_DURATION * 0.8 } },
};

/** Leaderboard: the checkerboard finish box sliding out from behind the row. */
export const finishSlideFromBehindRow: Variants = {
  hidden: { x: TUCKED_BEHIND_PREVIOUS_BOX, transition: { ...pitTagTiming, delay: 0 } },
  visible: { x: 0, transition: { ...pitTagTiming, delay: 0 } },
};

/** Opens room in a flex row for the timer and tag, and closes it once they're gone. */
export const pitSlotOpen: Variants = {
  hidden: {
    width: 0,
    transition: { ...pitTimerTiming, delay: PIT_TIMER_EXIT_DELAY + pitTimerTiming.duration * 0.5 },
  },
  visible: { width: "auto", transition: pitTimerTiming },
};

// ── Fuel compare ────────────────────────────────────────────────────────────

/** Cards glide to stay centred when one is added or removed, on the leaderboard's overtake timing. */
export const cardRecenter = rowReorder;
/** A card added beside others waits for them to make room before it comes in. */
export const CARD_RECENTER_DURATION = REORDER_DURATION;

/** `custom` for variants wrapped by enteringAfter: the wrapped variant's own custom, plus the entrance hold. */
export interface DelayedCustom<C = unknown> {
  enterDelay: number;
  custom: C;
}

function resolveVariant(variant: Variant | undefined, custom: unknown) {
  return (typeof variant === "function" ? variant(custom, {}, {}) : variant) as TargetAndTransition | undefined;
}

/**
 * The same variants, with the entrance held back by `custom.enterDelay`
 * seconds on top of its own timing. The exit is untouched.
 */
export function enteringAfter(variants: Variants): Variants {
  return {
    hidden: ({ custom }: DelayedCustom) => resolveVariant(variants.hidden, custom) ?? {},
    visible: ({ custom, enterDelay }: DelayedCustom) => {
      const target = resolveVariant(variants.visible, custom) ?? {};
      const transition = (target.transition ?? {}) as { delay?: number };
      return { ...target, transition: { ...transition, delay: (transition.delay ?? 0) + enterDelay } };
    },
    exit: ({ custom }: DelayedCustom) => resolveVariant(variants.exit, custom) ?? {},
  };
}

// ── Input telemetry ─────────────────────────────────────────────────────────

/**
 * A lone box wiping in from its left edge on the row wipe's timing, and back
 * out to the left. The clip reaches `margin` px past every edge so the box's
 * drop shadow isn't cut off; px only (no %), so motion can interpolate it.
 * `width` is the box's width in px.
 */
export function shadowedBoxWipeFromLeft(width: number, margin: number): Variants {
  const open = `inset(-${margin}px -${margin}px -${margin}px -${margin}px)`;
  const collapsedToLeftEdge = `inset(-${margin}px ${width + margin}px -${margin}px -${margin}px)`;
  return {
    hidden: { clipPath: collapsedToLeftEdge },
    visible: { clipPath: open, transition: leaderboardRowTiming(0) },
    exit: { clipPath: collapsedToLeftEdge, transition: leaderboardRowTiming(0) },
  };
}
