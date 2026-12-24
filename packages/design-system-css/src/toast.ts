import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  ownerDocument,
  rootOf,
} from "./internal/dom.js";
import { createToastFunction, type ToastChanges, type ToastFunction } from "./toast-function.js";
import { createToastLayer } from "./toast-layer.js";
import type { Controller, ToastInput } from "./types.js";

export interface ToastController extends Controller {
  toast: ToastFunction;
  dismiss(id: string): void;
  clear(): void;
}

const TOAST_EXIT_FALLBACK_MS = 250;
/** How long an expired toast stays after the user stops reading or using it. */
const TOAST_HOLD_MS = 1000;

export function createToastController(viewport: HTMLElement): ToastController {
  const document = ownerDocument(viewport);
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const removalTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const toastCleanups = new Map<string, ReturnType<typeof createCleanup>>();
  const inputs = new Map<string, ToastInput>();
  let destroyed = false;

  const attributes = createAttributeStore();
  attributes.remember(viewport, "class", "role", "aria-label", "aria-live");
  viewport.classList.add("cf-toast-viewport");
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", viewport.getAttribute("aria-label") ?? "Notifications");
  viewport.setAttribute("aria-live", viewport.getAttribute("aria-live") ?? "polite");
  const layer = createToastLayer(viewport);

  const findToast = (id: string) =>
    Array.from(viewport.querySelectorAll<HTMLElement>("[data-cf-toast-id]")).find(
      (candidate) => candidate.dataset.cfToastId === id,
    );

  const finishDismissal = (id: string) => {
    const timer = timers.get(id);
    if (timer) clearTimeout(timer);
    timers.delete(id);
    const removalTimer = removalTimers.get(id);
    if (removalTimer) clearTimeout(removalTimer);
    removalTimers.delete(id);
    toastCleanups.get(id)?.destroy();
    toastCleanups.delete(id);
    inputs.delete(id);
    findToast(id)?.remove();
    layer.update();
  };

  const dismiss = (id: string) => {
    const timer = timers.get(id);
    if (timer) clearTimeout(timer);
    timers.delete(id);

    const node = findToast(id);
    if (!node || node.dataset.state === "closed") return;
    const view = document.defaultView;
    const shouldAnimate =
      typeof view?.AnimationEvent === "function" &&
      typeof view.matchMedia === "function" &&
      !view.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!shouldAnimate) {
      finishDismissal(id);
      return;
    }

    node.dataset.state = "closed";
    toastCleanups.get(id)?.add(
      addListener(node, "animationend", (event) => {
        if (event.target === node) finishDismissal(id);
      }),
    );
    removalTimers.set(
      id,
      setTimeout(() => finishDismissal(id), TOAST_EXIT_FALLBACK_MS),
    );
  };

  const expire = (id: string) => {
    const node = findToast(id);
    if (node && (node.matches(":hover") || node.contains(rootOf(node).activeElement)))
      timers.set(
        id,
        setTimeout(() => expire(id), TOAST_HOLD_MS),
      );
    else dismiss(id);
  };

  /** Writes the values of a toast. The dismiss button is always the last child. */
  const render = (node: HTMLElement, id: string, input: ToastInput) => {
    inputs.set(id, input);
    node.dataset.tone = input.tone ?? "neutral";
    node.setAttribute("role", input.tone === "danger" ? "alert" : "status");

    const content = document.createElement("div");
    content.className = "cf-toast__content";
    const title = document.createElement("div");
    title.className = "cf-toast__title";
    title.textContent = input.title;
    if (input.pending) {
      const spinner = document.createElement("span");
      spinner.className = "cf-spinner";
      spinner.dataset.size = "sm";
      spinner.setAttribute("aria-hidden", "true");
      title.prepend(spinner);
    }
    content.append(title);
    if (input.description) {
      const description = document.createElement("div");
      description.className = "cf-toast__description";
      description.textContent = input.description;
      content.append(description);
    }

    const parts: HTMLElement[] = [content];
    if (input.action) {
      const action = document.createElement("button");
      action.type = "button";
      action.className = "cf-button cf-button--ghost cf-button--sm cf-toast__action";
      action.textContent = input.action.label;
      action.addEventListener("click", () => {
        input.action?.onClick();
        dismiss(id);
      });
      parts.push(action);
    }
    const close = node.lastElementChild as HTMLElement;
    const active = rootOf(node).activeElement;
    if (node.contains(active) && active !== close) close.focus();
    while (node.firstElementChild !== close) node.firstElementChild!.remove();
    close.before(...parts);

    clearTimeout(timers.get(id));
    timers.delete(id);
    const duration = input.pending ? 0 : (input.duration ?? 5000);
    if (duration > 0 && Number.isFinite(duration))
      timers.set(
        id,
        setTimeout(() => expire(id), duration),
      );
  };

  const add = (input: ToastInput): string => {
    if (destroyed) return "";
    const id = input.id ?? createId("cf-toast");
    finishDismissal(id);
    const toastCleanup = createCleanup();
    toastCleanups.set(id, toastCleanup);

    const node = document.createElement("div");
    node.className = "cf-toast";
    node.dataset.cfToastId = id;
    node.dataset.state = "open";

    const close = document.createElement("button");
    close.type = "button";
    close.className = "cf-toast__close";
    close.setAttribute("aria-label", viewport.dataset.closeLabel ?? "Dismiss notification");
    close.textContent = "×";
    toastCleanup.add(addListener(close, "click", () => dismiss(id)));
    node.append(close);
    render(node, id, input);
    viewport.append(node);
    layer.update();
    return id;
  };

  const update = (id: string, changes: ToastChanges): boolean => {
    const node = findToast(id);
    const input = inputs.get(id);
    if (!node || !input || node.dataset.state === "closed") return false;
    render(node, id, { ...input, ...changes } as ToastInput);
    return true;
  };

  const clear = () => {
    const ids = new Set([...timers.keys(), ...removalTimers.keys(), ...toastCleanups.keys()]);
    for (const node of viewport.querySelectorAll<HTMLElement>("[data-cf-toast-id]")) {
      if (node.dataset.cfToastId) ids.add(node.dataset.cfToastId);
    }
    for (const id of ids) finishDismissal(id);
    for (const node of viewport.querySelectorAll("[data-cf-toast-id]")) node.remove();
  };

  return {
    toast: createToastFunction(add, update),
    dismiss,
    clear,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clear();
      layer.destroy();
      attributes.restore();
    },
  };
}
