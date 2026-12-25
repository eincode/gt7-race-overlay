/**
 * Pick machine — the one place that drives the director's panel grid
 * (Driver showcase, Fuel compare, Sector compare, Battle, Last laps) and the pending
 * "click a driver on the leaderboard" picks that go with them.
 *
 * Source of truth for "open" is the SERVER overlayState (so /control toggles
 * show up here); `pick` is local UI state from the director context.
 *
 * - Showcase: open → focused driver; while on air it follows focus changes.
 * - Fuel compare / Last laps ("list" panels): open → focused driver alone + a
 *   list pick. Plain clicks add / remove drivers (max 3; the 4th replaces the
 *   oldest added driver, never the anchor). Close / Esc → off air, drivers
 *   cleared, pick cleared.
 * - Sector compare / Battle: click → focused driver is B, waiting for A. Next
 *   plain click (≠ B) shows the panel with [A, B]. Button again / Esc cancels.
 *   When on air, click closes it and clears its drivers.
 * - Sector, Battle, Fuel and Last laps are mutually exclusive: while one is on
 *   air or has a pick, the others are disabled.
 * - Sync: server hiding a list panel ends its pick; any exclusive panel
 *   going on air ends a pending sector/battle pick.
 *
 * REST calls run one after another (no out-of-order landings). A failure
 * posts an error notice; local state is left as it was.
 */
