import type { OverlayState, RosterEntry, StandingsColumn, StandingsSource } from "../../types";
import { DEFAULT_LAST_LAPS, FUEL_COMPARE_MAX_DRIVERS, LAST_LAPS_MAX_DRIVERS, MAX_LAST_LAPS } from "../../types";
import { LapCountInput } from "./LapCountInput";
import type { PanelData, PanelKey } from "./PanelCard";
import { PanelCard } from "./PanelCard";
import { STANDINGS_COLUMNS } from "./standingsColumns";
import type { SlotData } from "./SlotCard";
import { Grid, Icon, PageContainer, PageTitle, SegmentedControl, StatusDot, Thumb, type SegmentOption } from "./ui";

export const PANEL_TITLES: Record<PanelKey, string> = {
  standings: "Standings",
  driverTelemetry: "Driver telemetry",
  sector: "Sector compare",
  carTelemetry: "Car telemetry",
  driverShowcase: "Driver showcase",
  trackMap: "Track map",
  fuelCompare: "Fuel compare",
  inputTelemetry: "Input telemetry",
  lastLaps: "Last laps",
};

/** Slot tags for the two-driver compare panels (sector, car telemetry). */
export const COMPARE_TAGS = ["A", "B"];

/** Slot tags for the fuel compare panel, one per card. */
export const FUEL_COMPARE_TAGS = ["A", "B", "C"].slice(0, FUEL_COMPARE_MAX_DRIVERS);

/** Slot tags for the last laps panel, one per driver. */
export const LAST_LAPS_TAGS = ["A", "B", "C"].slice(0, LAST_LAPS_MAX_DRIVERS);

/** Single-driver panels (DRV) sit in the narrow row, so they get the short copy. */
const EMPTY_SLOT = (tag: string): SlotData => ({
  tag,
  country: "",
  name: tag === "DRV" ? "No driver" : "No driver assigned",
  hasPhoto: false,
  filled: false,
  photo: null,
});

function slotFor(
  roster: RosterEntry[],
  photos: Record<number, string>,
  tag: string,
  driverId: number | null | undefined,
): SlotData {
  const driver = driverId == null ? undefined : roster.find((d) => d.id === driverId);
  return driver
    ? {
        tag,
        country: driver.country,
        name: driver.name,
        hasPhoto: Boolean(photos[driver.id]),
        filled: true,
        photo: photos[driver.id] ?? null,
      }
    : EMPTY_SLOT(tag);
}

function slotsFor(
  roster: RosterEntry[],
  photos: Record<number, string>,
  driverIds: number[],
  tags: string[] = COMPARE_TAGS,
): SlotData[] {
  // Slots map 1:1 to `driverIds` indexes (the relay has no holes), so a slot
  // past the next empty one can't be assigned yet: it waits for the slot before it.
  return tags.map((tag, i) =>
    i > driverIds.length
      ? { ...EMPTY_SLOT(tag), name: `Assign ${tags[i - 1]} first`, waitingFor: tags[i - 1] }
      : slotFor(roster, photos, tag, driverIds[i]),
  );
}

export function buildPanels(
  overlayState: OverlayState,
  roster: RosterEntry[],
  photos: Record<number, string>,
): PanelData[] {
  return [
    {
      key: "standings",
      title: PANEL_TITLES.standings,
      live: overlayState.standings.visible,
      slots: [],
    },
    {
      key: "driverTelemetry",
      title: PANEL_TITLES.driverTelemetry,
      live: overlayState.driverTelemetry.visible,
      slots: [slotFor(roster, photos, "DRV", overlayState.driverTelemetry.driverId)],
    },
    {
      key: "sector",
      title: PANEL_TITLES.sector,
      live: overlayState.sector.visible,
      slots: slotsFor(roster, photos, overlayState.sector.driverIds),
    },
    {
      key: "carTelemetry",
      title: PANEL_TITLES.carTelemetry,
      live: overlayState.carTelemetry.visible,
      slots: slotsFor(roster, photos, overlayState.carTelemetry.driverIds),
    },
    {
      key: "driverShowcase",
      title: PANEL_TITLES.driverShowcase,
      live: overlayState.driverShowcase.visible,
      slots: [slotFor(roster, photos, "DRV", overlayState.driverShowcase.driverId)],
    },
    {
      key: "trackMap",
      title: PANEL_TITLES.trackMap,
      live: overlayState.trackMap.visible,
      slots: [],
    },
    {
      key: "fuelCompare",
      title: PANEL_TITLES.fuelCompare,
      live: overlayState.fuelCompare?.visible ?? false,
      slots: slotsFor(roster, photos, overlayState.fuelCompare?.driverIds ?? [], FUEL_COMPARE_TAGS),
    },
    {
      key: "inputTelemetry",
      title: PANEL_TITLES.inputTelemetry,
      live: overlayState.inputTelemetry?.visible ?? false,
      slots: [slotFor(roster, photos, "DRV", overlayState.inputTelemetry?.driverId)],
    },
    {
      key: "lastLaps",
      title: PANEL_TITLES.lastLaps,
      live: overlayState.lastLaps?.visible ?? false,
      slots: slotsFor(roster, photos, overlayState.lastLaps?.driverIds ?? [], LAST_LAPS_TAGS),
    },
  ];
}

const STANDINGS_SOURCES: SegmentOption<StandingsSource>[] = [
  { value: "game", label: "Game reported" },
  { value: "inferred", label: "Inferred" },
];

/**
 * Five options don't fit one row of the narrow (col-span-3) Standings card,
 * so the column control is a 6-track grid: Gap · Fuel · Pits (a third each),
 * then Top speed · Best lap (a half each). Overrides SegmentedControl's
 * `grid-cols-5`.
 */
