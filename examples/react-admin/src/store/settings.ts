import { configureNetwork } from "../api";
import { notificationKinds, type NotificationKind } from "../types";

export const locales = {
  "en-US": "English (United States)",
  "en-GB": "English (United Kingdom)",
  "de-DE": "German",
  "fr-FR": "French",
  "pl-PL": "Polish",
  "sv-SE": "Swedish",
  "ja-JP": "Japanese",
} as const;
export type Locale = keyof typeof locales;

export const serviceColumns = {
  type: "Type",
  region: "Region",
  requests: "Requests",
  traffic: "Traffic",
  latency: "Latency",
  deployed: "Deployed",
} as const;
export type ServiceColumn = keyof typeof serviceColumns;

export const densities = ["comfortable", "compact", "dense"] as const;
export type Density = (typeof densities)[number];

export interface Settings {
  locale: Locale;
  timeZone: string;
  density: Density;
  singleKeyShortcuts: boolean;
  serviceColumns: ServiceColumn[];
  notifications: NotificationKind[];
  /** Milliseconds that each request takes. */
  delay: number;
  /** All requests fail. */
  failing: boolean;
}

const STORAGE_KEY = "example-admin-settings";

const defaults = (): Settings => ({
  locale: "en-GB",
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  density: "comfortable",
  singleKeyShortcuts: true,
  serviceColumns: ["type", "region", "requests", "traffic", "deployed"],
  notifications: [...notificationKinds],
  delay: 400,
  failing: false,
});

function applySettings(settings: Settings) {
  configureNetwork(settings);
  document.documentElement.dataset.density = settings.density;
}

export function loadSettings(): Settings {
  let settings = defaults();
  try {
    settings = { ...settings, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    // Without storage, the settings stay until the next reload.
  }
  applySettings(settings);
  return settings;
}

export function saveSettings(settings: Settings) {
  applySettings(settings);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // See loadSettings.
  }
}
