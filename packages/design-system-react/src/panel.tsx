"use client";

import { forwardRef, useEffect, useId, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { createScrollFocusController } from "@cofob/design-system-css";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, "title">, DensityProps {
  /** Heading in the bar. It also names the panel. */
  title?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Second line below the title, such as a state. */
  description?: ReactNode;
  /** Content before the title, such as an avatar or a button that goes back. */
  leading?: ReactNode;
  /** Controls in the bar after the title, such as a search field. */
  toolbar?: ReactNode;
  /** Buttons at the end of the bar. */
  actions?: ReactNode;
  /** Content below the part that scrolls, such as a StatusBar or an input. */
  footer?: ReactNode;
  padding?: "none" | "md";
  /** Set to false if the content scrolls itself. One child then fills the panel. */
  scrollable?: boolean;
}

/** Fills its container. The bar and the footer stay visible while the content scrolls. */
export const Panel = forwardRef<HTMLElement, PanelProps>(function Panel(
  {
    title,
    headingLevel = 2,
    description,
    leading,
    toolbar,
    actions,
    footer,
    padding = "md",
    scrollable = true,
    density,
    className,
    children,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = scrollable && bodyRef.current && createScrollFocusController(bodyRef.current);
    if (controller) return () => controller.destroy();
  }, [scrollable]);
  const Title = `h${headingLevel}` as const;
  const heading = title ? (
    <Title className="cf-panel__title" id={titleId}>
      {title}
    </Title>
  ) : null;
  return (
    <section
      ref={ref}
      className={cx("cf-panel", className)}
      data-density={density}
      data-padding={padding}
      data-scrollable={scrollable}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (title && !ariaLabel ? titleId : undefined)}
      {...props}
    >
      {title || description || leading || toolbar || actions ? (
        <div className="cf-panel__bar">
          {leading ? <div className="cf-panel__leading">{leading}</div> : null}
          {description ? (
            <div className="cf-panel__heading">
              {heading}
              <p className="cf-panel__description">{description}</p>
            </div>
          ) : (
            heading
          )}
          {toolbar ? <div className="cf-panel__toolbar">{toolbar}</div> : null}
          {actions ? <div className="cf-panel__actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="cf-panel__body" ref={bodyRef}>
        {children}
      </div>
      {footer ? <div className="cf-panel__footer">{footer}</div> : null}
    </section>
  );
});
