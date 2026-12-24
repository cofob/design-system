import { ownerDocument } from "./internal/dom.js";
import { getKeyboardLabel } from "./keyboard.js";
import type { Controller } from "./types.js";

const APPLE_PLATFORM = /mac|iphone|ipad|ipod/i;

/** Text of each modifier on other platforms and on Apple platforms. */
const modifierNames: Readonly<Record<string, readonly [string, string]>> = {
  mod: ["Ctrl", "⌘"],
  ctrl: ["Ctrl", "⌃"],
  meta: ["Meta", "⌘"],
  alt: ["Alt", "⌥"],
  shift: ["Shift", "⇧"],
};
const arrowNames: Readonly<Record<string, string>> = {
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
};

const capitalize = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** Splits `mod+shift+d` into its keys. The last one can be a plus sign, as in `mod++`. */
function splitShortcut(shortcut: string): string[] {
  const parts = shortcut.split("+").map((part) => part.trim());
  if (parts.length > 1 && !parts.at(-1)) parts.splice(-2, 2, "+");
  return parts;
}

/** Text such as `Ctrl+C` is not in the form with lowercase modifiers. It is shown as it is. */
const isPortable = (parts: readonly string[]) =>
  parts.slice(0, -1).some((part) => Object.hasOwn(modifierNames, part));

/** A sequence such as `g o`: press G, then O. */
const SEQUENCE = /^\S(?: \S)+$/u;

/** Keys of a sequence such as `g o`, or the shortcut itself. */
export const getShortcutSteps = (shortcut: string): string[] =>
  SEQUENCE.test(shortcut) ? shortcut.split(" ") : [shortcut];

/** Text between the keys of a shortcut: `then` in a sequence such as `g o`, and a plus sign otherwise. */
export const getShortcutSeparator = (shortcut: string): string => (SEQUENCE.test(shortcut) ? "then" : "+");

export function parseShortcut(shortcut: string): { key: string; modifiers: ReadonlySet<string> } {
  const parts = splitShortcut(shortcut);
  return {
    key: parts.at(-1) ?? "",
    modifiers: new Set(parts.slice(0, -1).map((part) => part.toLowerCase())),
  };
}

/** Whether the browser runs on a platform where `mod` is the Command key. False on a server. */
export function isApplePlatform(): boolean {
  return typeof document !== "undefined" && APPLE_PLATFORM.test(navigator.platform);
}

/**
 * Names of the keys of a shortcut such as `mod+shift+d`, for `Kbd`. The modifiers are `mod`, `ctrl`, `alt`,
 * `shift`, and `meta`, in lowercase. `g o` has the keys G and O. Other text stays as it is.
 */
export function getShortcutKeys(shortcut: string, apple = false): string[] {
  if (SEQUENCE.test(shortcut)) return shortcut.split(" ").map(capitalize);
  const parts = splitShortcut(shortcut);
  const portable = isPortable(parts);
  return parts.map(
    (part) =>
      modifierNames[part]?.[apple ? 1 : 0] ??
      arrowNames[part.toLowerCase()] ??
      (portable ? capitalize(part) : part),
  );
}

/** Text of a shortcut: `Ctrl+Shift+D`, or `⌘⇧D` on Apple platforms. */
export function formatShortcut(shortcut: string, apple = false): string {
  if (SEQUENCE.test(shortcut)) return getShortcutKeys(shortcut).join(" ");
  return getShortcutKeys(shortcut, apple).join(apple && isPortable(splitShortcut(shortcut)) ? "" : "+");
}

/** Converts a shortcut such as `mod+k` to an `aria-keyshortcuts` value. It is empty for a sequence. */
export function getAriaKeyShortcuts(shortcut: string): string {
  if (SEQUENCE.test(shortcut)) return "";
  const { key, modifiers } = parseShortcut(shortcut);
  const format = (mod: string | null) =>
    [
      mod,
      modifiers.has("ctrl") ? "Control" : null,
      modifiers.has("meta") ? "Meta" : null,
      modifiers.has("alt") ? "Alt" : null,
      modifiers.has("shift") ? "Shift" : null,
      key === "+" ? "Plus" : capitalize(key),
    ]
      .filter(Boolean)
      .join("+");
  return modifiers.has("mod") ? `${format("Control")} ${format("Meta")}` : format(null);
}

export function matchesShortcut(event: KeyboardEvent, shortcut: string, platform: string): boolean {
  const { key: name, modifiers } = parseShortcut(shortcut);
  const key = name.toLowerCase() === "space" ? " " : name.toLowerCase();
  // Some keyboards need Shift for a sign or a digit, and some need the right Alt key, which counts as Control and Alt.
  const isSign = /^[^\p{L} ]$/u.test(key);
  if (isSign && event.getModifierState?.("AltGraph") && modifiers.size === 0) return event.key === key;
  const apple = APPLE_PLATFORM.test(platform);
  // Browser autofill dispatches keydown events without a key.
  const pressed = (event.key ?? "").toLowerCase();
  // Layouts without Latin letters report another character, so use the physical key there.
  const matchesKey =
    pressed === key ||
    (/^[a-z]$/.test(key) && !/^[ -~]/.test(pressed) && event.code === `Key${key.toUpperCase()}`);
  return (
    matchesKey &&
    event.ctrlKey === (modifiers.has("ctrl") || (modifiers.has("mod") && !apple)) &&
    event.metaKey === (modifiers.has("meta") || (modifiers.has("mod") && apple)) &&
    event.altKey === modifiers.has("alt") &&
    ((isSign && !modifiers.has("shift")) || event.shiftKey === modifiers.has("shift"))
  );
}

/**
 * Shows the signs of an Apple platform in an element with `data-cf-shortcut="mod+d"`. The markup has the text for
 * other platforms.
 */
export function createShortcutController(element: HTMLElement): Controller {
  const shortcut = element.dataset.cfShortcut ?? "";
  const platform = ownerDocument(element).defaultView?.navigator.platform ?? "";
  if (!shortcut || !APPLE_PLATFORM.test(platform)) return { destroy() {} };
  const original = Array.from(element.childNodes);
  if (element.querySelector(".cf-kbd__key")) {
    const copy = element.cloneNode(true) as HTMLElement;
    const keys = getShortcutKeys(shortcut, true);
    copy.querySelectorAll(".cf-kbd__key").forEach((part, index) => {
      part.textContent = keys[index] ?? "";
    });
    const label = copy.querySelector(".cf-visually-hidden");
    if (label) label.textContent = getKeyboardLabel(keys);
    element.replaceChildren(...copy.childNodes);
  } else element.textContent = formatShortcut(shortcut, true);
  return {
    destroy() {
      element.replaceChildren(...original);
    },
  };
}
