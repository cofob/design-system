"use client";

import { restoreFocus } from "@cofob/design-system-css";
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useReducer,
  useRef,
} from "react";
import type { ForwardedRef, HTMLAttributes, ReactElement, ReactNode } from "react";
import { useMergedRef } from "./client-utils.js";
import { cx } from "./utils.js";

export function ownsFocus(surface: HTMLElement | null): boolean {
  const active = document.activeElement;
  return !active || active === document.body || Boolean(surface?.contains(active));
}

interface TriggerElementProps extends HTMLAttributes<HTMLElement> {
  disabled?: boolean;
}

interface TriggerOptions {
  trigger: ReactNode;
  className: string;
  label: string | undefined;
  /** Names a trigger that is neither text nor an element, such as a number. */
  defaultLabel: string;
  controls: string;
  expanded: boolean;
  hasPopup?: "dialog" | "menu" | boolean;
  setTriggerElement?: (element: HTMLElement | null) => void;
  onPress: (event: React.SyntheticEvent<HTMLElement>) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>) => void;
}

const nativeInteractiveElements = new Set(["a", "button", "input", "select", "summary", "textarea"]);

export function Trigger(options: TriggerOptions): ReactElement {
  const { trigger } = options;
  if (isValidElement<TriggerElementProps>(trigger)) {
    if (trigger.type === Fragment) {
      if (Children.count(trigger.props.children) !== 1) {
        throw new Error("A design-system trigger Fragment must contain exactly one element.");
      }
      const child = Children.only(trigger.props.children);
      if (!isValidElement<TriggerElementProps>(child)) {
        throw new Error("A design-system trigger Fragment must contain an element, not plain text.");
      }
      return <Trigger {...options} trigger={child} />;
    }

    const original = trigger.props;
    const needsButtonSemantics =
      typeof trigger.type === "string" && !nativeInteractiveElements.has(trigger.type);
    const disabled =
      original.disabled || original["aria-disabled"] === true || original["aria-disabled"] === "true";
    const name = original["aria-label"] ?? options.label;
    return cloneElement(trigger, {
      className: cx(options.className, original.className),
      role: needsButtonSemantics ? (original.role ?? "button") : original.role,
      tabIndex: needsButtonSemantics ? (original.tabIndex ?? 0) : original.tabIndex,
      // An undefined value would remove the name that a component such as IconButton gives itself.
      ...(name === undefined ? {} : { "aria-label": name }),
      "aria-controls": original["aria-controls"] ?? options.controls,
      "aria-expanded": options.expanded,
      "aria-haspopup": original["aria-haspopup"] ?? options.hasPopup,
      onClick(event) {
        options.setTriggerElement?.(event.currentTarget);
        original.onClick?.(event);
        if (!event.defaultPrevented && !disabled) options.onPress(event);
      },
      onKeyDown(event) {
        options.setTriggerElement?.(event.currentTarget);
        original.onKeyDown?.(event);
        if (event.defaultPrevented || disabled) return;
        if (needsButtonSemantics && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          options.onPress(event);
          return;
        }
        options.onKeyDown?.(event);
      },
    });
  }

  return (
    <button
      type="button"
      className={cx("cf-button", options.className)}
      data-variant="secondary"
      aria-label={options.label ?? (typeof trigger === "string" ? undefined : options.defaultLabel)}
      aria-controls={options.controls}
      aria-expanded={options.expanded}
      aria-haspopup={options.hasPopup}
      onClick={(event) => {
        options.setTriggerElement?.(event.currentTarget);
        options.onPress(event);
      }}
      onKeyDown={(event) => {
        options.setTriggerElement?.(event.currentTarget);
        options.onKeyDown?.(event);
      }}
    >
      {trigger}
    </button>
  );
}

/** Shared lifecycle of the modal `dialog` element behind Dialog and Drawer. */
export function useModalDialog(
  open: boolean,
  setOpen: (open: boolean) => void,
  forwardedRef: ForwardedRef<HTMLDialogElement>,
) {
  const [dialogRef, setDialog] = useMergedRef(forwardedRef);
  const triggerRef = useRef<HTMLElement | null>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const pressStartedInsideRef = useRef(false);
  const [closeCount, countClose] = useReducer((count: number) => count + 1, 0);

  // closeCount reruns this when the platform closes the dialog but a controlled parent keeps it open.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const active = document.activeElement;
      // Some browsers do not focus a clicked button.
      returnFocusRef.current = active && active !== document.body ? active : triggerRef.current;
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      // React drops autoFocus from client-rendered markup, so showModal() cannot see it.
      Array.from(dialog.querySelectorAll<HTMLElement>("[data-cf-autofocus]"))
        .find((element) => element.closest("dialog") === dialog)
        ?.focus();
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open, closeCount, dialogRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trackPress = (event: Event) => {
      pressStartedInsideRef.current = event.target !== dialog;
    };
    dialog.addEventListener("pointerdown", trackPress);
    return () => {
      dialog.removeEventListener("pointerdown", trackPress);
      // Unmounting an open dialog fires no close event.
      if (dialog.open && !dialog.isConnected && document.activeElement === document.body)
        restoreFocus(returnFocusRef.current);
    };
  }, [dialogRef]);

  const setTriggerElement = useCallback((element: HTMLElement | null) => {
    triggerRef.current = element;
  }, []);
  // React bubbles cancel and close from nested dialogs and file inputs, so each handler checks its target.
  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    event.preventDefault();
    setOpen(false);
  };
  const handleClose = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    // The event is late, so the dialog can already be open again.
    if (event.target !== event.currentTarget || event.currentTarget.open) return;
    setOpen(false);
    countClose();
    if (ownsFocus(event.currentTarget)) restoreFocus(returnFocusRef.current);
  };
  const handleClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    // A drag that starts inside and ends on the backdrop also reports the dialog as the click target.
    const pressStartedInside = pressStartedInsideRef.current;
    pressStartedInsideRef.current = false;
    if (!event.defaultPrevented && event.target === event.currentTarget && !pressStartedInside)
      setOpen(false);
  };
  return { dialogRef, setDialog, setTriggerElement, handleCancel, handleClose, handleClick };
}
