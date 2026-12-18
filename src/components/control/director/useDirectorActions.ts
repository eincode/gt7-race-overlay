/**
 * Director actions — the one place that turns director clicks into relay
 * calls (`/director-command` keys + overlay REST) and keeps the driver
 * telemetry panel linked to the camera.
 *
 * - Leaderboard click (no pick pending, or Shift held): focus the driver, send
 *   its position key, and tell the relay (`overlayState.focus`, which the
 *   Modern track map highlights). Plain click while a pick is pending → `onPickClick`
 *   (the pick machine, `usePickMachine`).
 * - Camera click: set `camera`, send its key.
 * - Telemetry linkage (`useEffect` below): Hood/Cockpit show driver telemetry
 *   for the focused driver and follow focus changes; picking Replay/Bumper/Chase
 *   hides it. With no focused driver nothing is shown.
 *
 * Local state is set first; a failed command still keeps it and posts an
 * error notice. The mirror keeps rendering the server's overlayState.
 */
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { api } from "../../../lib/api";
import type { useOverlayPanels } from "../useOverlayPanels";
import { CAMERA_KEY, TELEMETRY_CAMERAS, positionKey, type CameraView } from "./constants";
import { useDirector } from "./DirectorContext";
import type { PickClickHandler } from "./usePickMachine";

export type OverlayPanels = ReturnType<typeof useOverlayPanels>;

export function useDirectorActions(panels: OverlayPanels, onPickClick: PickClickHandler) {
  const director = useDirector();
  const { camera, focusedDriverId, setFocusedDriverId, setCamera, postNotice } = director;

  /** Fire-and-forget relay key; failure only posts a notice. */
  const sendKey = useCallback(
    (key: string) => {
      api.directorCommand(key).catch((e: unknown) => {
        postNotice("error", `Director command failed: ${(e as Error).message || "network error"}`);
      });
    },
    [postNotice],
  );

  // ── Focus ────────────────────────────────────────────────────────────────

  /** Focus a driver at displayed leaderboard position `position` (1-based). P17+ changes nothing. */
  const focusDriver = useCallback(
    (driverId: number, position: number) => {
      const key = positionKey(position);
      if (key === null) {
        postNotice("info", `No camera key for P${position}`);
        return;
      }
      setFocusedDriverId(driverId);
      sendKey(key);
      api.setFocus(driverId).catch((e: unknown) => {
        postNotice("error", `Focus update failed: ${(e as Error).message || "network error"}`);
      });
    },
    [postNotice, setFocusedDriverId, sendKey],
  );

  // Latest-value ref so the callback handed to Modern stays referentially stable
  // (Leaderboard is memoised and compares `onRowClick` by identity).
  // A plain click while a pick is pending goes to the pick machine
  // (`usePickMachine`) and must NOT move the camera or focus.
  const rowClickRef = useRef<(driverId: number, position: number, e: MouseEvent) => void>(() => {});
  rowClickRef.current = (driverId, position, e) => {
    if (e.shiftKey || director.pick.kind === "none") focusDriver(driverId, position);
    else onPickClick(director.pick, driverId, position);
  };
  const onLeaderboardRowClick = useCallback(
    (driverId: number, position: number, e: MouseEvent) => rowClickRef.current(driverId, position, e),
    [],
  );

  // ── Camera ───────────────────────────────────────────────────────────────

  // Bumped on every camera click (even re-clicking the active one) so the
  // telemetry linkage re-applies and can tell a camera pick from a focus change.
  const [cameraPicks, setCameraPicks] = useState(0);

  const selectCamera = useCallback(
    (view: CameraView) => {
      setCamera(view);
      setCameraPicks((n) => n + 1);
      sendKey(CAMERA_KEY[view]);
    },
    [setCamera, sendKey],
  );

  // ── Driver telemetry linkage ─────────────────────────────────────────────

  const latest = useRef({ panels, postNotice });
  latest.current = { panels, postNotice };
  // Telemetry requests run one after another so a quick Hood → Chase can't land out of order.
  const telemetryQueue = useRef<Promise<unknown>>(Promise.resolve());
  const seenCameraPicks = useRef(cameraPicks);

  useEffect(() => {
    const cameraPicked = cameraPicks !== seenCameraPicks.current;
    seenCameraPicks.current = cameraPicks;
    if (camera === null) return;

    let request: (() => Promise<string | null>) | null = null;
    if (TELEMETRY_CAMERAS.has(camera)) {
      // Hood/Cockpit: show for the focused driver (on camera pick or focus change).
      if (focusedDriverId !== null) request = () => latest.current.panels.showDriverTelemetry(focusedDriverId);
    } else if (cameraPicked) {
      // Replay/Bumper/Chase picked: hide. Focus changes on these cameras leave the panel alone.
      request = () => latest.current.panels.hideDriverTelemetry();
    }
    if (!request) return;

    const run = request;
    telemetryQueue.current = telemetryQueue.current.then(async () => {
      const error = await run();
      if (error) latest.current.postNotice("error", `Driver telemetry failed: ${error}`);
    });
  }, [camera, focusedDriverId, cameraPicks]);

  return { focusDriver, selectCamera, onLeaderboardRowClick };
}
