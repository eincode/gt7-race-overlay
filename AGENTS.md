# AGENTS.md — GT7 Race Overlay

## Quick start

```bash
cp .env.example .env.local   # set VITE_SERVER_URL to your relay server
npm run dev                  # Vite dev server on port 5173
npm run build                # tsc -b && vite build — type errors block build
```

No lint, test, or formatter scripts. No README.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server on port 5173 |
| `npm run build` | `tsc -b && vite build` — type-check first, fail on any error |
| `npm run preview` | Preview production build |

## Architecture

Multi-page React 18 SPA — Vite 6, TypeScript 5.6 (strict), React Router v7:

```
main.tsx → App.tsx (BrowserRouter)
  /               → redirects to /control
  /control        → ControlPage (race director dashboard, Tailwind + DESIGN.md)
  /control/director → DirectorPage (standalone, no top bar; interactive scaled mirror of the Modern overlay)
  /control/v2     → redirects to /control (old bookmarks)
  /overlay/stencil → OverlayPage (OBS browser source, 1920×1080 transparent)
  /overlay/modern  → OverlayPage with Overlay={Modern} (OBS browser source, 2560×1440 transparent)
  /result/qualifying → QualifyingResults (OBS browser source, 2560×1440 transparent, Modern style)
  /result/race       → RaceResults (same board)
```

All pages share `useOverlayWS()` — a single WebSocket connection to the telemetry relay server.

## Styling split — critical

- **Control panel** (`/control`): **Tailwind v4** classes via `@tailwindcss/vite` plugin, following **`DESIGN.md`** — glass/indigo `@theme` tokens from `src/index.css` and the primitives in `src/components/control/ui/`.
- **Overlay** (`/overlay/stencil`): **Inline `style` props only**, using tokens from `src/components/overlays/stencil/tokens.ts`. Tailwind styles must NOT be added to overlay components — they bleed into OBS.

Google Fonts: Barlow Condensed, Oswald, JetBrains Mono (overlays), Montserrat, Inter (control panel) — loaded via `<link>` in `index.html`.

## External dependency

This repo is **frontend only**. An external GT7 telemetry relay server provides:
- REST API at `VITE_SERVER_URL` (default `http://localhost:3000`)
- WebSocket at same host on path `/overlay` (URL derived by replacing `http://` → `ws://`)

Set `VITE_SERVER_URL` in `.env.local`. Copy `.env.example` as base.

## Data flow

1. Relay server aggregates telemetry from GT7 game clients.
2. **ControlPage** uses REST for mutations + WebSocket for state sync.
3. **OverlayPage** is read-only, WebSocket only.
4. Driver photos stored in `localStorage` under `gt7:driver_photos` (never sent to server).

### WebSocket messages

| Type | Frequency | Payload |
|------|-----------|---------|
| `roster` | Once at connect | `session` (id, status, mode, createdAt), `roster` (RosterEntry[]) |
| `state` | ~60 Hz | `raceState`, `drivers` (Record<id, DriverState>), `overlayState` |
| `message` | Once per `POST /messages` | `message` (DriverMessage), `to` (`"all"` \| driver IDs) — stored as `OverlayData.lastMessage`; not replayed on reconnect |

Auto-reconnects with 3s delay. Uses `unmountedRef` to guard state updates after unmount.

### REST API (`src/lib/api.ts`)

Base URL from `VITE_SERVER_URL`, fallback `http://localhost:3000`.

| Function | Endpoint | Purpose |
|----------|----------|---------|
| `health()` | `GET /health` | Health check |
| `getSession()` | `GET /session` | Current session |
| `createSession(roster, mode, trackId, name?)` | `POST /session` | Create session (driver IDs assigned 1..n); optional `name` (trimmed, ≤ `MAX_SESSION_NAME_LENGTH` 60) |
| `setSessionName(name)` | `POST /session/name` | Rename the active session any time (trimmed, ≤ 60 chars, `""` clears). Returns `{ok, name}`; the relay broadcasts a `roster` message so every client updates; 400 no session / bad name |
| `deleteSession()` | `DELETE /session` | Delete session, clears localStorage photos |
| `getDrivers()` | `GET /drivers` | Driver list |
| `setMode(mode, durationMinutes?)` | `POST /session/mode` | Change mode (Race/Endurance/Qualifying/Practice). `durationMinutes` (whole, 1–`MAX_ENDURANCE_MINUTES`) is required for endurance; posting endurance while already in endurance only changes the duration (no reset). Returns `{ok, mode, enduranceDurationMs}` |
| `setStandings({visible?, source?, column?})` | `POST /overlay/standings` | Toggle standings; `source` `"game"` (default, orders by `standingsV2.position`) or `"inferred"` (orders by `raceState.order`); `column` `"gap"` (default) \| `"fuel"` \| `"topSpeed"` \| `"bestLap"` \| `"pitStops"` — the Modern leaderboard's right-hand box, race mode only (relay 400s any other value; see "Leaderboard column") |
| `setSector({visible?, driverIds?})` | `POST /overlay/sector` | Toggle sector compare (0–2 drivers) |
| `setCarTelemetry({visible?, driverIds?})` | `POST /overlay/car-telemetry` | Toggle car telemetry (0–2 drivers) |
| `setDriverShowcase({visible?, driverId?})` | `POST /overlay/driver-showcase` | Toggle showcase (0–1 driver) |
| `setDriverTelemetry({visible?, driverId?})` | `POST /overlay/driver-telemetry` | Toggle driver telemetry (0–1 driver) |
| `setInputTelemetry({visible?, driverId?})` | `POST /overlay/input-telemetry` | Toggle the Modern input telemetry trace (0–1 driver) |
| `setLastLaps({visible?, driverIds?, laps?})` | `POST /overlay/last-laps` | Toggle the Modern last laps panel (0–3 different drivers; `laps` whole, 1–`MAX_LAST_LAPS` 10, relay default 4) |
| `setFocus(driverId)` | `POST /overlay/focus` | Body `{driverId}` (number or `null`): the driver the camera now focuses, stored as `overlayState.focus`; the director page posts it on every focus |
| `directorCommand(key)` | `POST /director-command` | Body `{key}`, single char; relay taps that PS5 key (focus position / camera). 200 `{ok,key}`, 400 bad key, 503 `"serial not connected"` |
| `sendMessage(level, body, to)` | `POST /messages` | Director message to drivers' phone app (the relay also broadcasts it to overlays as a WS `message` frame → Modern message notice). Body `{level, body, to}`: `level` `MessageLevel` (`info` \| `warning` \| `penalty`), `body` trimmed, 1–`MAX_MESSAGE_LENGTH` (200) chars, `to` `"all"` or driver IDs. 200 `SendMessageResponse` `{ok, message: DriverMessage, delivered: number[], offline: number[]}`, 400 `{ok:false, error}` |
| `wsUrl()` | — | WebSocket URL = base + `/overlay` |

