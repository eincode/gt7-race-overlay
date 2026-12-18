import { AnimatePresence, motion } from "motion/react";
import { useMemo } from "react";
import type { StandingRow } from "../../../hooks/useStandings";
import { useTrackMap } from "../../../hooks/useTrackMap";
import { buildTrackPaths, carPosition, computeFit, px, py, type Pt } from "../../../lib/trackMap";
import type { OverlayData } from "../../../types";
import { boxWipeDown, leaderboardDuration, leaderboardRowWipe, type RowPosition } from "./animations";
import {
  ACCENT_RED,
  TRACK_MAP_HEIGHT,
  TRACK_MAP_WIDTH,
  trackMapColors as K,
  trackMapStyles as M,
} from "./styles";

/**
 * Drawing space, in 1080p px. The map is drawn at this size and the SVG scales
 * it up to TRACK_MAP_WIDTH × TRACK_MAP_HEIGHT on the 1440p canvas, because
 * lib/trackMap's mark sizes (shared with stencil) are in 1080p px.
 */
const MAP_W = 460;
const MAP_H = 320;

/** Room around the road so arrows on the outermost corners stay inside the map, in px. */
const PADDING = 18;
/** Upper bound on zoom, in px per metre. */
const MAX_SCALE = 1;
const MIN_ROAD_PX = 3;
const VIEW_BOX = `0 0 ${MAP_W} ${MAP_H}`;

/** Car arrow pointing along +x (rotated to the heading), centred on the car: tip, wing, notch, wing. */
const ARROW_POINTS = "14.5,0 -9.5,-10.5 -4,0 -9.5,10.5";

/** Centerline samples ahead used for the fallback heading, to smooth recording noise. */
const CENTERLINE_LOOKAHEAD = 3;

/** The cars layer wipes in after the track, like the leaderboard's first row after the lap box. */
const CARS_POSITION: RowPosition = { fromTop: 0, fromBottom: 0 };
/** The track wipes back up once the cars have wiped out. */
const TRACK_EXIT_DELAY = leaderboardDuration(1);

interface Props {
  state: OverlayData;
  /** The leaderboard's 1 Hz snapshot: car order and leader match it. */
  standings: StandingRow[];
}

/**
 * Track floating top-right with no panel behind it and an arrow per car
 * pointing the way it is travelling. The camera's focused car
 * (overlayState.focus, set by the director page) is red; with no focus, or
 * when that car isn't on the map, the leader is. Same geometry as the
 * stencil map (lib/trackMap); shown with overlayState.trackMap.
 *
 * The heading is the relay's `telemetry.heading` (friz-telemetry's heading
 * logic); an older relay without it gets the track centerline's direction.
 */
export function TrackMap({ state, standings }: Props) {
  const { raceState, drivers, overlayState } = state;
  const map = useTrackMap(raceState.trackId);

  const fit = useMemo(
    () => (map ? computeFit([...map.leftEdge, ...map.rightEdge], MAP_W, MAP_H, PADDING, MAX_SCALE) : null),
    [map],
  );
  const paths = useMemo(() => (map && fit ? buildTrackPaths(map, fit) : null), [map, fit]);

  const focusId = overlayState.focus?.driverId ?? null;

  const cars = fit
    ? standings.flatMap(({ id, rank }) => {
        const d = drivers[id];
        const pos = carPosition(d?.telemetry?.position);
        if (!pos) return [];
        const heading = d.telemetry?.heading;
        const deg =
          heading !== undefined && Number.isFinite(heading)
            ? radToDeg(heading)
            : centerlineHeading(map?.centerline, pos);
        return [{ id, rank, connected: d.connected, x: px(fit, pos[0]), y: py(fit, pos[1]), deg }];
      })
    : [];

  const highlightId = cars.some((c) => c.id === focusId) ? focusId : (cars.find((c) => c.rank === 1)?.id ?? null);
  // Last place first and the highlighted car last, so its arrow is drawn on top of a pack.
  const drawOrder = [...cars].reverse().sort((a, b) => Number(a.id === highlightId) - Number(b.id === highlightId));

  return (
    <AnimatePresence>
      {overlayState.trackMap.visible && paths && (
        <motion.div key={raceState.trackId} initial="hidden" animate="visible" exit="exit" style={M.map}>
          <motion.div custom={TRACK_EXIT_DELAY} variants={boxWipeDown} style={M.layer}>
            <svg width={TRACK_MAP_WIDTH} height={TRACK_MAP_HEIGHT} viewBox={VIEW_BOX} style={M.svg}>
              <g opacity={K.roadOpacity}>
                <path d={paths.road} fill={K.road} stroke={K.road} strokeWidth={0.75} strokeLinejoin="round" />
                <path d={paths.center} fill="none" stroke={K.road} strokeWidth={MIN_ROAD_PX} strokeLinejoin="round" />
                <path d={paths.left} fill="none" stroke={K.edge} strokeWidth={1} strokeLinejoin="round" />
                <path d={paths.right} fill="none" stroke={K.edge} strokeWidth={1} strokeLinejoin="round" />
              </g>
              <path d={paths.sectors} stroke={K.sector} strokeWidth={2} strokeLinecap="round" />
              <path d={paths.start} stroke={K.start} strokeWidth={2.5} strokeLinecap="round" />
            </svg>
          </motion.div>

          <motion.div custom={CARS_POSITION} variants={leaderboardRowWipe} style={M.layer}>
            <svg width={TRACK_MAP_WIDTH} height={TRACK_MAP_HEIGHT} viewBox={VIEW_BOX} style={M.svg}>
              {drawOrder.map((c) => (
                <polygon
                  key={c.id}
                  points={ARROW_POINTS}
                  transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(c.deg ?? 0).toFixed(1)})`}
                  fill={c.id === highlightId ? ACCENT_RED : K.car}
                  stroke={K.carStroke}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  opacity={c.connected ? 1 : 0.4}
                />
              ))}
            </svg>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const radToDeg = (rad: number) => (rad * 180) / Math.PI;

/** Screen angle in degrees of a world-space direction; world +Z is screen down, so this is clockwise from +x. */
const angleDeg = (dx: number, dz: number) => radToDeg(Math.atan2(dz, dx));

/** Direction of travel along the recorded centerline at its point nearest `pos`, or null without one. */
function centerlineHeading(line: Pt[] | undefined, [x, z]: Pt): number | null {
  if (!line || line.length < 2) return null;
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < line.length; i++) {
    const dist = (line[i][0] - x) ** 2 + (line[i][1] - z) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  const [ax, az] = line[best];
  const [bx, bz] = line[(best + CENTERLINE_LOOKAHEAD) % line.length];
  return bx === ax && bz === az ? null : angleDeg(bx - ax, bz - az);
}
