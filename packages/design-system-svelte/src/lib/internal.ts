import { createButtonTooltipController, createLoadingButtonController } from "@cofob/design-system-css";
import type { TooltipPlacement } from "@cofob/design-system-css";
import { onMount } from "svelte";
import type { MenuGroup, MenuItem } from "./types.js";

export function cx(...values: unknown[]): string {
  const classes: string[] = [];
  const append = (value: unknown): void => {
    if (typeof value === "string" || typeof value === "number") {
      if (value) classes.push(String(value));
    } else if (Array.isArray(value)) {
      value.forEach(append);
    } else if (value && typeof value === "object") {
      for (const [name, enabled] of Object.entries(value)) if (enabled) classes.push(name);
    }
  };
  values.forEach(append);
  return classes.join(" ");
}

/** With `href`, a button is a link. A disabled or loading link has no `href`, so that nobody can follow it. */
export function linkAttributes(
  href: string | null | undefined,
  disabled: boolean | null | undefined,
  loading: boolean,
): Record<string, unknown> | undefined {
  if (href == null) return undefined;
  return {
    type: undefined,
    disabled: undefined,
    ...(disabled || loading
      ? { href: undefined, onclick: undefined, role: "link", "aria-disabled": true }
      : {}),
    // The link keeps the focus while it loads.
    ...(loading && !disabled ? { tabindex: 0 } : {}),
  };
}

/** Whether focus is in the surface, or nowhere because the surface has just been hidden. */
export function ownsFocus(surface: Element | null | undefined): boolean {
  const active = document.activeElement;
  return !active || active === document.body || Boolean(surface?.contains(active));
}

export const focusableSelector =
  'a[href], button, input, select, textarea, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/** Returns the first code point, so an emoji is never split into lone surrogates. */
export function firstCharacter(value: string): string {
  return (Array.from(value)[0] ?? "").toLocaleUpperCase();
}

/** Letters of an avatar without a picture. */
export function avatarInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(firstCharacter).join("") || "?";
}

export function finiteDuration(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Formats seconds as `m:ss`, or `h:mm:ss` from one hour. */
export function formatTime(value: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/** Runs after the browser has restored default values in the form returned by `getForm`. */
export function onFormReset(getForm: () => HTMLFormElement | null, callback: () => void): () => void {
  let active = true;
  const handleReset = (event: Event) => {
    if (event.target !== getForm()) return;
    setTimeout(() => {
      if (active && !event.defaultPrevented) callback();
    });
  };
  document.addEventListener("reset", handleReset, true);
  return () => {
    active = false;
    document.removeEventListener("reset", handleReset, true);
  };
}

/**
 * Keeps what a person did with a server-rendered element before Svelte runs. Hydration writes the first state over
 * that. Call it while the component initializes: `read` runs before hydration, and `restore` gets its result after.
 * Without a server-rendered element, nothing runs.
 */
export function keepServerState<E extends HTMLElement, State>(
  id: string,
  getElement: () => E | null | undefined,
  read: (element: E) => State,
  restore: (state: State) => void,
): void {
  if (typeof document === "undefined") return;
  const found = document.getElementById(id) as E | null;
  if (!found) return;
  const state = read(found);
  // Another element can have the same ID, for example the previous one while a component is replaced.
  onMount(() => {
    if (getElement() === found) restore(state);
  });
}

/** Keys for a list. A repeated value gets a number, because Svelte does not accept equal keys. */
export function uniqueKeys(values: readonly string[]): string[] {
  const counts = new Map<string, number>();
  return values.map((value) => {
    const count = counts.get(value) ?? 0;
    counts.set(value, count + 1);
    return count === 0 ? value : `${value}\n${count}`;
  });
}

export function formatDate(value?: string | Date): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function runComposedEventHandlers<EventType extends Event>(
  event: EventType,
  consumer: ((event: EventType) => unknown) | null | undefined,
  internal: (event: EventType) => void,
  respectDefaultPrevented = false,
): void {
  consumer?.(event);
  if (!respectDefaultPrevented || !event.defaultPrevented) internal(event);
}

/** Runs on mount only, so initDesignSystem() can still serve copy buttons that never hydrate. */
export function managedCopy(button: HTMLButtonElement): void {
  button.dataset.cfCopyManaged = "true";
}

/** Blocks the clicks on a button while it is loading. */
export function loadingButton(button: HTMLButtonElement): { destroy(): void } {
  return createLoadingButtonController(button);
}

interface ButtonTooltip {
  /** False for no tooltip. True is `top`. */
  tooltip: boolean | TooltipPlacement;
  shortcut: string | undefined;
}

/** Shows the name and the shortcut of an icon button as a tooltip. */
export function buttonTooltip(button: HTMLElement, options: ButtonTooltip) {
  let controller: ReturnType<typeof createButtonTooltipController> | undefined;
  const update = ({ tooltip, shortcut }: ButtonTooltip) => {
    controller?.destroy();
    controller = tooltip
      ? createButtonTooltipController(button, {
          placement: tooltip === true ? "top" : tooltip,
          ...(shortcut === undefined ? {} : { shortcut }),
        })
      : undefined;
  };
  update(options);
  return { update, destroy: () => controller?.destroy() };
}

/** The menu item that Tab reaches: the last one with the focus, or the first one. */
export function menuTabStop(
  entries: readonly (MenuItem | MenuGroup)[],
  activeId: string | undefined,
): string | undefined {
  const enabled = entries
    .flatMap((entry) => ("items" in entry ? entry.items : [entry]))
    .filter((item) => !item.disabled);
  return (enabled.find((item) => item.id === activeId) ?? enabled[0])?.id;
}

/** Keeps the visible label in the accessible name when the caller changes the label. */
export function accessibleLabel(label: string, name: string, position?: number): string {
  if (name.toLowerCase().includes(label.toLowerCase())) return name;
  return position === undefined ? label : `${label} ${position}`;
}
