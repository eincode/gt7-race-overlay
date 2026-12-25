import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { rosterPhotos, uploadDriverPhoto } from "../lib/photos";
import { useOverlayWS } from "../hooks/useOverlayWS";
import {
  DEFAULT_STANDINGS_COLUMN,
  DEFAULT_STANDINGS_SOURCE,
  isRaceLike,
  type RosterEntry,
  type Session,
} from "../types";
import { SessionTopBar, SetupTopBar, type NavKey } from "../components/control/AppTopBar";
import { DriverPicker } from "../components/control/DriverPicker";
import { DriversPage } from "../components/control/DriversPage";
import { buildPanels, COMPARE_TAGS, FUEL_COMPARE_TAGS, LAST_LAPS_TAGS, OverlaysPage, PANEL_TITLES } from "../components/control/OverlaysPage";
import type { PanelKey } from "../components/control/PanelCard";
import { SessionPage } from "../components/control/SessionPage";
import { SetupPage } from "../components/control/SetupPage";
import { AppBackground, BrandMark, TopBar } from "../components/control/ui";
import { useKeyboardShortcuts } from "../components/control/useKeyboardShortcuts";
import { useOverlayPanels } from "../components/control/useOverlayPanels";

const PANEL_KEYS = Object.keys(PANEL_TITLES) as PanelKey[];

type RosterDriver = RosterEntry & { photoBase64: string | null };

type PickerState = { panelKey: PanelKey; tag: string };

