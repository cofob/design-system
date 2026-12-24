"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { followsLink, keepSidebarFocus, VIEWPORT_QUERIES } from "@cofob/design-system-css";
import type { SidebarGroupModel, SidebarLinkModel } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { Drawer } from "./client.js";
import { useMediaQuery } from "./media-query.js";
import { cx, externalLinkProps } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface SidebarLink extends SidebarLinkModel {
  /** Decorative icon before the label. */
  icon?: ReactNode;
}

export interface SidebarGroup extends Omit<SidebarGroupModel, "links"> {
  links: readonly SidebarLink[];
}

export interface SidebarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  groups: readonly SidebarGroup[];
  label?: string;
  header?: ReactNode;
  footer?: ReactNode;
  /** Text of the button that opens the navigation on a narrow screen. */
  triggerLabel?: string;
  closeLabel?: string;
}

/** Navigation at the side of the page. On a narrow screen, a button opens it in a drawer. */
export const Sidebar = forwardRef<HTMLDivElement, SidebarProps>(function Sidebar(
  {
    groups,
    label = "Navigation",
    header,
    footer,
    triggerLabel = "Menu",
    closeLabel = "Close menu",
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const restoreFocusRef = useRef<(() => void) | null>(null);
  const [open, setOpen] = useState(false);
  const [toggled, setToggled] = useState<Readonly<Record<string, boolean>>>({});
  const wide = useMediaQuery(VIEWPORT_QUERIES.md);
  useEffect(() => {
    if (!wide || !open || !rootRef.current) return;
    restoreFocusRef.current = keepSidebarFocus(rootRef.current);
    setOpen(false);
  }, [wide, open, rootRef]);
  useEffect(() => {
    if (open) return;
    restoreFocusRef.current?.();
    restoreFocusRef.current = null;
  }, [open]);

  const isExpanded = (group: SidebarGroup) =>
    toggled[group.id] ?? (group.defaultOpen !== false || group.links.some((link) => link.current));

  const nav = (
    <nav
      className="cf-sidebar__nav"
      aria-label={label}
      onClick={(event) => {
        if (followsLink(event.nativeEvent)) setOpen(false);
      }}
    >
      {header ? <div className="cf-sidebar__header">{header}</div> : null}
      {groups.map((group) => {
        const labelId = `${id}-${encodeURIComponent(group.id)}`;
        const collapsible = group.collapsible && group.label;
        const list = (
          <ul
            className="cf-sidebar__list"
            aria-labelledby={group.label && !collapsible ? labelId : undefined}
          >
            {group.links.map((link) => (
              <li key={link.href}>
                <a
                  className="cf-sidebar__link"
                  href={link.href}
                  aria-current={link.current ? "page" : undefined}
                  {...externalLinkProps(link.external)}
                >
                  {link.icon ? (
                    <span className="cf-sidebar__icon" aria-hidden="true">
                      {link.icon}
                    </span>
                  ) : null}
                  <span className="cf-sidebar__label">
                    {link.label}
                    {link.external ? <span className="cf-visually-hidden"> (opens in a new tab)</span> : null}
                  </span>{" "}
                  {link.badge === undefined ? null : (
                    <span className="cf-badge cf-sidebar__badge" data-size="sm">
                      {link.badge}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        );
        return collapsible ? (
          <details
            className="cf-sidebar__group"
            key={group.id}
            open={isExpanded(group)}
            onToggle={(event) => {
              const next = event.currentTarget.open;
              if (next !== isExpanded(group)) setToggled({ ...toggled, [group.id]: next });
            }}
          >
            <summary className="cf-sidebar__group-label">{group.label}</summary>
            {list}
          </details>
        ) : (
          <div className="cf-sidebar__group" key={group.id}>
            {group.label ? (
              <p className="cf-sidebar__group-label" id={labelId}>
                {group.label}
              </p>
            ) : null}
            {list}
          </div>
        );
      })}
      {footer ? <div className="cf-sidebar__footer">{footer}</div> : null}
    </nav>
  );

  return (
    <div
      {...props}
      ref={setRoot}
      className={cx("cf-sidebar", className)}
      data-density={density}
      data-cf-sidebar
      data-cf-sidebar-managed="true"
    >
      {open ? null : nav}
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="left"
        title={label}
        closeLabel={closeLabel}
        trigger={
          <button type="button" className="cf-button cf-sidebar__toggle" data-variant="secondary">
            {triggerLabel}
          </button>
        }
      >
        {open ? nav : null}
      </Drawer>
    </div>
  );
});
