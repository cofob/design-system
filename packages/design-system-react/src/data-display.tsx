import { getShortcutSeparator } from "@cofob/design-system-css";
import { forwardRef } from "react";
import type { CSSProperties, HTMLAttributes, OlHTMLAttributes, ReactNode } from "react";
import { KeyCombination } from "./key-combination.js";
import { ShortcutKeys } from "./shortcut.js";
import type { DensityProps, Size, Tone } from "./types.js";
import { cx } from "./utils.js";

export interface KbdProps extends HTMLAttributes<HTMLElement>, DensityProps {
  /** Keys pressed together, in order. Use `children` for a single plain key. */
  keys?: readonly string[];
  /** Keys in the form `mod+d`. `mod` is Command on Apple platforms and Control elsewhere. */
  shortcut?: string;
  /** Text between the keys. */
  separator?: string;
  /** Replaces the generated text that assistive technology reads. */
  label?: string;
}

export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(
  { keys, shortcut, separator, label, density, className, children, ...props },
  ref,
) {
  if (!keys && shortcut === undefined) {
    return (
      <kbd ref={ref} className={cx("cf-kbd", className)} data-density={density} {...props}>
        {label ? (
          <>
            <span className="cf-visually-hidden">{label}</span>
            <span aria-hidden="true">{children}</span>
          </>
        ) : (
          children
        )}
      </kbd>
    );
  }
  return (
    <kbd
      ref={ref}
      className={cx("cf-kbd", className)}
      data-density={density}
      data-combination="true"
      {...props}
    >
      {shortcut === undefined ? (
        <KeyCombination keys={keys ?? []} separator={separator ?? "+"} label={label} />
      ) : (
        <ShortcutKeys
          shortcut={shortcut}
          separator={separator ?? getShortcutSeparator(shortcut)}
          label={label}
        />
      )}
    </kbd>
  );
});

export interface DescriptionListItem {
  id?: string;
  term: ReactNode;
  /** Quiet text after the term. */
  detail?: ReactNode;
  description: ReactNode;
  /** Marks a sum of the other rows. */
  total?: boolean;
}

export interface DescriptionListProps extends HTMLAttributes<HTMLDListElement>, DensityProps {
  items?: readonly DescriptionListItem[];
  layout?: "stacked" | "side-by-side";
  divided?: boolean;
  /** With `side-by-side`, puts the descriptions at the end of the line. Use it for short values and numbers. */
  align?: "start" | "end";
  termWidth?: string;
  /** Smallest width of a column. The items then fill as many columns as there is space for. */
  minColumnWidth?: string;
}

