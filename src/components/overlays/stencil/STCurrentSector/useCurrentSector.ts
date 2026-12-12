import { useEffect, useRef, useState } from 'react';
import type { DriverState, OverlayData, RosterEntry, SessionMode } from '../../../../types';
import { createRosterLookup, getDriverPosition } from '../../../../lib/utils';

/**
 * Per-driver sector timing measured here, from each sector-line crossing.
 *
 * The server's `derived.sectors` only holds the last *full* lap and swaps all
 * at once at the finish line, so mid-lap it can't tell us the sector a driver
 * just completed. We time each sector ourselves from `sectorStartLapT`.
 */
interface DriverTracking {
  sector: number;
  /** Lap-relative ms when `sector` began. */
  sectorStartMs: number;
  lap: number;
  /** Most recent completed time per sector (ms); 0 = not seen yet. */
  last: number[];
}

interface Completion {
  sectorIdx: number;
  timeMs: number;
}

/**
 * A's reference time for the sector B is running, fixed while B is in it so A
 * finishing a lap (or A === B setting a new best) can't move it mid-comparison.
 * `aTimeMs` null = waiting for A, who is still in this sector just ahead of B.
 */
interface RefLock {
  aId: number;
  bId: number;
  sectorIdx: number;
  aTimeMs: number | null;
}

export type Phase =
  | { kind: 'live' }
  | { kind: 'frozen'; bTimeMs: number; aTimeMs: number; deltaMs: number; sectorIdx: number };

const HOLD_MS = 5_000;
const MAX_SECTOR_MS = 600_000;

const validTime = (ms: number) => ms > 0 && ms < MAX_SECTOR_MS;

/** Advance one driver's tracking; returns the sector they completed this tick, if any. */
function track(map: Map<number, DriverTracking>, d: DriverState, sectorCount: number): Completion | null {
  const sector = d.derived.currentSector;
  const lap = d.telemetry?.lapCount ?? 0;
  const start = d.derived.sectorStartLapT ?? d.telemetry?.currentLap ?? 0;

  const t = map.get(d.id);
  if (!t) {
    map.set(d.id, { sector, sectorStartMs: start, lap, last: Array(sectorCount).fill(0) });
    return null;
  }

  const lapDone = lap > t.lap;
  if (sector === t.sector && !lapDone) return null;

  const completedIdx = t.sector;
  // Finish line: the game's lap time closes the last sector; mid-lap: the new sector's start does.
  let timeMs = lapDone
    ? (d.telemetry?.lastLaptime ?? 0) - t.sectorStartMs
    : start - t.sectorStartMs;
  if (!validTime(timeMs) && lapDone) timeMs = d.derived.sectors[completedIdx] ?? 0;

  t.sector = sector;
  t.sectorStartMs = start;
  t.lap = lap;
  if (t.last.length !== sectorCount) t.last = Array(sectorCount).fill(0);

  // Lap restarts / resets jump the sector back without a valid time — not a completion.
  if (!validTime(timeMs)) return null;
  t.last[completedIdx] = timeMs;
  return { sectorIdx: completedIdx, timeMs };
}

/** A's reference for `sectorIdx`, taken as B enters that sector. */
function lockReference(
  aId: number, bId: number, sectorIdx: number,
  drvA: DriverState, trackA: DriverTracking | undefined, mode: SessionMode,
): RefLock {
  const lock = (aTimeMs: number | null): RefLock => ({ aId, bId, sectorIdx, aTimeMs });

  if (mode === 'qualifying') {
    const best = drvA.derived.bestLapSectors[sectorIdx] ?? 0;
    return lock(best > 0 ? best : null);
  }

  // A is still in this sector just ahead of B: wait for A's own crossing.
  // (Not when comparing a driver with themself — then it's their previous pass.)
  if (aId !== bId && drvA.derived.currentSector === sectorIdx) return lock(null);

  const prev = trackA?.last[sectorIdx] || drvA.derived.sectors[sectorIdx] || 0;
  return lock(prev > 0 ? prev : null);
}

export interface CurrentSectorData {
  aId: number;
  bId: number;
  dA: RosterEntry;
  dB: RosterEntry;
  posA: number;
  posB: number;
  displaySectorIdx: number;
  aDisplayMs: number | null;
  bDisplayMs: number | null;
  aColor: string;
  bColor: string;
  deltaMs: number | null;
  isBFaster: boolean;
  sectorCount: number;
}