## Key code patterns

- **WebSocket hook**: `useOverlayWS()` in `src/hooks/useOverlayWS.ts` — shared hook, auto-reconnects 3s, `unmountedRef` pattern.
- **localStorage**: Driver photos at `gt7:driver_photos`. Use `loadDriverPhotos()` / `saveDriverPhotos()` / `clearDriverPhotos()` from `lib/utils.ts`. `STShowcase` re-reads on every mount (re-mounts when visibility toggles). Cleared on session delete.
- **Optimistic UI**: `useOverlayPanels` (`src/components/control/useOverlayPanels.ts`) applies local panel state once the REST call succeeds; server-sent WS state syncs back on the next tick. Internal `post()` resolves to the error string or `null` (also sets `error`). Besides the `toggle*` / `set*Driver` methods it has one-call show/hide methods returning that promise (used by the director page): `setStandingsVisible`, `setStandingsColumn(column)` (also used by the Overlays tab; the WS sync effect compares `standings.column`), `setTrackMapVisible`, `showShowcase(id)`/`hideShowcase`, `showDriverTelemetry(id)`/`hideDriverTelemetry` (hide keeps the driver), `showSector(ids)`/`hideSector`, `showCarTelemetry(ids)`/`hideCarTelemetry`, `showFuelCompare(ids)`/`hideFuelCompare`, `showLastLaps(ids)`/`hideLastLaps` (compare hides also clear `driverIds`), `setLastLapsCount(laps)` (never sets `busy`: the laps input saves on blur, and a card switch disabled mid-click would swallow the click that caused it).
- **TypeScript strict**: `noUnusedLocals` and `noUnusedParameters` in `tsconfig.app.json` — unused variables/imports block `npm run build`.
- **`tsconfig.json`**: project references pattern — root `tsconfig.json` uses `"references"` to `tsconfig.app.json` and `tsconfig.node.json`. Run `tsc -b` (build mode), not `tsc --project tsconfig.app.json`.

## Type system (`src/types/index.ts`)

