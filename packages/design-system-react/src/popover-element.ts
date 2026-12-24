"use client";

import { createPopoverController, restoreFocus } from "@cofob/design-system-css";
import { useEffect, useReducer, useRef } from "react";
import type { ForwardedRef, RefCallback, RefObject } from "react";
import { useMergedRef } from "./client-utils.js";
import { ownsFocus } from "./modal-dialog.js";

type PopoverElement = HTMLElement & {
  showPopover?: () => void;
  hidePopover?: () => void;
};

function isNativePopoverOpen(element: PopoverElement): boolean {
  try {
    return element.matches(":popover-open");
  } catch {
    return false;
  }
}

export function findOverlayTrigger(root: HTMLElement | null, selector: string): HTMLElement | null {
  const first = root?.firstElementChild;
  if (!(first instanceof HTMLElement)) return null;
  // A custom trigger component may not forward its class name.
  return first.matches(selector) ? first : (first.querySelector<HTMLElement>(selector) ?? first);
}

/** Keeps a native popover in the state `open`. */
export function usePopoverElement(
  open: boolean,
  setOpen: (open: boolean) => void,
  forwardedRef: ForwardedRef<HTMLDivElement>,
): [RefObject<HTMLDivElement | null>, RefCallback<HTMLDivElement>] {
  const [ref, setRef] = useMergedRef(forwardedRef);
  const returnFocusRef = useRef<Element | null>(null);
  const [toggleCount, countToggle] = useReducer((count: number) => count + 1, 0);
  // toggleCount reruns this when the platform hides the surface but a controlled parent keeps it open.
  useEffect(() => {
    const element = ref.current as PopoverElement | null;
    if (!element) return;
    if (typeof element.showPopover === "function") {
      try {
        const isOpen = isNativePopoverOpen(element);
        if (open && !isOpen) {
          returnFocusRef.current = ownsFocus(element) ? null : document.activeElement;
          element.showPopover();
        }
        if (!open && isOpen) {
          const focusWasInside = element.contains(document.activeElement);
          element.hidePopover?.();
          if (focusWasInside) restoreFocus(returnFocusRef.current);
        }
      } catch {
        // `hidden` and data-cf-fallback-open keep the surface usable without the native API.
      }
    }
  }, [open, toggleCount, ref]);
  useEffect(() => {
    const element = ref.current as PopoverElement | null;
    if (!element) return;
    const handleToggle = (event: Event) => {
      const newState = (event as Event & { newState?: "open" | "closed" }).newState;
      if (!newState) return;
      setOpen(newState === "open");
      countToggle();
    };
    element.addEventListener("toggle", handleToggle);
    return () => element.removeEventListener("toggle", handleToggle);
  }, [setOpen, ref]);
  return [ref, setRef];
}

export function useFloatingPositioning(
  open: boolean,
  surfaceRef: RefObject<HTMLDivElement | null>,
  rootRef: RefObject<HTMLDivElement | null>,
  triggerSelector: string,
  placement: "top" | "right" | "bottom" | "left",
) {
  useEffect(() => {
    const surface = surfaceRef.current;
    const trigger = findOverlayTrigger(rootRef.current, triggerSelector);
    if (!open || !surface || !trigger) return;
    const controller = createPopoverController(surface, { triggers: [], anchor: trigger, placement });
    return () => controller.destroy();
  }, [open, placement, rootRef, surfaceRef, triggerSelector]);
}
