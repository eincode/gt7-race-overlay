import type { RosterEntry } from "../../types";
import { getCountryByCode, countryFlag } from "../../lib/countryList";
import { IconButton, Row, SlotTag, StatusIndicator, cx } from "./ui";

export function RosterRow({
  entry,
  index,
  connected,
  onRemove,
  dimOffline = true,
}: {
  entry: RosterEntry & { photoBase64?: string | null };
  index: number;
  /** The driver's client is connected to the relay right now. */
  connected: boolean;
  onRemove: (id: number) => void;
  /** Mute the name while offline (live roster); off for setup drafts, which are never connected. */
  dimOffline?: boolean;
}) {
  const country = entry.country ? getCountryByCode(entry.country) : undefined;
  const muted = dimOffline && !connected;

  return (
    <Row
      trailing={
        <>
          <StatusIndicator status={connected ? "online" : "offline"} />
          <IconButton icon="close" label={`Remove ${entry.name}`} tone="destructive" iconSize={16} onClick={() => onRemove(entry.id)} />
        </>
      }
    >
      <SlotTag className="w-5 text-center">{index + 1}</SlotTag>
      {entry.photoBase64 && (
        <img
          src={entry.photoBase64}
          alt=""
          className="h-7 w-7 shrink-0 rounded-ui object-cover"
        />
      )}
      <span className={cx("truncate font-body text-title-md", muted ? "text-on-surface-muted" : "text-on-surface")}>
        {entry.name}
      </span>
      {entry.country && (
        <span
          className="inline-flex shrink-0 items-center gap-1.5 font-body text-label-sm text-on-surface-muted"
          title={country?.name}
        >
          <span aria-hidden="true" className="text-sm leading-none">
            {countryFlag(entry.country)}
          </span>
          {entry.country.toUpperCase()}
        </span>
      )}
    </Row>
  );
}
