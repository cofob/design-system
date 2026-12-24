import {
  addListener,
  createAttributeStore,
  createCleanup,
  isDisabled,
  isRtl,
  queryAll,
} from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface ToggleGroupControllerOptions {
  /** Allows more than one pressed button. `data-multiple="true"` does the same. */
  multiple?: boolean;
  onValueChange?: (value: readonly string[]) => void;
}

export interface ToggleGroupController extends Controller {
  getValue(): readonly string[];
  setValue(value: readonly string[]): void;
}

const toggleItems = (root: Element) => queryAll<HTMLButtonElement>(root, ".cf-toggle-group__item");

/** Moves the focus between the buttons of a toggle group and returns the focused button. */
export function moveToggleFocus(root: HTMLElement, event: KeyboardEvent): HTMLButtonElement | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  const items = toggleItems(root).filter((item) => !isDisabled(item));
  const index = items.findIndex((item) => item === event.target);
  if (index < 0) return null;
  const forward = isRtl(root) ? "ArrowLeft" : "ArrowRight";
  const backward = isRtl(root) ? "ArrowRight" : "ArrowLeft";
  const next =
    event.key === forward
      ? (index + 1) % items.length
      : event.key === backward
        ? (index - 1 + items.length) % items.length
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? items.length - 1
            : -1;
  const item = items[next];
  if (!item) return null;
  event.preventDefault();
  item.focus();
  return item;
}

/** Adds selection and arrow keys to a group of buttons with `aria-pressed`. */
export function createToggleGroupController(
  root: HTMLElement,
  options: ToggleGroupControllerOptions = {},
): ToggleGroupController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const items = toggleItems(root);
  const multiple = options.multiple ?? root.dataset.multiple === "true";
  const valueOf = (item: HTMLElement) => item.dataset.value ?? "";
  const isPressed = (item: HTMLElement) => item.getAttribute("aria-pressed") === "true";
  const getValue = () => items.filter(isPressed).map(valueOf);

  const setTabStop = (stop: HTMLElement | undefined) => {
    for (const item of items) attributes.set(item, "tabindex", item === stop ? "0" : "-1");
  };
  const setValue = (value: readonly string[]) => {
    const selected = multiple ? value : value.slice(0, 1);
    for (const item of items) attributes.set(item, "aria-pressed", String(selected.includes(valueOf(item))));
  };

  for (const item of items) {
    cleanup.add(
      addListener(item, "click", () => {
        if (isDisabled(item)) return;
        const value = getValue();
        setTabStop(item);
        setValue(
          isPressed(item)
            ? value.filter((entry) => entry !== valueOf(item))
            : multiple
              ? [...value, valueOf(item)]
              : [valueOf(item)],
        );
        options.onValueChange?.(getValue());
      }),
    );
  }
  cleanup.add(
    addListener(root, "keydown", (event) => {
      const item = moveToggleFocus(root, event as KeyboardEvent);
      if (item) setTabStop(item);
    }),
  );

  setValue(getValue());
  const enabled = items.filter((item) => !isDisabled(item));
  setTabStop(enabled.find(isPressed) ?? enabled[0]);

  return {
    getValue,
    setValue,
    destroy() {
      cleanup.destroy();
      attributes.restore();
    },
  };
}
