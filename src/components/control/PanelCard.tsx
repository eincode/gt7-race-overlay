import { Children, type ReactNode } from "react";
import type { SlotData } from "./SlotCard";
import { SlotCard } from "./SlotCard";
import { CardHeader, GlassCard, RowList, ToggleSwitch } from "./ui";

export type PanelKey =
  | "standings"
  | "sector"
  | "carTelemetry"
  | "driverShowcase"
  | "driverTelemetry"
  | "trackMap"
  | "fuelCompare"
  | "inputTelemetry"
  | "lastLaps";

export type PanelData = {
  key: PanelKey;
  title: string;
  live: boolean;
  slots: SlotData[];
};

/**
 * Identical card for every overlay panel: glass card (indigo tint when on
 * air), title + switch header, then a hairline and the body (settings passed
 * as `children`, then driver slot rows). Toggling only changes colours.
 */
export function PanelCard({
  panel,
  busy,
  onSlotClick,
  onToggle,
  className,
  children,
}: {
  panel: PanelData;
  busy?: boolean;
  onSlotClick: (panelKey: PanelKey, tag: string) => void;
  onToggle: (panelKey: PanelKey) => void;
  /** Grid span classes, e.g. `lg:col-span-3`. */
  className?: string;
  /** Extra panel settings / body content, shown under the header. */
  children?: ReactNode;
}) {
  // `Children.toArray` drops `false`/`null`/`undefined`, so conditional
  // children that all evaluate falsy don't render an empty bordered body.
  const hasBody = Children.toArray(children).length > 0;
  return (
    <GlassCard as="article" active={panel.live} aria-busy={busy || undefined} className={className}>
      <CardHeader
        title={panel.title}
        muted={!panel.live}
        divider={false}
        right={
          <ToggleSwitch
            checked={panel.live}
            onChange={() => onToggle(panel.key)}
            label={`Toggle ${panel.title}`}
            showStateLabel={false}
            disabled={busy}
          />
        }
      />
      {hasBody && <div className="flex flex-col gap-2 border-t border-hairline pt-3">{children}</div>}
      {panel.slots.length > 0 && (
        <RowList className={hasBody ? undefined : "border-t border-hairline"}>
          {panel.slots.map((slot) => (
            <SlotCard
              key={`${panel.key}-${slot.tag}`}
              slot={slot}
              onClick={() => onSlotClick(panel.key, slot.tag)}
            />
          ))}
        </RowList>
      )}
    </GlassCard>
  );
}
