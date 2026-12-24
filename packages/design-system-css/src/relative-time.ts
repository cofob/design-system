import { formatDateTime, formatRelativeTime, relativeTimeDelay, toTimestamp } from "./format.js";
import type { DateInput } from "./format.js";
import { createAttributeStore } from "./internal/dom.js";
import type { Controller } from "./types.js";

/** Longest wait, so that a changed clock and the limit of `setTimeout` do no harm. */
const MAX_DELAY = 3_600_000;

interface Watcher {
  value: DateInput;
  due: number;
  onChange: (now: number) => void;
}

const watchers = new Set<Watcher>();
let timer: ReturnType<typeof setTimeout> | undefined;
let timerDue = Infinity;

function stopTimer(): void {
  clearTimeout(timer);
  timer = undefined;
  timerDue = Infinity;
}

function schedule(due: number, now: number): void {
  if (due >= timerDue) return;
  clearTimeout(timer);
  timerDue = due;
  timer = setTimeout(update, Math.max(50, due - now));
}

function refresh(watcher: Watcher, now: number): void {
  watcher.due = now + Math.min(MAX_DELAY, relativeTimeDelay(watcher.value, now));
  watcher.onChange(now);
}

function update(): void {
  stopTimer();
  const now = Date.now();
  for (const watcher of Array.from(watchers)) {
    if (watchers.has(watcher) && watcher.due <= now) refresh(watcher, now);
  }
  let due = Infinity;
  for (const watcher of watchers) due = Math.min(due, watcher.due);
  if (watchers.size > 0) schedule(due, now);
}

/** Browsers stop timers in hidden pages and during sleep. */
function handleVisibility(): void {
  if (document.visibilityState === "visible") update();
}

/**
 * Calls `onChange` with the current time now and each time that the relative text of the date changes. All
 * watchers share one timer. Returns a function that stops the calls. Browser only.
 */
export function watchRelativeTime(value: DateInput, onChange: (now: number) => void): () => void {
  if (!Number.isFinite(toTimestamp(value))) return () => {};
  const watcher: Watcher = { value, due: 0, onChange };
  if (watchers.size === 0) document.addEventListener("visibilitychange", handleVisibility);
  watchers.add(watcher);
  const now = Date.now();
  refresh(watcher, now);
  schedule(watcher.due, now);
  return () => {
    if (!watchers.delete(watcher) || watchers.size > 0) return;
    stopTimer();
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}

/**
 * Replaces the text of a `time` element with the relative time and keeps it current. `datetime` holds the date.
 * `data-cf-locale` and `data-cf-time-zone` set the language and the time zone of the title.
 */
export function createRelativeTimeController(element: HTMLElement): Controller {
  const value = element.getAttribute("datetime") ?? "";
  const locale = element.getAttribute("data-cf-locale") ?? undefined;
  const timeZone = element.getAttribute("data-cf-time-zone") ?? undefined;
  const text = element.textContent;
  const attributes = createAttributeStore();
  if (!element.hasAttribute("title")) {
    attributes.set(element, "title", formatDateTime(value, { locale, timeZone }) || null);
  }
  const stop = watchRelativeTime(value, (now) => {
    element.textContent = formatRelativeTime(value, { locale, now });
  });
  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      element.textContent = text;
      attributes.restore();
    },
  };
}
