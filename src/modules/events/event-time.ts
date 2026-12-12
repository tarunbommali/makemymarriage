const localPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;
const hour = 3_600_000;

function zonedFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
}

function wallClock(formatter: Intl.DateTimeFormat, date: Date) {
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year.padStart(4, "0")}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

export function eventInputTime(value: string, timeZone: string) {
  const date = new Date(value);
  const local = wallClock(zonedFormatter(timeZone), date);
  const fraction = date.getUTCMilliseconds();
  return fraction ? `${local}.${String(fraction).padStart(3, "0")}`
    : local.endsWith(":00") ? local.slice(0, 16) : local;
}

export function eventLocalTimeOptions(value: string, timeZone: string): string[] {
  if (!localPattern.test(value)) return [];
  const [clock, fraction = ""] = value.split(".");
  const display = clock.length === 16 ? `${clock}:00` : clock;
  const desired = new Date(`${display}.${fraction.padEnd(3, "0")}Z`);
  if (!Number.isFinite(desired.getTime()) || desired.toISOString().slice(0, 19) !== display) return [];

  const formatter = zonedFormatter(timeZone);
  const offsets = new Set([-36, 0, 36].map((hours) => {
    const nearby = new Date(Math.floor(desired.getTime() / 1000) * 1000 + hours * hour);
    return Date.parse(`${wallClock(formatter, nearby)}Z`) - nearby.getTime();
  }));
  return Array.from(offsets, (offset) => new Date(desired.getTime() - offset))
    .filter((date) => wallClock(formatter, date) === display)
    .sort((a, b) => a.getTime() - b.getTime())
    .map((date) => date.toISOString());
}

export function parseEventLocalTime(value: string, timeZone: string): string | null {
  return eventLocalTimeOptions(value, timeZone)[0] ?? null;
}

export function eventDayStart(date: string, timeZone: string): Date | null {
  const utcMidnight = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(utcMidnight.getTime()) || utcMidnight.toISOString().slice(0, 10) !== date) return null;
  const midnight = parseEventLocalTime(`${date}T00:00`, timeZone);
  if (midnight) return new Date(midnight);

  // A clock change can skip midnight. Find the first instant on the local date.
  const formatter = zonedFormatter(timeZone);
  const localDate = (instant: number) => wallClock(formatter, new Date(instant)).slice(0, 10);
  let before = utcMidnight.getTime() - 36 * hour;
  let after = utcMidnight.getTime() + 36 * hour;
  while (after - before > 1) {
    const middle = Math.floor((before + after) / 2);
    if (localDate(middle) < date) before = middle;
    else after = middle;
  }

  return localDate(after) === date ? new Date(after) : null;
}