export const DescriptionList = forwardRef<HTMLDListElement, DescriptionListProps>(function DescriptionList(
  {
    items,
    layout = "stacked",
    divided = false,
    align = "start",
    termWidth,
    minColumnWidth,
    density,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  return (
    <dl
      ref={ref}
      className={cx("cf-description-list", className)}
      data-density={density}
      data-layout={layout}
      data-divided={divided || undefined}
      data-align={align === "end" ? align : undefined}
      style={
        {
          ...(termWidth && { "--cf-description-list-term-width": termWidth }),
          ...(minColumnWidth && { "--cf-description-list-min-column": minColumnWidth }),
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      {items?.map((item, index) => (
        <div key={item.id ?? index} data-total={item.total || undefined}>
          <dt>
            {item.term}
            {item.detail ? (
              <>
                {" "}
                <span className="cf-description-list__detail">{item.detail}</span>
              </>
            ) : null}
          </dt>
          <dd>{item.description}</dd>
        </div>
      ))}
      {children}
    </dl>
  );
});

export interface StatTrend {
  value: ReactNode;
  direction: "up" | "down" | "flat";
  /** Whether the change is good or bad. It does not depend on the direction. */
  tone?: "neutral" | "success" | "danger";
  /** Replaces the generated text read before the value, for example `Down, favorable`. */
  label?: string;
}

const trendArrows = { up: "↑", down: "↓", flat: "→" } as const;
const trendDirections = { up: "Up", down: "Down", flat: "No change" } as const;
const trendTones = { neutral: "", success: ", favorable", danger: ", unfavorable" } as const;

export interface StatProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  description?: ReactNode;
  trend?: StatTrend;
  size?: Size;
}

export const Stat = forwardRef<HTMLDivElement, StatProps>(function Stat(
  { label, value, unit, description, trend, size = "md", density, className, ...props },
  ref,
) {
  const trendTone = trend?.tone ?? "neutral";
  return (
    <div ref={ref} className={cx("cf-stat", className)} data-density={density} data-size={size} {...props}>
      <div className="cf-stat__label">{label}</div>
      <div className="cf-stat__value">
        {value}
        {unit ? (
          <>
            {" "}
            <span className="cf-stat__unit">{unit}</span>
          </>
        ) : null}
      </div>
      {trend || description ? (
        <div className="cf-stat__meta">
          {trend ? (
            <span className="cf-stat__trend" data-direction={trend.direction} data-tone={trendTone}>
              <span className="cf-visually-hidden">
                {`${trend.label ?? `${trendDirections[trend.direction]}${trendTones[trendTone]}`}: `}
              </span>
              <span aria-hidden="true">{trendArrows[trend.direction]}</span>
              <span>{trend.value}</span>
              {trendTone === "neutral" ? null : (
                <span aria-hidden="true">{trendTone === "success" ? "✓" : "!"}</span>
              )}
            </span>
          ) : null}
          {description ? <span className="cf-stat__description">{description}</span> : null}
        </div>
      ) : null}
    </div>
  );
});

export interface TimelineItem {
  id: string;
  title: ReactNode;
  /** Visible time. Defaults to `dateTime`. */
  time?: ReactNode;
  /** Machine-readable value for `<time datetime>`. */
  dateTime?: string;
  body?: ReactNode;
  tone?: Tone;
  /** Text read before the title for tones that carry a status. */
  toneLabel?: string;
  /** Decorative marker content. Defaults to a dot or to the status symbol of the tone. */
  marker?: ReactNode;
}

const timelineMarkers: Partial<Record<Tone, string>> = {
  info: "i",
  success: "✓",
  warning: "!",
  danger: "×",
};
const timelineToneLabels: Partial<Record<Tone, string>> = {
  info: "Information",
  success: "Success",
  warning: "Warning",
  danger: "Error",
};

export interface TimelineProps extends OlHTMLAttributes<HTMLOListElement>, DensityProps {
  items?: readonly TimelineItem[];
}

export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
  { items, density, className, children, ...props },
  ref,
) {
  return (
    <ol ref={ref} className={cx("cf-timeline", className)} data-density={density} {...props}>
      {items?.map((item) => {
        const tone = item.tone ?? "neutral";
        const toneLabel = item.toneLabel ?? timelineToneLabels[tone];
        const time = item.time ?? item.dateTime;
        return (
          <li className="cf-timeline__item" data-tone={tone} key={item.id}>
            <span className="cf-timeline__marker" aria-hidden="true">
              {item.marker ?? timelineMarkers[tone]}
            </span>
            <div className="cf-timeline__content">
              {time ? (
                item.dateTime ? (
                  <time className="cf-timeline__time" dateTime={item.dateTime}>
                    {time}
                  </time>
                ) : (
                  <span className="cf-timeline__time">{time}</span>
                )
              ) : null}
              <div className="cf-timeline__title">
                {toneLabel ? <span className="cf-visually-hidden">{`${toneLabel}: `}</span> : null}
                {item.title}
              </div>
              {item.body ? <div className="cf-timeline__body">{item.body}</div> : null}
            </div>
          </li>
        );
      })}
      {children}
    </ol>
  );
});

export interface FigureProps extends HTMLAttributes<HTMLElement>, DensityProps {
  caption?: ReactNode;
  /** Printed after `label`, for example `Figure 3.` */
  number?: number | string;
  label?: string;
  credit?: ReactNode;
  captionPosition?: "top" | "bottom";
}

export const Figure = forwardRef<HTMLElement, FigureProps>(function Figure(
  {
    caption,
    number,
    label = "Figure",
    credit,
    captionPosition = "bottom",
    density,
    className,
    children,
    ...props
  },
  ref,
) {
  const numbered = number !== undefined && number !== "";
  const figcaption =
    caption || numbered || credit ? (
      <figcaption className="cf-figure__caption">
        {numbered ? <span className="cf-figure__label">{`${label} ${number}.`}</span> : null}
        {numbered && caption ? " " : null}
        {caption}
        {credit ? (
          <>
            {" "}
            <span className="cf-figure__credit">{credit}</span>
          </>
        ) : null}
      </figcaption>
    ) : null;
  return (
    <figure ref={ref} className={cx("cf-figure", className)} data-density={density} {...props}>
      {captionPosition === "top" ? figcaption : null}
      {children}
      {captionPosition === "top" ? null : figcaption}
    </figure>
  );
});
