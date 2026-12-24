import { getPlan, getPrice, previewChange, type Interval, type Subscription } from "$lib/pricing";
import { readText, type Errors } from "./form-data";

export interface Invoice {
  id: string;
  date: string;
  status: "Paid" | "Refunded";
  /** Amounts in cents. */
  lines: { text: string; amount: number }[];
}

export interface Address {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  vatId: string;
}

export interface Billing {
  subscription: Subscription;
  /** Credit for later invoices in cents. */
  balance: number;
  usage: { seats: number; storageGb: number; requests: number };
  address: Address;
  /** From the newest to the oldest. */
  invoices: Invoice[];
}

/** VAT IDs of each country, without spaces. */
export const countries: { value: string; label: string; vat: RegExp; example: string }[] = [
  { value: "AT", label: "Austria", vat: /^ATU\d{8}$/, example: "ATU12345678" },
  { value: "DK", label: "Denmark", vat: /^DK\d{8}$/, example: "DK12345678" },
  { value: "EE", label: "Estonia", vat: /^EE\d{9}$/, example: "EE123456789" },
  { value: "FI", label: "Finland", vat: /^FI\d{8}$/, example: "FI12345678" },
  { value: "DE", label: "Germany", vat: /^DE\d{9}$/, example: "DE123456789" },
  { value: "PL", label: "Poland", vat: /^PL\d{10}$/, example: "PL1234567890" },
  { value: "SE", label: "Sweden", vat: /^SE\d{12}$/, example: "SE123456789001" },
];

const describe = ({ plan, interval, seats }: Omit<Subscription, "startedAt">) =>
  `${getPlan(plan)?.name}, ${seats} ${seats === 1 ? "seat" : "seats"}, 1 ${interval}`;

/** One invoice for each month from December 2024 to December 2026. The team grew from 2 to 5 seats. */
const sampleInvoices = Array.from({ length: 25 }, (_, index): Invoice => {
  const date = new Date(Date.UTC(2024, 11 + index, 1));
  const seats = index < 6 ? 2 : index < 14 ? 3 : 5;
  const line = { plan: "team", interval: "month" as const, seats };
  return {
    id: `HM-${date.toISOString().slice(0, 7)}`,
    date: date.toISOString(),
    status: index === 13 ? "Refunded" : "Paid",
    lines: [{ text: describe(line), amount: getPrice(line) }],
  };
}).reverse();

export const defaultBilling: Billing = {
  subscription: { plan: "team", interval: "month", seats: 5, startedAt: "2024-12-01T00:00:00.000Z" },
  balance: 0,
  usage: { seats: 4, storageGb: 81.4, requests: 212_480 },
  address: {
    name: "Lindqvist Kartor",
    street: "Skeppargatan 14",
    postalCode: "114 52",
    city: "Stockholm",
    country: "SE",
    vatId: "SE556012345601",
  },
  invoices: sampleInvoices,
};

export const getTotal = (invoice: Invoice) => invoice.lines.reduce((sum, line) => sum + line.amount, 0);

type Choice = Omit<Subscription, "startedAt">;

/** Reads the choice from the form, or from the address of a preview without JavaScript. */
export function parseChoice(data: FormData | URLSearchParams, current: Subscription): Choice {
  const text = (name: string) => String(data.get(name) ?? "");
  const interval: Interval = (text("interval") || current.interval) === "year" ? "year" : "month";
  return {
    plan: text("plan") || current.plan,
    interval,
    seats: data.has("seats") ? Number(text("seats")) : current.seats,
  };
}

export function validateChoice(choice: Choice, { usage, subscription }: Billing): Errors {
  const errors: Errors = {};
  const plan = getPlan(choice.plan);
  if (!plan) return { plan: "Select a plan." };
  if (!Number.isInteger(choice.seats) || choice.seats < 1) errors.seats = "Enter 1 seat or more.";
  else if (choice.seats > plan.limits.seats)
    errors.seats = `${plan.name} has up to ${plan.limits.seats} ${plan.limits.seats === 1 ? "seat" : "seats"}.`;
  else if (choice.seats < usage.seats)
    errors.seats = `${usage.seats} people use this account. Enter ${usage.seats} seats or more.`;
  if (plan.limits.storageGb < usage.storageGb)
    errors.plan = `${plan.name} has ${plan.limits.storageGb} GB. You use ${usage.storageGb} GB.`;
  else if (
    choice.plan === subscription.plan &&
    choice.interval === subscription.interval &&
    choice.seats === subscription.seats
  )
    errors.plan = "This is your current plan.";
  return errors;
}

export function changePlan(billing: Billing, choice: Choice): void {
  const now = Date.now();
  const preview = previewChange(billing.subscription, choice, billing.balance, now);
  const date = new Date(now).toISOString();
  billing.invoices.unshift({
    id: `HM-${date.slice(0, 10)}-${billing.invoices.length + 1}`,
    date,
    status: "Paid",
    lines: [
      { text: describe(choice), amount: preview.price },
      {
        text: `Credit for ${describe(billing.subscription)}`,
        amount: preview.dueToday - preview.price,
      },
    ],
  });
  billing.balance = preview.balance;
  billing.subscription = { ...choice, startedAt: date };
}

export function parseAddress(data: FormData): Address {
  return {
    name: readText(data, "name"),
    street: readText(data, "street"),
    postalCode: readText(data, "postalCode"),
    city: readText(data, "city"),
    country: readText(data, "country"),
    vatId: readText(data, "vatId").replace(/\s/g, "").toUpperCase(),
  };
}

export function validateAddress(address: Address): Errors {
  const errors: Errors = {};
  if (!address.name) errors.name = "Enter a name or a company.";
  if (!address.street) errors.street = "Enter a street and a number.";
  if (!address.postalCode) errors.postalCode = "Enter a postal code.";
  if (!address.city) errors.city = "Enter a city.";
  const country = countries.find(({ value }) => value === address.country);
  if (!country) errors.country = "Select a country.";
  else if (address.vatId && !country.vat.test(address.vatId))
    errors.vatId = `Enter a VAT ID of ${country.label}, for example ${country.example}.`;
  return errors;
}
