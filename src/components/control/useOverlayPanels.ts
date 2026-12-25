import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import {
  DEFAULT_LAST_LAPS,
  FUEL_COMPARE_MAX_DRIVERS,
  LAST_LAPS_MAX_DRIVERS,
  type LastLapsPanel,
  type OverlayState,
  type StandingsColumn,
  type StandingsSource,
} from "../../types";
import type { PanelKey } from "./PanelCard";

/**
 * Local overlay-panel state for the control page.
 * Optimistic updates are applied only after the REST call succeeds;
 * server WS state (60Hz) syncs back via the equality-checked effect.
 */
const NO_FUEL_COMPARE = { visible: false, driverIds: [] as number[] };

function sameFuelCompare(a: OverlayState["fuelCompare"], b: OverlayState["fuelCompare"]) {
  const x = a ?? NO_FUEL_COMPARE;
  const y = b ?? NO_FUEL_COMPARE;
  return (
    x.visible === y.visible &&
    x.driverIds.length === y.driverIds.length &&
    x.driverIds.every((id, i) => id === y.driverIds[i])
  );
}

const NO_INPUT_TELEMETRY = { visible: false, driverId: null as number | null };

function sameInputTelemetry(a: OverlayState["inputTelemetry"], b: OverlayState["inputTelemetry"]) {
  const x = a ?? NO_INPUT_TELEMETRY;
  const y = b ?? NO_INPUT_TELEMETRY;
  return x.visible === y.visible && x.driverId === y.driverId;
}

const NO_LAST_LAPS: LastLapsPanel = { visible: false, driverIds: [], laps: DEFAULT_LAST_LAPS };

function sameLastLaps(a: OverlayState["lastLaps"], b: OverlayState["lastLaps"]) {
  const x = a ?? NO_LAST_LAPS;
  const y = b ?? NO_LAST_LAPS;
  return sameFuelCompare(x, y) && x.laps === y.laps;
}

const slotTag = (i: number) => String.fromCharCode(65 + i); // 0 → "A"

/**
 * Next `driverIds` after assigning/clearing one slot, or an error message.
 * The relay only accepts dense number arrays (no null holes), so slot `i`
 * is always `driverIds[i]`. To keep every driver in the slot it was assigned
 * to, only the next empty slot may be assigned and only the last filled slot
 * may be cleared; anything else is refused rather than shifting drivers.
 */
function nextSlotIds(current: number[], slot: number, id: number | null): number[] | string {
  if (id === null) {
    if (slot >= current.length) return current; // already empty
    if (slot < current.length - 1) {
      return `Clear slot ${slotTag(current.length - 1)} before slot ${slotTag(slot)}`;
    }
    return current.slice(0, slot);
  }
  if (slot > current.length) return `Assign slot ${slotTag(current.length)} first`;
  const ids = [...current];
  ids[slot] = id;
  return ids;
}

