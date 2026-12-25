# DESIGN.md — Control panel design guide

Calm, dark, frosted-glass control UI with one indigo accent. Built for a race director in a dim room who has to see what is on air at a glance and hit the same spot every time.

Source of truth, in order: the code (`src/index.css` `@theme`, `src/components/control/ui/`), then this file, then the original design export. Where the export and the code differ, the code wins (for example: radius class `rounded-ui`, glass blur 24px).

## Scope

- Applies to **`/control` only** — `src/pages/ControlPage.tsx`, `src/pages/DirectorPage.tsx` (`/control/director`) and everything under `src/components/control/`.
- Does **not** apply to the OBS overlays (`src/components/overlays/**`) — inline `style` props with `stencil/tokens.ts`, no Tailwind (see `AGENTS.md`).
- The overlays must not use the control tokens or `ui/` primitives, and the control page must not use theirs (`font-oswald`, `font-barlow`, `font-jetbrains`, `accent`, `leader`, `gain`, `loss`, `fastest`).

## Principles

1. **State changes appearance, never position.** Toggling, selecting, assigning or a driver going offline never re-sorts, resizes or shifts anything. Fixed card positions, fixed row heights. Reserve space for every state (see how `ToggleSwitch` reserves the width of both labels).
2. **One component, one layout.** Every instance of a component type has the same header, control position, padding and alignment. No one-off horizontal variants.
3. **One 12-column grid, grouped by content size.** Put cards with similar content volume in the same row; rows are equal height.
4. **Visual weight follows importance and frequency.** Live controls stand out. Rare or session-changing actions (`Move to race`, `Back to practice`) sit quietly in the top bar as secondary/ghost and are confirmed before they apply. Destructive actions are isolated, outlined and confirmed.
5. **One color, one meaning.** See [Color](#color). Never use a status or accent color as decoration.
6. **Controls change only what carries meaning.** A switch keeps its white thumb in both states; only track color and thumb position change. Choices make the whole row clickable.
7. **Max two surface levels.** Page canvas (level 1) + glass card / modal / drawer (level 2). Inside a card use spacing, hairlines or borderless tonal tiles — never nested bordered boxes, never dashed borders.
8. **No helper text.** Labels must explain themselves. No instructional sentences under controls.
9. **Sentence case** everywhere (`On air`, `Add driver`, `Delete session`, `No driver assigned`). Uppercase only for short status tags (`ONLINE`, `OFFLINE`, `WAITING`) and slot codes (`A`, `B`, `C`, `DRV`).
10. **Plain-text indices.** Slot codes and row numbers are plain text (`SlotTag`), never boxed. At most one placeholder graphic per empty item.

## Color

All tokens live in `@theme` in `src/index.css` and work with any color utility and opacity modifier (`bg-primary/[0.16]`, `border-destructive/40`).

### Surfaces and text

| Class name | Value | Use |
| --- | --- | --- |
| `surface` | `#0f1013` | App canvas (`AppBackground`). Also focus-ring offset color. |
| `surface-container` | `#181a1f` | Popover fill (`PopoverPanel`, at 95%). |
| `surface-elevated` | `#20232a` | Reserved; solid elevated fill when glass is not possible. |
| `glass` | `rgba(255,255,255,0.055)` | Card fill. |
| `glass-active` | `rgba(79,94,240,0.16)` | Card fill when on air / active. |
| `glass-raised` | `rgba(255,255,255,0.07)` | Modal and drawer fill. |
| `on-surface` | `#f4f4f6` | Primary text: titles, names, values. |
| `on-surface-muted` | `#bec2cc` | Secondary text: labels, metadata, inactive tabs, row actions, icons. |
| `on-surface-dim` | `#9196a1` | Placeholders and disabled text only. |
| `outline` | `#323640` | Solid outline where a translucent border can't be used. |

### Borders and dividers

| Class name | Value | Use |
| --- | --- | --- |
| `glass-border` | `rgba(255,255,255,0.13)` | Card border. |
| `glass-border-active` | `rgba(143,155,255,0.45)` | Active card border; selected `Tile` ring. |
| `glass-border-raised` | `rgba(255,255,255,0.14)` | Modal, drawer, popover border. |
| `hairline` | `rgba(255,255,255,0.08)` | Header dividers (card, modal, footer). |
| `hairline-soft` | `rgba(255,255,255,0.07)` | Row dividers (`RowList`). |
| `scrim` | `rgba(15,16,19,0.72)` | Modal / drawer backdrop. |

### Meaning colors — one meaning each

| Meaning | Class names | Values | Used for |
| --- | --- | --- | --- |
| Active / on air / selected / primary | `primary`, `primary-hover`, `primary-pressed`, `on-primary` | `#4f5ef0`, `#4352e0`, `#3a48cc`, `#ffffff` | Solid fill: the one primary action in a group, switch track when on, selected segment, `Tag tone="primary"`. Tints (`primary/[0.16]`) for selected rows and tiles. |
| Accent text on glass | `primary-text` | `#8f9bff` | Small indigo text and icons (`RowText accent`), active status dot, focus ring. Never put `primary` itself on small text. |
| Accent container | `primary-container` | `#1b2048` | Reserved; solid indigo-tinted background. |
| Online | `online` | `#34d399` | Online dot and label. |
| Waiting | `waiting` | `#fbbf24` | Waiting dot and label (session status). |
| Offline | `offline` | `#9ca3af` | Hollow grey ring dot. Offline is grey, never red. |
| Destructive / error | `destructive`, `destructive-fill`, `destructive-fill-hover` | `#ff6b6b`, `#d93a3a`, `#c53232` | Red text/icon/hover tint for delete and remove; solid fill only on a final confirm button; invalid input border and hint. |
| Driver message level | `message-info`, `message-warning`, `message-penalty` | `#9ca3af`, `#fbbf24`, `#ff9e9e` | Level swatches in the director message composer only (info / warning / penalty, what the driver's phone shows). Not status, not destructive. |

Rules:
- Only **one** solid `primary` element per group (the most important action or the active state).
- Red is for destructive actions and errors only — never decoration, never offline, never in the background glows.
- Don't add new hex values in components. If a value is missing, add a token to `@theme` with a single meaning.
- Neutral white tints (`bg-white/[0.04–0.12]`) are fine for hover, tracks and tonal tiles; they carry no meaning.

## Typography

Fonts are loaded in `index.html` (Google Fonts: Montserrat 400–800, Inter 400–700).

| Family class | Font | Use |
| --- | --- | --- |
| `font-headline` | Montserrat | Structural titles only: page titles, card headers, modal/drawer titles, `GT7` brand mark. |
| `font-body` | Inter | Everything else: names, values, labels, buttons, inputs, keycaps, IDs. |
| `font-title`, `font-label` | Inter | Aliases kept for parity with the design export. Prefer `font-body`. |

### Type scale

| Class | Size / line | Weight | Tracking | Pair with | Use |
| --- | --- | --- | --- | --- | --- |
| `text-headline-lg` | 24 / 30 | 600 | -0.3px | `font-headline` | Page title (`PageTitle`), `GT7` mark |
| `text-headline-md` | 17 / 22 | 600 | -0.1px | `font-headline` | Card, modal, drawer headers |
| `text-title-md` | 14 / 20 | 600 | 0 | `font-body` | Content titles in cards: driver, track, layout names |
| `text-body-md` | 14 / 20 | 500 | 0 | `font-body` | Body copy, metadata values |
| `text-body-sm` | 13 / 18 | 400 | 0 | `font-body` | Inputs, descriptions, secondary lines, empty states |
| `text-label-lg` | 13 / 18 | 600 | 0.1px | `font-body` | Buttons (md/lg), nav tabs, segmented control (md) |
| `text-label-md` | 12 / 16 | 500 | 0.1px | `font-body` | Switch labels, row actions, counts, small buttons |
| `text-label-sm` | 11 / 14 | 500 | 0.2px | `font-body` | Slot tags, status tags, keycaps, field labels, meta |

Rules:
- **`text-*` sets size, line height, tracking and weight but not the family.** Always pair it with a family class: `font-headline text-headline-md`, `font-body text-title-md`. (`AppBackground` sets `font-body` as the inherited default, but be explicit.)
- **No monospace anywhere.** No `font-mono`, no `font-jetbrains`, no `<kbd>`. Use `Keycap` for shortcuts.
- Numbers (times, counts, IDs, lengths, positions) use **`tabular-nums`**.
- Don't override weights with `font-semibold` etc.; pick the scale step that has the weight you need.
- Montserrat never appears inside card content.

## Radius

| Class | Value | Use |
| --- | --- | --- |
| `rounded-ui` | 6px | Every rectangular element: cards, buttons, inputs, switch track, rows, tiles, thumbs, tags, keycaps, modals, drawers, popovers. |
| `rounded-ui-sm` | 4px | Small inner parts: switch thumb, inline clear / remove buttons inside a field. |
| `rounded-full` | 9999px | Status dots (and the decorative background glows) only. |

Never use Tailwind's bare `rounded`, `rounded-sm`, `rounded-md`, `rounded-lg` on the control page — they are still Tailwind's defaults, not 6px. No pill shapes on rectangular controls.

## Spacing

One scale: **4 / 8 / 12 / 16 / 24** (plus 32 / 48 for large separation).

| Token class | Value | Tailwind equivalent |
| --- | --- | --- |
| `*-gutter-xs` | 4px | `*-1` |
| `*-gutter-sm` | 8px | `*-2` |
| `*-gutter-md` | 12px | `*-3` |
| `*-gutter-lg` | 16px | `*-4` |
| `*-gutter-xl` | 24px | `*-6` |
| `*-page` | 24px | `*-6` |

Works with any spacing utility (`p-gutter-lg`, `gap-gutter-md`, `px-page`). The primitives use the numeric equivalents; either is fine, but stay on the scale.

## Layout

- **App shell:** `AppBackground` (canvas + three soft glows: indigo top-left, slate centre, blue/teal bottom-right) → `TopBar` → `PageContainer`.
- **Top bar:** sticky, 64px, glass (`bg-white/[0.05]`, blur 24px, bottom border). Left: `BrandMark` + `NavTab`s (`Overlays`, `Drivers`, `Session`). Right: status indicators, then quiet secondary/ghost actions. Setup mode (no session) has no nav tabs.
- **Page container:** `<main>`, `max-w-[1200px]`, centred, `px-6 py-6`, `gap-6` between page title and grid.
- **Grid:** `Grid` = 1 column below `lg`, 12 columns at `lg`, 16px gap, `items-stretch` (equal-height rows). Children set `lg:col-span-*`.

| Screen | Spans |
| --- | --- |
| Overlays | Row 1: four compact single-control/single-slot cards `lg:col-span-3`. Row 2: three multi-slot cards `lg:col-span-4`. Below `lg`, row 1 uses `className="sm:grid-cols-2"` and row 2 `className="md:grid-cols-2"`. |
| Drivers | Roster `lg:col-span-7` + Add driver `lg:col-span-5` |
| Session | Mode + track `lg:col-span-7` + shortcuts `lg:col-span-5`; metadata + delete session `lg:col-span-12` |
| Setup | Track + add driver `lg:col-span-5` + roster `lg:col-span-7` |

Don't invent new spans without a content-size reason. Use spans from `3 | 4 | 5 | 7 | 12`.

**Director page** (`/control/director`) is the exception: no `AppBackground`/`TopBar`/`PageContainer`/`Grid`. Full-window `bg-surface`, a letterboxed `bg-surface-container` canvas box holding the scaled Modern overlay (`ScaledMirror`), and a **non-scaled control layer** over that box (`pointer-events-none`; each control adds `pointer-events-auto`, positioned at canvas coords × `useMirrorScale()` or by `left-1/2`/`top-1/2` centring). Its composites are built only from `ui/` primitives — `CameraBar` (`GlassCard` + `Button` primary/ghost), `PanelGrid` (custom tile buttons + `StatusDot`; the full-width Last laps tile has a `LapCountInput` beside its button), `PickPrompt` (`StatusDot` + `Keycap`, `waiting` colour), `PanelToggleBox` (`ToggleSwitch`; `after` slot for controls in the same strip), `StandingsColumnSwitch` (compact `SegmentedControl` tone `neutral` size `sm`, or a native `<select>` on mirrors under 1240px wide; race mode only), `MessageComposer` (bottom-left; collapsed ghost `Button` in a `GlassCard`, expanded 360px `GlassCard` with `CardHeader`, neutral `SegmentedControl`, compact `aria-pressed` recipient chips, `inputClasses` textarea, one primary `Send`) — plus a bottom-left notice toast. Never style the overlay itself from here.

## Glass surfaces

| Surface | Fill | Border | Blur | Shadow |
| --- | --- | --- | --- | --- |
| Card (`GlassCard`) | `bg-glass` | `border-glass-border` | `backdrop-blur-glass` (24px) | `shadow-glass` |
| Card, active / on air (`GlassCard active`) | `bg-glass-active` | `border-glass-border-active` | 24px | `shadow-glass-active` |
| Modal | `bg-glass-raised` | `border-glass-border-raised` | 24px | `shadow-modal` |
| Drawer | `bg-glass-raised` | `border-glass-border-raised` | 24px | `shadow-drawer` |
| Popover (`PopoverPanel`) | `bg-surface-container/95` | `border-glass-border-raised` | `backdrop-blur-xl` | `shadow-popover` |
| Top bar | `bg-white/[0.05]` | `border-white/[0.12]` (bottom) | 24px | `shadow-topbar` |

- Every glass shadow includes the `inset 0 1px 0 rgba(255,255,255,0.12–0.14)` top highlight edge — use the shadow tokens, don't hand-write shadows.
- Backdrops for modal and drawer: `bg-scrim` + `backdrop-blur-scrim` (12px). Never flat black.
- Inside a card: `RowList` hairlines, `border-b border-hairline` header dividers, or borderless tonal tiles (`bg-white/[0.04]`). No nested bordered boxes.

## Motion

| Token | Value | Use |
| --- | --- | --- |
| `duration-state-change` + `ease-state-change` | 120ms ease-out | Every hover, toggle, selection change. Use the `stateTransition` helper. |
| `duration-modal-enter` + `ease-modal-enter` | 200ms `cubic-bezier(0.2,0,0,1)` | Modal / drawer entrance. |
| `animate-modal-in` | 200ms fade + 8px rise + scale 0.985→1 | `Modal` |
| `animate-drawer-in` | 200ms fade + 24px slide from right | `Drawer` |
| `animate-scrim-in` | 200ms fade | Backdrops |
| `animate-popover-in` | 120ms fade + 4px drop | `PopoverPanel` |
| `animate-state-in` | 120ms fade | Content appearing in place |

- Animate color, opacity and transform only — never layout properties.
- Entrance animations carry `motion-reduce:animate-none`; do the same for any new animation.

## Components

All primitives are exported from `src/components/control/ui` (`import { … } from "./ui"` inside `src/components/control/`). Use them instead of re-styling raw elements. Read the source when in doubt.

### Layout

| Component | For | Key props |
| --- | --- | --- |
| `AppBackground` | Canvas + glows; wraps the whole app, sets `font-body text-on-surface` | `className?` |
| `TopBar` | Sticky 64px glass bar in the 1200px shell | `left`, `right?` |
| `BrandMark` | `GT7` + muted suffix | `suffix?` (default `Overlay`) |
| `NavTab` | Top-bar view tab, `aria-current="page"` when active | `active?`, `count?` |
| `VerticalDivider` | Thin separator between top-bar groups / meta items | `tall?` |
| `PageContainer` | `<main>` page column | `className?` |
| `PageTitle` | Montserrat headline-lg `<h1>` | `right?` |
| `Grid` | The 12-column card grid | `className?` |

### Cards

| Component | For | Key props |
| --- | --- | --- |
| `GlassCard` | Level-2 card, flex column | `as?` (`section` default), `active?` (on-air tint), `padding?` `md` 24px / `sm` 16px / `none`, `gap?` (default `gap-4`) |
| `CardHeader` | Montserrat headline-md title + optional subtitle + right slot + hairline | `title`, `subtitle?`, `right?` (rendered label-md muted tabular-nums), `divider?` (default true), `muted?` (dims title, off air) |

`InfoCard` (`control/InfoCard.tsx`) is a convenience wrapper = `GlassCard` + `CardHeader`.

### Buttons

| Component | For | Key props |
| --- | --- | --- |
| `Button` | All text buttons | `variant?` `primary \| secondary \| ghost \| destructive \| confirm` (default `secondary`), `size?` `sm \| md \| lg` (default `md`), `fullWidth?`, `leadingIcon?`, `trailingIcon?` |
| `buttonClasses()` | Button look on `<a>` / router links | same options as `Button` |
| `IconButton` | 32px square ghost icon button | `icon`, `label` (required, becomes `aria-label` + `title`), `tone?` `default \| destructive`, `iconSize?` |

| Variant | Look | Use |
| --- | --- | --- |
| `primary` | Solid indigo, white text | The one most important action in a group (`Create session`). |
| `secondary` | White tint, 1px border | Standalone / top-bar actions (`Open`, `Move to race`). |
| `ghost` | Transparent, muted text | Quiet in-card and header actions (`Back to practice`). |
| `destructive` | Outlined, red text, red tint on hover | `Delete session`, remove. |
| `confirm` | Solid red, white text | Final confirmation of a destructive action only. |

Sizes: `sm` = top bar (label-md), `md` = default (label-lg), `lg` = full-width card CTAs (`Add driver`). All variants carry a 1px border (transparent where unseen) so heights match.

### Controls

| Component | For | Key props |
| --- | --- | --- |
| `ToggleSwitch` | Binary on/off (panel on air), `role="switch"` | `checked`, `onChange(next)`, `label` (accessible name, e.g. `Toggle Standings`), `showStateLabel?` (default true), `onLabel?` `On air`, `offLabel?` `Off air`, `disabled?` |
| `SegmentedControl<T>` | One-of-N choice, `role="radiogroup"` | `options: {value, label, disabled?}[]`, `value`, `onChange`, `label`, `tone?` `primary` (Session mode) / `neutral` (in-card settings such as Standings source and column), `size?` `md \| sm`, `disabled?`, `className?`. Layout tweaks go through `className` with important utilities, not a primitive change: the Standings **Column** control lays its five options out 3 + 2 (`grid-cols-6!` + `col-span-2`/`col-span-3`) in the narrow card; the director's column switch collapses it to auto-width segments to fit a 28px strip |

### Status

| Component | For | Key props |
| --- | --- | --- |
| `StatusDot` | Bare dot | `status` `online \| waiting \| offline \| active` |
| `StatusIndicator` | Dot + text | `status`, `label?`, `size?` `sm` (uppercase tag in rows: `ONLINE`) / `md` (sentence case in top bar: `Online`), `tone?` `status` / `muted`, `children?` (muted suffix, e.g. `· Race`) |

### Inputs and pickers

| Component | For | Key props |
| --- | --- | --- |
| `TextField` | Label + input (+ hint) | `label?`, `hint?`, `invalid?`, `search?` (leading magnifier, `type="search"`), `after?` (e.g. dropdown), `containerClassName?`; forwards ref to `<input>` |
| `inputClasses()` | Input look for raw `<input>` / `<textarea>` | `invalid?`, `withIcon?` |
| `FieldLabel` | Muted label-sm label | `htmlFor?` |
| `PopoverPanel` | Dropdown surface (you position it) | `className?` |
| `OptionRow` | One option in a popover | `highlighted?`, `trailing?` |

### Modal and drawer

| Component | For | Key props |
| --- | --- | --- |
| `Modal` | Centred dialog (track selector, layout selector) | `open`, `onClose`, `title`, `subtitle?`, `onBack?`, `backLabel?`, `footer?`, `size?` `sm` 448px / `md` 768px / `lg` 1024px |
| `Drawer` | Right-side 440px dialog (driver picker) | same as `Modal`, no `size` |
| `ConfirmDialog` | `Modal size="sm"` asking before a destructive or session-wide change | `open`, `title`, `message`, `confirmLabel`, `busyLabel?`, `tone?` `destructive` (solid red `confirm` button) / `primary`, `busy?`, `error?`, `confirmDisabled?`, `children?` (input under the message, e.g. the endurance Hours/Minutes fields), `onConfirm`, `onCancel` |
| `useEscapeKey` | Escape-to-close for custom popovers | `(onClose, active?)` |

### Rows and lists

| Component | For | Key props |
| --- | --- | --- |
| `RowList` | Vertical list with `hairline-soft` dividers | — |
| `Row` | Static row (roster entry, shortcut line) | `trailing?`, `padding?` `sm \| md` |
| `ClickableRow` | Whole-row button with hover tint | `action?` (muted word), `trailing?`, `selected?` (indigo tint, `aria-pressed`), `padding?` `sm` track rows / `md` panel slots / `lg` drawer rows, `bleed?` (default true; `false` inside a drawer) |
| `RowAction` | The muted action word | — |
| `RowText` | Stacked row text | `title` (title-md), `eyebrow?`, `accent?` (indigo text), `subtitle?`, `meta?` (tabular-nums), `description?`, `muted?` |
| `SlotTag` | Plain-text slot code / index (`A`, `DRV`, `1`) | `className?` (width) |
| `Thumb` | 6px-radius thumbnail well | `size?` `sm` 36 / `md` 40 / `lg` 56 / `xl` 64 / `2xl` 80, `tone?` `default \| empty \| canvas` |

### Misc

| Component | For | Key props |
| --- | --- | --- |
| `Keycap` | Shortcut chip (`Alt + 1`), Inter, tabular-nums | — |
| `Tag` | Small chip | `tone?` `primary` (solid indigo) / `neutral` |
| `MetaItem` | Caption over value (Session ID, Created) | `label`, `value` |
| `EmptyState` | Centred icon + muted message, fills remaining card height | `icon?` |
| `Tile` | Borderless tonal tile button (track grid, layout cards) | `selected?` (indigo tint + ring), `padding?` `sm \| md` |
| `Icon` | Inline SVG icon (no icon font is loaded) | `name`, `size?` (default 18) |
| `cx`, `focusRing`, `stateTransition` | Class helpers | — |

Icon names: `close`, `person`, `personAdd`, `group`, `search`, `map`, `route`, `block`, `arrowBack`, `arrowForward`, `openInNew`, `plus`, `check`, `chevronDown`, `upload`, `message`. Add a new icon to `ui/Icon.tsx` only when needed; don't change existing paths.

### Usage rules

- **Modal and Drawer are portaled** to `document.body`. `backdrop-filter` on a glass parent breaks `position: fixed`, so never hand-roll a fixed overlay inside a card. Both close on Escape and backdrop click, focus the panel on open and restore focus on close.
- **Driver picker:** the drawer title is `<Panel title> · Slot A|B|C` for compare slots and `<Panel title> · Driver` for single-driver (`DRV`) panels; it opens with the slot's current driver (or `None`) marked `SELECTED`. When the slot can't be cleared yet (see [Slot order](#slot-order)), the `None` row is disabled and its description reads `Clear slot B first` instead of `Clear slot` (`DriverPicker clearDisabledReason`).
- **Row actions:** use `ClickableRow` with `action="Assign"` (empty slot), `"Select"` (nothing chosen yet), or `"Change"` (filled). The whole row is the target; no separate small button inside it.
- **Destructive:** `Button variant="destructive"` or `IconButton tone="destructive"` (roster remove). Keep destructive actions isolated (e.g. its own full-width bottom row). Solid red `confirm` only on the final confirmation step.
- **Switch:** only for on/off state that applies immediately (panel on air). The thumb stays white; label width is reserved so nothing shifts. Not for choosing between named options — use `SegmentedControl`.
- **Status indicators vs action buttons:** status is a borderless dot + text and is never clickable. Actions are always `Button`/`IconButton` with a fill, border or hover tint. Don't style status like a button or a button like a status.
- **Off-air cards** keep their exact layout; only `GlassCard active` and `CardHeader muted` change.
- **Pickers:** select options with `onMouseDown` + `preventDefault()` to avoid input blur races; position `PopoverPanel` yourself.
- **Custom buttons** use `enabled:hover:` / `enabled:active:` so disabled controls don't react, plus `focusRing` and `stateTransition`.
- **Empty states:** one placeholder (`EmptyState` or an empty `Thumb`) and a short sentence-case line — no instructions.

### Confirmations

- Use `ConfirmDialog` for **destructive** actions (`Delete session`, `tone="destructive"`) and **session-wide** changes that affect everyone watching (every mode change, from the top bar or the Session mode card, `tone="primary"`). Panel toggles, slot assignments and other per-panel changes apply immediately without one.
- Copy: a question title (`Delete this session?`, `Switch to race?`), one sentence of consequence (`This removes the roster and overlay state for everyone. It can't be undone.`), and a confirm button that repeats the verb (`Delete session`, `Switch to race`) — never `OK` / `Yes`. Busy label is the verb in progress (`Deleting…`, `Switching…`).
- Focus lands on `Cancel`, so Enter never confirms by accident. Escape, backdrop and ✕ cancel; all three, and both buttons, are ignored while `busy`.
- Nothing changes until the server accepts it — no optimistic flip (the segmented control stays on the current mode while the dialog is open). On failure the error is shown **inside** the dialog and it stays open for a retry; don't also show an inline error on the page.
- Mode changes go through `useModeChange` (`control/useModeChange.tsx`), which owns the pending mode, the API call and the dialog; render its `dialog` in the caller.

### Slot order

Multi-slot panels (`Sector compare`, `Car telemetry`, `Fuel compare`, `Last laps`) map slot A/B/C to `driverIds[0/1/2]`, and the relay rejects holes, so slots are positional:

- Slots fill **A → B → C**. Only a filled slot or the next empty one can be assigned; a later empty slot renders disabled with `Assign A first` (`SlotData.waitingFor`) and no action word.
- Slots clear **from the last filled one back**. Clearing an earlier slot is refused (`Clear slot B before slot A` in the page error banner); the picker prevents it up front by disabling `None`.
- **Never move a driver between slots** to close a gap. Every driver stays in the slot it was assigned to (`nextSlotIds` in `useOverlayPanels.ts`).

### Keyboard shortcuts

- `Alt + 1`–`9` toggle the panels in Overlays page order: Standings, Driver telemetry, Driver showcase, Track map, Sector compare, Car telemetry, Fuel compare, Input telemetry, Last laps.
- `PANEL_SHORTCUTS` in `useKeyboardShortcuts.ts` is the single source for both the listener and the Session page's shortcuts card. Add or reorder shortcuts there only; match on `KeyboardEvent.code` (`Digit1`…), since macOS Option changes `key`.
- Ignored while typing (input, select, textarea, contenteditable), while any `[role="dialog"]` is open (modal, drawer, `ConfirmDialog`), when there is no session, on key repeat, and with Ctrl / Meta / Shift held.
- Director page: no `Alt` shortcuts; only `Esc` (cancel a pending pick / close fuel compare or last laps), with the same typing/dialog guards. Shift+click on a leaderboard row always focuses the driver.

## Accessibility

- **Contrast (WCAG AA):** normal text ≥ 4.5:1; large text, switch tracks, input borders and focus rings ≥ 3:1. Use `primary-text` (`#8f9bff`), not `primary`, for small indigo text on glass. `on-surface-dim` is for placeholders/disabled only.
- **Focus ring:** `focusRing` = 2px `primary-text` outline, 2px offset, `focus-visible` only. Inputs use the ring equivalent (`ring-2 ring-primary-text ring-offset-2 ring-offset-surface`). Every interactive element must show it; never remove outlines without a replacement.
- **Roles used by the primitives:**
  - `ToggleSwitch`: `role="switch"` + `aria-checked` + `aria-label`.
  - `SegmentedControl`: `role="radiogroup"` + `aria-label`, segments `role="radio"` + `aria-checked`.
  - `Modal` / `Drawer` / `ConfirmDialog`: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` → title. `ConfirmDialog` errors use `role="alert"`.
  - `NavTab`: `aria-current="page"` when active.
  - `ClickableRow`, `Tile`: `aria-pressed` when selected.
  - `TextField`: `aria-invalid` when invalid; label tied via `htmlFor`/`id`.
  - `IconButton`: required `label` → `aria-label` and `title`.
  - `Icon`, `StatusDot`, decorative glows: `aria-hidden`.
- Use real `<button>`s for anything clickable (all primitives do). Keyboard shortcuts (`Alt+1`–`9`, see [Keyboard shortcuts](#keyboard-shortcuts)) are shown with `Keycap`.
- Respect reduced motion (`motion-reduce:animate-none`).

## Do / Don't

**Do**
- Use `ui/` primitives and `@theme` tokens; add a token before adding a hex value.
- Keep positions and row heights fixed across every state.
- Place cards on the one 12-column grid, grouped by content size, equal height per row.
- Give each group at most one solid indigo element.
- Pair every `text-*` with `font-headline` or `font-body`; use `tabular-nums` for numbers.
- Use `rounded-ui` / `rounded-ui-sm`; `rounded-full` only for dots.
- Make row choices whole-row `ClickableRow`s with `Assign` / `Select` / `Change`.
- Keep rare session actions quiet (secondary/ghost) and destructive actions outlined and isolated.
- Confirm destructive and session-wide changes with `ConfirmDialog`; show their errors inside it.
- Write labels in sentence case; uppercase only for status tags and slot codes.
- Check AA contrast and a visible focus ring on every new control.

**Don't**
- Use monospace, `font-mono`, `font-jetbrains` or `<kbd>`.
- Use Montserrat inside card content.
- Use red for decoration, offline or anything not destructive/error.
- Use bare `rounded`, `rounded-sm`, `rounded-md`, `rounded-lg`, or pill shapes on rectangles.
- Nest bordered boxes inside cards, or use dashed borders; no third surface level.
- Box slot codes or indices; no duplicate placeholder graphics.
- Add helper or instructional text under controls.
- Change the switch thumb color, or resize/reorder anything on state change.
- Hand-roll fixed overlays inside glass cards — use `Modal` / `Drawer`.
- Fill compare slots out of order, leave holes, or shift drivers between slots.
- Use these tokens in the OBS overlays, or overlay tokens here.
