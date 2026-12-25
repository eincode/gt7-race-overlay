import type {
  DriversListResponse,
  HealthResponse,
  MessageLevel,
  MessageTarget,
  RosterEntry,
  SessionMode,
  SessionResponse,
  SendMessageResponse,
  StandingsColumn,
  StandingsSource,
  TrackMapData,
  TrackVenue,
} from "../types";

type OkResponse = { ok: boolean };

export function baseUrl(): string {
  const configured = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (configured) return configured;
  // HTTPS (e.g. behind Cloudflare): go through the same-origin Vite proxy so
  // the WebSocket upgrades to wss. Plain HTTP (localhost/LAN): hit the relay
  // directly on port 3000.
  return window.location.protocol === "https:"
    ? `${window.location.origin}/relay`
    : `http://${window.location.hostname}:3000`;
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw Object.assign(
      new Error((data as { error?: string }).error ?? "Request failed"),
      {
        status: res.status,
      },
    );
  }
  return data;
}

export const api = {
  health(): Promise<HealthResponse> {
    return fetchJSON<HealthResponse>(`${baseUrl()}/health`);
  },

  getSession(): Promise<SessionResponse> {
    return fetchJSON<SessionResponse>(`${baseUrl()}/session`);
  },

  createSession(
    roster: RosterEntry[],
    mode: SessionMode,
    trackId: string,
    name = "",
  ): Promise<SessionResponse> {
    return fetchJSON<SessionResponse>(`${baseUrl()}/session`, {
      method: "POST",
      body: JSON.stringify({ roster, mode, trackId, name: name.trim() }),
    });
  },

  deleteSession(): Promise<{ ok: boolean }> {
    return fetchJSON<{ ok: boolean }>(`${baseUrl()}/session`, {
      method: "DELETE",
    });
  },

  getDrivers(): Promise<DriversListResponse> {
    return fetchJSON<DriversListResponse>(`${baseUrl()}/drivers`);
  },

  getTracks(): Promise<TrackVenue[]> {
    return fetchJSON<TrackVenue[]>(`${baseUrl()}/tracks`);
  },

  getTrackMap(trackId: string): Promise<TrackMapData> {
    return fetchJSON<TrackMapData>(
      `${baseUrl()}/tracks/${encodeURIComponent(trackId)}/map`,
    );
  },

  joinDriver(
    driverId: number,
  ): Promise<{ token: string; driverId: number; name: string; psnId: string }> {
    return fetchJSON(`${baseUrl()}/driver/join`, {
      method: "POST",
      body: JSON.stringify({ driverId }),
    });
  },

  addDriver(driver: RosterEntry): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/driver`, {
      method: "POST",
      body: JSON.stringify(driver),
    });
  },

  /** Set a driver's photo (base64 data URL), or clear it with null. */
  setDriverPhoto(driverId: number, photo: string | null): Promise<OkResponse & SessionResponse> {
    return fetchJSON(`${baseUrl()}/driver/photo`, {
      method: "POST",
      body: JSON.stringify({ driverId, photo }),
    });
  },

  deleteDriver(driverId: number): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/driver`, {
      method: "DELETE",
      body: JSON.stringify({ driverId }),
    });
  },

  // ── Session mode ─────────────────────────────────────────────────────────

  /**
   * `durationMinutes` (whole number, 1–MAX_ENDURANCE_MINUTES) is required for endurance.
   * Sending endurance again while already in endurance only changes the duration (no reset).
   */
  setMode(
    mode: SessionMode,
    durationMinutes?: number,
  ): Promise<{ ok: boolean; mode: SessionMode; enduranceDurationMs?: number | null }> {
    return fetchJSON(`${baseUrl()}/session/mode`, {
      method: "POST",
      body: JSON.stringify(mode === "endurance" ? { mode, durationMinutes } : { mode }),
    });
  },

  // ── Session name ─────────────────────────────────────────────────────────

  /** Rename the active session (trimmed; "" clears it). The relay broadcasts a `roster` message. */
  setSessionName(name: string): Promise<{ ok: boolean; name: string }> {
    return fetchJSON(`${baseUrl()}/session/name`, {
      method: "POST",
      body: JSON.stringify({ name: name.trim() }),
    });
  },

  // ── Session track ────────────────────────────────────────────────────────

  /** Switch the active track mid-session; the server resets sector/pit state. */
  setTrack(trackId: string): Promise<{ ok: boolean; trackId: string }> {
    return fetchJSON(`${baseUrl()}/session/track`, {
      method: "POST",
      body: JSON.stringify({ trackId }),
    });
  },

  // ── Overlay panel controls ────────────────────────────────────────────────

  setStandings(body: {
    visible?: boolean;
    source?: StandingsSource;
    column?: StandingsColumn;
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/standings`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  setSector(body: {
    visible?: boolean;
    driverIds?: number[];
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/sector`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  setCarTelemetry(body: {
    visible?: boolean;
    driverIds?: number[];
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/car-telemetry`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  setDriverShowcase(body: {
    visible?: boolean;
    driverId?: number | null;
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/driver-showcase`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  setDriverTelemetry(body: {
    visible?: boolean;
    driverId?: number | null;
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/driver-telemetry`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  setTrackMap(body: { visible?: boolean }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/track-map`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  /** 0–3 driver IDs; the same ID may repeat. */
  setFuelCompare(body: {
    visible?: boolean;
    driverIds?: number[];
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/fuel-compare`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  setInputTelemetry(body: {
    visible?: boolean;
    driverId?: number | null;
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/input-telemetry`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  /** 0–3 different driver IDs; `laps` is a whole number, 1–MAX_LAST_LAPS. */
  setLastLaps(body: {
    visible?: boolean;
    driverIds?: number[];
    laps?: number;
  }): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/last-laps`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  // ── Director (PS5 remote via relay serial) ───────────────────────────────

  /** Record the driver the camera now focuses (`null` clears it); the track map highlights it. */
  setFocus(driverId: number | null): Promise<OkResponse> {
    return fetchJSON<OkResponse>(`${baseUrl()}/overlay/focus`, {
      method: "POST",
      body: JSON.stringify({ driverId }),
    });
  },

  /** Send one director key (focus position or camera view) to the PS5 bridge. */
  directorCommand(key: string): Promise<{ ok: boolean; key?: string }> {
    return fetchJSON<{ ok: boolean; key?: string }>(`${baseUrl()}/director-command`, {
      method: "POST",
      body: JSON.stringify({ key }),
    });
  },

  // ── Driver messages ──────────────────────────────────────────────────────

  /**
   * Send a director message to drivers' phone apps. `body` is trimmed here
   * (relay accepts 1–MAX_MESSAGE_LENGTH chars); `to` is "all" or driver IDs.
   * 400 rejects with the relay's `error`.
   */
  sendMessage(level: MessageLevel, body: string, to: MessageTarget): Promise<SendMessageResponse> {
    return fetchJSON<SendMessageResponse>(`${baseUrl()}/messages`, {
      method: "POST",
      body: JSON.stringify({ level, body: body.trim(), to }),
    });
  },

  wsUrl(): string {
    return baseUrl().replace(/^http/, "ws") + "/overlay";
  },
};
