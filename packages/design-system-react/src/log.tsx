"use client";

import { createLogController, createLogFormatter, splitHighlight } from "@cofob/design-system-css";
import type { LogLine, LogLineView } from "@cofob/design-system-css";
import { forwardRef, memo, useEffect, useMemo } from "react";
import type { HTMLAttributes } from "react";
import { useMergedRef } from "./client-utils.js";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface LogProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  /** Accessible name of the log. */
  label: string;
  lines: readonly LogLine[];
  /** Marks this text in the lines. */
  query?: string;
  /** Lets screen readers read new lines. Use it if only a few lines arrive, such as the output of a command. */
  announce?: boolean;
  /** Locale of the times. */
  locale?: string;
  /** IANA time zone of the times. */
  timeZone?: string;
}

interface LineProps {
  line: LogLine;
  query: string | undefined;
  format: (line: LogLine) => LogLineView;
}

// Only new lines render.
const Line = memo(function Line({ line, query, format }: LineProps) {
  const { time, dateTime, tone } = format(line);
  return (
    <li className="cf-log__line" data-tone={tone}>
      {time ? (
        <>
          <time className="cf-log__time" dateTime={dateTime}>
            {time}
          </time>{" "}
        </>
      ) : null}
      {line.level ? (
        <>
          <span className="cf-log__level">{line.level}</span>{" "}
        </>
      ) : null}
      <span className="cf-log__text">
        {splitHighlight(line.text, query).map(({ value, match }, index) =>
          match ? <mark key={index}>{value}</mark> : value,
        )}
      </span>
    </li>
  );
});

/** Lines of text that follow the end while the reader is there. */
export const Log = forwardRef<HTMLDivElement, LogProps>(function Log(
  { label, lines, query, announce = false, locale, timeZone, density, className, ...props },
  forwardedRef,
) {
  const [ref, setRef] = useMergedRef(forwardedRef);
  const format = useMemo(() => createLogFormatter({ locale, timeZone }), [locale, timeZone]);
  useEffect(() => {
    if (!ref.current) return;
    const controller = createLogController(ref.current);
    return () => controller.destroy();
  }, [ref]);
  return (
    <div
      ref={setRef}
      className={cx("cf-log", className)}
      data-density={density}
      role="log"
      aria-label={label}
      aria-live={announce ? "polite" : "off"}
      // The keyboard scrolls it.
      tabIndex={0}
      {...props}
    >
      <ol className="cf-log__lines">
        {lines.map((line) => (
          <Line key={line.id} line={line} query={query} format={format} />
        ))}
      </ol>
    </div>
  );
});
