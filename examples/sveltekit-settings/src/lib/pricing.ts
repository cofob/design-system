export type Interval = "month" | "year";

export interface Plan {
  id: string;
  name: string;
  /** Price of one seat in cents. */
  prices: Record<Interval, number>;
  limits: { seats: number; storageGb: number; requests: number };
}

export interface Subscription {
  plan: string;
  interval: Interval;
  seats: number;
  /** Start of the first paid period. */
  startedAt: string;
}

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    prices: { month: 0, year: 0 },
    limits: { seats: 1, storageGb: 5, requests: 10_000 },
  },
  {
    id: "team",
    name: "Team",
    prices: { month: 800, year: 8_000 },
    limits: { seats: 20, storageGb: 100, requests: 500_000 },
  },
  {
    id: "business",
    name: "Business",
    prices: { month: 1_800, year: 18_000 },
    limits: { seats: 200, storageGb: 1_000, requests: 5_000_000 },
  },
];

export const getPlan = (id: string) => plans.find((plan) => plan.id === id);

export const getPrice = ({ plan, interval, seats }: Omit<Subscription, "startedAt">) =>
  (getPlan(plan)?.prices[interval] ?? 0) * seats;

const addPeriods = (start: Date, interval: Interval, count: number) => {
  const date = new Date(start);
  if (interval === "year") date.setUTCFullYear(date.getUTCFullYear() + count);
  else date.setUTCMonth(date.getUTCMonth() + count);
  return date;
};

export function getPeriod({ startedAt, interval }: Subscription, now: number) {
  const first = new Date(startedAt);
  let count = 0;
  while (addPeriods(first, interval, count + 1).getTime() <= now) count += 1;
  return { start: addPeriods(first, interval, count), end: addPeriods(first, interval, count + 1) };
}

export interface ChangePreview {
  price: number;
  /** Paid time of the current period that is left. */
  credit: number;
  unusedDays: number;
  dueToday: number;
  /** Credit that is left for later invoices. */
  balance: number;
  nextPayment: string;
}

/** A new period starts today. The unused part of the current period and the balance reduce the first payment. */
export function previewChange(
  current: Subscription,
  next: Omit<Subscription, "startedAt">,
  balance: number,
  now: number,
): ChangePreview {
  const period = getPeriod(current, now);
  const left = period.end.getTime() - now;
  const credit = Math.round((getPrice(current) * left) / (period.end.getTime() - period.start.getTime()));
  const price = getPrice(next);
  return {
    price,
    credit,
    unusedDays: Math.floor(left / 86_400_000),
    dueToday: Math.max(0, price - credit - balance),
    balance: Math.max(0, credit + balance - price),
    nextPayment: addPeriods(new Date(now), next.interval, 1).toISOString(),
  };
}
