/**
 * Message composer — bottom-left of the director control layer. Sends a
 * director message (`POST /messages`) to one, several or all drivers; the
 * relay forwards it to their phone app.
 *
 * - Collapsed: a compact "Message" button. Expanded: a 360px glass panel.
 *   Expanded state, level, recipients and draft live in component state only.
 * - Recipients: "All" is exclusive with individual drivers. Until the director
 *   picks recipients themselves, opening the panel seeds them from the focused
 *   driver (else All).
 * - Enter sends, Shift+Enter is a newline. Esc anywhere inside the panel
 *   collapses it and never reaches the pick machine's Esc (cancel pick).
 * - A penalty to All is confirmed first (`ConfirmDialog`, rendered outside the
 *   panel's key handler so its own Esc keeps working).
 * - Result goes to the director notice: "Sent to …" (+ "not delivered: …"
 *   for offline drivers) or the relay's error.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { api } from "../../../lib/api";
import { createRosterLookup } from "../../../lib/utils";
import { MAX_MESSAGE_LENGTH, type DriverState, type MessageLevel, type MessageTarget, type RosterEntry } from "../../../types";
import {
  Button,
  CardHeader,
  ConfirmDialog,
  FieldLabel,
  GlassCard,
  IconButton,
  SegmentedControl,
  StatusDot,
  cx,
  focusRing,
  inputClasses,
  stateTransition,
  type SegmentOption,
} from "../ui";
import { useDirector, useFocusedDriverId } from "./DirectorContext";

/** Swatch class per level (`message-*` tokens in `index.css` @theme). */
const LEVEL_SWATCH: Record<MessageLevel, string> = {
  info: "bg-message-info",
  warning: "bg-message-warning",
  penalty: "bg-message-penalty",
};

const LEVEL_LABEL: Record<MessageLevel, string> = {
  info: "INFO",
  warning: "WARNING",
  penalty: "PENALTY",
};

const LEVEL_OPTIONS: SegmentOption<MessageLevel>[] = (["info", "warning", "penalty"] as const).map((level) => ({
  value: level,
  label: (
    <span className="inline-flex items-center justify-center gap-1.5">
      <span aria-hidden="true" className={cx("h-2 w-2 shrink-0 rounded-full", LEVEL_SWATCH[level])} />
      {LEVEL_LABEL[level]}
    </span>
  ),
}));

const BODY_ID = "director-message-body";

