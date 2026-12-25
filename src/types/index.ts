export type SessionStatus = "waiting" | "racing" | "finished";
export type SessionMode = "race" | "qualifying" | "practice" | "endurance";

/** Modes that run as a race: rank by distance, gaps in time, pit tracking, race-only leaderboard columns. */
export function isRaceLike(mode: SessionMode): boolean {
  return mode === "race" || mode === "endurance";
}

/** Longest endurance duration the relay accepts, in minutes (24 h). */
export const MAX_ENDURANCE_MINUTES = 1440;
export type SectorStatus = "purple" | "green" | "red" | "neutral";

export interface RosterEntry {
  id: number;
  name: string;
  country: string;
  psnId: string;
  /** Set while the driver has a photo on the relay; changes on every upload. See `driverPhotoUrl()`. */
  photoVersion?: number;
}

export interface Session {
  id: string;
  roster: RosterEntry[];
  status: SessionStatus;
  mode: SessionMode;
  /**
   * Display name (series title), trimmed, up to MAX_SESSION_NAME_LENGTH chars;
   * "" when unset. Change it any time with `POST /session/name`. Optional until every relay sends it.
   */
  name?: string;
  /** Layout id of the active track; switch it with `POST /session/track`. */
  trackId: string;
  createdAt: number;
  /** Endurance duration in ms while in endurance mode, else null. Optional until every relay sends it. */
  enduranceDurationMs?: number | null;
}

// ── Overlay panel visibility (server-driven) ────────────────────────────────

/**
 * Where the standings order comes from: "game" = standingsV2 positions
 * (the game's own reported positions), "inferred" = raceState.order.
 */
export type StandingsSource = "game" | "inferred";
export const DEFAULT_STANDINGS_SOURCE: StandingsSource = "game";

/**
 * What the leaderboard's right-hand box shows in race mode: gap to the leader,
 * fuel left, session top speed, best lap, or pit stop count.
 */
export type StandingsColumn = "gap" | "fuel" | "topSpeed" | "bestLap" | "pitStops";
export const DEFAULT_STANDINGS_COLUMN: StandingsColumn = "gap";

export interface OverlayState {
  /**
   * `source` and `column` are optional until every relay server sends them;
   * treat missing as DEFAULT_STANDINGS_SOURCE / DEFAULT_STANDINGS_COLUMN.
   */
  standings: { visible: boolean; source?: StandingsSource; column?: StandingsColumn };
  sector: { visible: boolean; driverIds: number[] }; // 0–2 IDs
  carTelemetry: { visible: boolean; driverIds: number[] }; // 0–2 IDs
  driverShowcase: { visible: boolean; driverId: number | null };
  driverTelemetry: { visible: boolean; driverId: number | null };
  trackMap: { visible: boolean };
  /** 0–3 IDs, repeats allowed. Optional until every relay server sends it; treat missing as hidden. */
  fuelCompare?: { visible: boolean; driverIds: number[] };
  /** Optional until every relay server sends it; treat missing as hidden. */
  inputTelemetry?: { visible: boolean; driverId: number | null };
  /**
   * 0–3 different IDs, and how many laps to show (1–MAX_LAST_LAPS).
   * Optional until every relay server sends it; treat missing as hidden.
   */
  lastLaps?: LastLapsPanel;
  /**
   * Driver the PS5 camera was last told to focus (set by the director page). Not a panel:
   * the Modern track map draws this car's arrow red. Optional until every relay server sends it;
   * missing or null → the leader.
   */
  focus?: { driverId: number | null };
}

/** Most cards the fuel comparison panel shows. */
export const FUEL_COMPARE_MAX_DRIVERS = 3;

export interface LastLapsPanel {
  visible: boolean;
  driverIds: number[];
  laps: number;
}

