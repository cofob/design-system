import { addListener, createCleanup, createId, isRtl, ownerDocument, rootOf } from "./internal/dom.js";
import type { Controller } from "./types.js";

/** Days have the form `2026-07-14`, and months the form `2026-07`. */
export interface CalendarDay {
  date: string;
  /** Day of the month. */
  number: string;
  /** Complete date with the weekday. */
  label: string;
  /** The day is before `min` or after `max`. */
  outside: boolean;
}

export interface CalendarMonth {
  title: string;
  weekdays: { short: string; long: string }[];
  /** Weeks of seven days. A day of another month is null. */
  weeks: (CalendarDay | null)[][];
  /** The month before, or null if it has no days in the limits. */
  previous: string | null;
  next: string | null;
}

export interface CalendarLimits {
  /** First day that can be selected. */
  min?: string | undefined;
  /** Last day that can be selected. */
  max?: string | undefined;
}

export interface CalendarMonthOptions extends CalendarLimits {
  /** Default: `en`. */
  locale?: string | undefined;
  /** 1 is Monday, and 7 is Sunday. Default: 1. */
  firstDayOfWeek?: number | undefined;
}

export interface CalendarLabels {
  previousMonth: string;
  nextMonth: string;
}

export const defaultCalendarLabels: CalendarLabels = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
};

const DAY_MS = 86_400_000;
const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const toDate = (date: Date) => date.toISOString().slice(0, 10);
const monthOf = (date: string) => date.slice(0, 7);
const addDays = (date: string, days: number) => toDate(new Date(parse(date).getTime() + days * DAY_MS));

/** The same day in another month, or the last day of a shorter month. */
function addMonths(date: string, months: number): string {
  const start = parse(`${monthOf(date)}-01`);
  start.setUTCMonth(start.getUTCMonth() + months);
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  start.setUTCDate(Math.min(Number(date.slice(8)), end));
  return toDate(start);
}

const clampDate = (date: string, { min, max }: CalendarLimits) =>
  min && date < min ? min : max && date > max ? max : date;

/** Number of days from the start of the week. */
const dayOfWeek = (date: string, firstDayOfWeek: number) =>
  (parse(date).getUTCDay() - (firstDayOfWeek % 7) + 7) % 7;

/** The month that a calendar shows first: the one of the value, of today, or the closest one in the limits. */
export function getCalendarStart({
  value,
  today,
  ...limits
}: CalendarLimits & { value?: string | null | undefined; today?: string | undefined }): string {
  return monthOf(value || clampDate(today ?? toDate(new Date()), limits));
}

/** Everything that a calendar shows for one month. */
export function getCalendarMonth(
  month: string,
  { locale = "en", firstDayOfWeek = 1, min, max }: CalendarMonthOptions = {},
): CalendarMonth {
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    return (date: string) => formatter.format(parse(date));
  };
  const short = format({ weekday: "short" });
  const long = format({ weekday: "long" });
  const label = format({ dateStyle: "full" });
  const number = new Intl.NumberFormat(locale);
  const first = `${month}-01`;
  const start = addDays(first, -dayOfWeek(first, firstDayOfWeek));
  const previous = monthOf(addMonths(first, -1));
  const next = monthOf(addMonths(first, 1));
  const weeks: (CalendarDay | null)[][] = [];
  for (let monday = start; monthOf(monday) <= month; monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(monday, index);
        if (monthOf(date) !== month) return null;
        return {
          date,
          number: number.format(Number(date.slice(8))),
          label: label(date),
          outside: clampDate(date, { min, max }) !== date,
        };
      }),
    );
  }
  return {
    title: format({ month: "long", year: "numeric" })(first),
    weekdays: Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index);
      return { short: short(date), long: long(date) };
    }),
    weeks,
    previous: min && previous < monthOf(min) ? null : previous,
    next: max && next > monthOf(max) ? null : next,
  };
}

