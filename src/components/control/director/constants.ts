/**
 * Director key mapping — the single place that knows which relay key
 * (`POST /director-command`) drives which PS5 camera / focus action.
 */

export type CameraView = "replay" | "cockpit" | "hood" | "bumper" | "chase";

export const CAMERA_KEY: Record<CameraView, string> = {
  replay: "g",
  cockpit: "h",
  hood: "j",
  bumper: "k",
  chase: "l",
};

/** Camera bar order, left → right. */
export const CAMERA_ORDER: readonly CameraView[] = ["replay", "hood", "cockpit", "bumper", "chase"];

export const CAMERA_LABEL: Record<CameraView, string> = {
  replay: "Replay",
  cockpit: "Cockpit",
  hood: "Hood",
  bumper: "Bumper",
  chase: "Chase",
};

/** Cameras that put the driver telemetry panel on air for the focused driver. */
export const TELEMETRY_CAMERAS: ReadonlySet<CameraView> = new Set<CameraView>(["hood", "cockpit"]);

const POSITION_KEYS = "1234567890qwerty";

/**
 * Focus key for a 1-indexed leaderboard position as shown in the mirror:
 * P1–P9 → "1"–"9", P10 → "0", P11–P16 → "q","w","e","r","t","y".
 * No key for P17+ (or anything not a positive integer) → null.
 */
export function positionKey(position: number): string | null {
  if (!Number.isInteger(position) || position < 1 || position > POSITION_KEYS.length) return null;
  return POSITION_KEYS[position - 1];
}
