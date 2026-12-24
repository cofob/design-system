"use client";

import { forwardRef, useEffect, useState } from "react";
import type { TimeHTMLAttributes } from "react";
import { formatDateTime, formatRelativeTime, watchRelativeTime } from "@cofob/design-system-css";
import type { DateInput } from "@cofob/design-system-css";
import { cx } from "./utils.js";

export interface RelativeTimeProps extends Omit<
  TimeHTMLAttributes<HTMLTimeElement>,
  "children" | "dateTime"
> {
  /** A `Date`, a timestamp in milliseconds, or an ISO string with a time zone. */
  value: DateInput;
  /** Current time for the first render. Without it, the first render shows the exact date. */
  now?: DateInput;
  locale?: string;
  /** Time zone of the exact date. */
  timeZone?: string;
}

/** Shows how long ago a date is, and keeps the text current. */
export const RelativeTime = forwardRef<HTMLTimeElement, RelativeTimeProps>(function RelativeTime(
  { value, now: initialNow, locale = "en", timeZone = "UTC", className, ...props },
  ref,
) {
  const [now, setNow] = useState(initialNow);
  const time = new Date(value).getTime();
  useEffect(() => watchRelativeTime(time, setNow), [time]);
  const exact = formatDateTime(time, { locale, timeZone });
  return (
    <time
      ref={ref}
      className={cx("cf-relative-time", className)}
      dateTime={exact ? new Date(time).toISOString() : undefined}
      title={exact || undefined}
      {...props}
    >
      {now === undefined ? exact : formatRelativeTime(time, { locale, now })}
    </time>
  );
});
