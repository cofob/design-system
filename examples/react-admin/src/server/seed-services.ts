import type { Hour, Region, Service, ServiceStatus, ServiceType, UptimeDay } from "../types";
import type { Random } from "./random";

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

const descriptions: Record<string, string> = {
  "account-api": "Profiles, sessions, and API tokens",
  "audit-log": "Stores who changed what",
  auth: "Sign-in, passkeys, and password reset",
  "avatar-resizer": "Makes four sizes of each profile picture",
  billing: "Invoices, payment methods, and refunds",
  blog: "Static blog with 214 posts",
  "booking-api": "Reservations and free rooms",
  "bounce-handler": "Reads returned mail and blocks bad addresses",
  "cache-warmer": "Requests the 500 most read pages after a release",
  calendar: "Shared calendars and iCal export",
  catalog: "Products, prices, and stock",
  checkout: "Cart, shipping, and payment",
  comments: "Comments and moderation queue",
  "currency-rates": "Loads exchange rates each hour",
  "database-vacuum": "Cleans the main database at night",
  "docs-site": "Public documentation",
  exports: "CSV and PDF exports",
  "feature-flags": "Flags and percentages for releases",
  feeds: "RSS and Atom feeds",
  geocoder: "Turns addresses into coordinates",
  "image-proxy": "Resizes and caches images",
  "import-worker": "Reads CSV files from customers",
  "invoice-mailer": "Sends invoices on the first day of the month",
  landing: "Home page and price list",
  "link-checker": "Finds dead links once a week",
  mailer: "Sends mail and retries for 24 hours",
  "map-tiles": "Vector tiles for the maps",
  media: "Video upload and streaming",
  "metrics-rollup": "Reduces raw metrics to hours",
  notifications: "Push messages and in-app messages",
  "ocr-worker": "Reads text from scanned receipts",
  "orders-api": "Orders and returns",
  partners: "Portal for resellers",
  "pdf-renderer": "Renders HTML to PDF",
  presence: "Shows who is online",
  "queue-monitor": "Restarts queues that stand still",
  recommendations: "Related products",
  reports: "Weekly sales reports",
  scheduler: "Starts jobs at a given time",
  search: "Full-text search over products and posts",
  "session-cleaner": "Removes sessions older than 30 days",
  shop: "Storefront",
  "sitemap-builder": "Writes the sitemap each night",
  staff: "Internal tools for support",
  status: "Public status page",
  "support-inbox": "Tickets from mail and chat",
  "thumbnail-worker": "Makes video thumbnails",
  "webhook-relay": "Delivers webhooks and keeps failures for retry",
};

const workers = /worker|handler|warmer|relay|scheduler|monitor|renderer|mailer/;
const jobs = /cleaner|vacuum|rates|checker|rollup|builder|invoice|reports/;
const failed = new Set(["exports", "ocr-worker"]);
const stopped = new Set(["booking-api", "feeds", "partners", "recommendations"]);

function createHours(random: Random, now: number, scale: number, status: ServiceStatus): Hour[] {
  const end = Math.floor(now / HOUR) * HOUR;
  const errorRate = 0.0005 + random.next() * 0.004;
  const outage = random.next() < 0.2 ? random.integer(20, 140) : -1;
  return Array.from({ length: 168 }, (_, index) => {
    const time = end - (167 - index) * HOUR;
    const date = new Date(time);
    const daytime = 0.55 + 0.45 * Math.sin(((date.getUTCHours() - 8) / 24) * 2 * Math.PI);
    const weekend = date.getUTCDay() % 6 === 0 ? 0.65 : 1;
    const down = status === "stopped" || (status === "failed" && index > 160);
    const requests = down
      ? 0
      : Math.round(scale * (0.25 + daytime) * weekend * (0.88 + random.next() * 0.24));
    const rate = Math.abs(index - outage) < 2 ? 0.08 : errorRate * (0.5 + random.next());
    return { time, requests, errors: Math.round(requests * rate) };
  });
}

function createUptime(random: Random, now: number, status: ServiceStatus): UptimeDay[] {
  const today = Math.floor(now / DAY) * DAY;
  const days = Array.from({ length: 90 }, (_, index) => ({
    time: today - (89 - index) * DAY,
    downtimeMinutes:
      random.next() < 0.97 ? 0 : random.next() < 0.7 ? random.integer(2, 25) : random.integer(60, 240),
  }));
  if (status === "failed") days[89]!.downtimeMinutes = 360;
  return days;
}

export function createServices(random: Random, now: number): Service[] {
  return Object.entries(descriptions).map(([id, description]) => {
    const type: ServiceType = jobs.test(id) ? "cron" : workers.test(id) ? "worker" : "web";
    const status: ServiceStatus = failed.has(id) ? "failed" : stopped.has(id) ? "stopped" : "running";
    const scale = type === "web" ? 200 + random.next() ** 3 * 9000 : type === "worker" ? 120 : 8;
    const region: Region = random.pick([
      "Helsinki",
      "Helsinki",
      "Frankfurt",
      "Frankfurt",
      "Ashburn",
      "Singapore",
    ]);
    return {
      id,
      type,
      region,
      status,
      description,
      repository: `git.example.com/platform/${id}`,
      branch: random.next() < 0.85 ? "main" : "production",
      autoDeploy: random.next() < 0.7,
      instances: type === "cron" ? 1 : random.pick([1, 1, 2, 2, 3]),
      memory: random.pick([256, 512, 512, 1024]),
      healthPath: type === "web" ? "/healthz" : "",
      version: random.integer(12, 180),
      deployedAt:
        now - Math.round((0.3 + random.next() ** 3 * 900) * HOUR) - (status === "failed" ? 2 * DAY : 0),
      latency: type === "cron" ? random.integer(900, 4200) : random.integer(24, 480),
      hours: createHours(random, now, scale, status),
      uptime: createUptime(random, now, status),
    };
  });
}
