import type { Track } from "../../types";
import { InfoCard } from "./InfoCard";
import { TrackMap } from "./TrackMap";
import { trackSpec } from "./TrackSelector";
import { ClickableRow, Icon, RowText, Thumb } from "./ui";

/**
 * Track card (Session and Setup pages). One full-width clickable row: an
 * empty map placeholder with "Select", or the chosen layout's outline,
 * country, name, layout and length with "Change".
 */
export function TrackSelection({
  track,
  busy = false,
  onOpen,
  title = "Track",
  thumbSize = "2xl",
  className,
}: {
  track: Track | null;
  busy?: boolean;
  onOpen: () => void;
  /** Card title (Setup shows "1. Track"). */
  title?: string;
  /** Track-outline thumb size when a track is set: 2xl = 80px (Session), xl = 64px (Setup). */
  thumbSize?: "xl" | "2xl";
  className?: string;
}) {
  const action = busy ? "Changing…" : track ? "Change" : "Select";

  return (
    <InfoCard title={title} className={className}>
      <ClickableRow
        padding="sm"
        action={action}
        onClick={onOpen}
        disabled={busy}
        aria-busy={busy || undefined}
        aria-label={track ? `Change track (${track.name}, ${track.layoutName})` : "Select a track"}
        className="disabled:cursor-wait"
      >
        <span className="flex min-w-0 items-center gap-4">
          {track ? (
            <>
              <Thumb size={thumbSize} tone="canvas">
                <TrackMap trackId={track.id} strokeWidth={1.75} showStart={false} className="h-full w-full" />
              </Thumb>
              <RowText
                eyebrow={track.country}
                title={<span className="whitespace-normal">{track.name}</span>}
                accent={track.layoutName}
                meta={trackSpec(track)}
              />
            </>
          ) : (
            <>
              <Thumb size="lg" tone="empty">
                <Icon name="map" size={24} />
              </Thumb>
              <RowText muted title="No track selected" description="Choose a circuit and layout" />
            </>
          )}
        </span>
      </ClickableRow>
    </InfoCard>
  );
}
