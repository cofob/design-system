"use client";

import { createMenuNavigation, restoreFocus } from "@cofob/design-system-css";
import type { MenuNavigation } from "@cofob/design-system-css";
import { forwardRef, Fragment, useEffect, useId, useRef, useState } from "react";
import type { HTMLAttributes, MouseEvent, ReactNode, RefObject } from "react";
import { useControllableState } from "./client-utils.js";
import { ownsFocus, Trigger } from "./modal-dialog.js";
import { findOverlayTrigger, useFloatingPositioning, usePopoverElement } from "./popover-element.js";
import { ShortcutText } from "./shortcut.js";
import type { DensityProps, MenuGroup, MenuItem, Size } from "./types.js";
import { cx } from "./utils.js";

type MenuEntry = MenuItem | MenuGroup;

interface MenuEntriesProps {
  entries: readonly MenuEntry[];
  /** ID of the menu, for the labels of the groups. */
  id: string;
  size: Size;
  /** Class of the items. Submenus always have the items of a menu. */
  itemClassName?: string;
  /** The item that Tab reaches. */
  tabStop?: string | undefined;
  onItemFocus?: (id: string) => void;
  onItemClick: (item: MenuItem, event: MouseEvent<HTMLElement>) => void;
}

/** Items, groups, and submenus of DropdownMenu, ContextMenu, and MenuBar. */
export function MenuEntries({
  entries,
  id,
  size,
  itemClassName = "cf-menu__item cf-dropdown-menu__item",
  tabStop,
  onItemFocus,
  onItemClick,
}: MenuEntriesProps) {
  const renderItem = (item: MenuItem) => {
    const itemProps = {
      className: itemClassName,
      role: item.type ? `menuitem${item.type}` : "menuitem",
      tabIndex: item.id === tabStop ? 0 : -1,
      "aria-checked": item.type ? Boolean(item.checked) : undefined,
      "aria-disabled": item.disabled || undefined,
      "aria-haspopup": item.submenu ? ("menu" as const) : undefined,
      // createMenuNavigation changes it.
      "aria-expanded": item.submenu ? false : undefined,
      "data-destructive": item.destructive || undefined,
      "data-tone": item.destructive ? "danger" : undefined,
      onFocus: () => {
        if (!item.disabled) onItemFocus?.(item.id);
      },
      onClick: (event: MouseEvent<HTMLElement>) => {
        if (item.disabled) event.preventDefault();
        else if (!item.submenu) onItemClick(item, event);
      },
    };
    const content = (
      <>
        {item.icon ? (
          <span className="cf-menu__icon" aria-hidden="true">
            {item.icon}
          </span>
        ) : null}
        <span className="cf-menu__label">{item.label}</span>
        {item.shortcut ? (
          <>
            {" "}
            <kbd className="cf-menu__shortcut">
              <ShortcutText shortcut={item.shortcut} />
            </kbd>
          </>
        ) : null}
      </>
    );
    return (
      <Fragment key={item.id}>
        {item.href ? (
          <a href={item.disabled ? undefined : item.href} {...itemProps}>
            {content}
          </a>
        ) : (
          <button type="button" disabled={item.disabled} {...itemProps}>
            {content}
          </button>
        )}
        {item.submenu ? (
          <div
            className="cf-menu"
            role="menu"
            aria-label={item.label}
            popover="manual"
            tabIndex={-1}
            data-state="closed"
            data-size={size}
          >
            <MenuEntries
              entries={item.submenu}
              id={`${id}-${encodeURIComponent(item.id)}`}
              size={size}
              onItemClick={onItemClick}
            />
          </div>
        ) : null}
      </Fragment>
    );
  };

  return entries.map((entry, index) => {
    if (!("items" in entry)) return renderItem(entry);
    const labelId = `${id}-${encodeURIComponent(entry.id)}-label`;
    const next = entries[index + 1];
    return (
      <Fragment key={entry.id}>
        {index > 0 ? <div className="cf-menu__separator" role="separator" /> : null}
        <div role="group" aria-labelledby={entry.label ? labelId : undefined}>
          {entry.label ? (
            <div className="cf-menu__group-label" id={labelId}>
              {entry.label}
            </div>
          ) : null}
          {entry.items.map(renderItem)}
        </div>
        {next && !("items" in next) ? <div className="cf-menu__separator" role="separator" /> : null}
      </Fragment>
    );
  });
}