export function useOverlayPanels(serverOverlayState: OverlayState) {
  const [panels, setPanels] = useState<OverlayState>(serverOverlayState);
  const [busy, setBusy] = useState<PanelKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync from server when state changes. Functional updater returns `prev`
  // unchanged when values are identical, so React skips re-renders on the
  // 60Hz WS ticks where nothing changed.
  useEffect(() => {
    setPanels((prev) => {
      const next = serverOverlayState;
      const equal =
        prev.standings.visible === next.standings.visible &&
        prev.standings.source === next.standings.source &&
        prev.standings.column === next.standings.column &&
        prev.sector.visible === next.sector.visible &&
        prev.sector.driverIds.length === next.sector.driverIds.length &&
        prev.sector.driverIds.every((id, i) => id === next.sector.driverIds[i]) &&
        prev.carTelemetry.visible === next.carTelemetry.visible &&
        prev.carTelemetry.driverIds.length === next.carTelemetry.driverIds.length &&
        prev.carTelemetry.driverIds.every(
          (id, i) => id === next.carTelemetry.driverIds[i],
        ) &&
        prev.driverShowcase.visible === next.driverShowcase.visible &&
        prev.driverShowcase.driverId === next.driverShowcase.driverId &&
        prev.driverTelemetry.visible === next.driverTelemetry.visible &&
        prev.driverTelemetry.driverId === next.driverTelemetry.driverId &&
        prev.trackMap.visible === next.trackMap.visible &&
        sameFuelCompare(prev.fuelCompare, next.fuelCompare) &&
        sameInputTelemetry(prev.inputTelemetry, next.inputTelemetry) &&
        sameLastLaps(prev.lastLaps, next.lastLaps);
      return equal ? prev : next;
    });
  }, [serverOverlayState]);

  /**
   * Resolves to the error message on failure (also stored in `error`), or null on success.
   * `key` marks that panel's card busy meanwhile; null leaves every card usable.
   */
  async function post(
    key: PanelKey | null,
    fn: () => Promise<unknown>,
    apply: (prev: OverlayState) => OverlayState,
  ): Promise<string | null> {
    if (key) setBusy(key);
    setError(null);
    try {
      await fn();
      setPanels(apply);
      return null;
    } catch (e) {
      const message = (e as Error).message;
      setError(message);
      return message;
    } finally {
      if (key) setBusy(null);
    }
  }

  // ── Standings ────────────────────────────────────────────────────────────

  function toggleStandings() {
    const next = !panels.standings.visible;
    void post(
      "standings",
      () => api.setStandings({ visible: next }),
      (p) => ({ ...p, standings: { ...p.standings, visible: next } }),
    );
  }

  function setStandingsSource(source: StandingsSource) {
    void post(
      "standings",
      () => api.setStandings({ source }),
      (p) => ({ ...p, standings: { ...p.standings, source } }),
    );
  }

  /** Leaderboard right-hand column (race mode). Resolves to the error message, or null on success. */
  function setStandingsColumn(column: StandingsColumn) {
    return post(
      "standings",
      () => api.setStandings({ column }),
      (p) => ({ ...p, standings: { ...p.standings, column } }),
    );
  }

  // ── Sector Compare ───────────────────────────────────────────────────────

  function toggleSector() {
    const next = !panels.sector.visible;
    void post(
      "sector",
      () => api.setSector({ visible: next, driverIds: panels.sector.driverIds }),
      (p) => ({ ...p, sector: { ...p.sector, visible: next } }),
    );
  }

  function setSectorDriver(slot: 0 | 1, id: number | null) {
    const driverIds = nextSlotIds(panels.sector.driverIds, slot, id);
    if (typeof driverIds === "string") return setError(driverIds);
    void post(
      "sector",
      () => api.setSector({ driverIds }),
      (p) => ({ ...p, sector: { ...p.sector, driverIds } }),
    );
  }

  // ── Car Telemetry ────────────────────────────────────────────────────────

  function toggleCarTelemetry() {
    const next = !panels.carTelemetry.visible;
    void post(
      "carTelemetry",
      () =>
        api.setCarTelemetry({
          visible: next,
          driverIds: panels.carTelemetry.driverIds,
        }),
      (p) => ({ ...p, carTelemetry: { ...p.carTelemetry, visible: next } }),
    );
  }

  function setCarTelDriver(slot: 0 | 1, id: number | null) {
    const driverIds = nextSlotIds(panels.carTelemetry.driverIds, slot, id);
    if (typeof driverIds === "string") return setError(driverIds);
    void post(
      "carTelemetry",
      () => api.setCarTelemetry({ driverIds }),
      (p) => ({ ...p, carTelemetry: { ...p.carTelemetry, driverIds } }),
    );
  }

  // ── Driver Showcase ──────────────────────────────────────────────────────

  function toggleShowcase() {
    const next = !panels.driverShowcase.visible;
    void post(
      "driverShowcase",
      () =>
        api.setDriverShowcase({
          visible: next,
          driverId: panels.driverShowcase.driverId,
        }),
      (p) => ({ ...p, driverShowcase: { ...p.driverShowcase, visible: next } }),
    );
  }

  function setShowcaseDriver(id: number | null) {
    void post(
      "driverShowcase",
      () => api.setDriverShowcase({ driverId: id }),
      (p) => ({ ...p, driverShowcase: { ...p.driverShowcase, driverId: id } }),
    );
  }

  // ── Driver Telemetry ─────────────────────────────────────────────────────

  function toggleDriverTelemetry() {
    const next = !panels.driverTelemetry.visible;
    void post(
      "driverTelemetry",
      () =>
        api.setDriverTelemetry({
          visible: next,
          driverId: panels.driverTelemetry.driverId,
        }),
      (p) => ({ ...p, driverTelemetry: { ...p.driverTelemetry, visible: next } }),
    );
  }

  function setDriverTelemetryDriver(id: number | null) {
    void post(
      "driverTelemetry",
      () => api.setDriverTelemetry({ driverId: id }),
      (p) => ({ ...p, driverTelemetry: { ...p.driverTelemetry, driverId: id } }),
    );
  }

  /** One call: put driver telemetry on air for `driverId`. Resolves to an error message or null. */
  function showDriverTelemetry(driverId: number | null) {
    return post(
      "driverTelemetry",
      () => api.setDriverTelemetry({ visible: true, driverId }),
      (p) => ({ ...p, driverTelemetry: { visible: true, driverId } }),
    );
  }

  /** Take driver telemetry off air (keeps its driver). Resolves to an error message or null. */
  function hideDriverTelemetry() {
    return post(
      "driverTelemetry",
      () => api.setDriverTelemetry({ visible: false }),
      (p) => ({ ...p, driverTelemetry: { ...p.driverTelemetry, visible: false } }),
    );
  }

  // ── Track Map ────────────────────────────────────────────────────────────

  function toggleTrackMap() {
    const next = !panels.trackMap.visible;
    void post(
      "trackMap",
      () => api.setTrackMap({ visible: next }),
      (p) => ({ ...p, trackMap: { visible: next } }),
    );
  }

  // ── Fuel Compare ─────────────────────────────────────────────────────────

  function toggleFuelCompare() {
    const current = panels.fuelCompare ?? NO_FUEL_COMPARE;
    const next = !current.visible;
    void post(
      "fuelCompare",
      () => api.setFuelCompare({ visible: next, driverIds: current.driverIds }),
      (p) => ({ ...p, fuelCompare: { ...(p.fuelCompare ?? NO_FUEL_COMPARE), visible: next } }),
    );
  }

  /** Unlike the other compare panels, the same driver may fill more than one slot. */
  function setFuelCompareDriver(slot: number, id: number | null) {
    if (slot >= FUEL_COMPARE_MAX_DRIVERS) return;
    const driverIds = nextSlotIds(panels.fuelCompare?.driverIds ?? [], slot, id);
    if (typeof driverIds === "string") return setError(driverIds);
    void post(
      "fuelCompare",
      () => api.setFuelCompare({ driverIds }),
      (p) => ({ ...p, fuelCompare: { ...(p.fuelCompare ?? NO_FUEL_COMPARE), driverIds } }),
    );
  }

  // ── Input Telemetry ──────────────────────────────────────────────────────

  function toggleInputTelemetry() {
    const current = panels.inputTelemetry ?? NO_INPUT_TELEMETRY;
    const next = !current.visible;
    void post(
      "inputTelemetry",
      () => api.setInputTelemetry({ visible: next, driverId: current.driverId }),
      (p) => ({ ...p, inputTelemetry: { ...(p.inputTelemetry ?? NO_INPUT_TELEMETRY), visible: next } }),
    );
  }

  function setInputTelemetryDriver(id: number | null) {
    void post(
      "inputTelemetry",
      () => api.setInputTelemetry({ driverId: id }),
      (p) => ({ ...p, inputTelemetry: { ...(p.inputTelemetry ?? NO_INPUT_TELEMETRY), driverId: id } }),
    );
  }

  // ── Last Laps ────────────────────────────────────────────────────────────

  function toggleLastLaps() {
    const current = panels.lastLaps ?? NO_LAST_LAPS;
    const next = !current.visible;
    void post(
      "lastLaps",
      () => api.setLastLaps({ visible: next, driverIds: current.driverIds }),
      (p) => ({ ...p, lastLaps: { ...(p.lastLaps ?? NO_LAST_LAPS), visible: next } }),
    );
  }

  function setLastLapsDriver(slot: number, id: number | null) {
    if (slot >= LAST_LAPS_MAX_DRIVERS) return;
    const current = panels.lastLaps?.driverIds ?? [];
    const taken = id === null ? -1 : current.indexOf(id);
    if (taken === slot) return;
    if (taken !== -1) return setError(`Driver is already in slot ${slotTag(taken)}`);
    const driverIds = nextSlotIds(current, slot, id);
    if (typeof driverIds === "string") return setError(driverIds);
    void post(
      "lastLaps",
      () => api.setLastLaps({ driverIds }),
      (p) => ({ ...p, lastLaps: { ...(p.lastLaps ?? NO_LAST_LAPS), driverIds } }),
    );
  }

  /**
   * How many laps the last laps panel shows. Resolves to the error message, or null on success.
   * Never marks the card busy: leaving the input by clicking the panel's switch saves the value,
   * and a switch disabled mid-click would swallow that click.
   */
  function setLastLapsCount(laps: number) {
    return post(
      null,
      () => api.setLastLaps({ laps }),
      (p) => ({ ...p, lastLaps: { ...(p.lastLaps ?? NO_LAST_LAPS), laps } }),
    );
  }

  // ── One-call show/hide (director page) ───────────────────────────────────
  // Each resolves to the error message, or null on success.

  function setStandingsVisible(visible: boolean) {
    return post(
      "standings",
      () => api.setStandings({ visible }),
      (p) => ({ ...p, standings: { ...p.standings, visible } }),
    );
  }

  function setTrackMapVisible(visible: boolean) {
    return post(
      "trackMap",
      () => api.setTrackMap({ visible }),
      (p) => ({ ...p, trackMap: { visible } }),
    );
  }

  /** Put the driver showcase on air for `driverId` (also retargets it while on air). */
  function showShowcase(driverId: number) {
    return post(
      "driverShowcase",
      () => api.setDriverShowcase({ visible: true, driverId }),
      (p) => ({ ...p, driverShowcase: { visible: true, driverId } }),
    );
  }

  /** Take the driver showcase off air (keeps its driver). */
  function hideShowcase() {
    return post(
      "driverShowcase",
      () => api.setDriverShowcase({ visible: false }),
      (p) => ({ ...p, driverShowcase: { ...p.driverShowcase, visible: false } }),
    );
  }

  function showSector(driverIds: number[]) {
    return post(
      "sector",
      () => api.setSector({ visible: true, driverIds }),
      (p) => ({ ...p, sector: { visible: true, driverIds } }),
    );
  }

  /** Off air and clears its drivers. */
  function hideSector() {
    return post(
      "sector",
      () => api.setSector({ visible: false, driverIds: [] }),
      (p) => ({ ...p, sector: { visible: false, driverIds: [] } }),
    );
  }

  function showCarTelemetry(driverIds: number[]) {
    return post(
      "carTelemetry",
      () => api.setCarTelemetry({ visible: true, driverIds }),
      (p) => ({ ...p, carTelemetry: { visible: true, driverIds } }),
    );
  }

  /** Off air and clears its drivers. */
  function hideCarTelemetry() {
    return post(
      "carTelemetry",
      () => api.setCarTelemetry({ visible: false, driverIds: [] }),
      (p) => ({ ...p, carTelemetry: { visible: false, driverIds: [] } }),
    );
  }

  /** On air with exactly these drivers (0–3). */
  function showFuelCompare(driverIds: number[]) {
    return post(
      "fuelCompare",
      () => api.setFuelCompare({ visible: true, driverIds }),
      (p) => ({ ...p, fuelCompare: { visible: true, driverIds } }),
    );
  }

  /** Off air and clears its drivers. */
  function hideFuelCompare() {
    return post(
      "fuelCompare",
      () => api.setFuelCompare({ visible: false, driverIds: [] }),
      (p) => ({ ...p, fuelCompare: { visible: false, driverIds: [] } }),
    );
  }

  /** On air with exactly these drivers (0–3, no repeats); the lap count stays as set. */
  function showLastLaps(driverIds: number[]) {
    return post(
      "lastLaps",
      () => api.setLastLaps({ visible: true, driverIds }),
      (p) => ({ ...p, lastLaps: { ...(p.lastLaps ?? NO_LAST_LAPS), visible: true, driverIds } }),
    );
  }

  /** Off air and clears its drivers (keeps the lap count). */
  function hideLastLaps() {
    return post(
      "lastLaps",
      () => api.setLastLaps({ visible: false, driverIds: [] }),
      (p) => ({ ...p, lastLaps: { ...(p.lastLaps ?? NO_LAST_LAPS), visible: false, driverIds: [] } }),
    );
  }

  return {
    panels,
    busy,
    error,
    setStandingsVisible,
    setTrackMapVisible,
    showShowcase,
    hideShowcase,
    showSector,
    hideSector,
    showCarTelemetry,
    hideCarTelemetry,
    showFuelCompare,
    hideFuelCompare,
    showLastLaps,
    hideLastLaps,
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
    showDriverTelemetry,
    hideDriverTelemetry,
    setFuelCompareDriver,
    setInputTelemetryDriver,
    setLastLapsDriver,
    setLastLapsCount,
  };
}
