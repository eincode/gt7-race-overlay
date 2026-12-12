import type { Session, SessionMode } from "../../types";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { SessionInfo, SessionMode as SessionModeCard } from "./SessionMode";
import { SessionTrack } from "./SessionTrack";
import { Grid, PageContainer, PageTitle } from "./ui";

export function SessionPage({
  session,
  onModeChanged,
  onTrackChanged,
  onDelete,
}: {
  session: Session;
  onModeChanged: (mode: SessionMode) => void;
  onTrackChanged: (trackId: string) => void;
  onDelete: () => void;
}) {
  return (
    <PageContainer>
      <PageTitle>Session</PageTitle>
      <Grid>
        <div className="flex flex-col gap-4 lg:col-span-7">
          <SessionModeCard session={session} onModeChanged={onModeChanged} />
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
