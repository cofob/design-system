import { useSyncExternalStore } from "react";
import type { BasketLine } from "./useBasket";
import type { Address } from "./validate";

export interface Order {
  number: string;
  /** ISO dates. */
  date: string;
  shippingDate: string;
  keyboard: string;
  lines: BasketLine[];
  shipping: number;
  address: Address;
  payment: string;
}

const KEY = "skerry-order";
const listeners = new Set<() => void>();
let order: Order | undefined;
let loaded = false;

function getOrder() {
  if (!loaded) {
    loaded = true;
    try {
      order = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? undefined;
    } catch {
      order = undefined;
    }
  }
  return order;
}

export function saveOrder(next: Order | undefined) {
  order = next;
  loaded = true;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    // The order stays on the page until the next reload.
  }
  for (const listener of listeners) listener();
}

/** The last order that this browser sent. */
export function useOrder() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getOrder,
    () => undefined,
  );
}