| Type | Fields |
|------|--------|
| `SessionStatus` | `'waiting' \| 'racing' \| 'finished'` |
| `SessionMode` | `'race' \| 'qualifying' \| 'practice' \| 'endurance'`. Endurance = timed race: the clock starts when the first driver crosses the line (lap 0 → 1); once it runs out, every driver crossing the line is finished. `isRaceLike(mode)` (race \|\| endurance) gates race-only behaviour (ranking by distance, gaps, pits, Column switch). `MAX_ENDURANCE_MINUTES = 1440` |
| `SectorStatus` | `'purple' \| 'green' \| 'red' \| 'neutral'` |
| `RosterEntry` | `id: number`, `name: string`, `country: string` (ISO alpha-2) |
| `Session` | `id`, `roster`, `status`, `mode`, `name?` (relay-stored display name, `""` when unset; optional for older relays), `trackId`, `createdAt`, `enduranceDurationMs?` (ms in endurance, else null; optional for older relays) |
| `DriverTelemetry` | Raw GT7 data: `lapCount`, `speed` (m/s), `EngineRPM`, `minAlertRPM`, `maxAlertRPM`, `gears`, `currentGear`, `suggestedGear`, `throttle` (0–255), `brake` (0–255), `fuelLevel` (L), `fuelCapacity` (L), `tyreTemp` [FL,FR,RL,RR] (°C), `carCategory`, `carCode`, `bestLaptime` (ms), `lastLaptime` (ms), `currentLap` (ms), `RaceStartPosition`, `steeringAngle?` (optional, degrees), `wheelRotation?` (optional, radians), `heading?` (optional, radians, map heading `atan2(z, x)` of the facing direction; computed by the relay) |
| `DerivedData` | Server-computed: `rank`, `gapToLeader`, `gapToAhead`, `arcFraction`, `pitted`, `pitStops` (pit entries this session), `topSpeed?` (m/s, session max, 0 until seen; optional for older relays), `currentSector` (0-indexed), `sectors[]` (ms, 0 = incomplete), `sectorStatus[]`, `bestLapSectors[]`, `recentLaps?: CompletedLap[]` (`{lap, timeMs}`, last 10 completed laps oldest first, all modes, kept while disconnected; optional for older relays) |
| `DriverState` | `id`, `connected`, `lastSeen`, `telemetry: DriverTelemetry`, `derived: DerivedData` |
| `RaceState` | `mode`, `trackId`, `sectorCount`, `lap`, `totalLaps`, `phase`, `dayProgression`, `order: number[]` (driver IDs by position), `endurance?: {durationMs, remainingMs, started} \| null` (null/missing outside endurance; `remainingMs` = `durationMs` until `started`, never < 0). `phase`: `"racing"` \| `"finalLap"` \| `"finished"` — always `"racing"` outside race/endurance; in endurance `"finalLap"` once the timer hits 0 and nobody has finished, `"finished"` once anyone crosses the line after that |
| `OverlayState` | Panel visibility: `standings`, `sector`, `carTelemetry`, `driverShowcase`, `driverTelemetry`, `trackMap`, `fuelCompare?`, `inputTelemetry?`, `lastLaps?` (also `laps`) (each with `visible` + optional driver IDs; the optional ones missing → hidden), and `focus?: {driverId}` (not a panel: the camera's focused driver, set by the director page; missing/null → leader). `standings` also has `source?: StandingsSource` and `column?: StandingsColumn` — missing → `DEFAULT_STANDINGS_SOURCE` (`"game"`) / `DEFAULT_STANDINGS_COLUMN` (`"gap"`) |
| `StandingsColumn` | `'gap' \| 'fuel' \| 'topSpeed' \| 'bestLap' \| 'pitStops'`; `DEFAULT_STANDINGS_COLUMN = 'gap'` |
| `OverlayData` | Aggregated: `session`, `roster`, `raceState`, `drivers: Record<number, DriverState>`, `focusedId` (leader), `overlayState`, `lastMessage` (`{message, to}` from the latest WS `message` frame, else null) |
| `MessageLevel` / `DriverMessage` / `MessageTarget` / `SendMessageResponse` / `MessageBroadcast` | Director messages: `'info' \| 'warning' \| 'penalty'`; `{id, level, body, sentAt}`; `"all" \| number[]`; `{ok, message, delivered, offline}`. `MAX_MESSAGE_LENGTH = 200` |

## Utilities (`src/lib/utils.ts`)

| Function | In → Out | Notes |
|----------|----------|-------|
| `fmtLapMs(ms)` | ms → `"M:SS.mmm"` | `"—:—.—"` for invalid |
| `formatLap(s)` | seconds → `"M:SS.mmm"` | minutes grow past 59; negative → `"OUTLAP"` |
| `fmtSectorMs(ms)` | ms → `"SS.mmm"` (`"M:SS.mmm"` ≥ 60s) | `"—"` for invalid |
| `msToKmh(mps)` | m/s → km/h | × 3.6 |
| `bytePct(v)` | 0–255 → 0–100 | Throttle/brake |
| `tireTempColor(c)` | °C → OKLCH | 5-threshold: blue <65, cyan 65–84, green 85–104, amber 105–119, red ≥120 |
| `fmtTrackName(slug)` | `"trial-mountain"` → `"TRIAL MOUNTAIN"` | |
| `fmtTimestamp(ms)` | Unix ms → locale time string | |
| `fmtDuration(ms)` | ms → `"H:MM:SS"` (`"M:SS"` under an hour) | Endurance countdown/duration; rounds up, clamps at 0 |
| `fmtTimeOfDay(fraction)` | 0.0–1.0 → `"HH:MM"` | Day progression |
| `categoryInfo(cat)` | category → `{color, text}` | GR1–GR4, GRX, N-class |
| `createRosterLookup(roster)` | RosterEntry[] → `Record<id, RosterEntry>` | O(1) lookup by ID |
| `getDriverPosition(order, id)` | order + id → 1-indexed position | centralizes `+1` offset |
| `loadDriverPhotos()` | — → `Record<number, string>` | Parses localStorage |
| `saveDriverPhotos(photos)` | void | Writes localStorage |
| `clearDriverPhotos()` | void | Removes localStorage key |

### Car category colors

| Category | Color |
|----------|-------|
| GR1 | `#f6c945` (gold) |
| GR2 | `#ff7a00` (orange) |
| GR3 | `#ff3344` (red) |
| GR4 | `#e9e9e9` (white) |
| GRX | `#a45dff` (purple) |
| N100–N600 | `#3da9ff` (blue) |

## Data libraries

- **`countryList.ts`**: 173 ISO 3166-1 countries, sorted alphabetically. `countryFlag(code)` → flag emoji, `getCountryByCode(code)` → case-insensitive lookup.
- **`carList.ts`**: 565 GT7 cars embedded as CSV (`ID,Name,MakerID`), parsed at import.

## Design tokens (`src/components/overlays/stencil/tokens.ts`)

### Fonts (`FONT` object)

| Token | Value | Usage |
|-------|-------|-------|
| `title` | `'Oswald, sans-serif'` | Headings, numbers, badges |
| `mono` | `'"JetBrains Mono", monospace'` | Labels, codes, metadata |
| `body` | `'"Barlow Condensed", system-ui, sans-serif'` | Panel root containers |

### Colors (`ST` object)

| Token | Value |
|-------|-------|
| `surface` | `rgba(8,8,11,0.78)` |
| `surfaceSolid` | `#0a0a0d` |
| `ink` | `#f4f4f6` |
| `inkDim` | `rgba(244,244,246,0.55)` |
| `inkVeryDim` | `rgba(244,244,246,0.28)` |
| `accent` | `#ff3344` |
| `accentDark` | `#a31a26` |
| `leader` | `#f6c945` (gold) |
| `gain` | `oklch(0.78 0.18 145)` (green) |
| `loss` | `oklch(0.65 0.22 25)` (red) |
| `fastest` | `oklch(0.65 0.22 305)` (purple) |

### Clip-path presets (`clip` object)

`slashRight`, `slashLeft`, `slashBoth`, `gearSlash`, `smallSlash` — geometric corner cuts.

### Helpers

- `stripes`: repeating diagonal gradient for panel headers.
- `sectorColor(status)`: `'purple'` → fastest, `'green'` → gain, `'red'` → loss, default → `#1a1a20`.

## Key behaviors & edge cases

- **Gap throttling**: `STStandings` snapshots `gapToAhead` once per second in race mode. Resets timer on mode switch.
- **Gap hiding**: Non-leader with `gapToLeader === 0` AND live `gapToAhead === 0` → `"—"` (not `+0.000`).
- **Pit fuel box** (Modern leaderboard): while a driver is in the pits (`usePitDisplay` kind `"live"`, not the 5 s held result), a dark box with the yellow pump icon (`fuel-compare/FuelIcon`) and their live `telemetry.fuelLevel` (`"54.0 L"`, every state frame so it climbs while refuelling) sits right of the PIT tag in the slot past the row (`pitStyles.fuelBox`). It slides out from behind the tag after the tag lands (`pitFuelSlideFromBehindTag`) and slides back when the car leaves the pits, while the tag turns blue for the result. No box without fuel data (`fuelCapacity` 0). Field: `LeaderboardEntry.pit.fuel?`, compared in `sameEntries`. The `?debug` line sits 260px past the row to clear both boxes.
- **Finish box** (Modern leaderboard, race/endurance only): once the relay marks a driver `finished` in `standingsV2` (read live, not from the 1 Hz snapshot), a checkerboard box (`finishStyles`, 66px wide, row height, `RADIUS`, pattern edge to edge, no padding) slides out from behind the row's right edge (`finishSlideFromBehindRow`), in the PIT tag's place. A finished driver shows no pit timer/tag/fuel. When the leaderboard is shown or hidden the box doesn't slide: the row's wipe runs on over it (`RowPosition.finished` → `UNCLIPPED_PAST_ROW`, a % of the row width; keep it past the box if either width changes). Field: `LeaderboardEntry.finished?`, compared in `sameEntries`.
- **Interval debug** (Modern, `?debug` in the URL, e.g. `/overlay/modern?debug`): in race mode with the Interval column, every leaderboard row whose box isn't a time (`+X.XXX`) gets a yellow mono line past its right edge saying why (`modern/intervalDebug.ts`): leader, empty `standingsV2`, driver not in `standingsV2`, no `gapText`, lapped, finished, distance-but-no-time gap, unknown car ahead, disconnected; then the raw relay row (`gapText`, `gapSeconds`, `gapMetres`, `position`) and live `derived` gaps. Relay numbers come from `StandingRow.relay` (the snapshot's `standingsV2` row, not compared in `sameStandings`), so they match the shown row. Without the flag nothing renders.
- **Battle gap** (Modern `Battle.tsx`): uses the same relay numbers as the leaderboard Interval (`standingsV2`), not `derived.gapToLeader`. Adjacent drivers → the car behind's `gapText` as-is (`"+1 Lap"` included); further apart → sum of the `gapSeconds` (`StandingRow.gapSeconds`, the interval to the car ahead) of every row between them, `+X.XXX`; `"--"` if any is missing.
- **Unknown drivers** (game standings source): the relay seats drivers at their game-reported positions and sends `standingsV2` rows with `driverId: null` for positions no connected driver claims, padded to the game's car count. `useStandings` turns those into dimmed "Unknown driver" rows; the overlay does not invent them itself.
- **Leaderboard column** (Modern only — stencil `STStandings` has its own right-hand text and ignores `column`): in **race** mode the box beside each name shows `overlayState.standings.column` (missing, e.g. older relays → `"gap"`); in qualifying/practice it always shows best lap, exactly as before. Text comes from the pure `formatDetail(column, row)` in `modern/standingsDetail.ts`:

  | Column | Text | No value |
  |--------|------|----------|
  | `gap` (labelled **Interval**) | leader `"--"`, others the relay's `gapText` | `"--"` |
  | `fuel` | `fuelLevel.toFixed(1)` + `L` (`"23.4 L"`) | `"--"` (no telemetry or `fuelCapacity` 0) |
  | `topSpeed` | `Math.round(msToKmh(derived.topSpeed))` + `km/h` | `"--"` (0 / missing) |
  | `bestLap` | `formatLap(ms / 1000)` (session best, else `telemetry.bestLaptime`) | `"--"` |
  | `pitStops` | `"0 PIT"`, `"1 PIT"`, `"2 PITS"` (`PITS` when > 1) | — |

  Non-gap columns show the leader's own value (not `"--"`). Unknown-driver rows keep `"---"` (`UNKNOWN_GAP_TEXT`). The pit timer still overlays the box and takes priority. Values refresh with the 1 Hz standings snapshot: `StandingRow` (`useStandings.ts`) carries `fuelLevel` (null without telemetry), `fuelCapacity`, `topSpeed`, `pitStops`, compared in `sameStandings`. The unit is `LeaderboardEntry.unit?`, rendered in a smaller span (`leaderboardStyles.gapUnit`, 15px, 4px left margin) inside the detail span; gap mode never sets a unit, so its DOM is unchanged. `unit` is part of `sameEntries`. Relay side: `derived.topSpeed` resets on new session, actual mode change, track change and driver removal (not on a backwards `lapCount`).

  Header (Modern): the race title box sits alone on top; below it a session row as wide as the leaderboard — a red session box spanning the driver boxes (text centred; label `LAP`/`FINAL LAP`/`FINISH`/mode, then `N of M` in race) and, over the value boxes (160px), a column title box at the values' text size (21px) (`columnTitle(isRace, column)` in `standingsDetail.ts`: `INTERVAL`, `FUEL`, `TOP SPEED`, `BEST LAP`, `PITS`; always `BEST LAP` outside a race). When the title text changes it wipes over like the value boxes (`WipeSwapText.tsx`, same variants as the pit timer wipe).

  Controls: the Overlays tab Standings card has a **Column** `SegmentedControl` under Data source (labels from `STANDINGS_COLUMNS`, laid out 3 + 2 via a `className` grid override); outside race/endurance (`isRace` = `isRaceLike(wsState.raceState.mode)`) it is disabled with a "Race/endurance only" note. The director page has a switch next to the Standings toggle (see "Director page").
