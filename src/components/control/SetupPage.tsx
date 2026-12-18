import { useState } from "react";
import { api } from "../../lib/api";
import { uploadSessionPhotos } from "../../lib/photos";
import { MAX_SESSION_NAME_LENGTH, type RosterEntry, type Session, type Track } from "../../types";
import { NewDriver } from "./NewDriver";
import { RosterCard } from "./RosterCard";
import { TrackSelection } from "./TrackSelection";
import { TrackSelector } from "./TrackSelector";
import { Button, GlassCard, Grid, Icon, PageContainer, PageTitle, TextField, cx } from "./ui";

export function SetupPage({
  driverCount,
  roster,
  onRemove,
  onAddDriver,
  onCreated,
}: {
  driverCount: number;
  roster: (RosterEntry & { photoBase64: string | null })[];
  onRemove: (id: number) => void;
  onAddDriver: (
    name: string,
    country: string,
    photoBase64: string | null,
    psnId: string,
  ) => void;
  onCreated: (session: Session) => void;
}) {
  const [track, setTrack] = useState<Track | null>(null);
  const [name, setName] = useState("");
  const [showSelector, setShowSelector] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSession = async () => {
    if (!track) return;
    setBusy(true);
    setError(null);
    try {
      const sessionRoster: RosterEntry[] = roster.map((d, i) => ({
        id: i + 1,
        name: d.name,
        country: d.country,
        psnId: d.psnId ?? "",
      }));
      await api.createSession(sessionRoster, "practice", track.id, name);

      // Upload photos to the relay so every overlay browser (OBS) gets them.
      // Keyed by the same IDs assigned above (i + 1).
      const photos: Record<number, string> = {};
      roster.forEach((d, i) => {
        if (d.photoBase64) photos[i + 1] = d.photoBase64;
      });
      await uploadSessionPhotos(photos);
      const { session } = await api.getSession();

      onCreated(session);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const canCreate = driverCount > 0 && !!track && !busy;

  return (
    <PageContainer>
      <PageTitle
        right={
          <>
            <div className="inline-flex items-center gap-2.5 text-on-surface-muted">
              <span
                className={cx(
                  "font-body text-label-md tabular-nums",
                  driverCount > 0 && "text-on-surface",
                )}
              >
                {driverCount} {driverCount === 1 ? "driver" : "drivers"}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={cx(
                  "max-w-[320px] truncate font-body text-label-md",
                  track && "text-on-surface",
                )}
              >
                {track ? `${track.name} · ${track.layoutName}` : "No track"}
              </span>
            </div>
            <Button variant="primary" onClick={createSession} disabled={!canCreate}>
              {busy ? "Creating…" : "Create session →"}
            </Button>
          </>
        }
      >
        New session
      </PageTitle>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-ui border border-destructive/30 bg-destructive/[0.08] px-4 py-3"
        >
          <Icon name="close" size={16} className="mt-0.5 shrink-0 text-destructive" />
          <p className="font-body text-body-sm text-on-surface">
            <span className="text-destructive">Couldn't create the session.</span>{" "}
            <span className="text-on-surface-muted">{error}</span>
          </p>
        </div>
      )}

      <Grid>
        {/* Left column: 1. Track, then 2. Add driver (stretches to the roster's height). */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <GlassCard>
            <h2 className="font-headline text-headline-md text-on-surface">Session name</h2>
            <TextField
              label="Optional · overlay and results title, editable later"
              placeholder="e.g. Sunday Cup Round 3"
              value={name}
              maxLength={MAX_SESSION_NAME_LENGTH}
              onChange={(e) => setName(e.target.value)}
            />
          </GlassCard>
          <TrackSelection
            title="1. Track"
            track={track}
            thumbSize="xl"
            onOpen={() => setShowSelector(true)}
          />
          <NewDriver title="2. Add driver" onAdd={onAddDriver} className="flex-1" />
        </div>
        {/* Right column: the roster card fills the row height (grid items stretch). */}
        <RosterCard roster={roster} onRemove={onRemove} className="lg:col-span-7" />
      </Grid>

      {showSelector && (
        <TrackSelector
          selectedId={track?.id ?? null}
          onClose={() => setShowSelector(false)}
          onSelect={(t) => {
            setTrack(t);
            setShowSelector(false);
          }}
        />
      )}
    </PageContainer>
  );
}
