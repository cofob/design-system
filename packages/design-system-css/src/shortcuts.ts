import { addListener } from "./internal/dom.js";
import { textFieldSelector } from "./internal/text-field.js";
import { getShortcutSteps, matchesShortcut, parseShortcut } from "./shortcut.js";
import type { Controller } from "./types.js";

/**
 * Actions by shortcut: `mod+k`, `?`, `delete`, `space`, or `g o` for G and then O. Two shortcuts can have the same
 * action. An action that returns false leaves the key to the browser.
 */
export type ShortcutMap = Readonly<Record<string, (event: KeyboardEvent) => unknown>>;

export interface ShortcutsOptions {
  /**
   * Set to false to turn off letters, digits, and signs without Ctrl, Alt, or Command. Offer this as a setting,
   * because speech input can press such keys by accident (WCAG 2.1.4).
   */
  singleKeys?: boolean | undefined;
}

export interface ShortcutsController extends Controller {
  /** Replaces the shortcuts and the options. */
  update(shortcuts: ShortcutMap, options?: ShortcutsOptions): void;
}

/** Time between two keys of a sequence. */
const SEQUENCE_MS = 1500;
/** Keys with Ctrl or Command that edit text. */
const editingKeys = /^(?:[acvxyz]|arrow.*|home|end|backspace|delete|insert)$/i;
/** Keys that buttons, trees, and scroll areas use themselves. */
const controlKeys = /^(?:space|enter|arrow.*|home|end|page.*)$/i;
const modifierKeys = new Set(["Shift", "Control", "Alt", "AltGraph", "Meta"]);
const openSurface = "dialog[open], [role='menu'][data-state='open']";

/**
 * Runs actions for keys on the complete page. It ignores keys that a control has used, keys that edit text, and all
 * keys while a dialog or a menu is open. An element with the role `application`, such as a canvas, uses no keys itself.
 */
export function createShortcuts(shortcuts: ShortcutMap, options: ShortcutsOptions = {}): ShortcutsController {
  let current = shortcuts;
  let singleKeys = options.singleKeys ?? true;
  /** Sequences whose first keys were pressed. */
  let started: { shortcut: string; step: number }[] = [];
  let startedAt = -Infinity;

  const isAllowed = (step: string, element: Element | null): boolean => {
    const { key, modifiers } = parseShortcut(step);
    const command = modifiers.has("mod") || modifiers.has("ctrl") || modifiers.has("meta");
    if (element?.closest(`${textFieldSelector}, select`)) return command && !editingKeys.test(key);
    if (element?.getAttribute("role") === "application") return true;
    if (command || modifiers.has("alt")) return true;
    const onControl = element !== null && !element.matches("body, html");
    return key.length === 1 ? singleKeys : !(onControl && controlKeys.test(key));
  };

  const remove = addListener(document, "keydown", (keyEvent) => {
    const event = keyEvent as KeyboardEvent;
    // Browser autofill dispatches keydown events without a key.
    if (!event.key || modifierKeys.has(event.key)) return;
    const waiting = event.timeStamp - startedAt < SEQUENCE_MS ? started : [];
    started = [];
    if (event.defaultPrevented || event.isComposing || document.querySelector(openSurface)) return;
    // The element in a shadow root, if there is one.
    const target = event.composedPath()[0] as Node | undefined;
    const element = target?.nodeType === 1 ? (target as Element) : null;
    const matches = (step: string | undefined) =>
      step !== undefined && matchesShortcut(event, step, navigator.platform) && isAllowed(step, element);

    const next = [...waiting, ...Object.keys(current).map((shortcut) => ({ shortcut, step: 0 }))].filter(
      ({ shortcut, step }) => matches(getShortcutSteps(shortcut)[step]),
    );
    const complete = next.find(({ shortcut, step }) => step === getShortcutSteps(shortcut).length - 1);
    if (complete) {
      if (current[complete.shortcut]?.(event) !== false) event.preventDefault();
    } else if (next.length > 0 && !event.repeat) {
      started = next.map(({ shortcut, step }) => ({ shortcut, step: step + 1 }));
      startedAt = event.timeStamp;
    }
  });

  return {
    update(nextShortcuts, nextOptions = {}) {
      current = nextShortcuts;
      singleKeys = nextOptions.singleKeys ?? true;
    },
    destroy: remove,
  };
}
