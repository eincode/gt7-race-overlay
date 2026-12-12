import type { RosterEntry } from "../../types";
import { NewDriver } from "./NewDriver";
import { RosterCard } from "./RosterCard";
import { Grid, Icon, PageContainer, PageTitle } from "./ui";

export function DriversPage({
  roster,
  connectedIds,
  onRemove,
  onAddDriver,
  error,
}: {
  roster: RosterEntry[];
  connectedIds: ReadonlySet<number>;
  onRemove: (id: number) => void;
  onAddDriver: (
    name: string,
    country: string,
    photoBase64: string | null,
    psnId: string,
  ) => void;
  error: string | null;
}) {
  return (
    <PageContainer>
      <PageTitle>Drivers</PageTitle>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-ui border border-destructive/30 bg-destructive/[0.08] px-4 py-3"
        >
          <Icon name="close" size={16} className="mt-0.5 shrink-0 text-destructive" />
          <p className="font-body text-body-sm text-on-surface">
            <span className="text-destructive">Couldn't update the roster.</span>{" "}
            <span className="text-on-surface-muted">{error}</span>
          </p>
        </div>
      )}

      <Grid>
        <RosterCard
          roster={roster}
          connectedIds={connectedIds}
          onRemove={onRemove}
          className="lg:col-span-7"
        />
        <NewDriver onAdd={onAddDriver} className="lg:col-span-5" />
      </Grid>
    </PageContainer>
  );
}
