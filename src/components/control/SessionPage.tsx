import type { EnduranceState, Session } from "../../types";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { SessionName } from "./SessionName";
import { SessionInfo, SessionMode as SessionModeCard } from "./SessionMode";
import { SessionTrack } from "./SessionTrack";
import { Grid, PageContainer, PageTitle } from "./ui";
import type { ModeChangedHandler } from "./useModeChange";

export function SessionPage({
  session,
  endurance,
  onModeChanged,
  onTrackChanged,
  onNameChanged,
  onDelete,
}: {
  session: Session;
  /** Live endurance timer from the WS state; null when unknown or outside endurance. */
  endurance: EnduranceState | null;
  onModeChanged: ModeChangedHandler;
  onTrackChanged: (trackId: string) => void;
  onNameChanged: (name: string) => void;
  onDelete: () => void;
}) {
  return (
    <PageContainer>
      <PageTitle>Session</PageTitle>
      <Grid>
        <div className="flex flex-col gap-4 lg:col-span-7">
          <SessionName name={session.name ?? ""} onNameChanged={onNameChanged} />
          <SessionModeCard session={session} endurance={endurance} onModeChanged={onModeChanged} />
          <SessionTrack
            trackId={session.trackId ?? ""}
            onTrackChanged={onTrackChanged}
          />
        </div>
        <KeyboardShortcuts className="h-full lg:col-span-5" />
        {/* Destructive action kept apart from the frequent controls above. */}
        <SessionInfo
          session={session}
          onDelete={onDelete}
          className="lg:col-span-12"
        />
      </Grid>
    </PageContainer>
  );
}
