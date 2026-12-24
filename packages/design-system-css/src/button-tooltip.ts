import { addListener, createCleanup, ownerDocument } from "./internal/dom.js";
import { createFloatingPositioner } from "./internal/floating.js";
import { createLayer } from "./internal/layers.js";
import { formatShortcut, isApplePlatform } from "./shortcut.js";
import type { TooltipPlacement } from "./tooltip.js";
import type { Controller } from "./types.js";

export interface ButtonTooltipControllerOptions {
  /** Side of the button. The default is the value of `data-cf-button-tooltip`, then `top`. */
  placement?: TooltipPlacement;
  /** Shortcut such as `mod+d`. The default is the value of `data-shortcut`. */
  shortcut?: string;
}

const DELAY_MS = 500;
/** Time to move the pointer across the gap between the button and the tooltip. */
const GRACE_MS = 120;
/** After one tooltip closes, the next one opens without a delay for this time. */
const WARM_MS = 300;
let lastClosed = -Infinity;

/**
 * Shows the accessible name of an icon button and its shortcut as a tooltip. The tooltip exists only while it is
 * open, and assistive technology does not read it, because it repeats the name.
 */
export function createButtonTooltipController(
  button: HTMLElement,
  options: ButtonTooltipControllerOptions = {},
): Controller {
  const cleanup = createCleanup();
  const document = ownerDocument(button);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hide = () => {};

  const createTooltip = (): HTMLElement | null => {
    const label = button.getAttribute("aria-label") ?? "";
    const shortcut = options.shortcut ?? button.dataset.shortcut;
    if (!label && !shortcut) return null;
    const tooltip = document.createElement("span");
    tooltip.className = "cf-tooltip cf-button-tooltip";
    tooltip.setAttribute("popover", "manual");
    tooltip.setAttribute("aria-hidden", "true");
    tooltip.dataset.placement = options.placement ?? (button.dataset.cfButtonTooltip || "top");
    tooltip.append(label);
    if (shortcut) {
      const keys = document.createElement("kbd");
      keys.className = "cf-button-tooltip__shortcut";
      keys.textContent = formatShortcut(shortcut, isApplePlatform());
      tooltip.append(keys);
    }
    return tooltip;
  };
  const show = () => {
    clearTimeout(timer);
    // The menu of the button is more important than its name. The browser shows the name of a disabled button.
    if (button.getAttribute("aria-expanded") === "true" || button.matches(":disabled")) return;
    if (button.querySelector(":scope > .cf-button-tooltip")) return;
    const tooltip = createTooltip();
    if (!tooltip) return;
    button.append(tooltip);
    tooltip.showPopover?.();
    tooltip.dataset.state = "open";
    const positioner = createFloatingPositioner(tooltip, button, { strategy: "fixed", alignment: "center" });
    positioner.update();
    const layer = createLayer(tooltip);
    layer.sync(true);
    const removeListener = addListener(document, "keydown", (event) => {
      if ((event as KeyboardEvent).key !== "Escape") return;
      if (layer.ownsEscape(event)) event.preventDefault();
      hide();
    });
    hide = () => {
      hide = () => {};
      lastClosed = Date.now();
      removeListener();
      layer.sync(false);
      positioner.destroy();
      tooltip.remove();
    };
  };
  const close = () => {
    clearTimeout(timer);
    hide();
  };

  cleanup.add(close);
  cleanup.add(
    addListener(button, "pointerenter", (event) => {
      if ((event as PointerEvent).pointerType === "touch") return;
      clearTimeout(timer);
      timer = setTimeout(show, Date.now() - lastClosed < WARM_MS ? 0 : DELAY_MS);
    }),
  );
  cleanup.add(
    addListener(button, "pointerleave", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!button.matches(":focus-visible")) hide();
      }, GRACE_MS);
    }),
  );
  cleanup.add(
    addListener(button, "focus", () => {
      if (button.matches(":focus-visible")) show();
    }),
  );
  cleanup.add(addListener(button, "blur", close));
  // The press has a result, such as a menu, that the tooltip would cover.
  cleanup.add(addListener(button, "pointerdown", close));
  cleanup.add(addListener(button, "click", close));
  return cleanup;
}
