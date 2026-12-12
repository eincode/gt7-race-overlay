import { useState, type CSSProperties } from "react";

/**
 * Country flag as an image rather than emoji: OBS on Windows renders flag
 * emoji as two letters. With no code, or a code with no flag, it shows
 * `placeholderStyle` as a blank flag when given, and nothing otherwise.
 */
export function Flag({
  country,
  style,
  placeholderStyle,
}: {
  country: string;
  style: CSSProperties;
  placeholderStyle?: CSSProperties;
}) {
  // Remember which code failed, so a new code gets a fresh try.
  const [failed, setFailed] = useState<string | null>(null);
  if (!country || failed === country) {
    return placeholderStyle ? <span style={{ ...style, ...placeholderStyle }} /> : null;
  }
  return (
    <img
      src={`https://flagcdn.com/h40/${country.toLowerCase()}.png`}
      alt={country}
      style={style}
      onError={() => setFailed(country)}
    />
  );
}
