import { useId } from "react";
import { accountFocus } from "@/components/auth/account-shell";

export type CeremonyOption = { id: string; name: string; startsAt: string };

export function CeremonyCheckboxes({ ceremonies, timeZone, legend, disabled, defaultSelected = [], selection, error }: {
  ceremonies: CeremonyOption[];
  timeZone: string;
  legend: string;
  disabled: boolean;
  defaultSelected?: string[];
  selection?: { ids: string[]; onChange: (id: string, checked: boolean) => void };
  error?: string;
}) {
  const errorId = useId();
  const eventDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone });

  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-3" tabIndex={error ? -1 : undefined}
      aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {ceremonies.length === 0 && <p className="text-sm text-text-secondary">Add a ceremony in Events to assign it here.</p>}
      {ceremonies.map(({ id, name, startsAt }) => (
        <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
          <input type="checkbox" name="invitedEventIds" value={id}
            {...(selection ? {
              checked: selection.ids.includes(id),
              onChange: (event) => selection.onChange(id, event.target.checked),
            } : { defaultChecked: defaultSelected.includes(id) })}
            className={`mt-1 size-4 shrink-0 accent-primary ${accountFocus}`} />
          <span className="min-w-0 text-sm wrap-anywhere">
            <strong>{name}</strong>
            <time className="block text-text-secondary" dateTime={startsAt}>{eventDate.format(new Date(startsAt))}</time>
          </span>
        </label>
      ))}
      {error && <p id={errorId} className="text-sm text-primary">{error}</p>}
    </fieldset>
  );
}
