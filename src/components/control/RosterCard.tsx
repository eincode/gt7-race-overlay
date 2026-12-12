import type { RosterEntry } from "../../types";
import { RosterRow } from "./RosterRow";
import { CardHeader, EmptyState, GlassCard, RowList, cx } from "./ui";

export function RosterCard({
  roster,
  connectedIds,
  onRemove,
  title = "Roster",
  className,
}: {
  roster: (RosterEntry & { photoBase64?: string | null })[];
  /** IDs of drivers whose client is connected; omitted (e.g. a draft roster) means none. */
  connectedIds?: ReadonlySet<number>;
  onRemove: (id: number) => void;
  title?: string;
  className?: string;
}) {
  return (
    <GlassCard as="section" className={cx("h-full", className)}>
      <CardHeader title={title} right={`${roster.length} entered`} />
      {roster.length === 0 ? (
        <EmptyState icon="group">No drivers added yet</EmptyState>
      ) : (
        <RowList>
          {roster.map((entry, i) => (
            <RosterRow
              key={entry.id}
              entry={entry}
              index={i}
              connected={connectedIds?.has(entry.id) ?? false}
              dimOffline={connectedIds != null}
              onRemove={onRemove}
            />
          ))}
        </RowList>
      )}
    </GlassCard>
  );
}
