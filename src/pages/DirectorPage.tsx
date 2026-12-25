/**
 * DirectorPage — /control/director. Full-window live mirror of the Modern
 * overlay (from the same WebSocket state OBS renders) with director controls
 * layered on top. No control top bar. Director state is memory-only.
 */
import { CameraBar } from "../components/control/director/CameraBar";
import { DirectorProvider, useDirector } from "../components/control/director/DirectorContext";
import { MessageComposer } from "../components/control/director/MessageComposer";
import { PanelGrid } from "../components/control/director/PanelGrid";
import { PanelToggleBox } from "../components/control/director/PanelToggleBox";
import { PickPrompt } from "../components/control/director/PickPrompt";
import { ScaledMirror } from "../components/control/director/ScaledMirror";
import { StandingsColumnSwitch } from "../components/control/director/StandingsColumnSwitch";
import { useDirectorActions } from "../components/control/director/useDirectorActions";
import { usePickMachine } from "../components/control/director/usePickMachine";
import { StatusIndicator, cx } from "../components/control/ui";
import { useOverlayPanels } from "../components/control/useOverlayPanels";
import { useOverlayWS } from "../hooks/useOverlayWS";
import { createRosterLookup } from "../lib/utils";
import { DEFAULT_LAST_LAPS, DEFAULT_STANDINGS_COLUMN, isRaceLike } from "../types";

/** Panel top-left corners on the 2560×1440 Modern canvas. */
const STANDINGS_CORNER = { x: 53, y: 53 };
const TRACK_MAP_CORNER = { x: 1894, y: 53 };

export function DirectorPage() {
  return (
    <DirectorProvider>
      <DirectorView />
    </DirectorProvider>
  );
}

function DirectorView() {
  const { state, connected } = useOverlayWS();
  const { camera, focusedDriverId, postNotice } = useDirector();
  // REST panel calls only; the mirror itself always renders the server's overlayState.
  const panels = useOverlayPanels(state.overlayState);
  // Panel grid + leaderboard picks; "open" always comes from the server's overlayState.
  const picks = usePickMachine(panels, state.overlayState);
  const { selectCamera, onLeaderboardRowClick } = useDirectorActions(panels, picks.handlePickClick);

  const setLastLapsCount = async (laps: number) => {
    const error = await panels.setLastLapsCount(laps);
    if (error) postNotice("error", `Last laps failed: ${error}`);
    return error;
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-surface font-body text-body-md text-on-surface antialiased">
      <ScaledMirror
        state={state}
        modernProps={{ onLeaderboardRowClick, highlightedDriverId: focusedDriverId }}
        className="bg-surface-container"
      >
        <PanelToggleBox
          label="Standings"
          canvasX={STANDINGS_CORNER.x}
          canvasY={STANDINGS_CORNER.y}
          checked={state.overlayState.standings.visible}
          onToggle={panels.setStandingsVisible}
          after={
            // Column only switches in race/endurance; reflects the server's value.
            isRaceLike(state.raceState.mode) && (
              <StandingsColumnSwitch
                value={state.overlayState.standings.column ?? DEFAULT_STANDINGS_COLUMN}
                onChange={panels.setStandingsColumn}
              />
            )
          }
        />
        <PanelToggleBox
          label="Track map"
          canvasX={TRACK_MAP_CORNER.x}
          canvasY={TRACK_MAP_CORNER.y}
          checked={state.overlayState.trackMap.visible}
          onToggle={panels.setTrackMapVisible}
        />
        <CameraBar camera={camera} onSelect={selectCamera} />
        <PickPrompt pick={picks.pick} rosterById={createRosterLookup(state.roster)} />
        <PanelGrid
          tiles={picks.tiles}
          onToggle={picks.toggle}
          lastLapsCount={panels.panels.lastLaps?.laps ?? DEFAULT_LAST_LAPS}
          onLastLapsCountChange={setLastLapsCount}
        />
        <div className="absolute bottom-3 left-3 flex flex-col items-start gap-2">
          <DirectorNotice />
          {!connected && (
            <div className="rounded-ui border border-glass-border-raised bg-surface-container/95 px-3 py-1.5">
              <StatusIndicator status="offline" size="md" tone="muted" label="Connecting…" />
            </div>
          )}
          <MessageComposer roster={state.roster} drivers={state.drivers} />
        </div>
      </ScaledMirror>
    </div>
  );
}

/** Small non-blocking toast for the current director notice (auto-clears). */
function DirectorNotice() {
  const { notice } = useDirector();
  if (!notice) return null;

  return (
    <div
      key={notice.id}
      role={notice.kind === "error" ? "alert" : "status"}
      className={cx(
        "max-w-[360px] animate-state-in rounded-ui border bg-surface-container/95 px-3 py-1.5 font-body text-label-md shadow-glass",
        notice.kind === "error" ? "border-destructive/40 text-destructive" : "border-glass-border-raised text-on-surface-muted",
      )}
    >
      {notice.text}
    </div>
  );
}
