import { createToastFunction } from "@cofob/design-system-css";
import { getContext } from "svelte";
import { get, writable } from "svelte/store";
import type { ToastChanges, ToastFunction, ToastInput, ToastOptions, ToastRecord } from "./types.js";

export const toasts = writable<ToastRecord[]>([]);
/** The scope that shows the toasts without a scope: the first one on the page. */
export const activeToastScope = writable<string | null>(null);
/** Context key for the scope of the nearest ToastProvider. */
export const TOAST_SCOPE = Symbol("cf-toast-scope");

let sequence = 0;
/** Scopes of the mounted viewports, in mount order. */
const viewportScopes: string[] = [];
const inputs = new Map<string, ToastInput>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const exitTimers = new Map<string, ReturnType<typeof setTimeout>>();
const TOAST_EXIT_FALLBACK_MS = 250;
/** How long an expired toast stays after the user stops reading or using it. */
const TOAST_HOLD_MS = 1000;

/** Hovered or focused notifications must not expire under the user. */
function isToastHeld(id: string): boolean {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-cf-toast-id]")).some(
    (node) =>
      node.dataset.cfToastId === id && (node.matches(":hover") || node.contains(document.activeElement)),
  );
}

function fromMessage(message: string, options: ToastOptions): ToastInput {
  const { id, title, tone, duration, actionLabel, onAction } = options;
  return {
    title: title ?? message,
    ...(title ? { description: message } : {}),
    ...(id ? { id } : {}),
    ...(tone ? { tone } : {}),
    ...(duration === undefined ? {} : { duration }),
    ...(actionLabel ? { action: { label: actionLabel, onClick: () => onAction?.() } } : {}),
  };
}

/** Stores the input of a toast and starts its timer. */
function createRecord(id: string, input: ToastInput, scope: string | undefined): ToastRecord {
  const duration = input.duration ?? 5000;
  inputs.set(id, input);
  clearTimeout(timers.get(id));
  timers.delete(id);
  if (!input.pending && duration > 0 && Number.isFinite(duration)) {
    const expire = () => {
      if (isToastHeld(id)) timers.set(id, setTimeout(expire, TOAST_HOLD_MS));
      else dismissToast(id);
    };
    timers.set(id, setTimeout(expire, duration));
  }
  return {
    id,
    title: input.title,
    tone: input.tone ?? "neutral",
    duration,
    state: "open",
    ...(input.description === undefined ? {} : { description: input.description }),
    ...(input.action ? { actionLabel: input.action.label, onAction: input.action.onClick } : {}),
    ...(input.pending ? { pending: true } : {}),
    ...(scope === undefined ? {} : { scope }),
  };
}

function updateToast(id: string, changes: ToastChanges): boolean {
  const input = inputs.get(id);
  const current = get(toasts).find((item) => item.id === id && item.state === "open");
  if (!input || !current) return false;
  const record = createRecord(id, { ...input, ...changes } as ToastInput, current.scope);
  toasts.update((items) => items.map((item) => (item === current ? record : item)));
  return true;
}

function createScopedToast(scope?: string): ToastFunction {
  const add = (input: string | ToastInput, options: ToastOptions = {}): string => {
    const normalized = typeof input === "string" ? fromMessage(input, options) : input;
    const id = normalized.id ?? `cf-toast-${++sequence}`;
    if (typeof window === "undefined") return id;
    finishToastDismissal(id);
    const record = createRecord(id, normalized, scope);
    toasts.update((items) => [...items, record]);
    return id;
  };
  const { update, promise } = createToastFunction<ToastInput>(add, updateToast);
  return Object.assign(add, { update, promise });
}

/** Shows a toast in the first provider on the page. */
export const toast: ToastFunction = /* @__PURE__ */ createScopedToast();

/** The toasts of the nearest ToastProvider. Call it during component initialization. */
export function useToast(): { toast: ToastFunction; dismiss: (id: string) => void } {
  const scope = getContext<string | undefined>(TOAST_SCOPE);
  if (scope === undefined) throw new Error("useToast must be used inside ToastProvider");
  return { toast: createScopedToast(scope), dismiss: dismissToast };
}

export function dismissToast(id: string): void {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  const shouldAnimate =
    typeof window !== "undefined" &&
    typeof window.AnimationEvent === "function" &&
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let found = false;
  toasts.update((current) => {
    if (!current.some((item) => item.id === id && item.state !== "closed")) return current;
    found = true;
    return shouldAnimate
      ? current.map((item) => (item.id === id ? { ...item, state: "closed" as const } : item))
      : current.filter((item) => item.id !== id);
  });
  if (found && shouldAnimate) {
    exitTimers.set(
      id,
      setTimeout(() => finishToastDismissal(id), TOAST_EXIT_FALLBACK_MS),
    );
  }
}

export function finishToastDismissal(id: string): void {
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  const exitTimer = exitTimers.get(id);
  if (exitTimer) clearTimeout(exitTimer);
  exitTimers.delete(id);
  inputs.delete(id);
  toasts.update((current) => current.filter((item) => item.id !== id));
}

export function clearToasts(): void {
  for (const timer of timers.values()) clearTimeout(timer);
  for (const timer of exitTimers.values()) clearTimeout(timer);
  timers.clear();
  exitTimers.clear();
  inputs.clear();
  toasts.set([]);
}

export function registerToastViewport(scope: string): () => void {
  viewportScopes.push(scope);
  activeToastScope.set(viewportScopes[0]!);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    viewportScopes.splice(viewportScopes.indexOf(scope), 1);
    activeToastScope.set(viewportScopes[0] ?? null);
    if (viewportScopes.length === 0) clearToasts();
    else if (!viewportScopes.includes(scope)) {
      for (const item of get(toasts)) if (item.scope === scope) finishToastDismissal(item.id);
    }
  };
}
