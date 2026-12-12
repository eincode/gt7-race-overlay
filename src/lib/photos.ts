import type { RosterEntry } from "../types";
import { api, baseUrl } from "./api";

/**
 * Driver photos live on the relay server, so every browser that renders the
 * overlay (OBS included) sees the ones uploaded in the control panel.
 */

/** Longest side of an uploaded photo, in px. Overlays show it at under 300px. */
const MAX_PHOTO_SIDE = 600;

/** URL of the driver's photo on the relay, or null when they have none. */
export function driverPhotoUrl(entry: RosterEntry | undefined): string | null {
  if (!entry || entry.photoVersion == null) return null;
  return `${baseUrl()}/driver/${entry.id}/photo?v=${entry.photoVersion}`;
}

/** `{ [driverId]: photoUrl }` for every roster driver that has a photo. */
export function rosterPhotos(roster: readonly RosterEntry[]): Record<number, string> {
  const photos: Record<number, string> = {};
  for (const entry of roster) {
    const url = driverPhotoUrl(entry);
    if (url) photos[entry.id] = url;
  }
  return photos;
}

/** Shrink a picked image to MAX_PHOTO_SIDE and upload it for a roster driver. */
export async function uploadDriverPhoto(driverId: number, dataUrl: string): Promise<void> {
  await api.setDriverPhoto(driverId, await shrinkPhoto(dataUrl));
}

/**
 * Upload photos for a just-created session, keyed by driver ID. A failed upload
 * is logged rather than thrown: the session already exists by then.
 */
export async function uploadSessionPhotos(photos: Record<number, string>): Promise<void> {
  const results = await Promise.allSettled(
    Object.entries(photos).map(([id, dataUrl]) => uploadDriverPhoto(Number(id), dataUrl)),
  );
  for (const r of results) {
    if (r.status === "rejected") console.error("[photos] upload failed:", r.reason);
  }
}

/**
 * Re-encode a data URL so its longest side is at most MAX_PHOTO_SIDE.
 * WebP keeps transparency for cut-out portraits; browsers that cannot encode
 * WebP fall back to PNG. Returns the input unchanged if it cannot be decoded.
 */
async function shrinkPhoto(dataUrl: string): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  try {
    await img.decode();
  } catch {
    return dataUrl;
  }

  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.9);
}
