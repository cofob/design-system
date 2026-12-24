import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  focusElement,
  isDisabled,
  isRtl,
  queryAll,
} from "./internal/dom.js";
import { createTabsSync } from "./tabs-sync.js";
import type { Controller } from "./types.js";

export interface TabsControllerOptions {
  value?: string;
  defaultValue?: string;
  orientation?: "horizontal" | "vertical";
  activation?: "automatic" | "manual";
  /** Tabs with the same key have the same selection, also on the next page. Default: `data-sync-key`. */
  syncKey?: string;
  onValueChange?: (value: string) => void;
}

export interface TabsController extends Controller {
  getValue(): string;
  setValue(value: string, focus?: boolean): void;
}

function tabValue(tab: HTMLElement, index: number): string {
  return tab.dataset.value ?? tab.getAttribute("aria-controls") ?? String(index);
}

/** Scrolls the list of tabs until the tab is completely visible. The page does not scroll. */
export function revealTab(tab: Element): void {
  const list = tab.closest<HTMLElement>('[role="tablist"], .cf-tabs__list');
  if (!list) return;
  const frame = list.getBoundingClientRect();
  const box = tab.getBoundingClientRect();
  if (box.left >= frame.left && box.right <= frame.right) return;
  list.scrollLeft += box.left + box.width / 2 - (frame.left + frame.width / 2);
}

export function createTabsController(root: HTMLElement, options: TabsControllerOptions = {}): TabsController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const tabList = root.querySelector('[role="tablist"]');
  const isOwn = (element: Element) => {
    const owner = element.parentElement?.closest("[data-cf-tabs], .cf-tabs, .cf-code-block");
    return !owner || owner === root || !root.contains(owner);
  };
  const tabs = queryAll<HTMLElement>(root, '[role="tab"]').filter(isOwn);
  const panels = queryAll<HTMLElement>(root, '[role="tabpanel"]').filter(isOwn);
  const orientation =
    options.orientation ??
    root.dataset.orientation ??
    tabList?.getAttribute("aria-orientation") ??
    root.getAttribute("aria-orientation") ??
    "horizontal";
  const values = tabs.map((tab, index) => tabValue(tab, index));
  const idPrefix = root.id || createId("cf-tabs");

  attributes.remember(root, "data-orientation");
  if (tabList) attributes.remember(tabList, "aria-orientation");
  for (const tab of tabs)
    attributes.remember(tab, "id", "aria-controls", "aria-selected", "tabindex", "data-state");
  for (const panel of panels) attributes.remember(panel, "id", "aria-labelledby", "hidden", "data-state");

  tabs.forEach((tab, index) => {
    if (!tab.id) tab.id = `${idPrefix}-tab-${index + 1}`;
  });
  const linkedPanels = tabs.map((tab, index) => {
    const controlledId = tab.getAttribute("aria-controls");
    const panel =
      (controlledId ? panels.find((candidate) => candidate.id === controlledId) : undefined) ??
      panels.find((candidate) => candidate.getAttribute("aria-labelledby") === tab.id) ??
      panels[index];
    if (!panel) return null;
    if (!panel.id) panel.id = `${idPrefix}-panel-${index + 1}`;
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("aria-labelledby", tab.id);
    return panel;
  });
  const valueAt = (index: number): string => values[index] ?? String(index);
  const isSelectable = (value: string | undefined) =>
    tabs.some((tab, index) => valueAt(index) === value && !isDisabled(tab));
  const authored = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true" && !isDisabled(tab));
  const requested = options.value ?? options.defaultValue;
  let currentValue = isSelectable(requested)
    ? requested!
    : valueAt(
        Math.max(
          0,
          authored >= 0 && requested === undefined ? authored : tabs.findIndex((tab) => !isDisabled(tab)),
        ),
      );

  const render = (value: string) => {
    currentValue = value;
    tabs.forEach((tab, index) => {
      const selected = valueAt(index) === value;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.dataset.state = selected ? "active" : "inactive";
    });
    panels.forEach((panel) => {
      const linkedIndex = linkedPanels.indexOf(panel);
      const active = linkedIndex >= 0 && valueAt(linkedIndex) === value;
      panel.hidden = !active;
      panel.dataset.state = active ? "active" : "inactive";
    });
  };

  const syncKey = options.syncKey ?? root.dataset.syncKey;
  const sync = syncKey ? createTabsSync(syncKey, (value) => apply(value)) : null;
  /** Selects a tab. Returns whether the selection has changed. */
  const apply = (value: string): boolean => {
    if (!isSelectable(value) || currentValue === value) return false;
    render(value);
    options.onValueChange?.(value);
    return true;
  };

  const setValue = (value: string, focus = false) => {
    const index = tabs.findIndex((tab, tabIndex) => valueAt(tabIndex) === value && !isDisabled(tab));
    if (index < 0) return;
    if (apply(value)) sync?.set(value, root);
    if (focus) focusElement(tabs[index]);
  };

  const move = (from: number, offset: number) => {
    let next = from;
    for (let count = 0; count < tabs.length; count += 1) {
      next = (next + offset + tabs.length) % tabs.length;
      const tab = tabs[next];
      if (tab && !isDisabled(tab)) {
        focusElement(tab);
        revealTab(tab);
        if ((options.activation ?? "automatic") === "automatic") setValue(valueAt(next));
        break;
      }
    }
  };
  const moveToBoundary = (boundary: "first" | "last") => {
    const indices = tabs.map((_, index) => index);
    if (boundary === "last") indices.reverse();
    const targetIndex = indices.find((index) => {
      const tab = tabs[index];
      return tab ? !isDisabled(tab) : false;
    });
    if (targetIndex === undefined) return;
    const target = tabs[targetIndex];
    focusElement(target);
    if (target) revealTab(target);
    if (target && (options.activation ?? "automatic") === "automatic") setValue(valueAt(targetIndex));
  };

  tabs.forEach((tab, index) => {
    cleanup.add(
      addListener(tab, "click", () => {
        if (!isDisabled(tab)) setValue(valueAt(index));
      }),
    );
    cleanup.add(
      addListener(tab, "keydown", (event) => {
        const keyboardEvent = event as KeyboardEvent;
        const [previousKey, nextKey] =
          orientation === "vertical"
            ? ["ArrowUp", "ArrowDown"]
            : isRtl(root)
              ? ["ArrowRight", "ArrowLeft"]
              : ["ArrowLeft", "ArrowRight"];
        if (keyboardEvent.key === previousKey || keyboardEvent.key === nextKey) {
          keyboardEvent.preventDefault();
          move(index, keyboardEvent.key === nextKey ? 1 : -1);
        } else if (keyboardEvent.key === "Home" || keyboardEvent.key === "End") {
          keyboardEvent.preventDefault();
          moveToBoundary(keyboardEvent.key === "Home" ? "first" : "last");
        } else if (
          (keyboardEvent.key === "Enter" || keyboardEvent.key === " ") &&
          (options.activation ?? "automatic") === "manual"
        ) {
          keyboardEvent.preventDefault();
          setValue(tabValue(tab, index));
        }
      }),
    );
  });

  root.setAttribute("data-orientation", orientation);
  tabList?.setAttribute("aria-orientation", orientation);
  render(currentValue);
  const saved = sync?.get();
  if (saved) apply(saved);

  return {
    getValue: () => currentValue,
    setValue,
    destroy() {
      sync?.destroy();
      cleanup.destroy();
      attributes.restore();
    },
  };
}