/** The day that Tab reaches in a month: the focused one, the value, today, or the first day in the limits. */
export function getCalendarTabStop(
  month: string,
  days: readonly (string | null | undefined)[],
  limits: CalendarLimits = {},
): string {
  return days.find((date) => date && monthOf(date) === month) ?? clampDate(`${month}-01`, limits);
}

/** The day that a key moves to, or null for other keys. */
export function moveCalendarDay(
  date: string,
  { key, shiftKey, altKey, ctrlKey, metaKey }: KeyboardEvent,
  { firstDayOfWeek = 1, rtl = false, ...limits }: CalendarMonthOptions & { rtl?: boolean } = {},
): string | null {
  if (altKey || ctrlKey || metaKey) return null;
  const day = dayOfWeek(date, firstDayOfWeek);
  const moves: Record<string, () => string> = {
    ArrowLeft: () => addDays(date, rtl ? 1 : -1),
    ArrowRight: () => addDays(date, rtl ? -1 : 1),
    ArrowUp: () => addDays(date, -7),
    ArrowDown: () => addDays(date, 7),
    Home: () => addDays(date, -day),
    End: () => addDays(date, 6 - day),
    PageUp: () => addMonths(date, shiftKey ? -12 : -1),
    PageDown: () => addMonths(date, shiftKey ? 12 : 1),
  };
  const next = moves[key]?.();
  return next ? clampDate(next, limits) : null;
}

export interface CalendarControllerOptions extends CalendarMonthOptions {
  /** Selected day. */
  value?: string | null;
  /** Month to show first. */
  month?: string;
  /** Day to mark as today. */
  today?: string;
  /** Days that cannot be selected. */
  isDateDisabled?: (date: string) => boolean;
  /** Content of a day, below its number. */
  renderDay?: (date: string) => Node | string | null | undefined;
  labels?: Partial<CalendarLabels>;
  onValueChange?: (value: string) => void;
  onMonthChange?: (month: string) => void;
}

export interface CalendarController extends Controller {
  getValue(): string | null;
  setValue(value: string | null): void;
  getMonth(): string;
  setMonth(month: string): void;
  /** Renders the days again, for example after new data for `renderDay`. */
  update(): void;
}

/**
 * Renders one month into the element. The attributes `data-value`, `data-month`, `data-min`, `data-max`, `data-today`,
 * `data-locale`, and `data-first-day-of-week` set the options.
 */
