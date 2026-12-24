"use client";

import { createContextMenuController, getContextMenuPosition } from "@cofob/design-system-css";
import type { ContextMenuController, MenuPosition } from "@cofob/design-system-css";
import { forwardRef, useEffect, useId, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { useControllableState, useMergedRef } from "./client-utils.js";
import { MenuEntries, useTabStop } from "./menu.js";
import type { DensityProps, MenuGroup, MenuItem, Size } from "./types.js";
import { cx } from "./utils.js";

export interface ContextMenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect">, DensityProps {
  /** Accessible name of the menu. */
  label: string;
  items: readonly (MenuItem | MenuGroup)[];
  /** Area that opens the menu. */
  children?: ReactNode;
  /** Point in the window where the menu is open, or null while it is closed. */
  position?: MenuPosition | null;
  onPositionChange?: (position: MenuPosition | null) => void;
  /** Called after the menu has closed and the focus has returned. */
  onSelect?: (item: MenuItem) => void;
  size?: Size;
}

export const ContextMenu = forwardRef<HTMLDivElement, ContextMenuProps>(function ContextMenu(
  {
    label,
    items,
    children,
    position: controlledPosition,
    onPositionChange,
    onSelect,
    size = "md",
    id: providedId,
    onKeyDown,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [position, setPosition] = useControllableState<MenuPosition | null>({
    value: controlledPosition,
    defaultValue: null,
    onChange: onPositionChange,
  });
  const [ref, setRef] = useMergedRef(forwardedRef);
  const controllerRef = useRef<ContextMenuController | null>(null);
  const setPositionRef = useRef(setPosition);
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const [tabStop, setTabStop] = useTabStop(items);

  useEffect(() => {
    setPositionRef.current = setPosition;
  });
  useEffect(() => {
    if (!ref.current) return;
    const controller = createContextMenuController(ref.current, {
      managed: true,
      onPositionChange: (next) => setPositionRef.current(next),
    });
    controllerRef.current = controller;
    return () => controller.destroy();
  }, [ref]);
  // After the render, so that the items can depend on what was clicked.
  const { x, y } = position ?? {};
  useEffect(() => {
    if (x === undefined || y === undefined) controllerRef.current?.close();
    else controllerRef.current?.open({ x, y });
  }, [x, y]);

  return (
    <div
      className="cf-context-menu"
      data-density={density}
      onContextMenu={(event) => {
        if (event.defaultPrevented) return;
        const next = getContextMenuPosition(event.nativeEvent);
        if (!next) return;
        event.preventDefault();
        setPosition(next);
      }}
    >
      {children}
      <div
        {...props}
        ref={setRef}
        id={id}
        role="menu"
        aria-label={label}
        className={cx("cf-menu", className)}
        data-state="closed"
        data-size={size}
        popover="manual"
        tabIndex={-1}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) controllerRef.current?.handleKey(event.nativeEvent);
        }}
      >
        <MenuEntries
          entries={items}
          id={id}
          size={size}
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
    </div>
  );
});
