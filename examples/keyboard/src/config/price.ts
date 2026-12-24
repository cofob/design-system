import { getSwitch } from "../switches/switches";
import { cables, find, layouts, materials, profiles, type Configuration } from "./options";

const BASE_PRICE = 129;
const KNOB_PRICE = 18;
const ENGRAVING_PRICE = 15;
/** Weeks for the electronics, the assembly, and the test. */
const ASSEMBLY_WEEKS = 2;

export interface PriceLine {
  id: string;
  label: string;
  detail: string;
  amount: number;
}

export function getPriceLines(config: Configuration): PriceLine[] {
  const keyCount = Number(config.layout);
  const material = find(materials, config.material);
  const profile = find(profiles, config.profile);
  const cable = find(cables, config.cable);
  const keySwitch = getSwitch(config.switch);
  const lines: PriceLine[] = [
    {
      id: "electronics",
      label: "Circuit boards and assembly",
      detail: `${keyCount} keys`,
      amount: BASE_PRICE + find(layouts, config.layout).price,
    },
    { id: "case", label: "Case", detail: material.label, amount: material.price },
    { id: "keycaps", label: "Keycaps", detail: profile.label, amount: profile.price },
    {
      id: "switches",
      label: "Switches",
      detail: `${keyCount} × ${keySwitch.name}`,
      amount: Math.round(keyCount * keySwitch.pricePerKey),
    },
    {
      id: "cable",
      label: config.cable === "wireless" ? "Bluetooth" : "Cable",
      detail: cable.label,
      amount: cable.price,
    },
  ];
  if (config.knob) lines.push({ id: "knob", label: "Knob", detail: "Right half", amount: KNOB_PRICE });
  if (config.engraving.trim())
    lines.push({
      id: "engraving",
      label: "Engraving",
      detail: `“${config.engraving.trim()}”`,
      amount: ENGRAVING_PRICE,
    });
  return lines;
}

export function sum(lines: readonly { amount: number }[]) {
  return lines.reduce((total, { amount }) => total + amount, 0);
}

export function getWeight(config: Configuration) {
  const keyCount = Number(config.layout);
  return Math.round(
    find(materials, config.material).weight * (0.62 + keyCount / 110) +
      keyCount * 3.1 +
      (config.knob ? 22 : 0) +
      (config.cable === "wireless" ? 58 : 0),
  );
}

export function getProductionWeeks(config: Configuration) {
  return ASSEMBLY_WEEKS + find(materials, config.material).weeks + (config.engraving.trim() ? 1 : 0);
}

/** Parcels leave the workshop on Fridays. */
export function getShippingDate(config: Configuration, today: Date) {
  const date = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  date.setUTCDate(date.getUTCDate() + getProductionWeeks(config) * 7);
  date.setUTCDate(date.getUTCDate() + ((5 - date.getUTCDay() + 7) % 7));
  return date;
}

export function formatPrice(amount: number) {
  return `€${amount.toLocaleString("en-US")}`;
}

export function formatDay(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
