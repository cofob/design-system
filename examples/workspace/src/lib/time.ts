const DAY = 86_400_000;

/** The sample data moves with the calendar, so it is always recent. */
export function daysAgo(days: number, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(Date.now() - days * DAY);
  date.setHours(hours, minutes, 0, 0);
  return date.getTime();
}

export const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;

/** The local date as `2026-08-01`. */
export function isoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const dateIn = (days: number) => isoDate(new Date(Date.now() + days * DAY));

export function formatDay(date: string) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(`${date}T00:00`));
}

export function formatDateTime(at: number) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(at);
}

export const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