export function useCurrentSector(state: OverlayData): CurrentSectorData | null {
  const { roster, raceState, drivers } = state;
  const { mode, sectorCount, order } = raceState;
  const { driverIds } = state.overlayState.sector;

  const rawId0 = driverIds[0];
  const rawId1 = driverIds[1];

  const pos0 = rawId0 !== undefined ? order.indexOf(rawId0) : Infinity;
  const pos1 = rawId1 !== undefined ? order.indexOf(rawId1) : Infinity;
  const aIsId0 = pos0 <= pos1;
  const pairAId = aIsId0 ? rawId0 : rawId1;
  const pairBId = aIsId0 ? rawId1 : rawId0;

  // Every driver is tracked, so a newly picked pair already has sector history.
  const trackingRef = useRef(new Map<number, DriverTracking>());
  const lockRef = useRef<RefLock | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef<Phase>({ kind: 'live' });

  const [phase, setPhase] = useState<Phase>({ kind: 'live' });
  phaseRef.current = phase;

  // Reset on driver pair change
  useEffect(() => {
    lockRef.current = null;
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setPhase({ kind: 'live' });
  }, [rawId0, rawId1]);

  useEffect(() => () => {
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
  }, []);

  // A new track can change the sector count — old history no longer lines up.
  useEffect(() => {
    trackingRef.current.clear();
    lockRef.current = null;
  }, [sectorCount]);

  // Sector crossing detection
  useEffect(() => {
    if (sectorCount === 0) return;

    const tracking = trackingRef.current;
    const completions = new Map<number, Completion>();
    for (const d of Object.values(drivers)) {
      if (!d.connected || !d.telemetry) continue;
      const c = track(tracking, d, sectorCount);
      if (c) completions.set(d.id, c);
    }

    if (pairAId === undefined || pairBId === undefined) return;
    const drvA = drivers[pairAId];
    const drvB = drivers[pairBId];
    if (!drvA || !drvB) return;

    const aDone = completions.get(pairAId);
    const bDone = completions.get(pairBId);
    const bSector = drvB.derived.currentSector;

    let lock = lockRef.current;
    const lockStale = !lock || lock.aId !== pairAId || lock.bId !== pairBId;

    if (!bDone && lockStale) {
      // First sight of this pair, or an overtake swapped who's A.
      lock = lockReference(pairAId, pairBId, bSector, drvA, tracking.get(pairAId), mode);
    }

    // A was in this sector just ahead of B and has now crossed: that's the reference.
    if (lock && !lockStale && lock.aTimeMs === null && pairAId !== pairBId) {
      if (aDone && aDone.sectorIdx === lock.sectorIdx) lock.aTimeMs = aDone.timeMs;
      else if (mode === 'qualifying') {
        const best = drvA.derived.bestLapSectors[lock.sectorIdx] ?? 0;
        if (best > 0) lock.aTimeMs = best;
      }
    }

    if (bDone) {
      const usable = lock && !lockStale && lock.sectorIdx === bDone.sectorIdx;
      let aTimeMs = usable ? lock!.aTimeMs : null;
      // A never crossed (e.g. B passed A inside the sector before the order caught up): A's elapsed so far.
      if (aTimeMs === null && drvA.derived.currentSector === bDone.sectorIdx) {
        const tA = tracking.get(pairAId);
        const elapsed = tA ? (drvA.telemetry?.currentLap ?? 0) - tA.sectorStartMs : 0;
        if (elapsed > 0) aTimeMs = elapsed;
      }

      if (phaseRef.current.kind === 'live' && aTimeMs !== null && aTimeMs > 0) {
        if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
        setPhase({
          kind: 'frozen',
          bTimeMs: bDone.timeMs,
          aTimeMs,
          deltaMs: bDone.timeMs - aTimeMs,
          sectorIdx: bDone.sectorIdx,
        });
        clearTimerRef.current = setTimeout(() => setPhase({ kind: 'live' }), HOLD_MS);
      }

      // B is into the next sector: lock A's reference for it now.
      lock = lockReference(pairAId, pairBId, bSector, drvA, tracking.get(pairAId), mode);
    }

    lockRef.current = lock;
  }, [drivers, sectorCount, mode, pairAId, pairBId]);

  // Early returns
  if (driverIds.length < 2 || sectorCount === 0) return null;
  if (pairAId === undefined || pairBId === undefined) return null;

  const aId = pairAId;
  const bId = pairBId;
  const drvA = drivers[aId];
  const drvB = drivers[bId];
  if (!drvA || !drvB) return null;

  const rosterById = createRosterLookup(roster);
  const dA = rosterById[aId];
  const dB = rosterById[bId];
  if (!dA || !dB) return null;

  const posA = getDriverPosition(order, aId);
  const posB = getDriverPosition(order, bId);

  const trackACur = trackingRef.current.get(aId);
  const trackBCur = trackingRef.current.get(bId);

  const displaySectorIdx =
    phase.kind === 'live' ? drvB.derived.currentSector : phase.sectorIdx;

  const lock = lockRef.current;
  const lockedMs =
    lock && lock.aId === aId && lock.bId === bId && lock.sectorIdx === displaySectorIdx
      ? lock.aTimeMs
      : null;

  // No reference yet: A is still in this sector, so show their running time.
  const aShowLive = lockedMs === null;
  const aLiveMs = aShowLive && trackACur && drvA.derived.currentSector === displaySectorIdx
    ? Math.max(0, (drvA.telemetry?.currentLap ?? 0) - trackACur.sectorStartMs)
    : null;

  const bLiveMs = phase.kind === 'live' && trackBCur
    ? Math.max(0, (drvB.telemetry?.currentLap ?? 0) - trackBCur.sectorStartMs)
    : null;

  const aDisplayMs: number | null =
    phase.kind === 'frozen' ? phase.aTimeMs :
    lockedMs !== null ? lockedMs : aLiveMs;

  const bDisplayMs: number | null =
    phase.kind === 'live' ? bLiveMs : phase.bTimeMs;

  const deltaMs = phase.kind === 'frozen' ? phase.deltaMs : null;
  const isBFaster = deltaMs !== null && deltaMs < 0;
  const aColor = aShowLive && phase.kind !== 'frozen' ? 'dim' : 'ink';
  const bColor = phase.kind === 'frozen' ? (isBFaster ? 'gain' : 'loss') : 'dim';

  return {
    aId, bId, dA, dB, posA, posB,
    displaySectorIdx,
    aDisplayMs, bDisplayMs,
    aColor, bColor,
    deltaMs, isBFaster,
    sectorCount,
  };
}