- **Panel stagger** (Modern, `animations.ts`): every Modern panel is built with `panelPieces([...MOVE.x])` — its pieces start `PANEL_STAGGER` (0.2 s) apart in the listed order and leave in reverse (last in, first out); each keeps its move's own duration/easing (`MOVE`: `boxWipeDown` 0.5 s, `slideFromBehind` 0.55 s, `slideFromBehindSlow` 0.65 s, `rowWipe` 0.7 s, `barDrop`/`riseFromBelow` 0.65 s; mirrored `sideSlideFromCentre`/`sideWipeFromCentre` give `{left, right}` sharing one slot). Orders: showcase position → name → car → photo; driver telemetry position → name → body; fuel card position → name → gauge → stats (after its `enterDelay`); sector compare centre → headers → bodies (`sector-compare/pieces.ts`); battle gap → names → positions → label; track map track → cars; fastest lap label → name → time → bar. Leaderboard: header (title + session box → counter → column title) staggered, rows as the 4th slot keeping their own 50 ms `ROW_STAGGER`; on exit rows go first and the header follows `PANEL_STAGGER` after the top row (`leaderboardHeaderExitDelay`). Input telemetry is one piece (no stagger). The results pages keep the old leaderboard variants (`lapBoxWipe`, etc.).
- **Sector freeze**: `STCurrentSector` freezes times for 5s after driver B crosses a sector line. A = higher-standing driver, B = lower. Delta = B − A, green if B faster, red if slower.
- **Gear shift indicator**: Gold up-arrow pulses when `suggestedGear > currentGear` AND RPM > `minAlertRPM`. Gear `0` displays as `"N"`.
- **Steering angle**: Optional `steeringAngle` field. When absent, `STDriverTelemetry` shows centred neutral. Raw ±90° normalized to 0–100% L/R track.
- **Country picker** (`CountryField`): Filters 173 countries by name/code, picks via `onMouseDown` (prevents blur races), arrow-key/Enter selection, caps results at 40.
- **keyboard shortcuts enabled**: on the control page, when not in an input/select/textarea or an open dialog. `Alt+1`–`9` toggle overlay panels (`PANEL_SHORTCUTS` in `useKeyboardShortcuts.ts`; see `DESIGN.md`). Not on the director page, which only listens for `Esc` (cancel pending pick / close fuel compare; same input/dialog guards).
- **Speed**: Raw `speed` is m/s — convert with `msToKmh()` (× 3.6) for display.
- **Throttle/brake**: Raw values 0–255 — convert with `bytePct()` for 0–100% display.

