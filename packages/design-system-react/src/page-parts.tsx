import { forwardRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface ActionBarProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  /** Buttons at the end of the bar. */
  actions?: ReactNode;
}

/** Stays at the bottom of the window while its parent scrolls. */
export const ActionBar = forwardRef<HTMLDivElement, ActionBarProps>(function ActionBar(
  { actions, density, className, children, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cx("cf-action-bar", className)} data-density={density} {...props}>
      {children ? <div className="cf-action-bar__content">{children}</div> : null}
      {actions ? <div className="cf-action-bar__actions">{actions}</div> : null}
    </div>
  );
});

/** Link to the page before or after the current one. */
export interface PageLink {
  href: string;
  title: ReactNode;
  /** Text above the title. */
  label?: ReactNode;
}

export interface PageLinksProps extends HTMLAttributes<HTMLElement>, DensityProps {
  previous?: PageLink;
  next?: PageLink;
  /** Accessible name of the navigation. */
  label?: string;
}

/** Links to the previous and the next page of a series. Without both, it renders nothing. */
export const PageLinks = forwardRef<HTMLElement, PageLinksProps>(function PageLinks(
  { previous, next, label = "Previous and next page", density, className, ...props },
  ref,
) {
  if (!previous && !next) return null;
  const links = [
    { link: previous, rel: "prev", text: "Previous" },
    { link: next, rel: "next", text: "Next" },
  ];
  return (
    <nav
      ref={ref}
      className={cx("cf-page-links", className)}
      aria-label={label}
      data-density={density}
      {...props}
    >
      {links.map(({ link, rel, text }) =>
        link ? (
          <a key={rel} className="cf-page-links__link" href={link.href} rel={rel}>
            <span className="cf-page-links__label">{link.label ?? text}</span>
            <span className="cf-page-links__title">{link.title}</span>
          </a>
        ) : null,
      )}
    </nav>
  );
});
