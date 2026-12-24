/** A `Date`, a timestamp in milliseconds, or an ISO string. A string with a time also needs its time zone. */
export type DateInput = Date | number | string;

export type ByteUnits = "decimal" | "binary";

export interface FormatNumberOptions extends Intl.NumberFormatOptions {
  /** Default: `en`. */
  locale?: string | undefined;
}

export interface FormatBytesOptions {
  /** Default: `en`. */
  locale?: string | undefined;
  /** `decimal` counts by 1000 (kB, MB), `binary` counts by 1024 (KiB, MiB). Default: `decimal`. */
  units?: ByteUnits | undefined;
}

export interface FormatDurationOptions {
  /** Default: `en`. */
  locale?: string | undefined;
  /** Length of the unit names: `2h 5m`, `2 hr, 5 min`, or `2 hours, 5 minutes`. Default: `narrow`. */
  unitDisplay?: "narrow" | "short" | "long" | undefined;
}

export interface FormatRelativeTimeOptions {
  /** Default: `en`. */
  locale?: string | undefined;
  /** Current time. Default: the clock. */
  now?: DateInput | undefined;
}

export interface FormatDateOptions extends Intl.DateTimeFormatOptions {
  /** Default: `en`. */
  locale?: string | undefined;
  /** Default: `UTC`, so that the server and the browser print the same text. */
  timeZone?: string | undefined;
}

export interface FormatDateTimeOptions {
  /** Default: `en`. */
  locale?: string | undefined;
  /** Default: `UTC`. */
  timeZone?: string | undefined;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const durationUnits = [
  ["day", DAY],
  ["hour", HOUR],
  ["minute", MINUTE],
  ["second", 1000],
  ["millisecond", 1],
] as const;

const relativeUnits = [
  ["year", 365.25 * DAY],
  ["month", 30.4375 * DAY],
  ["week", 7 * DAY],
  ["day", DAY],
  ["hour", HOUR],
  ["minute", MINUTE],
] as const;

const byteUnits = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;
const binarySymbols = ["", "KiB", "MiB", "GiB", "TiB", "PiB"] as const;

/** The timestamp in milliseconds, or `NaN` for an invalid date. */
export function toTimestamp(value: DateInput): number {
  return new Date(value).getTime();
}

/** Formats a number for the locale. Returns an empty string for `NaN` and infinity, like the other formatters. */
export function formatNumber(value: number, options: FormatNumberOptions = {}): string {
  const { locale = "en", ...format } = options;
  return Number.isFinite(value) ? new Intl.NumberFormat(locale, format).format(value) : "";
}

/** Formats a size in bytes with at most one decimal place, for example `1.5 MB` or `1.4 MiB`. */
export function formatBytes(value: number, options: FormatBytesOptions = {}): string {
  const { locale = "en", units = "decimal" } = options;
  if (!Number.isFinite(value)) return "";
  const base = units === "binary" ? 1024 : 1000;
  let amount = value;
  let index = 0;
  // The rounded amount decides, so that 999,999 bytes are 1 MB and not 1,000 kB.
  while (index < byteUnits.length - 1 && Math.round(Math.abs(amount) * 10) / 10 >= base) {
    amount /= base;
    index += 1;
  }
  const parts = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: byteUnits[index],
    unitDisplay: index === 0 ? "long" : "short",
    maximumFractionDigits: index === 0 ? 0 : 1,
  }).formatToParts(amount);
  return parts
    .map((part) =>
      part.type === "unit" && units === "binary" && index > 0 ? binarySymbols[index] : part.value,
    )
    .join("");
}

/** Formats milliseconds with the two largest units, for example `2h 5m`, `1.5s`, or `240ms`. */
export function formatDuration(milliseconds: number, options: FormatDurationOptions = {}): string {
  const { locale = "en", unitDisplay = "narrow" } = options;
  if (!Number.isFinite(milliseconds)) return "";
  const unit = (amount: number, name: string, maximumFractionDigits = 0) =>
    new Intl.NumberFormat(locale, { style: "unit", unit: name, unitDisplay, maximumFractionDigits }).format(
      amount,
    );
  const sign = milliseconds < 0 ? -1 : 1;
  const total = Math.abs(milliseconds);
  if (Math.round(total) === 0) return unit(0, "second");
  if (Math.round(total) < 1000) return unit(sign * Math.round(total), "millisecond");
  if (Math.round(total / 100) < 600) return unit((sign * Math.round(total / 100)) / 10, "second", 1);

  // Round to the smaller of the two units first: 59 min 59.9 s is 1 hour, not 59 min 60 s.
  let index = durationUnits.findIndex(([, size]) => total >= size);
  if (index > 2) index = 2;
  let rounded: number;
  for (;;) {
    const smaller = durationUnits[index + 1]![1];
    rounded = Math.round(total / smaller) * smaller;
    if (index === 0 || rounded < durationUnits[index - 1]![1]) break;
    index -= 1;
  }
  const [name, size] = durationUnits[index]!;
  const [restName, restSize] = durationUnits[index + 1]!;
  const rest = Math.round((rounded % size) / restSize);
  const texts = [unit(sign * Math.floor(rounded / size), name)];
  if (rest > 0) texts.push(unit(rest, restName));
  return new Intl.ListFormat(locale, { type: "unit", style: unitDisplay }).format(texts);
}

/** Formats the distance to now with one unit, for example `5 minutes ago`. Less than a minute is `now`. */
export function formatRelativeTime(value: DateInput, options: FormatRelativeTimeOptions = {}): string {
  const { locale = "en", now = Date.now() } = options;
  const distance = toTimestamp(value) - toTimestamp(now);
  if (!Number.isFinite(distance)) return "";
  const unit = relativeUnits.find(([, size]) => Math.abs(distance) >= size);
  if (!unit) return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "second");
  return new Intl.RelativeTimeFormat(locale).format(Math.trunc(distance / unit[1]), unit[0]);
}

/** Milliseconds until the text of `formatRelativeTime` changes. */
export function relativeTimeDelay(value: DateInput, now: number): number {
  const elapsed = now - toTimestamp(value);
  if (elapsed < 0) {
    const size = relativeUnits.find((unit) => -elapsed >= unit[1])?.[1];
    return size ? (-elapsed % size) + 1 : MINUTE - elapsed;
  }
  const index = relativeUnits.findIndex(([, size]) => elapsed >= size);
  const size = relativeUnits[index]?.[1] ?? MINUTE;
  const larger = index > 0 ? relativeUnits[index - 1]![1] : Infinity;
  return Math.min((Math.floor(elapsed / size) + 1) * size, larger) - elapsed;
}

/** Formats a date with the options of `Intl.DateTimeFormat`. Without options: `Dec 23, 2026`. */
export function formatDate(value: DateInput, options: FormatDateOptions = {}): string {
  const { locale = "en", timeZone = "UTC", ...format } = options;
  const time = toTimestamp(value);
  if (!Number.isFinite(time)) return "";
  const fields = Object.keys(format).length > 0 ? format : ({ dateStyle: "medium" } as const);
  // Engines use different spaces before "PM", which would break hydration.
  return new Intl.DateTimeFormat(locale, { timeZone, ...fields }).format(time).replaceAll("\u202f", " ");
}

/** Formats a date with its time and time zone, for example `Dec 23, 2026, 3:04 PM UTC`. */
export function formatDateTime(value: DateInput, options: FormatDateTimeOptions = {}): string {
  return formatDate(value, {
    ...options,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}
