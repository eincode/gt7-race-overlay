import { motion } from "motion/react";
import type { CSSProperties } from "react";
import {
  enteringAfter,
  lapBoxWipe,
  lapCounterSlideFromBehindLapBox,
  leaderboardDuration,
  leaderboardRowWipe,
  shortHeaderExitDelay,
  type DelayedCustom,
  type RowPosition,
} from "../animations";
import { Flag } from "../Flag";
import { FuelIcon } from "./FuelIcon";
import {
  FUEL_CRITICAL_FRACTION,
  FUEL_GAUGE_SEGMENTS,
  fuelAtFinishStyle,
  fuelGaugeSegmentStyle,
  fuelStyles as F,
  telemetryStyles as T,
  type FuelLevel,
} from "../styles";

/** Everything one card shows, worked out per frame by FuelCompare. */
export interface FuelCardData {
  position: number;
  name: string;
  country: string;
  /** null until the driver's telemetry arrives. */
  litres: number | null;
  capacity: number;
  /** Average litres per lap; null until a clean lap has been seen. */
  perLap: number | null;
  /** Fuel left at the flag on current usage: absent outside a race with a lap count, null until per-lap use is known. */
  atFinish?: number | null;
}

const ROW_COUNT = 2;
const BODY_POSITION: RowPosition = { fromTop: 0, fromBottom: 1 };
const STATS_POSITION: RowPosition = { fromTop: 1, fromBottom: 0 };
/** The two rows wipe back in first, then the header leaves like the telemetry panel's. */
const HEADER_EXIT_DELAY = shortHeaderExitDelay(leaderboardDuration(ROW_COUNT));
/** Below this per-lap figure, fuel use is treated as off (laps left can't be estimated). */
const MIN_PER_LAP_L = 0.01;

const positionBoxWipe = enteringAfter(lapBoxWipe);
const nameSlide = enteringAfter(lapCounterSlideFromBehindLapBox);
const rowWipe = enteringAfter(leaderboardRowWipe);

function lapsLeft({ litres, perLap }: FuelCardData) {
  if (litres == null || perLap == null || perLap < MIN_PER_LAP_L) return null;
  return litres / perLap;
}


function signedLitres(litres: number) {
  return `${litres >= 0 ? "+" : "−"}${Math.abs(litres).toFixed(1)} L`;
}

/** One driver's fuel: position and name, level and gauge, then per-lap use, laps left and (in a race) fuel at the flag. */
export function FuelCard({ data, enterDelay }: { data: FuelCardData; enterDelay: number }) {
  const delayed = <C,>(custom: C): DelayedCustom<C> => ({ enterDelay, custom });
  const fraction = data.litres != null && data.capacity > 0 ? Math.min(1, data.litres / data.capacity) : 0;
  const laps = lapsLeft(data);
  const level: FuelLevel = fraction < FUEL_CRITICAL_FRACTION ? "critical" : "ok";
  const litSegments = Math.round(fraction * FUEL_GAUGE_SEGMENTS);

  return (
    <motion.div initial="hidden" animate="visible" exit="exit" style={F.card}>
      <div style={F.header}>
        <motion.div custom={delayed(HEADER_EXIT_DELAY)} variants={positionBoxWipe} style={T.position}>
          {data.position > 0 ? data.position : "–"}
        </motion.div>
        <div style={T.nameSlot}>
          <motion.div custom={delayed(HEADER_EXIT_DELAY)} variants={nameSlide} style={T.nameBox}>
            <Flag country={data.country} style={T.flag} />
            <span style={T.name}>{data.name}</span>
          </motion.div>
        </div>
      </div>

      <motion.div custom={delayed(BODY_POSITION)} variants={rowWipe} style={F.body}>
        <div style={F.readout}>
          <span style={F.pctGroup}>
            <FuelIcon style={F.fuelIcon} />
            <span>
              <span style={F.pct}>{data.litres != null ? Math.round(fraction * 100) : "—"}</span>
              <span style={F.pctUnit}>%</span>
            </span>
          </span>
          <span>
            <span style={F.litres}>{data.litres != null ? data.litres.toFixed(1) : "—"}</span>
            <span style={F.capacity}>/ {data.capacity > 0 ? Math.round(data.capacity) : "—"} L</span>
          </span>
        </div>
        <div style={F.gauge}>
          {Array.from({ length: FUEL_GAUGE_SEGMENTS }, (_, i) => (
            <div key={i} style={fuelGaugeSegmentStyle(i < litSegments, level)} />
          ))}
        </div>
      </motion.div>

      <motion.div custom={delayed(STATS_POSITION)} variants={rowWipe} style={F.stats}>
        <Stat label="PER LAP" value={data.perLap != null ? `${data.perLap.toFixed(2)} L` : "—"} />
        <Stat label="LAPS LEFT" value={laps != null ? laps.toFixed(1) : "—"} />
        {data.atFinish !== undefined && (
          <Stat
            label="AT FINISH"
            value={data.atFinish != null ? signedLitres(data.atFinish) : "—"}
            valueStyle={fuelAtFinishStyle(data.atFinish)}
          />
        )}
      </motion.div>
    </motion.div>
  );
}

function Stat({ label, value, valueStyle = F.statValue }: { label: string; value: string; valueStyle?: CSSProperties }) {
  return (
    <div style={F.stat}>
      <span style={F.statLabel}>{label}</span>
      <span style={valueStyle}>{value}</span>
    </div>
  );
}
