"use client";

import { ArrowRight, Minus, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { showcaseCouple, themeShowcase, type weddingThemes } from "@/config/themes";

function PreviewDialog({ label, accessibleLabel, title, className, children }: {
  label: ReactNode;
  accessibleLabel: string;
  title: string;
  className: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button type="button" aria-label={accessibleLabel} className={className} onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} aria-labelledby={titleId} className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-3xl border border-border bg-bg-canvas p-5 text-text-primary shadow-2xl backdrop:bg-text-primary/65 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
          <button type="button" aria-label="Close preview" className="grid size-11 shrink-0 place-items-center rounded-full border border-border text-primary hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
        </div>
        {children}
      </dialog>
    </>
  );
}

const dayInMilliseconds = 86_400_000;

export function DemoCountdown({ weddingDate }: { weddingDate: string }) {
  const [days, setDays] = useState<number | null>(null);

  useEffect(() => {
    // The sample wedding is in Udaipur, so the countdown changes at midnight in India.
    const weddingStart = Date.parse(`${weddingDate}T00:00:00+05:30`);
    const update = () => setDays(Math.ceil((weddingStart - Date.now()) / dayInMilliseconds));
    const initial = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 60_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [weddingDate]);

  let label = "Sample wedding";
  if (days !== null) {
    if (days > 0) label = `${days} ${days === 1 ? "day" : "days"} to go`;
    else if (days === 0) label = "Wedding day";
    else label = "Wedding has passed";
  }

  return <span className="shrink-0 rounded-full bg-bg-selected px-3 py-1.5 text-xs font-semibold text-primary tabular-nums">{label}</span>;
}

export function RsvpPreview() {
  const [attending, setAttending] = useState(true);
  const [guests, setGuests] = useState(2);
  const [message, setMessage] = useState("");
  const groupName = useId();
  const maximum = 4;
  const displayedGuests = attending ? guests : 0;
  const counterButton = "grid size-11 place-items-center rounded-full border border-border text-primary hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-35";

  function selectAttendance(value: boolean) {
    setAttending(value);
    setMessage("");
  }

  function changeGuests(change: number) {
    setGuests((current) => Math.min(maximum, Math.max(1, current + change)));
    setMessage("");
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      setMessage(attending ? `Preview saved for ${guests} ${guests === 1 ? "guest" : "guests"}.` : "Preview saved as unable to attend.");
    }} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Wedding &amp; pheras</legend>
        <div className="grid grid-cols-2 gap-2">
          {[{ label: "Attending", value: true }, { label: "Unable", value: false }].map(({ label, value }) => (
            <label key={label} className="cursor-pointer">
              <input className="peer sr-only" type="radio" name={groupName} checked={attending === value} onChange={() => selectAttendance(value)} />
              <span className="flex min-h-11 items-center justify-center rounded-xl border border-border px-1.5 py-2 text-sm font-medium peer-checked:border-primary peer-checked:bg-bg-selected peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Guests <span className="block text-xs font-normal text-text-secondary">Maximum {maximum}</span></p>
        <div role="group" aria-label="Guest count" className="flex items-center gap-2">
          <button type="button" aria-label="Remove one guest" disabled={!attending || guests <= 1} onClick={() => changeGuests(-1)} className={counterButton}><Minus size={16} aria-hidden="true" /></button>
          <output className="min-w-5 text-center font-semibold tabular-nums">{displayedGuests}</output>
          <button type="button" aria-label="Add one guest" disabled={!attending || guests >= maximum} onClick={() => changeGuests(1)} className={counterButton}><Plus size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <button type="submit" className="min-h-11 w-full rounded-full bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Save preview RSVP</button>
      <p role="status" className="min-h-5 text-xs leading-5 text-text-secondary">{message || "Interactive preview — try what your guests will see."}</p>
    </form>
  );
}

type WeddingTheme = (typeof weddingThemes)[number];

function ThemeArtwork({ theme, full = false }: { theme: WeddingTheme; full?: boolean }) {
  const themeStyle = {
    "--theme-banner-bg": theme.palette.background,
    "--theme-banner-text": theme.palette.text,
    "--theme-banner-accent": theme.palette.accent,
    "--theme-display-font": theme.displayFont,
    "--theme-monogram-style": theme.monogramStyle,
    "--theme-monogram-weight": theme.monogramWeight,
  } as CSSProperties;
  const [firstInitial, secondInitial] = showcaseCouple.initials;

  return (
    <div
      data-theme={theme.id}
      style={themeStyle}
      className={`wedding-theme-banner flex flex-col items-center justify-center px-4 text-center ${full ? "min-h-80 rounded-xl py-12" : "min-h-56 py-7"}`}
    >
      <p className="font-sans text-[10px] font-semibold tracking-[0.22em] uppercase">{themeShowcase.collectionLabel}</p>
      <p aria-hidden="true" className={`wedding-theme-monogram mt-3 leading-tight tracking-tight ${full ? "text-7xl" : "text-5xl"}`}>
        {firstInitial} <span className="wedding-theme-ampersand">&amp;</span> {secondInitial}
      </p>
      {full ? (
        <p className="mt-3 text-3xl leading-tight font-semibold">{showcaseCouple.name}</p>
      ) : (
        <h3 className="mt-3 text-xl leading-tight font-semibold">{theme.title}</h3>
      )}
      <p className="mt-1.5 text-sm leading-relaxed">{theme.tagline}</p>
    </div>
  );
}

export function ThemeCard({ theme }: { theme: WeddingTheme }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-bg-surface">
      <ThemeArtwork theme={theme} />
      <div className="flex flex-1 flex-col p-5">
        <p className="mb-4 min-h-12 text-sm leading-6 text-text-secondary">{theme.description}</p>
        <PreviewDialog
          label={<>{themeShowcase.previewLabel} <ArrowRight size={16} aria-hidden="true" /></>}
          accessibleLabel={`${themeShowcase.previewLabel}: ${theme.title}`}
          title={theme.title}
          className="mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-soft-button px-4 py-2 text-sm font-semibold text-soft-button-text hover:bg-soft-button-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ThemeArtwork theme={theme} full />
        </PreviewDialog>
      </div>
    </article>
  );
}

