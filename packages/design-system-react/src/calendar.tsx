"use client";

import {
  defaultCalendarLabels,
  getCalendarMonth,
  getCalendarStart,
  getCalendarTabStop,
  moveCalendarDay,
} from "@cofob/design-system-css";
import type { CalendarLabels } from "@cofob/design-system-css";
import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { useControllableState } from "./client-utils.js";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface CalendarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange">, DensityProps {
  /** Selected day, such as `2026-07-14`. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** Month on the screen, such as `2026-07`. */
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  /** First day that can be selected. */
  min?: string;
  /** Last day that can be selected. */
  max?: string;
  /** Returns true for a day that cannot be selected. */
  isDateDisabled?: (date: string) => boolean;
  /** Day to mark as today. */
  today?: string;
  /** Content of a day, below its number. */
  renderDay?: (date: string) => ReactNode;
  /** Locale of the names of the months and days. */
  locale?: string;
  /** 1 is Monday, and 7 is Sunday. */
  firstDayOfWeek?: number;
  labels?: Partial<CalendarLabels>;
}

/** One month with content for each day. */
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(function Calendar(
  {
    value: controlledValue,
    defaultValue = null,
    onValueChange,
    month: controlledMonth,
    defaultMonth,
    onMonthChange,
    min,
    max,
    isDateDisabled,
    today,
    renderDay,
    locale = "en",
    firstDayOfWeek = 1,
    labels,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState<string | null>({
    value: controlledValue,
    defaultValue,
    onChange: (next) => {
      if (next) onValueChange?.(next);
    },
  });
  const [initialMonth] = useState(() => defaultMonth ?? getCalendarStart({ value, today, min, max }));
  const [month, setMonth] = useControllableState<string>({
    value: controlledMonth,
    defaultValue: initialMonth,
    onChange: onMonthChange,
  });
  const [focused, setFocused] = useState<string | null>(null);
  const grid = useRef<HTMLTableElement>(null);
  const movesFocus = useRef(false);
  const titleId = useId();
  const texts = { ...defaultCalendarLabels, ...labels };
  const view = getCalendarMonth(month, { locale, firstDayOfWeek, min, max });
  const tabStop = getCalendarTabStop(month, [focused, value, today], { min, max });

  // The day can be in another month, so it takes the focus after the render.
  useEffect(() => {
    if (!movesFocus.current) return;
    movesFocus.current = false;
    grid.current?.querySelector<HTMLElement>("[data-date][tabindex='0']")?.focus();
  });

  const moveTo = (event: KeyboardEvent<HTMLButtonElement>, date: string) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const next = moveCalendarDay(date, event.nativeEvent, { firstDayOfWeek, min, max, rtl });
    if (!next) return;
    event.preventDefault();
    movesFocus.current = true;
    setFocused(next);
    setMonth(next.slice(0, 7));
  };
  const arrow = (direction: "previous" | "next", label: string) => (
    <button
      type="button"
      className={`cf-icon-button cf-calendar__${direction}`}
      data-variant="ghost"
      data-size="sm"
      aria-label={label}
      title={label}
      aria-disabled={view[direction] === null}
      onClick={() => {
        if (view[direction]) setMonth(view[direction]);
      }}
    />
  );

  return (
    <div ref={forwardedRef} className={cx("cf-calendar", className)} data-density={density} {...props}>
      <div className="cf-calendar__header">
        <div className="cf-calendar__title" id={titleId} aria-live="polite">
          {view.title}
        </div>
        {arrow("previous", texts.previousMonth)}
        {arrow("next", texts.nextMonth)}
      </div>
      <table ref={grid} className="cf-calendar__grid" role="grid" aria-labelledby={titleId}>
        <thead>
          <tr>
            {view.weekdays.map(({ short, long }) => (
              <th key={long} scope="col" abbr={long}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {view.weeks.map((week, weekIndex) => (
            <tr key={weekIndex}>
              {week.map((day, dayIndex) => {
                if (!day) return <td key={dayIndex} />;
                const { date, number, label, outside } = day;
                const disabled = outside || (isDateDisabled?.(date) ?? false);
                const content = renderDay?.(date);
                return (
                  <td key={dayIndex}>
                    <button
                      type="button"
                      className="cf-calendar__day"
                      data-date={date}
                      tabIndex={date === tabStop ? 0 : -1}
                      aria-pressed={date === value}
                      aria-current={date === today ? "date" : undefined}
                      aria-disabled={disabled || undefined}
                      onClick={() => {
                        setFocused(date);
                        if (!disabled) setValue(date);
                      }}
                      onKeyDown={(event) => moveTo(event, date)}
                    >
                      <span className="cf-visually-hidden">{label}</span>
                      <span className="cf-calendar__number" aria-hidden="true">
                        {number}
                      </span>
                      {content ? <span className="cf-calendar__content">{content}</span> : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
