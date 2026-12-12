import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import type { Track } from "../../types";
import { TrackSelection } from "./TrackSelection";
import { findTrack, TrackSelector } from "./TrackSelector";

/** Track card for a live session: shows the active track and switches it in place. */
export function SessionTrack({
  trackId,
  onTrackChanged,
}: {
  trackId: string;
  onTrackChanged: (trackId: string) => void;
}) {
  const [track, setTrack] = useState<Track | null>(null);
  const [showSelector, setShowSelector] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resolve the session's trackId into venue/layout details for display.
  useEffect(() => {
    if (!trackId) {
      setTrack(null);
      return;
    }
    if (track?.id === trackId) return;
    let cancelled = false;
    api
      .getTracks()
      .then((venues) => {
        if (!cancelled) setTrack(findTrack(venues, trackId));
      })
      .catch(() => {
        if (!cancelled) setTrack(null);
      });
    return () => {
      cancelled = true;
    };
    // Only re-resolve when the id changes; a pick already set `track`.
  }, [trackId]);

  const changeTrack = async (next: Track) => {
    setShowSelector(false);
    if (next.id === trackId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.setTrack(next.id);
      setTrack(next);
      onTrackChanged(next.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    // The track card stretches to fill the remaining left-column height.
    <div className="flex flex-1 flex-col gap-2">
      <TrackSelection
        className="flex-1"
        track={track}
        busy={busy}
        onOpen={() => setShowSelector(true)}
      />
      {error && (
        <p role="alert" className="font-body text-body-sm text-destructive">
          Couldn't change track: {error}
        </p>
      )}
      {showSelector && (
        <TrackSelector
          selectedId={trackId || null}
          onClose={() => setShowSelector(false)}
          onSelect={(t) => void changeTrack(t)}
        />
      )}
    </div>
  );
}
