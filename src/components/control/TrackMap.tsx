import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import type { TrackMapData } from "../../types";
import { cx, Icon } from "./ui";

// Maps are static per layout, so fetch each one at most once per page load.
const cache = new Map<string, Promise<TrackMapData>>();

function loadMap(trackId: string): Promise<TrackMapData> {
  let p = cache.get(trackId);
  if (!p) {
    p = api.getTrackMap(trackId);
    p.catch(() => cache.delete(trackId));
    cache.set(trackId, p);
  }
  return p;
}

const PAD = 0.06;

/**
 * Top-down outline of a layout drawn from its recorded centerline: a single
 * light stroke on the dark canvas thumb, with the start/finish line marked
 * in the indigo accent (`showStart`, on by default).
 */
export function TrackMap({
  trackId,
  className,
  strokeWidth = 2.5,
  showStart = true,
}: {
  trackId: string;
  className?: string;
  /** Rendered stroke width in px (non-scaling). */
  strokeWidth?: number;
  /** Draw the start/finish line across the track. */
  showStart?: boolean;
}) {
  const [map, setMap] = useState<TrackMapData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMap(null);
    setFailed(false);
    loadMap(trackId)
      .then((m) => {
        if (!cancelled) setMap(m);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [trackId]);

  if (!map || map.centerline.length < 2) {
    return (
      <span
        role="img"
        aria-label={failed ? "No track map" : "Loading track map"}
        className={cx("flex items-center justify-center text-on-surface-dim", className)}
      >
        <Icon name={failed ? "block" : "route"} size={20} />
      </span>
    );
  }

  const pts = map.centerline;
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minZ = Math.min(...zs);
  const w = Math.max(...xs) - minX;
  const h = Math.max(...zs) - minZ;
  const size = Math.max(w, h);
  const pad = size * PAD;
  const viewBox = `${minX - pad} ${minZ - pad} ${w + pad * 2} ${h + pad * 2}`;

  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]} ${p[1]}`).join(" ") + " Z";

  // Start/finish: a short tick perpendicular to the direction of travel at
  // the first centerline point (direction taken a few samples ahead to
  // smooth out recording noise).
  let start: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (showStart) {
    const [sx, sz] = pts[0];
    const ahead = pts[Math.min(pts.length - 1, 4)];
    const dx = ahead[0] - sx;
    const dz = ahead[1] - sz;
    const len = Math.hypot(dx, dz);
    if (len > 0) {
      const half = size * 0.035;
      const nx = (-dz / len) * half;
      const nz = (dx / len) * half;
      start = { x1: sx - nx, y1: sz - nz, x2: sx + nx, y2: sz + nz };
    }
  }

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={className}
      role="img"
      aria-label="Track map"
    >
      <path
        d={d}
        fill="none"
        className="stroke-on-surface"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {start && (
        <line
          {...start}
          className="stroke-primary-text"
          strokeWidth={strokeWidth + 0.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
