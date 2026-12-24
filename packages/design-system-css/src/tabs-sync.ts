import type { Controller } from "./types.js";

export interface TabsSync extends Controller {
  /** The saved value, or null. */
  get(): string | null;
  /** Saves the value and sends it to the other tabs with the same key. The element stays at its place. */
  set(value: string, element?: Element): void;
}

const EVENT = "cf-tabs-sync";

/** Shares the selection of tabs with the same key on the page, and saves it for the next page. */
export function createTabsSync(key: string, onValue: (value: string) => void): TabsSync {
  const storageKey = `cf-tabs-${key}`;
  const source = {};
  const handle = (event: Event) => {
    const { detail } = event as CustomEvent<{ key: string; value: string; source: object }>;
    if (detail.key === key && detail.source !== source) onValue(detail.value);
  };
  document.addEventListener(EVENT, handle);
  return {
    get() {
      try {
        return localStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    set(value, element) {
      try {
        localStorage.setItem(storageKey, value);
      } catch {
        // The choice is valid for this page.
      }
      const top = element?.getBoundingClientRect().top;
      document.dispatchEvent(new CustomEvent(EVENT, { detail: { key, value, source } }));
      if (!element || top === undefined) return;
      // Tabs above this element can have another height now. React and Svelte change them before the next frame.
      requestAnimationFrame(() => {
        const offset = element.getBoundingClientRect().top - top;
        if (Math.abs(offset) >= 1) window.scrollBy({ top: offset, behavior: "instant" });
      });
    },
    destroy: () => document.removeEventListener(EVENT, handle),
  };
}