## Fastest lap notice (Modern)

`FastestLap.tsx` + `useFastestLapNotice.ts`: automatic, no control panel toggle (also shows in the director mirror). When a driver sets a new **session-best** lap (fastest of anyone this session + mode, same reset key as `useSessionBestLaps`), a centred notice appears at the top of the canvas (in the top-centre stack, above any message notice — see "Message notice"): purple `FASTEST LAP` box (`FASTEST_PURPLE`), flag + name, lap time, and a bar below with `LAP N` and the improvement over the previous session best (`-0.412`, omitted if there was none). Pieces (label, name, time, bar) come in 200 ms apart and leave in reverse (see "Panel stagger"); stays `NOTICE_HOLD_MS` (7s), a newer one plays the old out first (`AnimatePresence mode="wait"`, keyed per notice).

- **Lap gate**: only announced when set on lap ≥ `MIN_NOTICE_LAP` (2) — lap 1 isn't a flying lap; 3 would also skip lap 2, everyone's first flying lap (spam). Lap 1 still sets the best to beat. The lap is the driver's own `lapCount − 1` in the frame `bestLaptime` improves (`lapCount` has already moved on).
- **Detection**: a change in a driver's `telemetry.bestLaptime` seen between two state frames. A driver's first frame (overlay reload, late join) only sets the baseline, so reloading the OBS source never replays a notice. Personal bests that don't beat the session best are ignored.

## Message notice (Modern)

`MessageNotice.tsx` + `useMessageNotice.ts`: automatic, no toggle (also shows in the director mirror, under the camera bar). Every director message sent with `POST /messages` (from any client) is broadcast by the relay to overlay clients as a WS `message` frame; the notice shows it top centre: a level box (`INFO` / `WARNING` / `PENALTY`) in the level's colour (`MESSAGE_LEVEL_COLORS` in `styles.ts`, the same values as the control panel's `message-*` tokens) with dark text, the recipients (`ALL DRIVERS`, or flag + roster name each, the first 4 then `+N MORE`), and the body below on a dark bar with a left border in the level colour (wraps, max 1280px wide). Pieces (label wipe down → recipients slide from behind → body drop) come in 200 ms apart and leave in reverse (see "Panel stagger"). Stays `messageHoldMs(body)`: 7 s + 50 ms per character, max 15 s; a newer message plays the old one out first (`AnimatePresence mode="wait"`, keyed by message id). Never replayed on reload.

Top centre is shared with the fastest lap notice: both sit in `topCentreStyles.stack` (absolute, top `SCREEN_MARGIN`, column, 13px gap) — fastest lap on top, the message below it; the message panel has `layout="position"` so it glides up when the fastest lap leaves.

## Input telemetry panel (Modern)

