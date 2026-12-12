import { useId, useState, type FormEvent } from "react";
import { CountryField } from "./CountryField";
import { PhotoField } from "./PhotoField";
import { Button, CardHeader, GlassCard, TextField, cx } from "./ui";

export function NewDriver({
  onAdd,
  title = "Add driver",
  className,
}: {
  onAdd: (name: string, country: string, photoBase64: string | null, psnId: string) => void;
  /** Card title; Setup shows "2. Add driver". */
  title?: string;
  className?: string;
}) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState<string | null>(null);
  const [psnId, setPsnId] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  /** Show "required" hints only after the first add attempt. */
  const [attempted, setAttempted] = useState(false);
  const formId = useId();

  const nameMissing = attempted && !name.trim();
  const countryMissing = attempted && !country;

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!name.trim() || !country) {
      setAttempted(true);
      return;
    }
    onAdd(name.trim(), country, photo, psnId.trim());
    setName("");
    setCountry(null);
    setPsnId("");
    setPhoto(null);
    setAttempted(false);
  };

  const initials = name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <GlassCard as="section" gap="gap-6" className={cx("h-full justify-between", className)}>
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <CardHeader title={title} />
        <div className="flex items-start gap-4">
          <PhotoField value={photo} initials={initials || undefined} onChange={setPhoto} />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <TextField
              label="Name"
              placeholder="M. Lastname"
              value={name}
              onChange={(e) => setName(e.target.value.toUpperCase())}
              autoComplete="off"
              invalid={nameMissing}
              hint={nameMissing ? "Enter a name" : undefined}
            />
            <TextField
              label="PSN ID"
              placeholder="PSN_ID (optional)"
              value={psnId}
              onChange={(e) => setPsnId(e.target.value)}
              autoComplete="off"
            />
            <CountryField
              value={country}
              onChange={setCountry}
              invalid={countryMissing}
              hint={countryMissing ? "Choose a country" : undefined}
            />
          </div>
        </div>
      </form>
      <Button type="submit" form={formId} variant="primary" size="lg" fullWidth>
        + Add driver
      </Button>
    </GlassCard>
  );
}
