import { useCallback, useId, useRef, useState, type KeyboardEvent } from "react";
import { useClickOutside } from "../../hooks/useClickOutside";
import { COUNTRY_LIST, countryFlag, type Country } from "../../lib/countryList";
import { FieldLabel, Icon, OptionRow, PopoverPanel, TextField, cx, focusRing, stateTransition } from "./ui";

/** Cap on rendered results. */
const MAX_RESULTS = 40;

function matches(c: Country, q: string): boolean {
  const query = q.toLowerCase();
  return c.name.toLowerCase().includes(query) || c.code.toLowerCase().startsWith(query);
}

/**
 * Country search field for the control page: label + input with the results
 * in a PopoverPanel underneath. Filters by name or code prefix once something
 * is typed, caps at 40 results, picks with `onMouseDown` so the input never
 * blurs first, plus arrow-key/Enter selection. `value` is an ISO 3166-1
 * alpha-2 code.
 */
export function CountryField({
  value,
  onChange,
  label = "Country",
  invalid = false,
  hint,
}: {
  value: string | null;
  onChange: (code: string | null) => void;
  label?: string;
  invalid?: boolean;
  hint?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const listId = useId();

  const selected = value ? (COUNTRY_LIST.find((c) => c.code === value) ?? null) : null;

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);
  useClickOutside(containerRef, close);

  const filtered = query.trim().length >= 1 ? COUNTRY_LIST.filter((c) => matches(c, query)).slice(0, MAX_RESULTS) : [];
  const showList = open && query.trim().length >= 1;
  const activeIndex = Math.min(highlight, Math.max(filtered.length - 1, 0));

  function select(c: Country) {
    onChange(c.code);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  function clear() {
    onChange(null);
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      // Don't submit the surrounding form while choosing a country.
      e.preventDefault();
      const pick = filtered[activeIndex];
      if (pick) select(pick);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }

  return (
    <div ref={containerRef} className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <div className="relative">
        <TextField
          ref={inputRef}
          id={inputId}
          value={selected ? `${countryFlag(selected.code)}  ${selected.name}` : query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(0);
            if (selected) onChange(null);
            setOpen(true);
          }}
          onFocus={() => {
            if (!selected) setOpen(true);
          }}
          onClick={() => {
            if (selected) {
              onChange(null);
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search country…"
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          invalid={invalid}
          className={selected ? "pr-9" : undefined}
        />
        {selected && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear country"
            className={cx(
              "absolute inset-y-0 right-1 my-auto flex h-7 w-7 items-center justify-center rounded-ui-sm text-on-surface-muted hover:bg-white/[0.08] hover:text-on-surface",
              stateTransition,
              focusRing,
            )}
          >
            <Icon name="close" size={14} />
          </button>
        )}

        {showList && (
          <PopoverPanel className="absolute inset-x-0 top-full z-50 mt-1">
            <div id={listId} role="listbox" className="max-h-56 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="px-3 py-2 font-body text-body-sm text-on-surface-muted">
                  No countries match "{query}"
                </p>
              ) : (
                filtered.map((c, i) => (
                  <OptionRow
                    key={c.code}
                    role="option"
                    aria-selected={i === activeIndex}
                    tabIndex={-1}
                    highlighted={i === activeIndex}
                    trailing={c.code}
                    onMouseEnter={() => setHighlight(i)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      select(c);
                    }}
                  >
                    <span aria-hidden="true" className="shrink-0 text-base leading-none">
                      {countryFlag(c.code)}
                    </span>
                    <span className="truncate">{c.name}</span>
                  </OptionRow>
                ))
              )}
              {filtered.length === MAX_RESULTS && (
                <p className="mt-1 border-t border-hairline-soft px-3 pb-1 pt-2 font-body text-label-sm text-on-surface-muted">
                  Showing the first {MAX_RESULTS}. Keep typing to narrow.
                </p>
              )}
            </div>
          </PopoverPanel>
        )}
      </div>
      {hint && (
        <span className={cx("font-body text-label-sm", invalid ? "text-destructive" : "text-on-surface-muted")}>{hint}</span>
      )}
    </div>
  );
}
