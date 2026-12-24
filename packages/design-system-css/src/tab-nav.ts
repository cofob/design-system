import { revealTab } from "./tabs.js";
import type { Controller } from "./types.js";

/** Scrolls the link of the current page into view, now and when the width changes. */
export function createTabNavController(nav: HTMLElement): Controller {
  const list = nav.querySelector<HTMLElement>(".cf-tabs__list");
  const reveal = () => {
    const link = list?.querySelector("[aria-current]");
    if (link) revealTab(link);
  };
  reveal();
  const observer = list && typeof ResizeObserver === "function" ? new ResizeObserver(reveal) : null;
  if (list) observer?.observe(list);
  return { destroy: () => observer?.disconnect() };
}
