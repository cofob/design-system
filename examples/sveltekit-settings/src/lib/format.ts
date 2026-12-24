import { formatNumber } from "@cofob/design-system-css";

/** `cents` is a whole number, so that sums stay exact. */
export const formatPrice = (cents: number) =>
  formatNumber(cents / 100, { style: "currency", currency: "EUR" });
