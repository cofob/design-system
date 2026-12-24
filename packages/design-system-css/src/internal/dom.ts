import type { DesignSystemRoot } from "../types.js";

let idCounter = 0;

export function createId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

export function ownerDocument(node: Node): Document {
  return node.nodeType === 9 ? (node as Document) : (node.ownerDocument ?? (node as Document));
}

export function defaultRoot(): DesignSystemRoot | null {
  return typeof document === "undefined" ? null : document;
}

/** The document or shadow root that holds the node. */
export function rootOf(node: Node): Document | ShadowRoot {
  const root = node.getRootNode();
  return "activeElement" in root ? (root as Document | ShadowRoot) : ownerDocument(node);
}

/** Whether the event happened inside one of the elements, shadow roots included. */
export function eventHits(event: Event, ...elements: readonly (Element | null)[]): boolean {
  const path = event.composedPath();
  return elements.some((element) => element !== null && path.includes(element));
}

export function queryAll<T extends Element>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

/** The text that the element shows, with a space between lines. It skips hidden parts and open overlays. */
export function visibleText(element: Element): string {
  const view = ownerDocument(element).defaultView;
  const read = (node: Node): string => {
    if (node.nodeType === 3) return node.nodeValue ?? "";
    if (node.nodeType !== 1) return "";
    const child = node as Element;
    if (child.nodeName === "BR") return " ";
    if (child !== element && child.matches("[aria-hidden='true'], [popover], [role='menu'], dialog"))
      return "";
    const display = view?.getComputedStyle(child).display ?? "";
    if (display === "none") return "";
    const text = Array.from(child.childNodes, read).join("");
    return ["", "inline", "inline-block", "contents"].includes(display) ? text : ` ${text} `;
  };
  return read(element).replaceAll(/\s+/gu, " ").trim();
}

export function normalizeElements(value: Element | Iterable<Element> | null | undefined): Element[] {
  if (!value) return [];
  if (typeof (value as Iterable<Element>)[Symbol.iterator] === "function") {
    return Array.from(value as Iterable<Element>);
  }
  return [value as Element];
}

export function discoverControls(element: Element, attribute: string): Element[] {
  const id = element.id;
  if (!id) return [];

  return queryAll(rootOf(element), `[aria-controls], [${attribute}]`).filter(
    (candidate) => candidate.getAttribute("aria-controls") === id || candidate.getAttribute(attribute) === id,
  );
}

export function addListener(
  target: EventTarget,
  type: string,
  listener: EventListener,
  options?: AddEventListenerOptions | boolean,
): () => void {
  target.addEventListener(type, listener, options);
  return () => target.removeEventListener(type, listener, options);
}

/** Runs after the browser has restored default values in the form that owns `control`. */
export function onFormReset(
  control: HTMLInputElement | HTMLTextAreaElement,
  callback: () => void,
): () => void {
  let active = true;
  const removeListener = addListener(
    ownerDocument(control),
    "reset",
    (event) => {
      if (event.target !== control.form) return;
      setTimeout(() => {
        if (active && !event.defaultPrevented) callback();
      });
    },
    true,
  );
  return () => {
    active = false;
    removeListener();
  };
}

export function createCleanup(): {
  add(cleanup: () => void): void;
  destroy(): void;
} {
  const cleanups = new Set<() => void>();
  return {
    add(cleanup) {
      cleanups.add(cleanup);
    },
    destroy() {
      for (const cleanup of Array.from(cleanups).reverse()) cleanup();
      cleanups.clear();
    },
  };
}

/** Remembers attributes that a controller changes, so that destroy() can put the authored values back. */
export function createAttributeStore(): {
  remember(element: Element, ...names: string[]): void;
  /** Remembers the attribute, then writes it, or removes it when the value is null. */
  set(element: Element, name: string, value: string | null): void;
  /** Drops an element that the controller itself created and removed. */
  forget(element: Element): void;
  restore(): void;
} {
  const stored = new Map<Element, Map<string, string | null>>();
  const remember = (element: Element, ...names: string[]) => {
    const attributes = stored.get(element) ?? new Map<string, string | null>();
    stored.set(element, attributes);
    for (const name of names) if (!attributes.has(name)) attributes.set(name, element.getAttribute(name));
  };
  const write = (element: Element, name: string, value: string | null) => {
    if (value === null) element.removeAttribute(name);
    else if (element.getAttribute(name) !== value) element.setAttribute(name, value);
  };
  return {
    remember,
    set(element, name, value) {
      remember(element, name);
      write(element, name, value);
    },
    forget(element) {
      stored.delete(element);
    },
    restore() {
      for (const [element, attributes] of stored) {
        for (const [name, value] of attributes) write(element, name, value);
      }
      stored.clear();
    },
  };
}

/** Whether focus is in the surface, or nowhere because the surface has just been hidden. */
export function ownsFocus(surface: Element): boolean {
  const active = rootOf(surface).activeElement;
  return !active || active === ownerDocument(surface).body || surface.contains(active);
}

/** The focused element, unless focus is nowhere or already inside the surface. */
export function focusOutside(surface: Element): Element | null {
  return ownsFocus(surface) ? null : rootOf(surface).activeElement;
}

/**
 * Focuses the element. If it cannot take focus because its own menu, popover, or dialog is closed,
 * focuses the control that opens that surface instead.
 */
export function restoreFocus(element: Element | null | undefined): void {
  let target = element ?? null;
  for (let depth = 0; target?.isConnected && depth < 5; depth += 1) {
    focusElement(target);
    const root = rootOf(target);
    if (root.activeElement === target) return;
    const id: string | undefined = target.closest("[popover][id], dialog[id]")?.id;
    target = id
      ? (queryAll(root, "[aria-controls]").find((item) => item.getAttribute("aria-controls") === id) ?? null)
      : null;
  }
}

export function isRtl(element: Element): boolean {
  return ownerDocument(element).defaultView?.getComputedStyle(element).direction === "rtl";
}

export function isDisabled(element: Element): boolean {
  return (
    element.getAttribute("aria-disabled") === "true" ||
    ("disabled" in element && Boolean((element as HTMLButtonElement).disabled))
  );
}

export function focusElement(element: Element | null | undefined): void {
  if (element && "focus" in element && typeof (element as HTMLElement).focus === "function") {
    (element as HTMLElement).focus();
  }
}

export function firstFocusable(root: ParentNode): HTMLElement | null {
  const selector = [
    "button:not([disabled])",
    "a[href]",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");
  return root.querySelector<HTMLElement>(selector);
}

export function eventElement(event: Event): Element | null {
  const target = event.target;
  return target && (target as Node).nodeType === 1 ? (target as Element) : null;
}
