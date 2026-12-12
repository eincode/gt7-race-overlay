import { useEffect, useState, type ReactNode } from "react";
import { api, baseUrl } from "../../lib/api";
import type { Track, TrackLayout, TrackVenue } from "../../types";
import { TrackMap } from "./TrackMap";
import { Button, EmptyState, Modal, Tag, TextField, Tile } from "./ui";

export function trackSpec(t: Pick<Track, "totalLength" | "totalSectors">): string {
  return `${(t.totalLength / 1000).toFixed(3)} km · ${t.totalSectors} ${t.totalSectors === 1 ? "sector" : "sectors"}`;
}

export function toTrack(v: TrackVenue, layout: TrackLayout): Track {
  return {
    id: layout.id,
    name: v.name,
    layoutName: layout.name,
    country: v.country,
    totalLength: layout.totalLength,
    totalSectors: layout.totalSectors,
    imagePath: v.imagePath,
  };
}

/** Resolve a layout id (the server's trackId) against the GET /tracks list. */
export function findTrack(venues: TrackVenue[], trackId: string): Track | null {
  for (const v of venues) {
    const layout = v.layouts.find((l) => l.id === trackId);
    if (layout) return toTrack(v, layout);
  }
  return null;
}

/**
 * Venue logo from the relay (`baseUrl() + imagePath`), meant for a light
 * tile. Falls back to `fallback` (default: nothing) if the image fails.
 */
export function TrackMapImage({
  imagePath,
  className,
  fallback,
}: {
  imagePath: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) return <>{fallback ?? null}</>;
  return (
    <img
      src={baseUrl() + imagePath}
      alt=""
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/** Light logo well (track tiles and the layout-step banner). */
function LogoWell({
  venue,
  className,
  fallbackClassName,
}: {
  venue: TrackVenue;
  className: string;
  fallbackClassName: string;
}) {
  return (
    <span className={`flex items-center justify-center overflow-hidden rounded-ui bg-white/95 ${className}`}>
      <TrackMapImage
        imagePath={venue.imagePath}
        className="h-full w-full object-contain"
        fallback={<span className={`text-center text-surface ${fallbackClassName}`}>{venue.name}</span>}
      />
    </span>
  );
}

function VenueTile({
  venue,
  selected,
  onPick,
}: {
  venue: TrackVenue;
  selected: boolean;
  onPick: () => void;
}) {
  const count = venue.layouts.length;
  return (
    <Tile selected={selected} onClick={onPick} aria-label={`${venue.name}, ${venue.country}`}>
      <span className="flex min-h-5 items-center justify-between gap-2">
        <span className="truncate font-body text-label-sm text-on-surface-muted">{venue.country}</span>
        {selected && <Tag tone="primary">SELECTED</Tag>}
      </span>
      <LogoWell venue={venue} className="h-20 p-3" fallbackClassName="font-body text-title-md leading-tight" />
      <span className="flex flex-col">
        <span className="font-body text-body-sm leading-snug font-medium text-on-surface">{venue.name}</span>
        <span className="mt-0.5 font-body text-label-sm text-on-surface-muted tabular-nums">
          {count} {count === 1 ? "layout" : "layouts"}
        </span>
      </span>
    </Tile>
  );
}

function LayoutTile({
  layout,
  selected,
  onPick,
}: {
  layout: TrackLayout;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <Tile padding="md" selected={selected} onClick={onPick}>
      <span className="flex h-36 w-full items-center justify-center rounded-ui bg-surface/80 p-4">
        <TrackMap trackId={layout.id} className="h-full w-full" />
      </span>
      <span className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-body text-title-md text-on-surface">{layout.name}</span>
          {selected && <Tag tone="primary">SELECTED</Tag>}
        </span>
        <span className="shrink-0 font-body text-label-sm text-on-surface-muted tabular-nums">{trackSpec(layout)}</span>
      </span>
    </Tile>
  );
}

/**
 * Two-step track picker. Step 1: large modal with search and the venue
 * grid. Step 2: medium modal (with back) listing the venue's layouts.
 */
export function TrackSelector({
  selectedId,
  onClose,
  onSelect,
}: {
  selectedId?: string | null;
  onClose: () => void;
  onSelect: (track: Track) => void;
}) {
  const [query, setQuery] = useState("");
  const [venues, setVenues] = useState<TrackVenue[]>([]);
  const [venue, setVenue] = useState<TrackVenue | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getTracks()
      .then((res) => {
        if (!cancelled) setVenues(res);
      })
      .catch((e) => {
        if (!cancelled)
          setError(
            e instanceof Error
              ? e.message + "--" + e.name + "baseUrl: " + baseUrl()
              : "Request failed",
          );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const q = query.toLowerCase();
  const filtered = venues.filter(
    (v) =>
      v.name.toLowerCase().includes(q) ||
      v.country.toLowerCase().includes(q) ||
      v.layouts.some((l) => l.name.toLowerCase().includes(q)),
  );

  const pick = (v: TrackVenue, layout: TrackLayout) => {
    onSelect(toTrack(v, layout));
  };

  if (venue) {
    return (
      <Modal
        key="layout"
        open
        size="md"
        onClose={onClose}
        onBack={() => setVenue(null)}
        backLabel="Back to tracks"
        title="Select layout"
        subtitle={`${venue.name} · ${venue.country}`}
      >
        <LogoWell
          venue={venue}
          className="h-20 shrink-0 px-6 py-3"
          fallbackClassName="font-body text-headline-md"
        />
        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
          {venue.layouts.map((layout) => (
            <LayoutTile
              key={layout.id}
              layout={layout}
              selected={selectedId === layout.id}
              onPick={() => pick(venue, layout)}
            />
          ))}
        </div>
      </Modal>
    );
  }

  const count = filtered.length;

  return (
    <Modal key="track" open size="lg" onClose={onClose} title="Select track">
      <div className="flex items-center gap-3">
        <TextField
          search
          aria-label="Search tracks"
          placeholder="Search track, layout or country..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          containerClassName="flex-1"
        />
        <Button variant="ghost" size="sm" onClick={() => setQuery("")} disabled={!query}>
          Clear
        </Button>
        {!loading && !error && (
          <span className="px-1 font-body text-label-md whitespace-nowrap text-on-surface-muted tabular-nums" aria-live="polite">
            {count} {count === 1 ? "result" : "results"}
          </span>
        )}
      </div>

      {loading ? (
        <EmptyState icon="route">Loading tracks…</EmptyState>
      ) : error ? (
        <p
          role="alert"
          className="rounded-ui border border-destructive/30 bg-destructive/[0.08] px-4 py-3 font-body text-body-sm text-on-surface"
        >
          <span className="text-destructive">Couldn't load tracks.</span>{" "}
          <span className="text-on-surface-muted">{error}</span>
        </p>
      ) : count === 0 ? (
        <EmptyState icon="search">{query ? `No tracks match “${query}”` : "No tracks available"}</EmptyState>
      ) : (
        <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((v) => (
            <VenueTile
              key={v.id}
              venue={v}
              selected={v.layouts.some((l) => l.id === selectedId)}
              onPick={() => setVenue(v)}
            />
          ))}
        </div>
      )}
    </Modal>
  );
}