export function ControlPage() {
  const [activeNav, setActiveNav] = useState<NavKey>("overlays");
  const [session, setSession] = useState<Session | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [draftRoster, setDraftRoster] = useState<RosterDriver[]>([]);
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const { state: wsState, connected, hasState } = useOverlayWS();
  // Live from the relay's state frames: drivers whose client is connected right now.
  const connectedIds = useMemo(
    () =>
      new Set(
        Object.values(wsState.drivers)
          .filter((d) => d.connected)
          .map((d) => d.id),
      ),
    [wsState.drivers],
  );
  const {
    panels,
    busy,
    error,
    toggleStandings,
    setStandingsSource,
    setStandingsColumn,
    toggleSector,
    toggleCarTelemetry,
    toggleShowcase,
    toggleDriverTelemetry,
    toggleTrackMap,
    toggleFuelCompare,
    toggleInputTelemetry,
    toggleLastLaps,
    setSectorDriver,
    setCarTelDriver,
    setShowcaseDriver,
    setDriverTelemetryDriver,
    setFuelCompareDriver,
    setInputTelemetryDriver,
    setLastLapsDriver,
    setLastLapsCount,
  } = useOverlayPanels(wsState.overlayState);

  // Load session on mount
  useEffect(() => {
    api
      .getSession()
      .then((r) => setSession(r.session))
      .catch(() => setSession(null))
      .finally(() => setSessionChecked(true));
  }, []);

  const overlayCount = useMemo(
    () => ({
      live: PANEL_KEYS.filter((k) => panels[k]?.visible).length,
      total: PANEL_KEYS.length,
    }),
    [panels],
  );

  const handleModeChanged = useCallback(
    (mode: Session["mode"], enduranceDurationMs: number | null) =>
      setSession((prev) => (prev ? { ...prev, mode, enduranceDurationMs } : null)),
    [],
  );

  // The REST session is fetched once on mount; the relay's live mode comes from
  // the WS state frames (it can change from another client or a relay restart),
  // so once one has arrived its mode wins — same source as the Column control.
  // Likewise the endurance duration from `raceState.endurance` (when sent).
  const liveMode = hasState ? wsState.raceState.mode : null;
  const liveEndurance = hasState ? (wsState.raceState.endurance ?? null) : null;
  const liveDurationMs = liveEndurance?.durationMs ?? null;
  // The name arrives in the WS roster message (sent on connect and on every
  // rename), so a rename from another client shows up here too.
  const liveName = wsState.session?.id === session?.id ? wsState.session?.name : undefined;
  const liveSession = useMemo(() => {
    if (!session) return session;
    const named = liveName !== undefined && liveName !== session.name ? { ...session, name: liveName } : session;
    if (!liveMode) return named;
    const enduranceDurationMs =
      liveMode !== "endurance" ? null : (liveDurationMs ?? named.enduranceDurationMs ?? null);
    return named.mode !== liveMode || named.enduranceDurationMs !== enduranceDurationMs
      ? { ...named, mode: liveMode, enduranceDurationMs }
      : named;
  }, [session, liveMode, liveDurationMs, liveName]);

  const photos = useMemo(() => rosterPhotos(session?.roster ?? []), [session]);

  const handleSessionCreated = useCallback((s: Session) => setSession(s), []);

  const handleSessionDeleted = useCallback(() => {
    setSession(null);
  }, []);

  const handleAddDriver = useCallback(
    async (
      name: string,
      country: string,
      photoBase64: string | null,
      psnId: string,
    ) => {
      if (!session) return;
      setAddError(null);
      try {
        const nextId =
          session.roster.reduce((max, r) => Math.max(max, r.id), 0) + 1;
        await api.addDriver({ id: nextId, name, country, psnId });
        if (photoBase64) await uploadDriverPhoto(nextId, photoBase64);
        const r = await api.getSession();
        setSession(r.session);
      } catch (e) {
        setAddError((e as Error).message);
      }
    },
    [session],
  );

  const handleRemoveDriver = useCallback(
    async (id: number) => {
      if (!session) return;
      setAddError(null);
      try {
        await api.deleteDriver(id);
        const r = await api.getSession();
        setSession(r.session);
      } catch (e) {
        setAddError((e as Error).message);
      }
    },
    [session],
  );

  /** Multi-slot panels: the panel's `driverIds`, its slot tags, and the picked slot's index. */
  const slotsOf = (panelKey: PanelKey, tag: string) => {
    switch (panelKey) {
      case "sector":
        return { ids: panels.sector.driverIds, tags: COMPARE_TAGS, index: COMPARE_TAGS.indexOf(tag) };
      case "carTelemetry":
        return { ids: panels.carTelemetry.driverIds, tags: COMPARE_TAGS, index: COMPARE_TAGS.indexOf(tag) };
      case "fuelCompare":
        return {
          ids: panels.fuelCompare?.driverIds ?? [],
          tags: FUEL_COMPARE_TAGS,
          index: FUEL_COMPARE_TAGS.indexOf(tag),
        };
      case "lastLaps":
        return {
          ids: panels.lastLaps?.driverIds ?? [],
          tags: LAST_LAPS_TAGS,
          index: LAST_LAPS_TAGS.indexOf(tag),
        };
      default:
        return null;
    }
  };

  const setDriver = (panelKey: PanelKey, tag: string, id: number | null) => {
    const slot = Math.max(0, slotsOf(panelKey, tag)?.index ?? 0);
    switch (panelKey) {
      case "sector":
        setSectorDriver(slot === 0 ? 0 : 1, id);
        break;
      case "carTelemetry":
        setCarTelDriver(slot === 0 ? 0 : 1, id);
        break;
      case "driverShowcase":
        setShowcaseDriver(id);
        break;
      case "driverTelemetry":
        setDriverTelemetryDriver(id);
        break;
      case "inputTelemetry":
        setInputTelemetryDriver(id);
        break;
      case "fuelCompare":
        setFuelCompareDriver(slot, id);
        break;
      case "lastLaps":
        setLastLapsDriver(slot, id);
        break;
      case "standings":
      case "trackMap":
        break;
    }
  };

  const togglePanel = (panelKey: PanelKey) => {
    switch (panelKey) {
      case "standings":
        toggleStandings();
        break;
      case "sector":
        toggleSector();
        break;
      case "carTelemetry":
        toggleCarTelemetry();
        break;
      case "driverShowcase":
        toggleShowcase();
        break;
      case "driverTelemetry":
        toggleDriverTelemetry();
        break;
      case "trackMap":
        toggleTrackMap();
        break;
      case "fuelCompare":
        toggleFuelCompare();
        break;
      case "inputTelemetry":
        toggleInputTelemetry();
        break;
      case "lastLaps":
        toggleLastLaps();
        break;
    }
  };

  useKeyboardShortcuts(session !== null, togglePanel);

  /** Driver currently assigned to the picker's slot, read from the same panel state as the cards. */
  const assignedDriverId = (panelKey: PanelKey, tag: string): number | null => {
    const slots = slotsOf(panelKey, tag);
    if (slots) return slots.index < 0 ? null : (slots.ids[slots.index] ?? null);
    if (panelKey === "driverShowcase") return panels.driverShowcase.driverId ?? null;
    if (panelKey === "driverTelemetry") return panels.driverTelemetry.driverId ?? null;
    if (panelKey === "inputTelemetry") return panels.inputTelemetry?.driverId ?? null;
    return null;
  };

  /**
   * Slots clear from the last filled one back (the relay takes no holes), so
   * a filled slot with a later filled slot can't be cleared yet.
   */
  const clearDisabledReason = (panelKey: PanelKey, tag: string): string | undefined => {
    const slots = slotsOf(panelKey, tag);
    if (!slots || slots.index < 0) return undefined;
    const last = slots.ids.length - 1;
    return slots.index < last ? `Clear slot ${slots.tags[last]} first` : undefined;
  };

  const handleSelect = (driverId: number | null) => {
    if (!picker) return;
    setDriver(picker.panelKey, picker.tag, driverId);
    setPicker(null);
  };

  return (
    <AppBackground>
      {!sessionChecked ? (
        <TopBar left={<BrandMark />} />
      ) : session && liveSession ? (
        <>
          <SessionTopBar
            session={liveSession}
            connected={connected}
            activeNav={activeNav}
            onNavChange={setActiveNav}
            overlayCount={overlayCount}
            onModeChanged={handleModeChanged}
          />

          {activeNav === "overlays" && (
            <OverlaysPage
              panels={buildPanels(panels, session.roster, photos)}
              busy={busy}
              error={error}
              standingsSource={panels.standings.source ?? DEFAULT_STANDINGS_SOURCE}
              standingsColumn={panels.standings.column ?? DEFAULT_STANDINGS_COLUMN}
              lastLapsCount={panels.lastLaps?.laps}
              isRace={isRaceLike(wsState.raceState.mode)}
              onSlotClick={(panelKey, tag) => setPicker({ panelKey, tag })}
              onToggle={togglePanel}
              onStandingsSourceChange={setStandingsSource}
              onStandingsColumnChange={(column) => void setStandingsColumn(column)}
              onLastLapsCountChange={setLastLapsCount}
            />
          )}

          {activeNav === "drivers" && (
            <DriversPage
              roster={session.roster}
              connectedIds={connectedIds}
              onRemove={(id) => void handleRemoveDriver(id)}
              onAddDriver={(name, country, photo, psnId) =>
                void handleAddDriver(name, country, photo, psnId)
              }
              error={addError}
            />
          )}

          {activeNav === "session" && (
            <SessionPage
              session={liveSession}
              endurance={liveEndurance}
              onModeChanged={handleModeChanged}
              onTrackChanged={(trackId) =>
                setSession((prev) => (prev ? { ...prev, trackId } : null))
              }
              onNameChanged={(name) => setSession((prev) => (prev ? { ...prev, name } : null))}
              onDelete={handleSessionDeleted}
            />
          )}
        </>
      ) : (
        <>
          <SetupTopBar connected={connected} />
          <SetupPage
            driverCount={draftRoster.length}
            roster={draftRoster}
            onRemove={(id) =>
              setDraftRoster((prev) => prev.filter((d) => d.id !== id))
            }
            onAddDriver={(name, country, photoBase64, psnId) =>
              setDraftRoster((prev) => [
                ...prev,
                {
                  id: prev.reduce((max, d) => Math.max(max, d.id), 0) + 1,
                  name,
                  country,
                  psnId,
                  photoBase64,
                },
              ])
            }
            onCreated={handleSessionCreated}
          />
        </>
      )}

      {picker && (
        <DriverPicker
          key={`${picker.panelKey}-${picker.tag}`}
          title={`${PANEL_TITLES[picker.panelKey]} · ${picker.tag === "DRV" ? "Driver" : `Slot ${picker.tag}`}`}
          roster={session?.roster ?? []}
          connectedIds={connectedIds}
          selectedId={assignedDriverId(picker.panelKey, picker.tag)}
          clearDisabledReason={clearDisabledReason(picker.panelKey, picker.tag)}
          onClose={() => setPicker(null)}
          onSelect={handleSelect}
        />
      )}
    </AppBackground>
  );
}