/** The item that Tab reaches: the last one with the focus, or the first one. */
export function useTabStop(entries: readonly MenuEntry[]): [string | undefined, (id: string) => void] {
  const [activeId, setActiveId] = useState<string>();
  const enabled = entries
    .flatMap((entry) => ("items" in entry ? entry.items : [entry]))
    .filter((item) => !item.disabled);
  return [(enabled.find((item) => item.id === activeId) ?? enabled[0])?.id, setActiveId];
}

function useMenuNavigation(
  menuRef: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
): RefObject<MenuNavigation | null> {
  const navigationRef = useRef<MenuNavigation | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    if (!menuRef.current) return;
    const navigation = createMenuNavigation(menuRef.current, { onClose: () => onCloseRef.current() });
    navigationRef.current = navigation;
    return () => navigation.destroy();
  }, [menuRef]);
  useEffect(() => {
    if (!open) navigationRef.current?.closeSubmenus();
  }, [open]);
  return navigationRef;
}

export interface DropdownMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect">, DensityProps {
  items: readonly (MenuItem | MenuGroup)[];
  trigger: ReactNode;
  triggerLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (item: MenuItem) => void;
  size?: Size;
  placement?: "top" | "right" | "bottom" | "left";
}

export const DropdownMenu = forwardRef<HTMLDivElement, DropdownMenuProps>(function DropdownMenu(
  {
    items: entries,
    trigger,
    triggerLabel,
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    onSelect,
    size = "md",
    placement = "bottom",
    id: providedId,
    hidden: hiddenProp,
    popover: popoverMode = "manual",
    onKeyDown: onMenuKeyDown,
    onToggle: onMenuToggle,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [ref, setRef] = usePopoverElement(open, setOpen, forwardedRef);
  const rootRef = useRef<HTMLDivElement>(null);
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const [tabStop, setTabStop] = useTabStop(entries);
  useFloatingPositioning(open, ref, rootRef, ".cf-dropdown-menu__trigger", placement);

  const closeAndReturnFocus = () => {
    setOpen(false);
    queueMicrotask(() => {
      if (!ownsFocus(ref.current)) return;
      restoreFocus(triggerElement ?? findOverlayTrigger(rootRef.current, ".cf-dropdown-menu__trigger"));
    });
  };

  const navigationRef = useMenuNavigation(ref, open, closeAndReturnFocus);
  const openAt = (position: "first" | "last") => {
    setOpen(true);
    queueMicrotask(() => navigationRef.current?.focusItem(position));
  };

  return (
    <div ref={rootRef} className="cf-dropdown-menu-root" data-density={density}>
      <Trigger
        trigger={trigger}
        className="cf-dropdown-menu__trigger"
        label={triggerLabel}
        defaultLabel="Open menu"
        controls={id}
        expanded={open}
        hasPopup="menu"
        setTriggerElement={setTriggerElement}
        onPress={() => {
          if (open) setOpen(false);
          else openAt("first");
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            openAt("first");
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            openAt("last");
          }
        }}
      />
      <div
        {...props}
        ref={setRef}
        id={id}
        role="menu"
        className={cx("cf-menu", "cf-dropdown-menu", className)}
        data-state={open ? "open" : "closed"}
        data-cf-fallback-open={open ? "true" : undefined}
        data-cf-positioned="anchor"
        data-placement={placement}
        data-size={size}
        hidden={hiddenProp ?? !open}
        onKeyDown={(event) => {
          onMenuKeyDown?.(event);
          if (!event.defaultPrevented) navigationRef.current?.handleKey(event.nativeEvent);
        }}
        onToggle={onMenuToggle}
        popover={popoverMode}
      >
        <MenuEntries
          entries={entries}
          id={id}
          size={size}
          tabStop={tabStop}
          onItemFocus={setTabStop}
          onItemClick={(item, event) => {
            onSelect?.(item);
            // Some browsers do not focus a clicked button.
            if (item.keepOpen) event.currentTarget.focus();
            else {
              navigationRef.current?.closeSubmenus();
              closeAndReturnFocus();
            }
          }}
        />
      </div>
    </div>
  );
});
