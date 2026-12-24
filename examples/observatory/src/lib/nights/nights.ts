import { hash } from "../map/random";
import { getNight, type Night } from "../sky/sun";
import { addDays, fromLocal, getDate, HOUR, MINUTE } from "../sky/time";

export const PLACES = 24;
/** Bookings open this number of days before the night. */
const DAYS_AHEAD = 70;
const LENGTH = 2 * HOUR;

export interface Session {
  id: string;
  date: string;
  start: number;
  end: number;
  /** Places that other visitors booked. */
  taken: number;
}

export interface PublicNight extends Night {
  sessions: Session[];
}

/** From 10 May to 5 August the sky does not become dark enough. */
export const isSummerBreak = (date: string) => date.slice(5) >= "05-10" && date.slice(5) <= "08-05";

function getSessions(night: Night, today: string): Session[] {
  const half = 30 * MINUTE;
  const first = Math.max(fromLocal(night.date, "19:00"), Math.ceil(night.dark.start / half) * half);
  const daysAhead = (Date.parse(night.date) - Date.parse(today)) / (24 * HOUR);
  const latest = fromLocal(addDays(night.date, 1), "00:30");
  return [first, first + LENGTH + half]
    .filter((start) => start + LENGTH <= latest)
    .map((start, index) => {
      const id = `${night.date}-${index + 1}`;
      const demand = 1.15 - daysAhead / 60 - index * 0.2;
      return {
        id,
        date: night.date,
        start,
        end: start + LENGTH,
        taken: Math.max(0, Math.min(PLACES, Math.round(PLACES * (demand * 0.6 + hash(id) * 0.55)))),
      };
    });
}

/** Thursday, Friday, and Saturday. In a real project, a server has the nights and the bookings. */
export function getPublicNights(now: number): PublicNight[] {
  const today = getDate(now);
  return Array.from({ length: DAYS_AHEAD }, (_, day) => addDays(today, day))
    .filter((date) => [4, 5, 6].includes(new Date(date).getUTCDay()) && !isSummerBreak(date))
    .map((date) => {
      const night = getNight(date);
      return {
        ...night,
        sessions: getSessions(night, today).filter(({ start }) => start > now + 30 * MINUTE),
      };
    })
    .filter(({ sessions }) => sessions.length > 0);
}
