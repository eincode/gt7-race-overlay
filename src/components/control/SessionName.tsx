import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { MAX_SESSION_NAME_LENGTH } from "../../types";
import { Button, GlassCard, TextField, cx } from "./ui";

/**
 * Session name card: the series title shown in the Modern overlay's top box
 * and on the results pages. Stored on the relay (`POST /session/name`), so it
 * can be changed at any time and every client picks it up.
 */
export function SessionName({
  name,
  onNameChanged,
}: {
  /** The relay's current name ("" when unset). */
  name: string;
  onNameChanged: (name: string) => void;
}) {
  const [draft, setDraft] = useState(name);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Follow renames from other clients unless the director is mid-edit.
  useEffect(() => {
    if (!dirty) setDraft(name);
  }, [name, dirty]);

  const trimmed = draft.trim();
  const canSave = !busy && trimmed !== name;

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.setSessionName(trimmed);
      setDraft(res.name);
      setDirty(false);
      onNameChanged(res.name);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassCard>
      <h2 className="font-headline text-headline-md text-on-surface">Session name</h2>
      <form onSubmit={(e) => void save(e)} className="flex flex-col gap-1.5">
        <div className="flex items-end gap-3">
          <TextField
            label="Shown as the overlay and results title"
            placeholder="e.g. Sunday Cup Round 3"
            value={draft}
            maxLength={MAX_SESSION_NAME_LENGTH}
            onChange={(e) => {
              setDraft(e.target.value);
              setDirty(true);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && dirty) {
                e.preventDefault();
                setDraft(name);
                setDirty(false);
              }
            }}
            invalid={!!error}
            containerClassName="flex-1"
            disabled={busy}
          />
          <Button type="submit" variant="primary" disabled={!canSave} className="shrink-0">
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
        <span
          role={error ? "alert" : undefined}
          className={cx("font-body text-label-sm", error ? "text-destructive" : "text-on-surface-muted")}
        >
          {error ? `Couldn't rename: ${error}` : `${draft.length}/${MAX_SESSION_NAME_LENGTH} · empty uses the default title`}
        </span>
      </form>
    </GlassCard>
  );
}
