"use client";

import { ArrowRight, Minus, Plus } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Drawer } from "@/components/ui/drawer";
import { showcaseCouple, themeShowcase, type weddingThemes } from "@/config/themes";

function PreviewDialog({ label, accessibleLabel, title, className, children }: {
  label: ReactNode;
  accessibleLabel: string;
  title: string;
  className: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" aria-label={accessibleLabel} className={className} onClick={() => dialog.current?.showModal()}>{label}</button>
      <Drawer dialogRef={dialog} title={title}>
        {children}
      </Drawer>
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

const previewEvents = [
  { id: "mehendi", label: "Mehendi", date: "18 Feb" },
  { id: "sangeet", label: "Sangeet", date: "19 Feb" },
  { id: "wedding", label: "Wedding & pheras", date: "20 Feb" },
] as const;

type PreviewEventId = (typeof previewEvents)[number]["id"];

export function RsvpPreview() {
  const [selectedEvent, setSelectedEvent] = useState<PreviewEventId>("wedding");
  const [responses, setResponses] = useState<Record<PreviewEventId, { attending: boolean; guests: number }>>({
    mehendi: { attending: true, guests: 2 },
    sangeet: { attending: true, guests: 2 },
    wedding: { attending: true, guests: 2 },
  });
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const groupName = useId();
  const noteId = useId();
  const tabsId = useId();
  const tabs = useRef<Partial<Record<PreviewEventId, HTMLButtonElement | null>>>({});
  const maximum = 4;
  const activeEvent = previewEvents.find((event) => event.id === selectedEvent) ?? previewEvents[2];
  const { attending, guests } = responses[selectedEvent];
  const displayedGuests = attending ? guests : 0;
  const counterButton = "grid size-10 place-items-center rounded-full border border-border text-primary hover:bg-bg-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-35";

  function selectEvent(id: PreviewEventId) {
    setSelectedEvent(id);
    setMessage("");
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = previewEvents.length;
    let nextIndex: number;
    switch (event.key) {
      case "ArrowLeft": nextIndex = (index - 1 + count) % count; break;
      case "ArrowRight": nextIndex = (index + 1) % count; break;
      case "Home": nextIndex = 0; break;
      case "End": nextIndex = count - 1; break;
      default: return;
    }
    event.preventDefault();
    const { id } = previewEvents[nextIndex];
    selectEvent(id);
    tabs.current[id]?.focus();
  }

  function selectAttendance(value: boolean) {
    setResponses((current) => ({
      ...current,
      [selectedEvent]: { ...current[selectedEvent], attending: value },
    }));
    setMessage("");
  }

  function changeGuests(change: number) {
    setResponses((current) => ({
      ...current,
      [selectedEvent]: {
        ...current[selectedEvent],
        guests: Math.min(maximum, Math.max(1, current[selectedEvent].guests + change)),
      },
    }));
    setMessage("");
  }

  const form = (
    <form onSubmit={(event) => {
      event.preventDefault();
      setMessage(
        attending
          ? `Preview saved for ${activeEvent.label} (${guests} ${guests === 1 ? "guest" : "guests"}).`
          : `Preview saved as unable to attend ${activeEvent.label}.`,
      );
    }} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{activeEvent.label} <span className="ml-1 text-xs font-normal text-text-secondary">· {activeEvent.date}</span></legend>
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
      <div>
        <label htmlFor={noteId} className="mb-1.5 block text-xs font-medium text-text-secondary">Dietary notes or message (optional)</label>
        <input
          id={noteId}
          type="text"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setMessage("");
          }}
          placeholder="e.g. Vegetarian, arriving Friday evening"
          className="min-h-10 w-full rounded-xl border border-border bg-bg-canvas px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </div>
      <button type="submit" className="min-h-11 w-full rounded-full bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Save preview RSVP</button>
      <p role="status" className="min-h-5 text-xs leading-5 text-text-secondary">{message || "Interactive preview — try what your guests will see."}</p>
    </form>
  );

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Select ceremony" className="grid grid-cols-3 gap-1.5 rounded-xl bg-bg-muted p-1">
        {previewEvents.map(({ id, label }, index) => {
          const isSelected = selectedEvent === id;
          return (
            <button
              key={id}
              ref={(button) => { tabs.current[id] = button; }}
              id={`${tabsId}-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${tabsId}-panel-${id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectEvent(id)}
              onKeyDown={(event) => navigateTabs(event, index)}
              className={`min-h-9 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isSelected
                  ? "bg-bg-surface text-primary shadow-xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {id === "wedding" ? "Wedding" : label}
            </button>
          );
        })}
      </div>
      {previewEvents.map(({ id }) => (
        <div key={id} id={`${tabsId}-panel-${id}`} role="tabpanel" aria-labelledby={`${tabsId}-tab-${id}`} hidden={selectedEvent !== id}>
          {selectedEvent === id && form}
        </div>
      ))}
    </div>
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