/** Most drivers the last laps panel compares. */
export const LAST_LAPS_MAX_DRIVERS = 3;
/** Most laps it shows: the relay keeps this many per driver. */
export const MAX_LAST_LAPS = 10;
export const DEFAULT_LAST_LAPS = 4;

export interface DriverTelemetry {
  lapCount: number;
  totalLaps: number;
  dayProgression: number;
  speed: number;
  EngineRPM: number;
  minAlertRPM: number;
  maxAlertRPM: number;
  gears: number;
  currentGear: number;
  suggestedGear: number;
  throttle: number;
  brake: number;
  fuelLevel: number;
  fuelCapacity: number;
  tyreTemp: [number, number, number, number];
  carCategory: string;
  carCode: number;
  bestLaptime: number;
  lastLaptime: number;
  currentLap: number;
  RaceStartPosition: number;
  position: [number, number, number];
  steeringAngle?: number;
  /** Steering wheel rotation in radians. Optional until every relay server sends it. */
  wheelRotation?: number;
  /**
   * Map heading in radians: atan2(z, x) of the car's facing direction, 0 = world +X
   * (screen right), positive towards +Z (screen down). The relay learns the car's
   * forward axis from its rotation (friz-telemetry's heading.ts). Optional for older relays.
   */
  heading?: number;
}

export interface DerivedData {
  rank: number;
  gapToLeader: number;
  gapToAhead: number;
  arcFraction: number;
  /** True from pit entry until the car is back above 80 km/h. */
  pitted: boolean;
  /** Pit entries this session (counted on entry). */
  pitStops: number;
  /** Fastest speed (m/s) seen this session, 0 until seen. Optional until every relay server sends it. */
  topSpeed?: number;
  /** While pitted: ms since pit entry (server-ticked). Otherwise: the last completed stop's duration, 0 if none. */
  pitTimeMs: number;
  /** 0-indexed sector the driver is currently in; resets to 0 at each new lap. */
  currentSector: number;
  /** Lap-relative ms when the current sector began (server-tracked). */
  sectorStartLapT: number;
  /** ms times from the last completed lap; 0 = not yet completed this lap. Length = sectorCount. */
  sectors: number[];
  sectorStatus: SectorStatus[];
  /** ms times from the driver's fastest lap in the current mode; [] until a lap completes. */
  bestLapSectors: number[];
  /**
   * The driver's last completed laps (up to MAX_LAST_LAPS), oldest first, in every mode.
   * Optional until every relay server sends it.
   */
  recentLaps?: CompletedLap[];
}

export interface CompletedLap {
  /** 1-based lap number. */
  lap: number;
  timeMs: number;
}

export interface DriverState {
  id: number;
  connected: boolean;
  lastSeen: number;
  telemetry: DriverTelemetry | null;
  derived: DerivedData;
}

/**
 * finished = chequered flag: the first driver has crossed the line. Always "racing" outside race/endurance.
 * In endurance: "racing" while time is left, "finalLap" once the timer hits 0 and nobody has finished,
 * "finished" once anyone has crossed the line after the timer ran out.
 */
export type RacePhase = "racing" | "finalLap" | "finished";

export interface RaceState {
  mode: SessionMode;
  trackId: string | null;
  sectorCount: number;
  lap: number; // clamped to totalLaps by the server
  totalLaps: number;
  phase: RacePhase;
  dayProgression: number;
  order: number[];
  /** Endurance timer; null (or missing, on older relays) outside endurance mode. */
  endurance?: EnduranceState | null;
}

export interface EnduranceState {
  durationMs: number;
  /** Time left, never below 0. Equals durationMs until the clock starts. */
  remainingMs: number;
  /** The clock starts when the first driver crosses the line for the first time (lap 0 → 1). */
  started: boolean;
}

// ── WebSocket message shapes ────────────────────────────────────────────────

export interface RosterBroadcast {
  type: "roster";
  session: Pick<Session, "id" | "status" | "mode" | "createdAt" | "name">;
  roster: RosterEntry[];
}

