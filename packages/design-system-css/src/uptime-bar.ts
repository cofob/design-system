import { addListener, createAttributeStore, createCleanup, isRtl, queryAll } from "./internal/dom.js";
import type { Controller, Tone } from "./types.js";

/** One period of an UptimeBar, for example a day. */
export interface UptimePeriodModel {
  /** Name of the period, for example `3 December`. */
  label: string;
  /** Status as text, for example `Operational`. The summary counts equal texts. */
  status: string;
  tone?: Tone;
  /** More details, for example `14 minutes of downtime`. */
  description?: string;
}

export interface UptimeBarController extends Controller {
  /** Reads the periods again after they changed. */
  update(): void;
}

/** The details of one period, for example `3 December: Degraded, 14 minutes`. */
export function getUptimePeriodText(period: UptimePeriodModel): string {
  const text = `${period.label}: ${period.status}`;
  return period.description ? `${text}, ${period.description}` : text;
}

/** Counts the periods of each status, for example `Operational: 88, Degraded: 2`. */
export function getUptimeSummary(periods: readonly UptimePeriodModel[]): string {
  const counts = new Map<string, number>();
  for (const { status } of periods) counts.set(status, (counts.get(status) ?? 0) + 1);
  return Array.from(counts)
    .sort(([, left], [, right]) => right - left)
    .map(([status, count]) => `${status}: ${count}`)
    .join(", ");
}

/**
 * Shows the details of the period under the pointer, or of the period that the range input selects while it has
 * focus. The native input gives one tab stop, arrow keys, Home, End, and touch.
 */
export function createUptimeBarController(root: HTMLElement): UptimeBarController {
  const input = root.querySelector<HTMLInputElement>("input[type='range']");
  const detail = root.querySelector<HTMLElement>("[data-cf-uptime-detail]");
  if (!input || !detail) throw new Error("UptimeBar requires a range input and a detail element.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const originalDetail = detail.textContent;
  attributes.remember(root, "data-state");
  attributes.remember(input, "aria-valuetext");
  let hovered: number | null = null;
  let focused = input.matches(":focus");
  let pressed = false;
  let marked: Element | undefined;

  const periods = () => queryAll<HTMLElement>(root, "[data-cf-uptime-period]");
  const textOf = (period: Element | undefined) => period?.getAttribute("data-cf-uptime-period") ?? "";

  const update = () => {
    const items = periods();
    input.setAttribute("aria-valuetext", textOf(items[input.valueAsNumber]));
    const active = items[hovered ?? (focused ? input.valueAsNumber : -1)];
    if (marked !== active) marked?.removeAttribute("data-active");
    marked = active;
    active?.setAttribute("data-active", "true");
    if (active) root.setAttribute("data-state", "active");
    else root.removeAttribute("data-state");
    const text = textOf(active);
    if (detail.textContent !== text) detail.textContent = text;
  };

  const select = () => {
    if (hovered !== null) input.value = String(hovered);
  };
  const handlePointer = (event: Event) => {
    const box = input.getBoundingClientRect();
    const count = periods().length;
    if (box.width === 0 || count === 0) return;
    const offset = ((event as PointerEvent).clientX - box.left) / box.width;
    const position = Math.floor((isRtl(input) ? 1 - offset : offset) * count);
    hovered = Math.min(count - 1, Math.max(0, position));
    if (event.type === "pointerdown") {
      pressed = true;
      // Safari does not focus a range input on click.
      input.focus({ preventScroll: true });
    }
    if (pressed) select();
    update();
  };
  const release = () => {
    pressed = false;
  };

  cleanup.add(addListener(input, "pointermove", handlePointer));
  cleanup.add(addListener(input, "pointerdown", handlePointer));
  cleanup.add(addListener(input, "pointerup", release));
  cleanup.add(addListener(input, "pointercancel", release));
  cleanup.add(
    addListener(input, "pointerleave", () => {
      hovered = null;
      update();
    }),
  );
  cleanup.add(
    addListener(input, "input", () => {
      // The browser counts from the center of its thumb, which is a few periods off.
      if (pressed) select();
      else hovered = null;
      update();
    }),
  );
  cleanup.add(
    addListener(input, "focus", () => {
      focused = true;
      update();
    }),
  );
  cleanup.add(
    addListener(input, "blur", () => {
      focused = false;
      update();
    }),
  );
  update();

  let destroyed = false;
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cleanup.destroy();
      marked?.removeAttribute("data-active");
      detail.textContent = originalDetail;
      attributes.restore();
    },
  };
}