const STANDINGS_COLUMN_GRID =
  "grid-cols-6! [&>button]:col-span-2 [&>button:nth-child(n+4)]:col-span-3";

/**
 * Grid placement, grouped by content size: row 1 holds the four compact
 * (settings or single-slot) cards, row 2 the three multi-slot cards.
 */
const LAYOUT: { keys: PanelKey[]; span: string; grid: string }[] = [
  {
    keys: ["standings", "driverTelemetry", "driverShowcase", "trackMap"],
    span: "lg:col-span-3",
    grid: "sm:grid-cols-2",
  },
  {
    keys: ["sector", "carTelemetry", "fuelCompare"],
    span: "lg:col-span-4",
    grid: "md:grid-cols-2",
  },
];

function OnAirSummary({ titles }: { titles: string[] }) {
  const live = titles.length > 0;
  return (
    <div className="inline-flex items-center gap-2.5" aria-label="Currently on air">
      <StatusDot status={live ? "active" : "offline"} />
      <span className="font-body text-label-md text-on-surface">On air:</span>
      <span className="font-body text-body-sm text-on-surface-muted">
        {live ? titles.join(" · ") : "None"}
      </span>
    </div>
  );
}

function TrackMapBody() {
  return (
    <div className="flex items-center gap-3">
      <Thumb>
        <Icon name="route" />
      </Thumb>
      <div className="min-w-0">
        <span className="block font-body text-title-md text-on-surface">Full circuit</span>
        <span className="font-body text-body-sm text-on-surface-muted">All driver positions</span>
      </div>
    </div>
  );
}

export function OverlaysPage({
  panels,
  busy,
  error,
  standingsSource,
  standingsColumn,
  lastLapsCount = DEFAULT_LAST_LAPS,
  isRace,
  onSlotClick,
  onToggle,
  onStandingsSourceChange,
  onStandingsColumnChange,
  onLastLapsCountChange,
}: {
  panels: PanelData[];
  busy: PanelKey | null;
  error: string | null;
  standingsSource: StandingsSource;
  /** Leaderboard right-hand column; only switchable in race/endurance. */
  standingsColumn: StandingsColumn;
  /** How many laps the last laps panel shows; missing on older relays. */
  lastLapsCount?: number;
  /** Race or endurance (`isRaceLike`). */
  isRace: boolean;
  onSlotClick: (panelKey: PanelKey, tag: string) => void;
  onToggle: (panelKey: PanelKey) => void;
  onStandingsSourceChange: (source: StandingsSource) => void;
  onStandingsColumnChange: (column: StandingsColumn) => void;
  /** Resolves to an error message, or null on success. */
  onLastLapsCountChange: (laps: number) => Promise<string | null>;
}) {
  const byKey = new Map(panels.map((p) => [p.key, p] as const));
  const rows = LAYOUT.map((row) => ({
    ...row,
    panels: row.keys.flatMap((k) => byKey.get(k) ?? []),
  }));
  // Panels not in the layout still render (row 2 sizing) so nothing disappears.
  const placed = new Set(LAYOUT.flatMap((r) => r.keys));
  const extra = panels.filter((p) => !placed.has(p.key));
  if (extra.length) rows[1].panels.push(...extra);

  const onAir = rows.flatMap((r) => r.panels).filter((p) => p.live).map((p) => p.title);

  return (
    <PageContainer>
      <PageTitle right={<OnAirSummary titles={onAir} />}>Overlay controls</PageTitle>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-ui border border-destructive/40 bg-destructive/[0.08] px-4 py-3"
        >
          <Icon name="block" className="text-destructive" />
          <span className="font-body text-body-sm text-destructive">Couldn’t update overlay: {error}</span>
        </div>
      )}

      {rows.map(
        (row) =>
          row.panels.length > 0 && (
            <Grid key={row.span} className={row.grid}>
              {row.panels.map((panel) => (
                <PanelCard
                  key={panel.key}
                  panel={panel}
                  busy={busy === panel.key}
                  onSlotClick={onSlotClick}
                  onToggle={onToggle}
                  className={row.span}
                >
                  {panel.key === "standings" && (
                    <>
                      <span className="font-body text-label-sm text-on-surface-muted">Data source</span>
                      <SegmentedControl
                        options={STANDINGS_SOURCES}
                        value={standingsSource}
                        onChange={onStandingsSourceChange}
                        label="Standings data source"
                        tone="neutral"
                        size="sm"
                        disabled={busy === "standings"}
                      />
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span className="font-body text-label-sm text-on-surface-muted">Column</span>
                        {!isRace && (
                          <span
                            className="font-body text-label-sm text-on-surface-dim"
                            title="The column can only be switched in race or endurance mode"
                          >
                            Race/endurance only
                          </span>
                        )}
                      </div>
                      <div title={isRace ? undefined : "Race/endurance only"}>
                        <SegmentedControl
                          options={STANDINGS_COLUMNS}
                          value={standingsColumn}
                          onChange={onStandingsColumnChange}
                          label="Standings column"
                          tone="neutral"
                          size="sm"
                          disabled={!isRace || busy === "standings"}
                          className={STANDINGS_COLUMN_GRID}
                        />
                      </div>
                    </>
                  )}
                  {panel.key === "trackMap" && <TrackMapBody />}
                  {panel.key === "lastLaps" && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-body text-label-sm text-on-surface-muted">Laps to show (1–{MAX_LAST_LAPS})</span>
                      <LapCountInput value={lastLapsCount} onCommit={onLastLapsCountChange} />
                    </div>
                  )}
                </PanelCard>
              ))}
            </Grid>
          ),
      )}
    </PageContainer>
  );
}