import { useCallback, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { FUEL_COMPARE_MAX_DRIVERS, LAST_LAPS_MAX_DRIVERS, type OverlayState } from "../../../types";
import { NO_PICK, useDirector, type PickState } from "./DirectorContext";
import type { OverlayPanels } from "./useDirectorActions";

/** Panels showing a list of drivers, picked one by one while on air. */
export type ListPanel = "fuel" | "lastLaps";
export type ExclusivePanel = "sector" | "battle" | ListPanel;
export type GridPanel = "showcase" | ExclusivePanel;

/** Panel grid order, left → right, top → bottom (last laps takes a full row). */
export const GRID_ORDER: readonly GridPanel[] = ["fuel", "showcase", "sector", "battle", "lastLaps"];

export const GRID_LABEL: Record<GridPanel, string> = {
  fuel: "Fuel compare",
  showcase: "Driver showcase",
  sector: "Sector compare",
  battle: "Battle",
  lastLaps: "Last laps",
};

const EXCLUSIVE: readonly ExclusivePanel[] = ["sector", "battle", "fuel", "lastLaps"];

/** What differs between the list panels. */
const LIST: Record<
  ListPanel,
  {
    max: number;
    server: (o: OverlayState) => { visible: boolean; driverIds: number[] } | undefined;
    show: (panels: OverlayPanels, ids: number[]) => Promise<string | null>;
    hide: (panels: OverlayPanels) => Promise<string | null>;
  }
> = {
  fuel: {
    max: FUEL_COMPARE_MAX_DRIVERS,
    server: (o) => o.fuelCompare,
    show: (panels, ids) => panels.showFuelCompare(ids),
    hide: (panels) => panels.hideFuelCompare(),
  },
  lastLaps: {
    max: LAST_LAPS_MAX_DRIVERS,
    server: (o) => o.lastLaps,
    show: (panels, ids) => panels.showLastLaps(ids),
    hide: (panels) => panels.hideLastLaps(),
  },
};

export type ListPick = Extract<PickState, { kind: ListPanel }>;

export function isListPick(pick: PickState): pick is ListPick {
  return pick.kind === "fuel" || pick.kind === "lastLaps";
}

/** Most drivers a list panel takes. */
export function listMax(panel: ListPanel): number {
  return LIST[panel].max;
}

export type GridTileState = {
  /** On air (server overlayState). */
  on: boolean;
  /** A leaderboard pick is in progress for this panel. */
  pending: boolean;
  disabled: boolean;
  /** Why it is disabled, or null. */
  hint: string | null;
};

export type PickClickHandler = (pick: PickState, driverId: number, position: number) => void;

function serverVisible(o: OverlayState, panel: ExclusivePanel): boolean {
  if (panel === "sector") return o.sector.visible;
  if (panel === "battle") return o.carTelemetry.visible;
  return LIST[panel].server(o)?.visible ?? false;
}

function sameIds(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/**
 * A list panel's next drivers after a click on `driverId`, or null for "no change".
 * In the list → removed (the anchor is never removed). Not in it → appended;
 * past the max, the oldest non-anchor driver is dropped first.
 */
export function nextListIds(
  ids: readonly number[],
  anchorId: number,
  driverId: number,
  max: number,
): number[] | null {
  if (ids.includes(driverId)) {
    if (driverId === anchorId) return null;
    return ids.filter((id) => id !== driverId);
  }
  const next = [...ids];
  if (next.length >= max) {
    const oldest = next.findIndex((id) => id !== anchorId);
    if (oldest === -1) return null;
    next.splice(oldest, 1);
  }
  next.push(driverId);
  return next;
}

/** Keeps a list panel's pick in step with the server, e.g. when the panel is changed from /control. */
function useListPanelSync(
  panel: ListPanel,
  server: OverlayState,
  pickRef: MutableRefObject<PickState>,
  /** REST calls of ours still running. */
  inFlight: MutableRefObject<number>,
  commitPick: (next: PickState) => void,
) {
  const visible = serverVisible(server, panel);
  const ids = LIST[panel].server(server)?.driverIds;

  // Hidden by the server → end its pick. Edge-triggered (on → off) so a stale
  // frame from before our own "show" can't cancel a pick that just started.
  const prevVisible = useRef(visible);
  useEffect(() => {
    const wasVisible = prevVisible.current;
    prevVisible.current = visible;
    if (wasVisible && !visible && pickRef.current.kind === panel) commitPick(NO_PICK);
  }, [panel, visible, pickRef, commitPick]);

  // Drivers changed by the server while picking → adopt them. Edge-triggered on
  // the server's list changing, and only when idle, so our own in-flight
  // changes aren't overwritten.
  const latestIds = useRef(ids);
  latestIds.current = ids;
  const idsKey = ids?.join(",") ?? "";
  useEffect(() => {
    const p = pickRef.current;
    const next = latestIds.current;
    if (!isListPick(p) || p.kind !== panel || !visible || !next || inFlight.current > 0) return;
    if (!sameIds(next, p.ids)) commitPick({ ...p, ids: [...next] });
  }, [panel, idsKey, visible, pickRef, inFlight, commitPick]);
}

export function usePickMachine(panels: OverlayPanels, server: OverlayState) {
  const { pick, focusedDriverId, setPick, clearPick, postNotice } = useDirector();

  // Latest values for async continuations and stable callbacks.
  const latest = useRef({ panels, server, focusedDriverId, postNotice });
  latest.current = { panels, server, focusedDriverId, postNotice };

  // `pickRef` is written immediately on every change made here, so queued
  // requests see the newest pick before React re-renders.
  const pickRef = useRef<PickState>(pick);
  pickRef.current = pick;
  const commitPick = useCallback(
    (next: PickState) => {
      pickRef.current = next;
      if (next.kind === "none") clearPick();
      else setPick(next);
    },
    [setPick, clearPick],
  );

  // One serial queue for every REST call made here.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const inFlight = useRef(0);
  const enqueue = useCallback((label: string, run: () => Promise<string | null | void>) => {
    inFlight.current++;
    queue.current = queue.current.then(async () => {
      try {
        const error = await run();
        if (error) latest.current.postNotice("error", `${label} failed: ${error}`);
      } finally {
        inFlight.current--;
      }
    });
  }, []);

  // ── Leaderboard clicks while a pick is pending ───────────────────────────

  const handlePickClick = useCallback<PickClickHandler>(
    (current, driverId) => {
      if (current.kind === "sector" || current.kind === "battle") {
        if (driverId === current.driverB) {
          latest.current.postNotice("info", "Already Driver B — pick another driver");
          return;
        }
        const kind = current.kind;
        enqueue(GRID_LABEL[kind], async () => {
          const p = pickRef.current;
          // Cancelled, or already answered by an earlier click.
          if (p.kind !== kind || p.driverB !== current.driverB) return null;
          const ids = [driverId, current.driverB];
          const { panels: api } = latest.current;
          const error = kind === "sector" ? await api.showSector(ids) : await api.showCarTelemetry(ids);
          // Failure keeps the pick so the director can click again.
          if (!error && pickRef.current === p) commitPick(NO_PICK);
          return error;
        });
        return;
      }
      if (isListPick(current)) {
        const { kind } = current;
        enqueue(GRID_LABEL[kind], async () => {
          const p = pickRef.current;
          if (p.kind !== kind || p.anchorId !== current.anchorId) return null;
          const ids = nextListIds(p.ids, p.anchorId, driverId, LIST[kind].max);
          if (!ids) return null;
          const error = await LIST[kind].show(latest.current.panels, ids);
          const now = pickRef.current;
          if (!error && now.kind === kind && now.anchorId === p.anchorId) commitPick({ ...now, ids });
          return error;
        });
      }
    },
    [enqueue, commitPick],
  );

  // ── Panel grid buttons ───────────────────────────────────────────────────

  // Bumped on every close so an "open" still in the queue won't start a pick.
  const listCloses = useRef<Record<ListPanel, number>>({ fuel: 0, lastLaps: 0 });
  const closeList = useCallback(
    (panel: ListPanel) => {
      // Leave pick mode right away (even if the relay is unreachable); the
      // tile keeps showing "On air" from the server until the hide lands.
      listCloses.current[panel]++;
      if (pickRef.current.kind === panel) commitPick(NO_PICK);
      enqueue(GRID_LABEL[panel], () => LIST[panel].hide(latest.current.panels));
    },
    [enqueue, commitPick],
  );

  const toggle = useCallback(
    (panel: GridPanel) => {
      const { server: o, focusedDriverId: focused } = latest.current;
      const current = pickRef.current;
      // Another exclusive panel on air or picking (mirrors the disabled tiles).
      const blocked = (p: ExclusivePanel) =>
        EXCLUSIVE.some((other) => other !== p && (serverVisible(o, other) || current.kind === other));

      if (panel === "showcase") {
        if (o.driverShowcase.visible) enqueue(GRID_LABEL.showcase, () => latest.current.panels.hideShowcase());
        else if (focused !== null) enqueue(GRID_LABEL.showcase, () => latest.current.panels.showShowcase(focused));
        return;
      }

      if (panel === "fuel" || panel === "lastLaps") {
        if (current.kind === panel || serverVisible(o, panel)) return closeList(panel);
        if (focused === null || current.kind !== "none" || blocked(panel)) return;
        const closes = listCloses.current[panel];
        enqueue(GRID_LABEL[panel], async () => {
          if (closes !== listCloses.current[panel]) return null; // closed before it ran
          const error = await LIST[panel].show(latest.current.panels, [focused]);
          if (!error && closes === listCloses.current[panel] && pickRef.current.kind === "none") {
            commitPick({ kind: panel, anchorId: focused, ids: [focused] });
          }
          return error;
        });
        return;
      }

      // Sector compare / Battle.
      if (current.kind === panel) return commitPick(NO_PICK); // cancel the pending pick
      if (serverVisible(o, panel)) {
        const { panels: api } = latest.current;
        enqueue(GRID_LABEL[panel], () => (panel === "sector" ? api.hideSector() : api.hideCarTelemetry()));
        return;
      }
      if (focused === null || current.kind !== "none" || blocked(panel)) return;
      commitPick({ kind: panel, driverB: focused });
    },
    [enqueue, commitPick, closeList],
  );

  /** Esc: cancel a pending sector/battle pick, or close the list panel being picked. */
  const cancel = useCallback(() => {
    const current = pickRef.current;
    if (isListPick(current)) closeList(current.kind);
    else if (current.kind !== "none") commitPick(NO_PICK);
  }, [closeList, commitPick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || pickRef.current.kind === "none") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector('[role="dialog"]')) return;
      cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancel]);

  // ── Showcase follows focus ───────────────────────────────────────────────

  const seenFocus = useRef(focusedDriverId);
  useEffect(() => {
    if (seenFocus.current === focusedDriverId) return;
    seenFocus.current = focusedDriverId;
    if (focusedDriverId === null) return;
    const showcase = latest.current.server.driverShowcase;
    if (!showcase.visible || showcase.driverId === focusedDriverId) return;
    enqueue(GRID_LABEL.showcase, () => latest.current.panels.showShowcase(focusedDriverId));
  }, [focusedDriverId, enqueue]);

  // ── Sync with the server ─────────────────────────────────────────────────

  const fuelVisible = serverVisible(server, "fuel");
  const lastLapsVisible = serverVisible(server, "lastLaps");
  const anyExclusiveVisible = EXCLUSIVE.some((p) => serverVisible(server, p));

  useListPanelSync("fuel", server, pickRef, inFlight, commitPick);
  useListPanelSync("lastLaps", server, pickRef, inFlight, commitPick);

  // Any exclusive panel on air → a pending sector/battle pick is moot.
  useEffect(() => {
    const kind = pickRef.current.kind;
    if (anyExclusiveVisible && (kind === "sector" || kind === "battle")) commitPick(NO_PICK);
  }, [anyExclusiveVisible, pick, commitPick]);

  // ── Tile state for the grid ──────────────────────────────────────────────

  const sectorOn = server.sector.visible;
  const battleOn = server.carTelemetry.visible;
  const showcaseOn = server.driverShowcase.visible;
  const noFocus = focusedDriverId === null;

  const tiles = useMemo<Record<GridPanel, GridTileState>>(() => {
    const on: Record<ExclusivePanel, boolean> = {
      sector: sectorOn,
      battle: battleOn,
      fuel: fuelVisible,
      lastLaps: lastLapsVisible,
    };
    const active = (p: ExclusivePanel) => on[p] || pick.kind === p;
    const blocker = (p: ExclusivePanel) => EXCLUSIVE.find((other) => other !== p && active(other)) ?? null;

    const exclusive = (p: ExclusivePanel): GridTileState => {
      const pending = pick.kind === p;
      const blockedBy = blocker(p);
      if (on[p] || pending) return { on: on[p], pending, disabled: false, hint: null };
      if (blockedBy) return { on: false, pending: false, disabled: true, hint: `Close ${GRID_LABEL[blockedBy]} first` };
      if (noFocus) return { on: false, pending: false, disabled: true, hint: "Focus a driver first" };
      return { on: false, pending: false, disabled: false, hint: null };
    };

    return {
      showcase: {
        on: showcaseOn,
        pending: false,
        disabled: !showcaseOn && noFocus,
        hint: !showcaseOn && noFocus ? "Focus a driver first" : null,
      },
      fuel: exclusive("fuel"),
      sector: exclusive("sector"),
      battle: exclusive("battle"),
      lastLaps: exclusive("lastLaps"),
    };
  }, [sectorOn, battleOn, fuelVisible, lastLapsVisible, showcaseOn, noFocus, pick]);

  return { pick, tiles, toggle, cancel, handlePickClick };
}