`InputTelemetry.tsx` + `input-telemetry/`, driven by `overlayState.inputTelemetry` (`{visible, driverId}`, relay `POST /overlay/input-telemetry`). A solid black 820×168 strip with 20px rounded corners (`INPUT_PANEL_RADIUS`) and a drop shadow, lower centre (`bottom: SCREEN_MARGIN`), built from a reference design at 1080p ×4/3 (`inputStyles` / `INPUT_COLORS` in `styles.ts`); wipes in from the left (`shadowedBoxWipeFromLeft`: its clip reaches `INPUT_SHADOW_MARGIN` past the edges so the shadow isn't cut off), keyed by driver so a switch plays out the old panel and starts a fresh trace.

- **Trace** (`InputTrace.tsx`): last 6 s (`INPUT_HISTORY_MS`) of throttle (green), brake (red), steering (grey, centred at 50%, full scale ±π/2 rad of `wheelRotation`, up = left), newest at the right edge, over five gridlines. `useInputHistory` stores one sample per state frame in a ref; starts empty when the panel mounts.
- **Pedals** (`InputPedal.tsx`): brake, throttle — value on top (white when > 0), a top cap lit at 100, the bar, a bottom cap lit when > 0.
- **Shift lights** (`ShiftLights.tsx`): 4 green + 2 red; reds start at `minAlertRPM`, each light one step of `(maxAlertRPM − minAlertRPM) / 2`. Off when the alert range is missing.
- Gear (amber, `0` → `N`), speed (km/h), and the wheel (`InputWheel.tsx`, `wheelRotation` negated like the driver telemetry wheel, amber top marker).
- Control page: Overlays tab card "Input telemetry" (DRV slot), `Alt+8`. Not on the director page.

## Last laps panel (Modern)

`LastLaps.tsx`, driven by `overlayState.lastLaps` (`{visible, driverIds, laps}`, relay `POST /overlay/last-laps`). A table, lower centre (`bottom: SCREEN_MARGIN`), built from the leaderboard's boxes: red `LAST N LAPS` title over the driver boxes, a `LAP N` box per column, then up to 3 drivers in race order (the 1 Hz standings snapshot).

- **Columns**: the top driver's last N laps by lap number; laps 1–N until they have done N (unfinished laps show `--`), so the width only depends on N.
- **Values**: the top driver's lap times; the others' gap to the top driver on the same lap (`+0.341`, green `-0.916` when quicker), or their own time if the top driver has none for that lap; `--` for a lap not completed.
- **Data**: `derived.recentLaps`, kept by the relay (`src/lap-history.ts`), so an OBS reload keeps the laps. Reset on new session, mode change, track change, driver removal and a restart (`lapCount` going back).
- Values and lap numbers change with `WipeSwapText` (its optional `color` belongs to the text). Title → lap numbers → rows come in as `panelPieces`; an added/removed driver's row wipes in/out and the rest glide; a new lap count plays the table out and in again (keyed by `laps`). `Table` is memo'd on the built table's JSON so state frames don't re-measure the layout.
- Control page: Overlays tab card "Last laps" (slots A–C, no repeated driver, **Laps to show** input), `Alt+9`. Director page: full-width panel grid tile with a **Laps** input.
- **Laps input** (`LapCountInput`, both pages): saves on Enter or blur, so typing a number and clicking the panel button uses it; clamped to 1–10, blank or Esc restores the saved value.

## Results pages (`/result/qualifying`, `/result/race`)

Full-screen classification on a transparent 2560×1440 canvas (`modern/results/`), built from the Modern leaderboard: same Montserrat, dark `DARK_FILL` boxes, `ACCENT_RED` title / P1 cell / P1 gap box, slanted position cell + slash, flag, and the Modern variants from `animations.ts` (`lapBoxWipe`, slide-from-behind, `leaderboardRowWipe` with the leaderboard stagger).

- **Data**: qualifying = connected roster drivers with `telemetry.bestLaptime > 0`, fastest first, gap `"POLE"` / `+X.XXX`. Race = `standingsV2` by position (unknown rows skipped, never re-sorted by time), time `totalTime` (seconds), gap `"WINNER"` / `+N LAP(S)` when `lapsDown > 0` / `+X.XXX` / `"--"`.
- **Paging** (`paging.ts`): max 14 drivers per page, two columns of 7; the left column fills to 7 before the right. A page with ≤ 7 drivers is one centred column. Pages cycle every 12s (`?seconds=N` overrides, `?page=N` pins one); the page box (`PAGE 1 / 2`, only with > 1 page) changes via `WipeSwapText`, and a page change plays the leaderboard exit then the next page's entrance (`AnimatePresence mode="wait"`).
- **Stinger hold**: nothing animates for 1560ms after the page mounts (`DEFAULT_START_DELAY_MS`, `?delay=<ms>` overrides, `?delay=0` disables), so the entrance plays after the OBS stinger transition. Only the first entrance waits; page changes don't.
- The board area has a fixed height (header + 7 rows), so the header never moves between pages.
- **Session name**: the top box (here and in the Modern leaderboard header) shows `raceTitle(session.name)` (`modern/styles.ts`): the relay's session name, else the `RACE_NAME` fallback. It comes from the WS `roster` message, which the relay re-sends on every rename, so OBS sources update live.

## Director page (`/control/director`)

Live, clickable mirror of `/overlay/modern` for the race director; drives the PS5 camera via `api.directorCommand` and overlay panels via `useOverlayPanels`. Control chrome is Tailwind + DESIGN.md primitives; no new Modern styling.

- **Scaled mirror** (`ScaledMirror`): 2560×1440 `.overlay-root` with `<Modern>` under `transform: scale(s)`, origin `0 0`, `s = min(boxW/2560, boxH/1440)` (ResizeObserver + resize), centred and letterboxed. Controls render in a **non-scaled** control layer over the same box (`pointer-events-none`; each control opts back in with `pointer-events-auto`) so text stays readable and leaderboard clicks fall through to Modern. Position controls at canvas coords × `useMirrorScale()`.
- **Director state** (`DirectorProvider`, `useDirector()`, `useFocusedDriverId()` — re-renders only on focus change): `focusedDriverId`, `camera`, `pick` (`none`, `sector`/`battle` `{driverB}`, or `fuel` / `lastLaps` `{anchorId, ids}`), `notice` (transient error/info toast, auto-clears after 3s). Memory only; resets on reload.
- **Key mapping** (`director/constants.ts`, single source): cameras `replay g`, `cockpit h`, `hood j`, `bumper k`, `chase l` (bar order Replay, Hood, Cockpit, Bumper, Chase). `positionKey(pos)` by displayed leaderboard position (row index + 1, honours standings source — not `getDriverPosition`): P1–P9 `"1"`–`"9"`, P10 `"0"`, P11–P16 `q w e r t y`, P17+ → `null` (no change, info notice "No camera key for P17").
- **Leaderboard click** (`useDirectorActions`): no pick pending → set focus + send position key + `api.setFocus(driverId)` (error → notice). Plain click while a pick is pending → pick machine (no camera/focus change). **Shift+click** always focuses. Unknown-driver rows aren't clickable. Failed commands keep local state and post an error notice.
- **Camera ↔ driver telemetry**: Hood/Cockpit → `showDriverTelemetry(focusedDriverId)` and retargets on focus change; picking Replay/Bumper/Chase → `hideDriverTelemetry()`. No focus → keys still sent, telemetry not shown. Requests are serialised.
- **Panel grid** (`usePickMachine`, `PanelGrid`): Fuel compare, Driver showcase, Sector compare, Battle (`carTelemetry`), Last laps. "On air" always comes from the server `overlayState`.
  - Showcase: open → focused driver; follows focus while on air. Disabled with no focus.
  - Fuel compare: open → focused driver alone (the anchor) + fuel pick. Plain clicks add/remove drivers (max 3); a 4th replaces the oldest non-anchor; the anchor is never removed. Close/Esc → hide + clear `driverIds`.
  - Last laps: picks drivers exactly like fuel compare (both are `ListPanel`s, sharing one code path via `LIST`); its tile has the Laps input beside the button.
  - Sector / Battle: click → focused driver is B, waiting for A; next plain click (≠ B) shows `[A, B]`. Button again / Esc cancels; on air, click hides + clears `driverIds`.
  - Sector, Battle, Fuel, Last laps are mutually exclusive: while one is on air or picking, the others are disabled with a hint. `PickPrompt` (under the camera bar) shows the pending pick + Esc hint.
- **Standings / Track map**: `PanelToggleBox` (ToggleSwitch) pinned just above each panel's top-left canvas corner, visible whether the panel is shown or not. Its `after` prop puts extra controls in the same 28px strip, right of the box.
- **Standings column switch** (`StandingsColumnSwitch`, Standings box's `after`): rendered only in race/endurance (`isRaceLike`), shows the server's `standings.column`, calls `panels.setStandingsColumn` (error → notice). Compact `SegmentedControl` with the shared `STANDINGS_COLUMNS` labels when the mirror is ≥ 1240px wide (`SEGMENTED_MIN_MIRROR_WIDTH`, so it clears the CameraBar), else a native `<select>` of the same options.
- **Sync**: the mirror always renders the server's `overlayState` (`/control` toggles show up). Server hiding fuel compare / last laps ends its pick; server changing its drivers while idle is adopted (`useListPanelSync`); any exclusive panel going on air ends a pending sector/battle pick. REST calls in the pick machine run through one serial queue.
- **Modern opt-in props**: `Modern` → `Leaderboard` take optional `onLeaderboardRowClick(driverId, position, e)` (→ `onRowClick`) and `highlightedDriverId`. Absent → overlay renders exactly as before (no cursor, handler, highlight). `onLeaderboardRowClick` must be referentially stable — `Leaderboard` is `memo`'d with `sameEntries`, which compares both props (`useDirectorActions` uses a latest-value ref). Add any new Leaderboard prop to `sameEntries` too.
- **Message composer** (`MessageComposer`, last child of the bottom-left stack, under the notice / "Connecting…"): collapsed `Message` button → 360px `GlassCard` ("Message drivers", ✕). Level `SegmentedControl` INFO / WARNING / PENALTY with swatches (`message-info` / `message-warning` / `message-penalty` tokens), recipient chips (`All` exclusive with drivers; roster name + connected dot; multi-select), textarea (`maxLength` 200, live counter). Recipients seed from the focused driver (else All) on open until the director picks; Enter sends, Shift+Enter newline; Send disabled when blank, no recipients or in flight. Penalty to All → `ConfirmDialog` (error stays in the dialog). Success clears the body (level + recipients kept) and posts `Sent to <name> / N drivers / All` + `· not delivered: <names>` for `offline`; failure → error notice. Esc inside the panel collapses it and is stopped there, so it never cancels a pick. All state is component-local.

## Directory map

```
src/
  main.tsx               → entry point
  App.tsx                → BrowserRouter routes
  index.css              → Tailwind import, font config, overlay keyframes
  pages/ControlPage.tsx  → race director dashboard (Tailwind, DESIGN.md)
  pages/DirectorPage.tsx → /control/director: ScaledMirror + director controls
  pages/OverlayPage.tsx  → OBS overlay (inline styles)
  hooks/useOverlayWS.ts  → shared WebSocket hook
  components/control/    → control page views (see DESIGN.md)
    ui/                  → design-system primitives (GlassCard, Button, Modal, …)
    AppTopBar.tsx        → top bar (setup / session), nav tabs, mode actions
    OverlaysPage.tsx     → panel cards (PanelCard, SlotCard); Standings card has Data source + Column (race/endurance only)
    standingsColumns.ts  → STANDINGS_COLUMNS labels (shared by Overlays tab + director)
    DriverPicker.tsx     → drawer for assigning a driver to a panel slot
    DriversPage.tsx      → roster (RosterCard, RosterRow) + NewDriver form
    SessionPage.tsx      → name, mode, track, shortcuts, metadata + delete session
    SessionName.tsx      → Session name card: draft + Save (Enter), Esc reverts; follows renames from other clients (WS roster) unless being edited
    SessionMode.tsx      → Session mode card (segmented switch; in endurance: duration, live remaining, Edit duration) + SessionInfo
    SetupPage.tsx        → no-session setup: optional session name + track + NewDriver + draft roster + create
    CountryField.tsx     → searchable country picker
    useOverlayPanels.ts  → overlay panel state + REST toggles
    LapCountInput.tsx    → laps input for the last laps panel (Overlays tab card + director tile)
    useKeyboardShortcuts.ts → Alt+1–9 panel toggles (PANEL_SHORTCUTS)
    useModeChange.tsx    → confirmed session-mode switching (`request(mode)`, `editDuration()`); endurance asks for the duration in the dialog
    EnduranceDuration.tsx → Hours + Minutes fields (DurationFields), draft parse/validate (1–MAX_ENDURANCE_MINUTES), default 60 min
    director/            → director page (see "Director page")
      constants.ts         → CameraView, CAMERA_KEY/ORDER/LABEL, TELEMETRY_CAMERAS, positionKey()
      DirectorContext.tsx  → DirectorProvider, useDirector(), useFocusedDriverId(), PickState
      ScaledMirror.tsx     → scaled, letterboxed Modern + non-scaled control layer, useMirrorScale()
      useDirectorActions.ts → leaderboard clicks, camera keys, driver telemetry linkage
      usePickMachine.ts    → panel grid tiles, picks, mutual exclusion, Esc, server sync
      CameraBar.tsx        → top-centre camera buttons
      PanelGrid.tsx        → centre 2×2 panel tiles + full-width Last laps tile (on air / picking / disabled hint)
      PickPrompt.tsx       → pending-pick banner under the camera bar
      PanelToggleBox.tsx   → standings / track map on-off box at the panel corner (`after` slot)
      StandingsColumnSwitch.tsx → race-only leaderboard column switch beside the Standings box
      MessageComposer.tsx  → bottom-left message composer → `api.sendMessage` (see "Director page")
  components/overlays/stencil/
    index.tsx            → STStencil shell (SWITCH-based panel visibility)
    STStandings.tsx      → top-left, 400px, lap counter + driver order
    STCurrentSector.tsx  → bottom-left, 620px, live sector timing comparison
    STCurrentSector/
      index.tsx            → main STCurrentSector export (UI only)
      useCurrentSector.ts  → data processing hook (phase machine, sector crossing)
      DriverSide.tsx       → single-driver side column (name + time + delta)
    STCarCompare.tsx     → bottom-right, 700px, telemetry side-by-side
    STCarCompare/
      index.tsx          → main STCarCompare export
      Side.tsx           → one driver's telemetry column
      InputBar.tsx       → throttle/brake progress bar
      TireTemp.tsx       → tire temperature cell
    STDriverTelemetry.tsx → top-right, 300px, single-driver throttle/brake/RPM
    STShowcase.tsx       → bottom-center, 560px, driver spotlight
    STSectorCompare.tsx  → sector time display (used by STCurrentSector)
    STPanelHeader.tsx    → shared panel header (accent bar + title + status)
    Badge.tsx            → shared clip-pathed pill badge
    tokens.ts            → ST colors, FONT, clips, stripes, sectorColor()
  components/overlays/modern/  → Modern overlay (2560×1440, inline styles; not fully mapped here)
    index.tsx            → Modern shell; builds leaderboard entries (race column / best lap)
    Leaderboard.tsx      → leaderboard rows (`LeaderboardEntry`, memo'd with `sameEntries`)
    InputTelemetry.tsx   → input trace panel (see "Input telemetry panel"); parts in input-telemetry/
    LastLaps.tsx         → last N laps comparison table (see "Last laps panel")
    FastestLap.tsx       → top-centre fastest lap notice (see "Fastest lap notice"); detection in useFastestLapNotice.ts
    MessageNotice.tsx    → top-centre director message notice (see "Message notice"); hold timing in useMessageNotice.ts
    TrackMap.tsx         → top-right track map: an arrow per car (no name tags; `overlayState.focus` driver red and drawn on top, else the leader) rotated to `telemetry.heading` (relay-computed, friz-telemetry's heading logic); centerline direction when the relay doesn't send it
    standingsDetail.ts   → formatDetail(): race-mode box text + unit per standings column; columnTitle(): header label
    WipeSwapText.tsx     → right-aligned text that wipes to its new value (leaderboard column title, last laps cells)
    styles.ts            → Modern style objects (incl. leaderboard `gapUnit`), RACE_NAME, shared fills
    results/             → /result/* pages (see "Results pages")
      ResultsBoard.tsx     → header, paging, columns, rows (Modern wipes)
      QualifyingResults.tsx / RaceResults.tsx → data → ResultRow[]
      paging.ts            → paginate() (14/page), splitColumns() (7 per column, ≤7 → one)
      styles.ts            → results box sizes, position cell/slash, gap box
  hooks/
    useOverlayWS.ts     → shared WebSocket hook
    useClickOutside.ts  → click-outside-to-close helper
    useGearInfo.ts      → gear shift indicator logic
    useRPMInfo.ts       → RPM calculations (pct of max + alert range)
  lib/
    api.ts               → REST client (+ directorCommand) + wsUrl()
    utils.ts             → formatters, converters, roster/position/photos helpers
    carList.ts           → 565 cars static data
    countryList.ts       → 173 countries static data
  types/index.ts         → all TypeScript types
assets/car_thumbnails/   → 565 PNGs named car{ID}.png (not yet referenced)
```
