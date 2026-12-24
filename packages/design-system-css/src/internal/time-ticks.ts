const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const fixedSteps = [
  ...[1, 2, 5, 10, 15, 30].map((count) => count * MINUTE),
  ...[1, 2, 3, 4, 6, 12].map((count) => count * HOUR),
  ...[1, 2, 7, 14].map((count) => count * DAY),
];
const monthSteps = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600, 1200];
/** The first Monday after the start of the Unix time, so that weeks start on Monday. */
const MONDAY = 4 * DAY;

/** Milliseconds between UTC and the clock in the time zone. */
export function createZoneOffset(timeZone: string): (time: number) => number {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  return (time) => {
    const fields: Record<string, number> = {};
    for (const { type, value } of format.formatToParts(time)) fields[type] = Number(value);
    const local = Date.UTC(
      fields["year"]!,
      fields["month"]! - 1,
      fields["day"],
      fields["hour"],
      fields["minute"],
      fields["second"],
    );
    return local - Math.floor(time / 1000) * 1000;
  };
}

export interface TimeTick {
  time: number;
  /** The smallest field that the text must show. */
  field: "minute" | "day" | "month" | "year";
}

/**
 * Round times between two timestamps, from the shortest step to the longest. They follow the clock of the time
 * zone, also when it changes to summer time.
 */
export function* getTimeTicks(
  start: number,
  end: number,
  timeZone: string,
  limit: number,
): Generator<TimeTick[]> {
  const offset = createZoneOffset(timeZone);
  const localStart = start + offset(start);
  const localEnd = end + offset(end);
  const toTime = (local: number) => {
    const guess = local - offset(local);
    return local - offset(guess);
  };
  const collect = (locals: number[], field: (local: number) => TimeTick["field"]) =>
    locals
      .map((local) => ({ time: toTime(local), field: field(local) }))
      .filter(({ time }, index, ticks) => time >= start && time <= end && time !== ticks[index - 1]?.time);

  for (const step of fixedSteps) {
    if ((end - start) / step > limit) continue;
    const base = step % (7 * DAY) === 0 ? MONDAY : 0;
    const locals: number[] = [];
    for (let local = Math.ceil((localStart - base) / step) * step + base; local <= localEnd; local += step)
      locals.push(local);
    yield collect(locals, (local) =>
      step >= DAY || (end - start > DAY && local % DAY === 0) ? "day" : "minute",
    );
  }
  for (const step of monthSteps) {
    if ((end - start) / (30 * DAY * step) > limit) continue;
    const first = new Date(localStart);
    const month = Math.floor((first.getUTCFullYear() * 12 + first.getUTCMonth()) / step) * step;
    const locals: number[] = [];
    for (let index = month; ; index += step) {
      const local = Date.UTC(Math.floor(index / 12), index % 12);
      if (local > localEnd) break;
      locals.push(local);
    }
    yield collect(locals, (local) => (new Date(local).getUTCMonth() === 0 ? "year" : "month"));
  }
}
