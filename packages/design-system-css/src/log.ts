import { addListener, createCleanup } from "./internal/dom.js";
import { toTimestamp, type DateInput } from "./format.js";
import type { Controller } from "./types.js";

export type LogTone = "muted" | "warning" | "danger";

/** One entry of a `Log`. The text can have several lines. */
export interface LogLine {
  id: string | number;
  text: string;
  time?: DateInput;
  /** Level to show, such as `info`. */
  level?: string;
  /** Color. The default follows common names of the level: debug, warn, error. */
  tone?: LogTone;
}

export interface LogFormatOptions {
  /** Default: `en`. */
  locale?: string | undefined;
  /** IANA time zone. Default: `UTC`. */
  timeZone?: string | undefined;
}

/** What a `Log` shows for a line. */
export interface LogLineView {
  /** Hours, minutes, and seconds. */
  time?: string;
  /** Machine-readable time. */
  dateTime?: string;
  tone?: LogTone;
}

const levelTones: Readonly<Record<string, LogTone>> = {
  trace: "muted",
  debug: "muted",
  warn: "warning",
  warning: "warning",
  error: "danger",
  fatal: "danger",
  critical: "danger",
};

/** Makes the function that formats the time and finds the tone of each line of a `Log`. */
export function createLogFormatter({ locale = "en", timeZone = "UTC" }: LogFormatOptions = {}): (
  line: Pick<LogLine, "time" | "level" | "tone">,
) => LogLineView {
  const format = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
  return ({ time, level, tone = levelTones[level?.toLowerCase() ?? ""] }) => {
    const timestamp = time === undefined ? NaN : toTimestamp(time);
    return {
      ...(Number.isFinite(timestamp)
        ? { time: format.format(timestamp), dateTime: new Date(timestamp).toISOString() }
        : {}),
      ...(tone ? { tone } : {}),
    };
  };
}

/** Distance from the end, in pixels, that still counts as the end. */
const END_TOLERANCE = 16;

/** Keeps the end of a log in view while lines arrive, but only if the reader is at the end. */
export function createLogController(log: HTMLElement): Controller {
  const cleanup = createCleanup();
  const lines = log.querySelector(".cf-log__lines") ?? log;
  const isAtEnd = () => log.scrollHeight - log.clientHeight - log.scrollTop <= END_TOLERANCE;
  // A page that restores a scroll position keeps it. Otherwise the log opens at the end.
  let following = log.scrollTop === 0 || isAtEnd();
  let settledTop = log.scrollTop;
  let settledEnd = log.scrollHeight - log.clientHeight;
  const settle = () => {
    settledTop = log.scrollTop;
    settledEnd = log.scrollHeight - log.clientHeight;
    // The browser holds the visible lines at their place if old lines go away. At the end, this looks like a scroll.
    log.style.overflowAnchor = following ? "none" : "";
  };
  cleanup.add(() => (log.style.overflowAnchor = ""));

  const follow = () => {
    // A hidden log has no size.
    if (log.clientHeight === 0) return;
    // The reader has scrolled, and the scroll event did not arrive yet.
    if (Math.abs(log.scrollTop - settledTop) >= 1)
      following = isAtEnd() || log.scrollTop >= settledEnd - END_TOLERANCE;
    if (following) log.scrollTop = log.scrollHeight;
    settle();
  };
  cleanup.add(
    addListener(log, "scroll", () => {
      // This event can also report a position that follow() has set, after the content has grown again.
      if (Math.abs(log.scrollTop - settledTop) < 1) return;
      following = isAtEnd();
      settle();
    }),
  );
  const mutationObserver = new MutationObserver(follow);
  mutationObserver.observe(lines, { childList: true });
  cleanup.add(() => mutationObserver.disconnect());
  if (typeof ResizeObserver !== "undefined") {
    const resizeObserver = new ResizeObserver(follow);
    resizeObserver.observe(log);
    resizeObserver.observe(lines);
    cleanup.add(() => resizeObserver.disconnect());
  }
  follow();
  return cleanup;
}
