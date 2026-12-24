"use client";

import { forwardRef, useEffect } from "react";
import type { HTMLAttributes } from "react";
import { createTabNavController } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import type { DensityProps, LinkItem } from "./types.js";
import { cx, externalLinkProps } from "./utils.js";

export interface TabNavProps extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
  links: readonly LinkItem[];
  label: string;
}

/** Links between pages that look like Tabs. The link of the current page scrolls into view. */
export const TabNav = forwardRef<HTMLElement, TabNavProps>(function TabNav(
  { links, label, density, className, ...props },
  forwardedRef,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const current = links.find((link) => link.current)?.href;

  useEffect(() => {
    if (!rootRef.current) return;
    const controller = createTabNavController(rootRef.current);
    return () => controller.destroy();
  }, [current, rootRef]);

  return (
    <nav
      aria-label={label}
      {...props}
      ref={setRoot}
      className={cx("cf-tab-nav", className)}
      data-density={density}
      data-cf-tab-nav
      data-cf-tab-nav-managed="true"
    >
      <ul className="cf-tabs__list">
        {links.map((link) => (
          <li key={link.href}>
            <a
              className="cf-tabs__tab"
              href={link.href}
              aria-current={link.current ? "page" : undefined}
              {...externalLinkProps(link.external)}
            >
              {link.label}
              {link.external ? <span className="cf-visually-hidden"> (opens in a new tab)</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
});
