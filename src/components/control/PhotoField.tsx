import { useRef, type ChangeEvent } from "react";
import { Icon, cx, focusRing, stateTransition } from "./ui";

/**
 * Square driver-photo picker for the Add driver card. Empty: person icon +
 * "Upload"; once a name is typed: the initials + "Change"; with a photo: the
 * image (hover shows "Change") plus a "Remove photo" link underneath.
 * Reads the picked file as a data URL, like `ui/PhotoUpload` on `/control`.
 */
export function PhotoField({
  value,
  initials,
  onChange,
  className,
}: {
  value: string | null;
  initials?: string;
  onChange: (base64: string | null) => void;
  className?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onChange(ev.target?.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (
    <div className={cx("flex shrink-0 flex-col items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        aria-label={value ? "Change photo" : "Upload photo"}
        className={cx(
          "group relative flex h-24 w-24 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-ui",
          stateTransition,
          focusRing,
          value
            ? "bg-white/[0.05]"
            : initials
              ? "bg-white/[0.07] text-on-surface hover:bg-white/[0.11]"
              : "bg-white/[0.05] text-on-surface-muted hover:bg-white/[0.09] hover:text-on-surface",
        )}
      >
        {value ? (
          <>
            <img src={value} alt="Driver portrait" className="h-full w-full object-cover" />
            <span
              className={cx(
                "absolute inset-0 flex items-center justify-center bg-scrim/60 font-body text-label-sm text-on-surface opacity-0 group-hover:opacity-100",
                stateTransition,
              )}
            >
              Change
            </span>
          </>
        ) : initials ? (
          <>
            <span className="font-body text-headline-lg leading-none text-on-surface">{initials}</span>
            <span className="font-body text-label-sm text-on-surface-muted">Change</span>
          </>
        ) : (
          <>
            <Icon name="person" size={22} />
            <span className="font-body text-label-sm">Upload</span>
          </>
        )}
      </button>

      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className={cx(
            "rounded-ui-sm font-body text-label-sm text-on-surface-muted hover:text-destructive",
            stateTransition,
            focusRing,
          )}
        >
          Remove photo
        </button>
      )}

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}
