import { addListener, createAttributeStore, createCleanup, isRtl, queryAll } from "./internal/dom.js";
import { createStatus } from "./internal/chips.js";
import type { Controller } from "./types.js";

/** Runs the search and the keyboard of a picker. */
export interface EmojiPickerController extends Controller {
  /** Runs the search again. Call it after the items have changed. */
  update(): void;
}

/**
 * Adds the search and the keyboard to a grid of buttons. One button is in the Tab order, and the arrow keys move the
 * focus. Listen to `click` to use an item.
 */
export function createEmojiPickerController(root: HTMLElement): EmojiPickerController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const search = root.querySelector<HTMLInputElement>("[data-cf-emoji-search]");
  const empty = root.querySelector<HTMLElement>("[data-cf-emoji-empty]");
  const status = createStatus(root, "data-cf-emoji-status");
  const items = () => queryAll<HTMLElement>(root, ".cf-emoji-picker__item");
  const visible = () => items().filter((item) => !item.hidden);
  let stop: HTMLElement | null = null;

  const setStop = (item: HTMLElement | null) => {
    stop = item;
    for (const candidate of items()) attributes.set(candidate, "tabindex", candidate === item ? "0" : "-1");
  };
  const update = () => {
    const words = (search?.value ?? "").trim().toLowerCase().split(/\s+/u).filter(Boolean);
    let count = 0;
    for (const item of items()) {
      const text = `${item.getAttribute("aria-label") ?? ""} ${item.dataset.keywords ?? ""}`.toLowerCase();
      const found = words.every((word) => text.includes(word));
      attributes.set(item, "hidden", found ? null : "");
      if (found) count += 1;
    }
    for (const group of queryAll<HTMLElement>(root, ".cf-emoji-picker__group"))
      attributes.set(
        group,
        "hidden",
        group.querySelector(".cf-emoji-picker__item:not([hidden])") ? null : "",
      );
    if (empty) attributes.set(empty, "hidden", count === 0 ? null : "");
    status.say(count === 0 && empty ? empty.textContent.trim() : "");
    setStop(stop && stop.isConnected && !stop.hidden ? stop : (visible()[0] ?? null));
  };
  const focus = (item: HTMLElement | undefined) => {
    if (!item) return;
    setStop(item);
    item.focus();
    item.scrollIntoView?.({ block: "nearest" });
  };
  /** The nearest item in the next or the previous line. */
  const nearest = (from: HTMLElement, direction: 1 | -1) => {
    const box = from.getBoundingClientRect();
    const center = box.left + box.width / 2;
    let line: number | null = null;
    let best: HTMLElement | undefined;
    let distance = Number.POSITIVE_INFINITY;
    const list = visible();
    const start = list.indexOf(from);
    for (let index = start + direction; index >= 0 && index < list.length; index += direction) {
      const candidate = list[index]!.getBoundingClientRect();
      if (Math.abs(candidate.top - box.top) < 2) continue;
      line ??= candidate.top;
      if (Math.abs(candidate.top - line) > 2) break;
      const offset = Math.abs(candidate.left + candidate.width / 2 - center);
      if (offset < distance) [best, distance] = [list[index], offset];
    }
    return best;
  };

  if (search) {
    cleanup.add(addListener(search, "input", update));
    cleanup.add(
      addListener(search, "keydown", (event) => {
        const { key, isComposing } = event as KeyboardEvent;
        if (isComposing || (key !== "ArrowDown" && key !== "Enter")) return;
        event.preventDefault();
        if (key === "ArrowDown") focus(visible()[0]);
        else if (search.value.trim() !== "") visible()[0]?.click();
      }),
    );
  }
  cleanup.add(
    addListener(root, "focusin", (event) => {
      const item = (event.target as Element).closest<HTMLElement>(".cf-emoji-picker__item");
      if (item) setStop(item);
    }),
  );
  cleanup.add(
    addListener(root, "keydown", (event) => {
      const { key, altKey, ctrlKey, metaKey } = event as KeyboardEvent;
      const item = (event.target as Element).closest<HTMLElement>(".cf-emoji-picker__item");
      if (!item || event.defaultPrevented || altKey || ctrlKey || metaKey) return;
      const list = visible();
      const index = list.indexOf(item);
      const forward = isRtl(root) ? "ArrowLeft" : "ArrowRight";
      if (key === "ArrowRight" || key === "ArrowLeft") focus(list[index + (key === forward ? 1 : -1)]);
      else if (key === "ArrowDown") focus(nearest(item, 1));
      else if (key === "ArrowUp") {
        const next = nearest(item, -1);
        if (next) focus(next);
        else search?.focus();
      } else if (key === "Home") focus(list[0]);
      else if (key === "End") focus(list.at(-1));
      else return;
      event.preventDefault();
    }),
  );
  update();
  return {
    update,
    destroy() {
      cleanup.destroy();
      status.destroy();
      attributes.restore();
    },
  };
}
