import { baseUrl } from "../../lib/api";
import type { Session, SessionMode } from "../../types";
import {
  BrandMark,
  Button,
  NavTab,
  StatusIndicator,
  TopBar,
  VerticalDivider,
  buttonClasses,
  type Status,
} from "./ui";
import { useModeChange, type ModeChangedHandler } from "./useModeChange";

export type NavKey = "overlays" | "drivers" | "session";

const OVERLAY_HREF = "/overlay/stencil";

const SESSION_STATUS: Record<Session["status"], { status: Status; label: string }> = {
  waiting: { status: "waiting", label: "Waiting" },
  racing: { status: "online", label: "Racing" },
  finished: { status: "offline", label: "Finished" },
};

const MODE_LABEL: Record<SessionMode, string> = {
  practice: "Practice",
  qualifying: "Qualifying",
  race: "Race",
  endurance: "Endurance",
};

/** Relay host shown in the setup bar, e.g. `localhost:3000`. */
function serverHost(): string {
  const url = baseUrl();
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/$/, "");
    return `${u.host}${path}`;
  } catch {
    return url;
  }
}

function ConnectionIndicator({ connected }: { connected: boolean }) {
  return (
    <StatusIndicator
      status={connected ? "online" : "offline"}
      size="md"
      tone="muted"
    />
  );
}

function OpenOverlayLink() {
  return (
    <a
      href={OVERLAY_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClasses({ variant: "secondary", size: "sm" })}
    >
      Open ↗
    </a>
  );
}

/** Session mode transitions — each one is confirmed in a dialog first. */
function ModeActions({
  session,
  onModeChanged,
}: {
  session: Session;
  onModeChanged: ModeChangedHandler;
}) {
  const mode = session.mode;
  const { request, busy, dialog } = useModeChange(mode, onModeChanged, session.enduranceDurationMs);

  const buttons: { label: string; mode: SessionMode }[] =
    mode === "practice"
      ? [
          { label: "Move to qualifying", mode: "qualifying" },
          { label: "Move to race", mode: "race" },
          { label: "Move to endurance", mode: "endurance" },
        ]
      : mode === "qualifying"
        ? [
            { label: "Move to race", mode: "race" },
            { label: "Move to endurance", mode: "endurance" },
            { label: "Back to practice", mode: "practice" },
          ]
        : [{ label: "Back to practice", mode: "practice" }];

  return (
    <>
      {buttons.map((b, i) => (
        <Button
          key={b.mode}
          // The first forward move is secondary; everything else stays ghost.
          variant={b.mode !== "practice" && i === 0 ? "secondary" : "ghost"}
          size="sm"
          onClick={() => request(b.mode)}
          disabled={busy}
        >
          {b.label}
        </Button>
      ))}
      {dialog}
    </>
  );
}

/** Top bar while a session exists: brand, nav tabs, status, actions. */
export function SessionTopBar({
  session,
  connected,
  activeNav,
  onNavChange,
  overlayCount,
  onModeChanged,
}: {
  session: Session;
  connected: boolean;
  activeNav: NavKey;
  onNavChange: (key: NavKey) => void;
  overlayCount: { live: number; total: number };
  onModeChanged: ModeChangedHandler;
}) {
  const status = SESSION_STATUS[session.status];
  const tabs: { key: NavKey; label: string; count?: string }[] = [
    { key: "overlays", label: "Overlays", count: `${overlayCount.live}/${overlayCount.total}` },
    { key: "drivers", label: "Drivers", count: String(session.roster.length) },
    { key: "session", label: "Session" },
  ];

  return (
    <TopBar
      left={
        <>
          <BrandMark />
          <nav className="flex items-center gap-1" aria-label="Main navigation">
            {tabs.map((t) => (
              <NavTab
                key={t.key}
                active={activeNav === t.key}
                count={t.count}
                onClick={() => onNavChange(t.key)}
              >
                {t.label}
              </NavTab>
            ))}
          </nav>
        </>
      }
      right={
        <>
          <ConnectionIndicator connected={connected} />
          <VerticalDivider />
          <StatusIndicator status={status.status} label={status.label} size="md">
            · {MODE_LABEL[session.mode]}
          </StatusIndicator>
          <VerticalDivider />
          <div className="flex items-center gap-2">
            <OpenOverlayLink />
            <ModeActions session={session} onModeChanged={onModeChanged} />
          </div>
        </>
      }
    />
  );
}

/** Top bar during setup (no session yet): brand, relay host, status, Open. */
export function SetupTopBar({ connected }: { connected: boolean }) {
  return (
    <TopBar
      left={
        <div className="flex items-center gap-3">
          <BrandMark />
          <VerticalDivider />
          <span className="truncate font-body text-body-sm text-on-surface-muted">
            Setup · {serverHost()}
          </span>
        </div>
      }
      right={
        <>
          <ConnectionIndicator connected={connected} />
          <VerticalDivider />
          <OpenOverlayLink />
        </>
      }
    />
  );
}
