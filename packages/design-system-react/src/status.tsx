import { forwardRef, useId } from "react";
import type {
  DataHTMLAttributes,
  HTMLAttributes,
  MeterHTMLAttributes,
  ReactNode,
  SVGAttributes,
} from "react";
import { formatBytes, formatNumber, getSparklinePaths } from "@cofob/design-system-css";
import type { ByteUnits } from "@cofob/design-system-css";
import type { DensityProps, Tone } from "./types.js";
import { cx } from "./utils.js";

export interface StatusIndicatorProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  tone?: Tone;
  /** Shows a slow pulse around the dot. */
  animated?: boolean;
  children: ReactNode;
}

export const StatusIndicator = forwardRef<HTMLSpanElement, StatusIndicatorProps>(function StatusIndicator(
  { tone = "neutral", animated = false, density, className, children, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cx("cf-status-indicator", className)}
      data-density={density}
      data-tone={tone}
      data-animated={animated || undefined}
      {...props}
    >
      {children}
    </span>
  );
});

export interface MeterProps
  extends
    Omit<MeterHTMLAttributes<HTMLMeterElement>, "value" | "min" | "max" | "low" | "high" | "optimum">,
    DensityProps {
  value: number;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  optimum?: number;
  label?: ReactNode;
  valueLabel?: ReactNode;
  showValue?: boolean;
  /** Shows marks at `low` and `high`. */
  showThresholds?: boolean;
}

export const Meter = forwardRef<HTMLMeterElement, MeterProps>(function Meter(
  {
    value,
    min = 0,
    max = 100,
    low,
    high,
    optimum,
    label,
    valueLabel,
    showValue = true,
    showThresholds = true,
    density,
    className,
    id: providedId,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const meterId = providedId ?? generatedId;
  const percent = (entry: number) =>
    max > min ? (Math.min(max, Math.max(min, entry || 0)) - min) / (max - min) : 0;
  const automaticLabel = `${Math.round(percent(value) * 100)}%`;
  const thresholds = showThresholds
    ? [low, high].filter((entry) => entry !== undefined && entry > min && entry < max)
    : [];
  return (
    <div className={cx("cf-meter", className)} data-density={density}>
      {label || showValue ? (
        <div className="cf-meter__header">
          {label ? (
            <label className="cf-meter__label" htmlFor={meterId}>
              {label}
            </label>
          ) : (
            <span />
          )}
          {showValue ? <span className="cf-meter__value">{valueLabel ?? automaticLabel}</span> : null}
        </div>
      ) : null}
      <div className="cf-meter__track">
        <meter
          ref={ref}
          className="cf-meter__control"
          id={meterId}
          min={min}
          max={max}
          low={low}
          high={high}
          optimum={optimum}
          value={Number.isFinite(value) ? value : min}
          aria-valuetext={typeof valueLabel === "string" ? valueLabel : automaticLabel}
          {...props}
        >
          {automaticLabel}
        </meter>
        {thresholds.map((entry) => (
          <span
            key={entry}
            className="cf-meter__threshold"
            style={{ insetInlineStart: `${percent(entry!) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
});

export interface SparklineProps
  extends
    Omit<
      SVGAttributes<SVGSVGElement>,
      "values" | "min" | "max" | "children" | "viewBox" | "preserveAspectRatio"
    >,
    DensityProps {
  /** Values from the oldest to the newest. Null makes a gap. */
  values: readonly (number | null)[];
  /** Text alternative. */
  label: string;
  tone?: Tone;
  /** Fills the space below the line. */
  area?: boolean;
  min?: number;
  max?: number;
}

export const Sparkline = forwardRef<SVGSVGElement, SparklineProps>(function Sparkline(
  { values, label, tone = "accent", area = false, min, max, density, className, ...props },
  ref,
) {
  const paths = getSparklinePaths(values, { min, max });
  return (
    <svg
      ref={ref}
      className={cx("cf-sparkline", className)}
      data-density={density}
      data-tone={tone}
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      {...props}
    >
      {area && paths.area ? <path className="cf-sparkline__area" d={paths.area} /> : null}
      {paths.line ? <path className="cf-sparkline__line" d={paths.line} /> : null}
      {paths.points ? <path className="cf-sparkline__points" d={paths.points} /> : null}
    </svg>
  );
});

export interface FormatNumberProps extends Omit<DataHTMLAttributes<HTMLDataElement>, "value" | "children"> {
  value: number;
  /** Options of `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
}

export const FormatNumber = forwardRef<HTMLDataElement, FormatNumberProps>(function FormatNumber(
  { value, format, locale = "en", className, ...props },
  ref,
) {
  return (
    <data
      ref={ref}
      className={cx("cf-format-number", className)}
      value={Number.isFinite(value) ? value : undefined}
      {...props}
    >
      {formatNumber(value, { ...format, locale })}
    </data>
  );
});

export interface FormatBytesProps extends Omit<DataHTMLAttributes<HTMLDataElement>, "value" | "children"> {
  value: number;
  /** Decimal units count by 1000 (kB, MB), binary units by 1024 (KiB, MiB). */
  units?: ByteUnits;
  locale?: string;
}

export const FormatBytes = forwardRef<HTMLDataElement, FormatBytesProps>(function FormatBytes(
  { value, units = "decimal", locale = "en", className, ...props },
  ref,
) {
  return (
    <data
      ref={ref}
      className={cx("cf-format-bytes", className)}
      value={Number.isFinite(value) ? value : undefined}
      {...props}
    >
      {formatBytes(value, { units, locale })}
    </data>
  );
});
