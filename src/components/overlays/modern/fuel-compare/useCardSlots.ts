import { useRef } from "react";

export interface CardSlot {
  /** Stable across updates while the slot stays on screen; the same driver may fill several slots. */
  key: string;
  driverId: number;
  /** Seconds the first card in this slot holds its entrance, so the cards beside it can make room first. */
  enterDelay: number;
}

/** Index pairs [inPrev, inNext] of a longest common subsequence, in order. */
function commonSubsequence(prev: number[], next: number[]): [number, number][] {
  const lengths = Array.from({ length: prev.length + 1 }, () => new Array<number>(next.length + 1).fill(0));
  for (let i = prev.length - 1; i >= 0; i--) {
    for (let j = next.length - 1; j >= 0; j--) {
      lengths[i][j] =
        prev[i] === next[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  for (let i = 0, j = 0; i < prev.length && j < next.length; ) {
    if (prev[i] === next[j]) pairs.push([i++, j++]);
    else if (lengths[i + 1][j] >= lengths[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

/**
 * Turns the picked driver IDs into keyed slots, keeping each card's key
 * across updates so only the cards that changed animate:
 * - a driver still picked keeps their slot (matched in order, so with a
 *   driver picked twice, removing the first copy removes the first card);
 * - a driver swapped for another in the same place keeps the slot, and the
 *   card inside it swaps;
 * - anything else gets a new slot, or leaves.
 */
export function useCardSlots(driverIds: number[], recenterDelay: number): CardSlot[] {
  const state = useRef({ slots: [] as CardSlot[], nextKey: 0 }).current;
  const prev = state.slots;
  if (prev.length === driverIds.length && prev.every((s, i) => s.driverId === driverIds[i])) return prev;

  const matched = commonSubsequence(
    prev.map((s) => s.driverId),
    driverIds,
  );
  const next: CardSlot[] = [];
  // Cards beside a new one only move if some were already on screen.
  const enterDelay = prev.length > 0 ? recenterDelay : 0;

  // Walk the gaps between matched slots: unmatched slots in a gap are reused in order (a swap), the rest are new.
  let i = 0;
  let j = 0;
  for (const [pi, nj] of [...matched, [prev.length, driverIds.length] as [number, number]]) {
    const freed = prev.slice(i, pi);
    for (; j < nj; j++) {
      const reused = freed.shift();
      next.push(
        reused
          ? { ...reused, driverId: driverIds[j] }
          : { key: `slot-${state.nextKey++}`, driverId: driverIds[j], enterDelay },
      );
    }
    if (pi < prev.length) next.push(prev[pi]);
    i = pi + 1;
    j = nj + 1;
  }

  state.slots = next;
  return next;
}
