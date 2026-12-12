import { ClickableRow, Icon, RowText, SlotTag, Thumb } from "./ui";

export type SlotData = {
  tag: string;
  country: string;
  name: string;
  hasPhoto: boolean;
  filled: boolean;
  photo: string | null;
  /** Tag of the earlier empty slot this one waits for; the row is disabled until it's filled. */
  waitingFor?: string;
};

/**
 * One driver slot inside a panel card: a full-row button with the plain-text
 * slot tag, a thumb (photo, person icon, or empty personAdd well), the
 * driver's name + country, and the "Change" / "Assign" action word.
 * Filled and empty rows share the same height, so assigning never shifts the card.
 * A slot waiting for an earlier one renders disabled with "Assign A first".
 */
export function SlotCard({ slot, onClick }: { slot: SlotData; onClick: () => void }) {
  return (
    <ClickableRow
      onClick={onClick}
      disabled={slot.waitingFor != null}
      action={slot.waitingFor != null ? undefined : slot.filled ? "Change" : "Assign"}
      aria-label={
        slot.waitingFor != null
          ? `Driver ${slot.tag}: assign ${slot.waitingFor} first`
          : slot.filled
            ? `Change driver ${slot.tag}: ${slot.name}`
            : `Assign driver ${slot.tag}`
      }
    >
      <SlotTag className={slot.tag.length > 1 ? "w-6" : "w-4"}>{slot.tag}</SlotTag>
      {slot.filled ? (
        <Thumb>
          {slot.photo ? (
            <img src={slot.photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <Icon name="person" />
          )}
        </Thumb>
      ) : (
        <Thumb tone="empty">
          <Icon name="personAdd" />
        </Thumb>
      )}
      {slot.filled ? (
        <RowText title={slot.name} subtitle={slot.country.toUpperCase()} />
      ) : (
        <span className="truncate font-body text-body-sm text-on-surface-muted">{slot.name}</span>
      )}
    </ClickableRow>
  );
}