export function MessageComposer({
  roster,
  drivers,
}: {
  roster: RosterEntry[];
  drivers: Record<number, DriverState>;
}) {
  const { postNotice } = useDirector();
  const focusedDriverId = useFocusedDriverId();

  const [expanded, setExpanded] = useState(false);
  const [level, setLevel] = useState<MessageLevel>("info");
  const [recipients, setRecipients] = useState<MessageTarget>("all");
  /** Set once the director picks recipients; until then opening re-seeds from focus. */
  const recipientsTouched = useRef(false);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const openButtonRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const wasExpanded = useRef(false);

  const rosterById = useMemo(() => createRosterLookup(roster), [roster]);

  // Drop picks for drivers no longer on the roster.
  const target: MessageTarget = recipients === "all" ? "all" : recipients.filter((id) => rosterById[id] !== undefined);
  const hasRecipients = target === "all" || target.length > 0;
  const canSend = body.trim().length > 0 && hasRecipients && !sending;

  // Focus the textarea on open; give focus back to the Message button on close.
  useEffect(() => {
    if (expanded) bodyRef.current?.focus();
    else if (wasExpanded.current) openButtonRef.current?.focus();
    wasExpanded.current = expanded;
  }, [expanded]);

  const open = () => {
    if (!recipientsTouched.current) {
      setRecipients(focusedDriverId !== null && rosterById[focusedDriverId] ? [focusedDriverId] : "all");
    }
    setExpanded(true);
  };

  const pickAll = () => {
    recipientsTouched.current = true;
    setRecipients("all");
  };

  const toggleDriver = (id: number) => {
    recipientsTouched.current = true;
    setRecipients((current) => {
      if (current === "all") return [id];
      return current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    });
  };

  const nameOf = (id: number) => rosterById[id]?.name ?? `#${id}`;

  const doSend = async (fromDialog: boolean) => {
    if (!body.trim() || !hasRecipients) return;
    setSending(true);
    setConfirmError(null);
    try {
      const res = await api.sendMessage(level, body, target);
      setBody("");
      setConfirmOpen(false);
      const to =
        target === "all" ? "All" : target.length === 1 ? nameOf(target[0]) : `${target.length} drivers`;
      const offline = res.offline.length > 0 ? ` · not delivered: ${res.offline.map(nameOf).join(", ")}` : "";
      postNotice("info", `Sent to ${to}${offline}`);
    } catch (e) {
      const message = (e as Error).message || "network error";
      // Inside the confirm dialog the error stays in the dialog (retry there).
      if (fromDialog) setConfirmError(message);
      else postNotice("error", `Message failed: ${message}`);
    } finally {
      setSending(false);
    }
  };

  const send = () => {
    if (!canSend) return;
    if (level === "penalty" && target === "all") {
      setConfirmError(null);
      setConfirmOpen(true);
      return;
    }
    void doSend(false);
  };

  const onPanelKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape") return;
    // Keep Esc away from the window listener that cancels leaderboard picks.
    e.stopPropagation();
    e.preventDefault();
    setExpanded(false);
  };

  const onBodyKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    send();
  };

  return (
    <>
      {expanded ? (
        <GlassCard
          as="section"
          aria-label="Message drivers"
          padding="sm"
          gap="gap-3"
          className="pointer-events-auto w-[360px]"
          onKeyDown={onPanelKeyDown}
        >
          <CardHeader
            title="Message drivers"
            className="pb-2"
            right={
              <IconButton
                icon="close"
                label="Close message composer"
                onClick={() => setExpanded(false)}
                className="-my-1 -mr-1"
              />
            }
          />

          <div className="flex flex-col gap-1.5">
            <FieldLabel>Level</FieldLabel>
            <SegmentedControl options={LEVEL_OPTIONS} value={level} onChange={setLevel} label="Message level" tone="neutral" size="sm" />
          </div>

          <div className="flex flex-col gap-1.5">
            <FieldLabel>To</FieldLabel>
            <div role="group" aria-label="Recipients" className="flex max-h-[132px] flex-wrap gap-1 overflow-y-auto">
              <RecipientChip label="All" selected={recipients === "all"} onClick={pickAll} />
              {roster.map((entry) => (
                <RecipientChip
                  key={entry.id}
                  label={entry.name}
                  selected={recipients !== "all" && recipients.includes(entry.id)}
                  connected={drivers[entry.id]?.connected ?? false}
                  onClick={() => toggleDriver(entry.id)}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor={BODY_ID}>Message</FieldLabel>
              <span className="font-body text-label-sm text-on-surface-muted tabular-nums" aria-live="polite">
                {body.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>
            <textarea
              ref={bodyRef}
              id={BODY_ID}
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={onBodyKeyDown}
              className={inputClasses({ className: "resize-none" })}
            />
          </div>

          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={send} disabled={!canSend} aria-busy={sending || undefined}>
              {sending ? "Sending…" : "Send"}
            </Button>
          </div>
        </GlassCard>
      ) : (
        <GlassCard as="div" padding="none" gap="" className="pointer-events-auto">
          <div className="p-1">
            <Button ref={openButtonRef} size="sm" variant="ghost" leadingIcon="message" onClick={open} aria-expanded={false}>
              Message
            </Button>
          </div>
        </GlassCard>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Send penalty to all drivers?"
        message="Every driver gets this penalty on their phone."
        confirmLabel="Send penalty"
        busyLabel="Sending…"
        tone="primary"
        busy={sending}
        error={confirmError}
        onConfirm={() => void doSend(true)}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}

/** Compact multi-select chip; the dot slot is fixed-size so connecting never shifts the chip. */
function RecipientChip({
  label,
  selected,
  connected,
  onClick,
}: {
  label: string;
  selected: boolean;
  /** Omit for the "All" chip (no dot). */
  connected?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={connected === undefined ? undefined : `${label} · ${connected ? "online" : "offline"}`}
      onClick={onClick}
      className={cx(
        "inline-flex max-w-[150px] items-center gap-1.5 rounded-ui border px-2 py-1 font-body text-label-sm",
        stateTransition,
        focusRing,
        selected
          ? "border-glass-border-active bg-primary/[0.16] text-on-surface"
          : "border-transparent bg-white/[0.04] text-on-surface-muted hover:bg-white/[0.08] hover:text-on-surface",
      )}
    >
      {connected !== undefined && (
        <span className="flex h-2.5 w-2.5 shrink-0 items-center justify-center">
          <StatusDot status={connected ? "online" : "offline"} />
        </span>
      )}
      <span className="truncate">{label}</span>
    </button>
  );
}
