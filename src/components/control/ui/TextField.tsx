import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cx, stateTransition } from "./cx";
import { Icon } from "./Icon";

/** Class string for the design's text input (use on raw `<input>`/`<textarea>`). */
export function inputClasses({ invalid = false, withIcon = false, className }: { invalid?: boolean; withIcon?: boolean; className?: string } = {}): string {
  return cx(
    "w-full rounded-ui border bg-white/[0.05] py-2 font-body text-body-sm text-on-surface placeholder:text-on-surface-dim",
    "focus:bg-white/[0.07] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
    "disabled:cursor-not-allowed disabled:opacity-50",
    stateTransition,
    invalid ? "border-destructive/60 focus:border-destructive" : "border-white/[0.12] focus:border-primary-text/45",
    withIcon ? "pl-9 pr-3" : "px-3",
    className,
  );
}

/** Muted label-sm field label. */
export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="font-body text-label-sm text-on-surface-muted">
      {children}
    </label>
  );
}

export type TextFieldProps = {
  label?: ReactNode;
  /** Small text under the input; turns red when `invalid`. */
  hint?: ReactNode;
  invalid?: boolean;
  /** Show a leading search icon. */
  search?: boolean;
  /** Content rendered right after the input inside the field column (e.g. a dropdown). */
  after?: ReactNode;
  containerClassName?: string;
} & InputHTMLAttributes<HTMLInputElement>;

/**
 * Label + input stacked with 6px gap. `search` adds the leading magnifier and
 * defaults `type="search"`. Forwards its ref to the `<input>`.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, invalid = false, search = false, after, className, containerClassName, type, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const input = (
    <input
      ref={ref}
      id={inputId}
      type={type ?? (search ? "search" : "text")}
      aria-invalid={invalid || undefined}
      className={inputClasses({ invalid, withIcon: search, className })}
      {...rest}
    />
  );
  return (
    <div className={cx("flex flex-col gap-1.5", containerClassName)}>
      {label && <FieldLabel htmlFor={inputId}>{label}</FieldLabel>}
      {search ? (
        <span className="relative flex items-center">
          <Icon name="search" className="pointer-events-none absolute left-3 text-on-surface-muted" />
          {input}
        </span>
      ) : (
        input
      )}
      {after}
      {hint && (
        <span className={cx("font-body text-label-sm", invalid ? "text-destructive" : "text-on-surface-muted")}>{hint}</span>
      )}
    </div>
  );
});