export interface StateBroadcast {
  type: "state";
  raceState: RaceState;
  drivers: Record<number, DriverState>;
  overlayState: OverlayState;
  standingsV2: StandingsRow[];
}

export interface StandingsRow {
  /** null for an unknown-driver row: a position the game counts but no connected driver reports. */
  driverId: string | null;
  position: number;
  gapText: string;
  gapSeconds: number | null;
  gapMetres: number | null;
  totalTime: number | null;
  finished: boolean;
  /** Whole laps behind the leader. Optional until every relay server sends it. */
  lapsDown?: number;
}

/**
 * Sent once to every overlay client when a director message goes out
 * (`POST /messages`), with its recipients. Not replayed on reconnect.
 */
export interface MessageBroadcast {
  type: "message";
  message: DriverMessage;
  to: MessageTarget;
}

export type WSMessage = RosterBroadcast | StateBroadcast | MessageBroadcast;

// ── Shared overlay prop types ───────────────────────────────────────────────

/** Aggregated live data passed to all overlay components. */
export interface OverlayData {
  session: Pick<Session, "id" | "status" | "mode" | "createdAt" | "name"> | null;
  roster: RosterEntry[];
  raceState: RaceState;
  drivers: Record<number, DriverState>;
  focusedId: number | null;
  overlayState: OverlayState;
  standingsV2: StandingsRow[];
  /** The latest director message seen on this connection (null until one arrives). */
  lastMessage: Omit<MessageBroadcast, "type"> | null;
}

// ── REST response shapes ────────────────────────────────────────────────────

export interface HealthResponse {
  ok: boolean;
  session: boolean;
  drivers: { total: number; connected: number };
  overlayClients: number;
}

export interface SessionResponse {
  session: Session;
}

export interface DriversListResponse {
  drivers: Array<{
    id: number;
    name: string;
    psnId: string;
    carCode: number;
    connected: boolean;
    lastSeen: number;
  }>;
}

/** One driveable layout of a venue — `id` is the trackId sent to the server. */
export interface TrackLayout {
  id: string;
  name: string;
  totalLength: number;
  totalSectors: number;
}

/** A venue as returned by GET /tracks, grouping its layouts. */
export interface TrackVenue {
  id: string;
  name: string;
  country: string;
  imagePath: string;
  layouts: TrackLayout[];
}

/** Top-down [x, z] geometry from GET /tracks/:id/map. */
export interface TrackMapData {
  id: string;
  centerline: [number, number][];
  leftEdge: [number, number][];
  rightEdge: [number, number][];
  sectorBoundaries: [number, number][];
  /** Each sector boundary as edge-to-edge endpoints across the road. */
  sectors: { left: [number, number]; right: [number, number] }[];
}

/** The selected layout, flattened with its venue's info. */
export interface Track {
  id: string;
  name: string;
  layoutName: string;
  country: string;
  totalLength: number;
  totalSectors: number;
  imagePath: string;
}

export interface ApiError {
  error: string;
}

// ── Driver messages (director → drivers' phone app, via the relay) ─────────

/** Severity of a director message; the phone app styles it by level. */
export type MessageLevel = "info" | "warning" | "penalty";

export interface DriverMessage {
  id: string;
  level: MessageLevel;
  body: string;
  /** Unix ms. */
  sentAt: number;
}

/** Recipients of `POST /messages`: every roster driver, or these driver IDs. */
export type MessageTarget = "all" | number[];

/** 200 from `POST /messages`. `offline` = targeted drivers not connected (not delivered). */
export interface SendMessageResponse {
  ok: true;
  message: DriverMessage;
  delivered: number[];
  offline: number[];
}

/** Longest message body the relay accepts (after trimming). */
export const MAX_MESSAGE_LENGTH = 200;

/** Longest session name the relay accepts (after trimming). */
export const MAX_SESSION_NAME_LENGTH = 60;
