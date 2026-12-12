import type { TargetAndTransition, Transition, Variant, Variants } from "motion/react";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const COLLAPSED_TO_TOP_EDGE = "inset(0% 0% 100% 0%)";
const COLLAPSED_TO_LEFT_EDGE = "inset(0% 100% 0% 0%)";
const COLLAPSED_TO_RIGHT_EDGE = "inset(0% 0% 0% 100%)";
const COLLAPSED_TO_BOTTOM_EDGE = "inset(100% 0% 0% 0%)";
const UNCLIPPED = "inset(0% 0% 0% 0%)";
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
 * since "none" can't be interpolated.
 */
export const leaderboardRowWipeThenUnclip: Variants = {
  hidden: { clipPath: COLLAPSED_TO_LEFT_EDGE },
  visible: ({ fromTop }: RowPosition) => ({
    clipPath: UNCLIPPED,
    transition: delayedBy(leaderboardRowTiming(fromTop), LAP_BOX_WIPE_DURATION),
    transitionEnd: { clipPath: "none" },
  }),
  exit: ({ fromBottom }: RowPosition) => ({
    clipPath: [UNCLIPPED, COLLAPSED_TO_LEFT_EDGE],
    transition: leaderboardRowTiming(fromBottom),
  }),
};

const REORDER_DURATION = 0.65;

/** Rows slide to their new slot when the order changes (an overtake). */
export const rowReorder: Transition = {
  layout: { duration: REORDER_DURATION, ease: [0.65, 0, 0.35, 1] },
};

/**
 * Exit delay for a header that ends at the counter box (no race-name box):
 * subtracts the race name's slot from the backwards timings, so the counter
 * starts leaving as soon as `afterSeconds` is up instead of idling first.
 */
export function shortHeaderExitDelay(afterSeconds: number) {
  const raceNameSlot = headerDuration - (lapCounterTiming.delay + lapCounterTiming.duration);
  return afterSeconds - raceNameSlot;
}

// ── Mirrored pieces either side of a centre box (sector compare) ────────────

export type Side = "left" | "right";

/** `custom` for the mirrored variants: which side of the centre box, and the exit delay. */
export interface SideCustom {
  side: Side;
  exitDelay: number;
}

const tuckedBehindCentre = (side: Side) =>
  side === "left" ? TUCKED_BEHIND_NEXT_BOX : TUCKED_BEHIND_PREVIOUS_BOX;
const collapsedTowardCentre = (side: Side) =>
  side === "left" ? COLLAPSED_TO_RIGHT_EDGE : COLLAPSED_TO_LEFT_EDGE;

/** Like the lap counter, but slides out either way from behind a centre box. */
export const sideSlideFromBehindCentre: Variants = {
  hidden: ({ side }: SideCustom) => ({ x: tuckedBehindCentre(side) }),
  visible: { x: 0, transition: lapCounterTiming },
  exit: ({ side, exitDelay }: SideCustom) => ({
    x: tuckedBehindCentre(side),
    transition: delayedBy(playedBackwards(lapCounterTiming), exitDelay),
  }),
};

/** Like a leaderboard row, but wipes outward from the centre box on either side. */
export const sideWipeFromCentre: Variants = {
  hidden: ({ side }: SideCustom) => ({ clipPath: collapsedTowardCentre(side) }),
  visible: {
    clipPath: UNCLIPPED,
    transition: delayedBy(leaderboardRowTiming(0), LAP_BOX_WIPE_DURATION),
  },
  exit: ({ side }: SideCustom) => ({
    clipPath: collapsedTowardCentre(side),
    transition: leaderboardRowTiming(0),
  }),
};

// ── Driver showcase ─────────────────────────────────────────────────────────

/** Rises out of the name bar below it, in the race name's slot of the header timings. */
export const photoRiseFromNameBar: Variants = {
  hidden: { clipPath: COLLAPSED_TO_BOTTOM_EDGE },
  visible: { clipPath: UNCLIPPED, transition: raceNameTiming },
  exit: (exitDelay: number) => ({
    clipPath: COLLAPSED_TO_BOTTOM_EDGE,
    transition: delayedBy(playedBackwards(raceNameTiming), exitDelay),
  }),
};

// ── Track map ───────────────────────────────────────────────────────────────

/** A lone box wiping down from its top edge on the lap box's timing, and back up once `exitDelay` is up. */
export const boxWipeDown: Variants = {
  hidden: { clipPath: COLLAPSED_TO_TOP_EDGE },
  visible: { clipPath: UNCLIPPED, transition: lapBoxTiming },
  exit: (exitDelay: number) => ({
    clipPath: COLLAPSED_TO_TOP_EDGE,
    transition: { ...lapBoxTiming, delay: exitDelay },
  }),
};

// ── Battle ──────────────────────────────────────────────────────────────────

/** A bar under the header dropping down from its top edge, in the race name's slot of the header timings. */
export const barDropFromAbove: Variants = {
  hidden: { clipPath: COLLAPSED_TO_TOP_EDGE },
  visible: { clipPath: UNCLIPPED, transition: raceNameTiming },
  exit: (exitDelay: number) => ({
    clipPath: COLLAPSED_TO_TOP_EDGE,
    transition: delayedBy(playedBackwards(raceNameTiming), exitDelay),
  }),
};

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
