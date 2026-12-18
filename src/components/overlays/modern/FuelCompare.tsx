import { AnimatePresence, motion } from "motion/react";
import { createContext, memo, useContext, useRef } from "react";
import type { StandingRow } from "../../../hooks/useStandings";
import { FUEL_COMPARE_MAX_DRIVERS, type OverlayData } from "../../../types";
import { CARD_RECENTER_DURATION, cardRecenter } from "./animations";
import { FuelCard, type FuelCardData } from "./fuel-compare/FuelCard";
import { useCardSlots, type CardSlot } from "./fuel-compare/useCardSlots";
import { fuelStyles as F } from "./styles";

interface Props {
  state: OverlayData;
  /** The leaderboard's 1 Hz snapshot, so positions match it. */
  standings: StandingRow[];
  /** Average litres per lap per driver, from useFuelPerLap. */
  fuelPerLap: Map<number, number>;
}

/**
 * Live card data, keyed by driver. Passed by context rather than props so the
 * 60 Hz state frames re-render the cards' contents but not the slot row, whose
 * layout animation would otherwise re-measure every frame.
 */
const CardDataContext = createContext<Map<number, FuelCardData>>(new Map());

/**
 * Side-by-side fuel cards, lower centre, for the drivers picked in the
 * control panel (overlayState.fuelCompare: up to three, repeats allowed).
 * Cards glide to stay centred as ones are added or removed: a removed card
 * plays out before the rest close up, and an added one waits for the others
 * to make room before it comes in.
 */
export function FuelCompare({ state, standings, fuelPerLap }: Props) {
  const { roster, drivers, raceState, overlayState } = state;
  const { visible = false, driverIds = [] } = overlayState.fuelCompare ?? {};
  const shownIds = visible ? driverIds.slice(0, FUEL_COMPARE_MAX_DRIVERS) : [];
  const slots = useCardSlots(shownIds, CARD_RECENTER_DURATION);
  // Needs a lap count, so race only: endurance (totalLaps 0, timed) leaves the row out.
  const showAtFinish = raceState.mode === "race" && raceState.totalLaps > 0;

  const cards = new Map<number, FuelCardData>();
  for (const id of new Set(shownIds)) {
    const entry = roster.find((r) => r.id === id);
    const driver = drivers[id];
    const tel = driver?.telemetry;
    const perLap = fuelPerLap.get(id) ?? null;
    let atFinish: number | null | undefined;
    if (showAtFinish) {
      const lapsToGo = tel
        ? Math.max(0, raceState.totalLaps + 1 - tel.lapCount - (driver.derived.arcFraction ?? 0))
        : null;
      atFinish = tel && perLap != null && lapsToGo != null ? tel.fuelLevel - perLap * lapsToGo : null;
    }
    cards.set(id, {
      position: standings.find((s) => s.id === id)?.rank ?? 0,
      name: entry?.name ?? `#${id}`,
      country: entry?.country ?? "",
      litres: tel ? tel.fuelLevel : null,
      capacity: tel?.fuelCapacity ?? 0,
      perLap,
      atFinish,
    });
  }

  return (
    <CardDataContext.Provider value={cards}>
      <SlotRow slots={slots} />
    </CardDataContext.Provider>
  );
}

/** Re-renders only when the slots change, or when a leaving card finishes and the rest close up. */
const SlotRow = memo(function SlotRow({ slots }: { slots: CardSlot[] }) {
  return (
    <div style={F.row}>
      <AnimatePresence>
        {slots.map((slot) => (
          <Slot key={slot.key} slot={slot} />
        ))}
      </AnimatePresence>
    </div>
  );
});

/** A place in the row: glides when the row recentres; swapping its driver plays the old card out first. */
function Slot({ slot }: { slot: CardSlot }) {
  // Count swaps so each card in this slot gets its own key, even when swapping back to an earlier driver.
  const swaps = useRef({ driverId: slot.driverId, count: 0 });
  if (swaps.current.driverId !== slot.driverId) {
    swaps.current = { driverId: slot.driverId, count: swaps.current.count + 1 };
  }
  const { count } = swaps.current;

  return (
    <motion.div layout="position" transition={cardRecenter} style={F.slot}>
      {/* propagate: when the slot itself leaves, the card inside still plays its exit. */}
      <AnimatePresence mode="wait" propagate>
        <SlotCard key={`${slot.driverId}:${count}`} driverId={slot.driverId} enterDelay={count === 0 ? slot.enterDelay : 0} />
      </AnimatePresence>
    </motion.div>
  );
}

function SlotCard({ driverId, enterDelay }: { driverId: number; enterDelay: number }) {
  const data = useContext(CardDataContext).get(driverId);
  // The card stays mounted through its exit, after the driver has left the row's data: show what it last had.
  const last = useRef(data);
  if (data) last.current = data;
  if (!last.current) return null;
  return <FuelCard data={last.current} enterDelay={enterDelay} />;
}
