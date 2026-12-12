import { useState } from "react";
import { driverPhotoUrl } from "../../lib/photos";
import type { RosterEntry } from "../../types";
import { ClickableRow, Drawer, Icon, RowList, RowText, SlotTag, StatusIndicator, Tag, Thumb } from "./ui";

type DriverPickerProps = {
  title: string;
  roster: RosterEntry[];
  /** IDs of drivers whose client is connected to the relay. */
  connectedIds: ReadonlySet<number>;
  /** Driver currently assigned to the slot (null/undefined = none). */
  selectedId?: number | null;
  /** When set, the "None" row is disabled and shows this instead of "Clear slot" (e.g. "Clear slot B first"). */
  clearDisabledReason?: string;
  onClose: () => void;
  onSelect?: (driverId: number | null) => void;
};

function DriverRow({
  driver,
  selected,
  connected,
  onPick,
}: {
  driver: RosterEntry;
  selected: boolean;
  connected: boolean;
  onPick: () => void;
}) {
  const photo = driverPhotoUrl(driver);
  return (
    <ClickableRow
      bleed={false}
      padding="lg"
      selected={selected}
      onClick={onPick}
      trailing={
        <span className="flex shrink-0 items-center gap-3">
          <StatusIndicator status={connected ? "online" : "offline"} />
          {selected && <Tag tone="primary">SELECTED</Tag>}
        </span>
      }
    >
      <SlotTag className="w-4 text-center">{driver.id}</SlotTag>
      <Thumb size="md" tone={connected ? "default" : "empty"}>
        {photo ? (
          <img src={photo} alt={`${driver.name} portrait`} className="h-full w-full object-cover object-top" />
        ) : (
          <Icon name="person" size={18} />
        )}
      </Thumb>
      <RowText title={driver.name} subtitle={driver.country.toUpperCase()} muted={!connected} />
    </ClickableRow>
  );
}

export function DriverPicker({
  title,
  roster,
  connectedIds,
  selectedId: initialSelectedId = null,
  clearDisabledReason,
  onClose,
  onSelect,
}: DriverPickerProps) {
  const [selectedId, setSelectedId] = useState<number | null>(initialSelectedId);

  const pick = (id: number | null) => {
    setSelectedId(id);
    onSelect?.(id);
  };

  return (
    <Drawer open onClose={onClose} title={title} subtitle="Select a driver">
      <RowList>
        <ClickableRow
          bleed={false}
          padding="lg"
          selected={selectedId === null}
          disabled={clearDisabledReason != null}
          onClick={() => pick(null)}
          trailing={selectedId === null ? <Tag tone="primary">SELECTED</Tag> : undefined}
        >
          <Thumb size="md">
            <Icon name="block" size={18} className="text-primary-text" />
          </Thumb>
          <RowText title="None" description={clearDisabledReason ?? "Clear slot"} />
        </ClickableRow>
        {roster.map((driver) => (
          <DriverRow
            key={driver.id}
            driver={driver}
            selected={selectedId === driver.id}
            connected={connectedIds.has(driver.id)}
            onPick={() => pick(driver.id)}
          />
        ))}
      </RowList>
    </Drawer>
  );
}
