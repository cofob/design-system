"use client";

import { createMenuBarController } from "@cofob/design-system-css";
import type { MenuBarController } from "@cofob/design-system-css";
import { forwardRef, useEffect, useId, useRef } from "react";
import type { HTMLAttributes } from "react";
import { useMergedRef } from "./client-utils.js";
import { MenuEntries, useTabStop } from "./menu.js";
import type { DensityProps, MenuItem, Size } from "./types.js";
import { cx } from "./utils.js";

export interface MenuBarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect">, DensityProps {
  /** Accessible name of the bar. */
  label: string;
  /** The items of the bar. An item with `submenu` opens a menu. */
  items: readonly MenuItem[];
  /** Called after the menu has closed and the focus has returned. */
  onSelect?: (item: MenuItem) => void;
  size?: Size;
}

/** Menus next to each other. While one is open, the arrow keys and the pointer open the others. */
export const MenuBar = forwardRef<HTMLDivElement, MenuBarProps>(function MenuBar(
  { label, items, onSelect, size = "md", onKeyDown, density, className, ...props },
  forwardedRef,
) {
  const [ref, setRef] = useMergedRef(forwardedRef);
  const controllerRef = useRef<MenuBarController | null>(null);
  const id = useId();
  const [tabStop, setTabStop] = useTabStop(items);
  useEffect(() => {
    if (!ref.current) return;
    const controller = createMenuBarController(ref.current, { managed: true });
    controllerRef.current = controller;
    return () => controller.destroy();
  }, [ref]);
  return (
    <div
      {...props}
      ref={setRef}
      role="menubar"
      aria-label={label}
      className={cx("cf-menu-bar", className)}
      data-density={density}
      data-size={size}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) controllerRef.current?.handleKey(event.nativeEvent);
      }}
    >
      <MenuEntries
        entries={items}
        id={id}
        size={size}
        itemClassName="cf-menu-bar__item"
        tabStop={tabStop}
        onItemFocus={setTabStop}
        onItemClick={(item, event) => {
          // Some browsers do not focus a clicked button.
          if (item.keepOpen) event.currentTarget.focus();
          else controllerRef.current?.close();
          onSelect?.(item);
        }}
      />
    </div>
  );
});
