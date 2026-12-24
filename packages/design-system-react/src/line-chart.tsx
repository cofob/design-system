"use client";

import { forwardRef, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import {
  createLineChartCursorController,
  getLineChartDrawing,
  LINE_CHART_DEFAULT_SIZE,
} from "@cofob/design-system-css";
import type { LineChartCursorMode, LineChartModel } from "@cofob/design-system-css";
import { useControllableState } from "./client-utils.js";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface LineChartProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children">, LineChartModel, DensityProps {
  /** Name of the chart. */
  label: ReactNode;
  labelHidden?: boolean;
  yLabel?: ReactNode;
  /** Position of the cursor. On a time axis, a timestamp. Null means no cursor. */
  cursor?: number | null;
  onCursorChange?: (x: number | null) => void;
  cursorMode?: LineChartCursorMode;
}

/** Lines over a numeric or a time axis. The pointer and the arrow keys read the values. */
export const LineChart = forwardRef<HTMLDivElement, LineChartProps>(function LineChart(
  {
    series,
    label,
    labelHidden = false,
    xType,
    formatX,
    formatY,
    xLabel,
    yLabel,
    minY,
    maxY,
    references,
    step,
    showLineLabels,
    cursor: controlledCursor,
    onCursorChange,
    cursorMode = "hover",
    emptyLabel = "No data",
    locale,
    timeZone,
    density,
    className,
    ...props
  },
  ref,
) {
  const id = useId();
  const plotRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(LINE_CHART_DEFAULT_SIZE);
  const [cursor, setCursor] = useControllableState<number | null>({
    value: controlledCursor,
    defaultValue: null,
    ...(onCursorChange ? { onChange: onCursorChange } : {}),
  });
  const drawing = useMemo(
    () =>
      getLineChartDrawing(
        {
          series,
          xType,
          formatX,
          formatY,
          xLabel,
          minY,
          maxY,
          references,
          step,
          showLineLabels,
          emptyLabel,
          locale,
          timeZone,
        },
        size,
      ),
    [
      series,
      xType,
      formatX,
      formatY,
      xLabel,
      minY,
      maxY,
      references,
      step,
      showLineLabels,
      emptyLabel,
      locale,
      timeZone,
      size,
    ],
  );
  const reading = drawing.read(cursor);
  const empty = drawing.positions.length === 0;

  const current = useRef({ drawing, cursorMode, setCursor });
  useEffect(() => {
    current.current = { drawing, cursorMode, setCursor };
  });
  useEffect(() => {
    if (!plotRef.current) return;
    const controller = createLineChartCursorController(plotRef.current, {
      getPositions: () => current.current.drawing.positions,
      getMode: () => current.current.cursorMode,
      onCursorChange: (x) => current.current.setCursor(x),
      onResize: setSize,
    });
    return () => controller.destroy();
  }, []);

  const referenceLabels = (axis: "x" | "y") =>
    drawing.references.map((reference, index) =>
      reference.axis === axis ? (
        <span
          key={index}
          className="cf-line-chart__reference-label"
          data-axis={axis}
          data-align={reference.align}
          data-below={reference.below || undefined}
          style={
            (axis === "x"
              ? { insetInlineStart: `${reference.position}%`, "--cf-line-chart-row": reference.row }
              : { insetBlockStart: `${reference.position}%` }) as CSSProperties
          }
        >
          {reference.label}
        </span>
      ) : null,
    );

  return (
    <div {...props} ref={ref} className={cx("cf-line-chart", className)} data-density={density}>
      <div className="cf-line-chart__header">
        <label
          className={cx("cf-line-chart__label", labelHidden && "cf-visually-hidden")}
          htmlFor={`${id}-input`}
        >
          {label}
        </label>
        <span className="cf-line-chart__position">{reading.text}</span>
      </div>
      {empty ? null : (
        <ul className="cf-line-chart__legend">
          {reading.values.map((value, index) => (
            <li key={index} className="cf-line-chart__item" data-series={value.slot} data-tone={value.tone}>
              <svg
                className="cf-line-chart__key"
                viewBox="0 0 24 8"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path className="cf-line-chart__line" d="M1 4H23" />
              </svg>
              <span className="cf-line-chart__name">{value.label}</span>{" "}
              <span
                className="cf-line-chart__value"
                style={{ minInlineSize: `${drawing.valueWidths[index]}ch` }}
              >
                {value.text}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="cf-line-chart__body">
        {yLabel ? <div className="cf-line-chart__y-label">{yLabel}</div> : null}
        {drawing.referenceRows > 0 ? (
          <div
            className="cf-line-chart__references"
            style={{ "--cf-line-chart-rows": drawing.referenceRows } as CSSProperties}
          >
            {referenceLabels("x")}
          </div>
        ) : null}
        <div className="cf-line-chart__y-axis" aria-hidden="true">
          {drawing.yTicks.map((tick) => (
            <span
              key={tick.position}
              className="cf-line-chart__tick"
              style={{ insetBlockStart: `${tick.position}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
        <div ref={plotRef} className="cf-line-chart__plot" data-cursor-mode={cursorMode}>
          <div className="cf-line-chart__layer">
            {drawing.yTicks.map((tick) => (
              <span
                key={tick.position}
                className="cf-line-chart__grid"
                style={{ insetBlockStart: `${tick.position}%` }}
              />
            ))}
            {drawing.references.map(({ axis, position, size: length }, index) => (
              <span
                key={index}
                className="cf-line-chart__reference"
                data-axis={axis}
                data-band={length !== undefined || undefined}
                style={
                  axis === "x"
                    ? {
                        insetInlineStart: `${position}%`,
                        ...(length === undefined ? {} : { inlineSize: `${length}%` }),
                      }
                    : {
                        insetBlockStart: `${position}%`,
                        ...(length === undefined ? {} : { blockSize: `${length}%` }),
                      }
                }
              />
            ))}
            <svg
              className="cf-line-chart__drawing"
              viewBox="0 0 1000 1000"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {drawing.lines.map((line, index) => (
                <g
                  key={index}
                  className="cf-line-chart__series"
                  data-series={line.slot}
                  data-tone={line.tone}
                  data-muted={line.muted || undefined}
                >
                  {line.area ? <path className="cf-line-chart__area" d={line.area} /> : null}
                  {line.line ? <path className="cf-line-chart__line" d={line.line} /> : null}
                  {line.dots ? <path className="cf-line-chart__dots" d={line.dots} /> : null}
                </g>
              ))}
            </svg>
            {drawing.lineLabels.map((name, index) => (
              <span
                key={index}
                className="cf-line-chart__line-label"
                aria-hidden="true"
                data-muted={name.muted || undefined}
                data-below={name.below || undefined}
                style={{ insetInlineStart: `${name.x}%`, insetBlockStart: `${name.y}%` }}
              >
                {name.label}
              </span>
            ))}
            {referenceLabels("y")}
            {empty ? <span className="cf-line-chart__empty">{emptyLabel}</span> : null}
          </div>
          {empty ? null : (
            <>
              <div className="cf-line-chart__layer" aria-hidden="true">
                {reading.active ? (
                  <span
                    className="cf-line-chart__cursor"
                    style={{ insetInlineStart: `${reading.position}%` }}
                  />
                ) : null}
                {reading.values.map((value, index) =>
                  value.position === null ? null : (
                    <span
                      key={index}
                      className="cf-line-chart__marker"
                      data-series={value.slot}
                      data-tone={value.tone}
                      style={{
                        insetInlineStart: `${reading.position}%`,
                        insetBlockStart: `${value.position}%`,
                      }}
                    />
                  ),
                )}
              </div>
              <input
                className="cf-line-chart__input"
                id={`${id}-input`}
                type="range"
                min={0}
                max={drawing.positions.length - 1}
                value={reading.index}
                aria-valuetext={reading.valueText}
                // The controller reads the native events.
                onChange={() => undefined}
              />
            </>
          )}
        </div>
        <div className="cf-line-chart__x-axis" aria-hidden="true">
          {drawing.xTicks.map((tick) => (
            <span
              key={tick.position}
              className="cf-line-chart__tick"
              data-align={tick.align}
              style={{ insetInlineStart: `${tick.position}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
        {xLabel ? <div className="cf-line-chart__x-label">{xLabel}</div> : null}
      </div>
    </div>
  );
});
