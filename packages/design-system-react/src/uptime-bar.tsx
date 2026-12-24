"use client";

import { forwardRef, useEffect, useId, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { createUptimeBarController, getUptimePeriodText, getUptimeSummary } from "@cofob/design-system-css";
import type { UptimeBarController, UptimePeriodModel } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export type UptimePeriod = UptimePeriodModel;

export interface UptimeBarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  /** Periods from the oldest to the newest. */
  periods: readonly UptimePeriod[];
  label: ReactNode;
  valueLabel?: ReactNode;
  /** Replaces the generated count of each status. */
  summary?: ReactNode;
}

/** One status for each period. The details of a period show on hover, focus, and touch. */
export const UptimeBar = forwardRef<HTMLDivElement, UptimeBarProps>(function UptimeBar(
  { periods, label, valueLabel, summary, density, className, ...props },
  forwardedRef,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const controllerRef = useRef<UptimeBarController | null>(null);
  const id = useId();
  const empty = periods.length === 0;
  const latest = periods.at(-1);

  useEffect(() => {
    if (!rootRef.current || empty) return;
    const controller = createUptimeBarController(rootRef.current);
    controllerRef.current = controller;
    return () => {
      controllerRef.current = null;
      controller.destroy();
    };
  }, [rootRef, empty]);
  useEffect(() => {
    controllerRef.current?.update();
  }, [periods]);

  return (
    <div
      {...props}
      ref={setRoot}
      className={cx("cf-uptime-bar", className)}
      data-density={density}
      data-cf-uptime-bar
      data-cf-uptime-bar-managed="true"
    >
      <div className="cf-uptime-bar__header">
        {empty ? (
          <span className="cf-uptime-bar__label">{label}</span>
        ) : (
          <label className="cf-uptime-bar__label" htmlFor={`${id}-input`}>
            {label}
          </label>
        )}
        {valueLabel ? <span className="cf-uptime-bar__value">{valueLabel}</span> : null}
      </div>
      {latest ? (
        <div className="cf-uptime-bar__track">
          <input
            className="cf-uptime-bar__input"
            id={`${id}-input`}
            type="range"
            min={0}
            max={periods.length - 1}
            defaultValue={periods.length - 1}
            aria-valuetext={getUptimePeriodText(latest)}
            aria-describedby={`${id}-summary`}
          />
          <div className="cf-uptime-bar__periods" aria-hidden="true">
            {periods.map((period, index) => (
              <span
                key={index}
                className="cf-uptime-bar__period"
                data-tone={period.tone ?? "neutral"}
                data-cf-uptime-period={getUptimePeriodText(period)}
              />
            ))}
          </div>
        </div>
      ) : null}
      <div className="cf-uptime-bar__details">
        <span className="cf-uptime-bar__summary" id={`${id}-summary`}>
          {summary ?? getUptimeSummary(periods)}
        </span>
        <span className="cf-uptime-bar__detail" data-cf-uptime-detail aria-hidden="true" />
      </div>
    </div>
  );
});
