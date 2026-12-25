/**
 * Director state — UI-only, memory only (resets on reload, never persisted).
 *
 * - `focusedDriverId`: the driver the PS5 camera was last told to focus.
 * - `camera`: the last camera view sent.
 * - `pick`: a pending "click a driver on the leaderboard" step for a panel.
 * - `notice`: a transient, non-blocking message (failed command, no key for
 *   a position) that clears itself after NOTICE_MS.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import type { CameraView } from "./constants";

/** Pending leaderboard pick. Later phases may refine the variants. */
export type PickState =
  | { kind: "none" }
  /** Sector compare: B is set, waiting for driver A. */
  | { kind: "sector"; driverB: number }
  /** Battle (car telemetry): B is set, waiting for driver A. */
  | { kind: "battle"; driverB: number }
  /** Fuel compare open: clicks add/remove drivers; `anchorId` is never replaced. */
  | { kind: "fuel"; anchorId: number; ids: number[] }
  /** Last laps open: same picking as fuel compare. */
  | { kind: "lastLaps"; anchorId: number; ids: number[] };

export type NoticeKind = "error" | "info";

export type DirectorNotice = { kind: NoticeKind; text: string; id: number };

export type DirectorState = {
  focusedDriverId: number | null;
  camera: CameraView | null;
  pick: PickState;
  notice: DirectorNotice | null;
};

export type DirectorAction =
  | { type: "setFocus"; driverId: number | null }
  | { type: "setCamera"; camera: CameraView | null }
  | { type: "setPick"; pick: PickState }
  | { type: "clearPick" }
  | { type: "postNotice"; notice: DirectorNotice }
  | { type: "clearNotice"; id: number };

export const NO_PICK: PickState = { kind: "none" };

/** How long a notice stays visible. */
export const NOTICE_MS = 3000;

const INITIAL_STATE: DirectorState = {
  focusedDriverId: null,
  camera: null,
  pick: NO_PICK,
  notice: null,
};

function reducer(state: DirectorState, action: DirectorAction): DirectorState {
  switch (action.type) {
    case "setFocus":
      return state.focusedDriverId === action.driverId ? state : { ...state, focusedDriverId: action.driverId };
    case "setCamera":
      return state.camera === action.camera ? state : { ...state, camera: action.camera };
    case "setPick":
      return { ...state, pick: action.pick };
    case "clearPick":
      return state.pick.kind === "none" ? state : { ...state, pick: NO_PICK };
    case "postNotice":
      return { ...state, notice: action.notice };
    case "clearNotice":
      // Only clear if it is still the same notice (a newer one restarts the timer).
      return state.notice?.id === action.id ? { ...state, notice: null } : state;
  }
}

export type DirectorActions = {
  setFocusedDriverId: (driverId: number | null) => void;
  setCamera: (camera: CameraView | null) => void;
  setPick: (pick: PickState) => void;
  clearPick: () => void;
  /** Show a transient notice; replaces any current one and auto-clears after NOTICE_MS. */
  postNotice: (kind: NoticeKind, text: string) => void;
  dismissNotice: () => void;
};

export type DirectorContextValue = DirectorState & DirectorActions;

const DirectorContext = createContext<DirectorContextValue | null>(null);
/** Separate context so focus consumers don't re-render on pick/notice/camera changes. */
const FocusedDriverContext = createContext<number | null | undefined>(undefined);

export function DirectorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const nextNoticeId = useRef(1);

  const setFocusedDriverId = useCallback((driverId: number | null) => dispatch({ type: "setFocus", driverId }), []);
  const setCamera = useCallback((camera: CameraView | null) => dispatch({ type: "setCamera", camera }), []);
  const setPick = useCallback((pick: PickState) => dispatch({ type: "setPick", pick }), []);
  const clearPick = useCallback(() => dispatch({ type: "clearPick" }), []);
  const postNotice = useCallback((kind: NoticeKind, text: string) => {
    const id = nextNoticeId.current++;
    dispatch({ type: "postNotice", notice: { kind, text, id } });
  }, []);
  const noticeId = state.notice?.id ?? null;
  const dismissNotice = useCallback(() => {
    if (noticeId !== null) dispatch({ type: "clearNotice", id: noticeId });
  }, [noticeId]);

  // Auto-clear the current notice; a newer notice resets the timer.
  useEffect(() => {
    if (noticeId === null) return;
    const timer = setTimeout(() => dispatch({ type: "clearNotice", id: noticeId }), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [noticeId]);

  const value = useMemo<DirectorContextValue>(
    () => ({ ...state, setFocusedDriverId, setCamera, setPick, clearPick, postNotice, dismissNotice }),
    [state, setFocusedDriverId, setCamera, setPick, clearPick, postNotice, dismissNotice],
  );

  return (
    <DirectorContext.Provider value={value}>
      <FocusedDriverContext.Provider value={state.focusedDriverId}>{children}</FocusedDriverContext.Provider>
    </DirectorContext.Provider>
  );
}

/** Full director state + actions. Must be used under `DirectorProvider`. */
export function useDirector(): DirectorContextValue {
  const ctx = useContext(DirectorContext);
  if (!ctx) throw new Error("useDirector must be used inside <DirectorProvider>");
  return ctx;
}

/** Just the focused driver id; re-renders only when focus changes. */
export function useFocusedDriverId(): number | null {
  const id = useContext(FocusedDriverContext);
  if (id === undefined) throw new Error("useFocusedDriverId must be used inside <DirectorProvider>");
  return id;
}