export function createCalendarController(
  root: HTMLElement,
  options: CalendarControllerOptions = {},
): CalendarController {
  const document = ownerDocument(root);
  const cleanup = createCleanup();
  const original = Array.from(root.childNodes);
  const { dataset } = root;
  const limits = { min: options.min ?? dataset.min, max: options.max ?? dataset.max };
  const today = options.today ?? dataset.today;
  const firstDayOfWeek = options.firstDayOfWeek ?? Number(dataset.firstDayOfWeek ?? 1);
  const monthOptions = { ...limits, firstDayOfWeek, locale: options.locale ?? dataset.locale };
  const labels = { ...defaultCalendarLabels, ...options.labels };
  const titleId = createId("cf-calendar");
  let value = options.value === undefined ? (dataset.value ?? null) : options.value;
  let month = (options.month ?? dataset.month) || getCalendarStart({ ...limits, value, today });
  let focused: string | null = null;

  const make = <Name extends keyof HTMLElementTagNameMap>(
    name: Name,
    attributes: Record<string, string | null | undefined> = {},
    ...children: (Node | string)[]
  ): HTMLElementTagNameMap[Name] => {
    const element = document.createElement(name);
    for (const [attribute, text] of Object.entries(attributes))
      if (text !== null && text !== undefined) element.setAttribute(attribute, text);
    element.append(...children);
    return element;
  };
  const arrow = (direction: "previous" | "next", label: string) =>
    make("button", {
      class: `cf-icon-button cf-calendar__${direction}`,
      type: "button",
      "data-variant": "ghost",
      "data-size": "sm",
      "aria-label": label,
      title: label,
    });
  const title = make("div", { class: "cf-calendar__title", id: titleId, "aria-live": "polite" });
  const previous = arrow("previous", labels.previousMonth);
  const next = arrow("next", labels.nextMonth);
  const head = make("thead");
  const body = make("tbody");
  root.replaceChildren(
    make("div", { class: "cf-calendar__header" }, title, previous, next),
    make("table", { class: "cf-calendar__grid", role: "grid", "aria-labelledby": titleId }, head, body),
  );

  const isDisabled = (day: CalendarDay) => day.outside || (options.isDateDisabled?.(day.date) ?? false);
  const render = () => {
    const hadFocus = body.contains(rootOf(root).activeElement);
    const view = getCalendarMonth(month, monthOptions);
    const tabStop = getCalendarTabStop(month, [focused, value, today], limits);
    if (title.textContent !== view.title) title.textContent = view.title;
    previous.setAttribute("aria-disabled", String(view.previous === null));
    next.setAttribute("aria-disabled", String(view.next === null));
    head.replaceChildren(
      make(
        "tr",
        {},
        ...view.weekdays.map(({ short, long }) => make("th", { scope: "col", abbr: long }, short)),
      ),
    );
    body.replaceChildren(
      ...view.weeks.map((week) =>
        make(
          "tr",
          {},
          ...week.map((day) => {
            if (!day) return make("td");
            const content = options.renderDay?.(day.date);
            return make(
              "td",
              {},
              make(
                "button",
                {
                  class: "cf-calendar__day",
                  type: "button",
                  "data-date": day.date,
                  tabindex: day.date === tabStop ? "0" : "-1",
                  "aria-pressed": String(day.date === value),
                  "aria-current": day.date === today ? "date" : null,
                  "aria-disabled": isDisabled(day) ? "true" : null,
                },
                make("span", { class: "cf-visually-hidden" }, day.label),
                make("span", { class: "cf-calendar__number", "aria-hidden": "true" }, day.number),
                ...(content ? [make("span", { class: "cf-calendar__content" }, content)] : []),
              ),
            );
          }),
        ),
      ),
    );
    if (hadFocus) body.querySelector<HTMLElement>("[tabindex='0']")?.focus();
  };
  const setMonth = (nextMonth: string) => {
    if (nextMonth === month) return;
    month = nextMonth;
    render();
    options.onMonthChange?.(month);
  };
  const setValue = (nextValue: string | null) => {
    value = nextValue;
    render();
  };

  cleanup.add(
    addListener(root, "click", (event) => {
      const target = event.target as Element;
      const button = target.closest("button");
      if (!button || button.getAttribute("aria-disabled") === "true") return;
      const view = getCalendarMonth(month, monthOptions);
      if (button === previous && view.previous) setMonth(view.previous);
      else if (button === next && view.next) setMonth(view.next);
      else if (button.dataset.date) {
        focused = button.dataset.date;
        const changed = value !== focused;
        // Some browsers do not focus a clicked button.
        button.focus();
        setValue(focused);
        if (changed) options.onValueChange?.(focused);
      }
    }),
  );
  cleanup.add(
    addListener(body, "keydown", (event) => {
      const date = (event.target as HTMLElement).closest<HTMLElement>("[data-date]")?.dataset.date;
      if (!date) return;
      const day = moveCalendarDay(date, event as KeyboardEvent, { ...monthOptions, rtl: isRtl(root) });
      if (!day) return;
      event.preventDefault();
      focused = day;
      const changed = monthOf(day) !== month;
      month = monthOf(day);
      render();
      if (changed) options.onMonthChange?.(month);
    }),
  );
  render();

  return {
    getValue: () => value,
    setValue,
    getMonth: () => month,
    setMonth,
    update: render,
    destroy() {
      cleanup.destroy();
      root.replaceChildren(...original);
    },
  };
}
