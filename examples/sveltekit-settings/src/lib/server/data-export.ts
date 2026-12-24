import type { Account } from "./account";
import { readList, type Errors } from "./form-data";

export interface ExportJob {
  id: string;
  startedAt: string;
  parts: string[];
}

export interface ExportStatus {
  id: string;
  ready: boolean;
  /** Percent. */
  progress: number;
  step: string;
}

export const exportParts = [
  { value: "profile", label: "Profile", description: "Name, photo, languages, and links" },
  { value: "notifications", label: "Notification settings" },
  { value: "apiKeys", label: "API keys", description: "Names and permissions, without the keys" },
  { value: "invoices", label: "Invoices and address" },
  { value: "sessions", label: "Sessions" },
];

const PART_MS = 1_800;

export function validateExport(data: FormData): { parts: string[]; errors: Errors } {
  const parts = readList(data, "parts").filter((part) => exportParts.some(({ value }) => value === part));
  return { parts, errors: parts.length > 0 ? {} : { parts: "Select at least one part." } };
}

/** A real job runs in a worker. Here the time since the start gives the progress. */
export function getExportStatus(job: ExportJob, now = Date.now()): ExportStatus {
  const elapsed = Math.max(0, now - Date.parse(job.startedAt));
  const total = job.parts.length * PART_MS;
  const part = exportParts.find(({ value }) => value === job.parts[Math.floor(elapsed / PART_MS)]);
  return {
    id: job.id,
    ready: elapsed >= total,
    progress: Math.min(100, Math.round((elapsed / total) * 100)),
    step: part?.label ?? "Done",
  };
}

export function createExportFile(account: Account, job: ExportJob): string {
  const { profile, notifications, apiKeys, billing, security } = account;
  const content: Record<string, unknown> = {
    profile,
    notifications,
    apiKeys: apiKeys.map(({ name, prefix, scopes, createdAt, expiresAt }) => ({
      name,
      prefix,
      scopes,
      createdAt,
      expiresAt,
    })),
    invoices: { address: billing.address, invoices: billing.invoices },
    sessions: security.sessions,
  };
  return JSON.stringify(Object.fromEntries(job.parts.map((part) => [part, content[part]])), null, 2);
}
