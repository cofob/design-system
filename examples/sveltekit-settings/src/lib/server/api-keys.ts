import { hashToken, randomHex } from "./hash";
import { readList, readText, type Errors } from "./form-data";

export interface ApiKey {
  id: string;
  name: string;
  /** Start of the key, to recognize it. The full key is not stored. */
  prefix: string;
  hash: string;
  scopes: string[];
  createdAt: string;
  expiresAt?: string;
  lastUsedAt?: string;
}

export const scopes = [
  { value: "maps:read", label: "Read maps", description: "maps:read" },
  { value: "maps:write", label: "Change maps", description: "maps:write" },
  { value: "files:read", label: "Download files", description: "files:read" },
  { value: "files:write", label: "Upload files", description: "files:write" },
  { value: "members:read", label: "Read members", description: "members:read" },
  { value: "billing:read", label: "Read invoices", description: "billing:read" },
];

export const lifetimes = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
  { value: "never", label: "No expiry" },
];

export const maxKeys = 10;

const sample = (id: string, name: string, prefix: string, key: Partial<ApiKey>): ApiKey => ({
  id,
  name,
  prefix,
  hash: "",
  scopes: ["maps:read"],
  createdAt: "2026-01-12T10:00:00Z",
  ...key,
});

export const defaultApiKeys: ApiKey[] = [
  sample("k1", "Nightly backup", "hm_7c1e", {
    scopes: ["maps:read", "files:read"],
    lastUsedAt: "2026-12-23T02:00:00Z",
    expiresAt: "2027-01-12T10:00:00Z",
  }),
  sample("k2", "Tide importer", "hm_b20f", {
    scopes: ["maps:read", "maps:write", "files:write"],
    lastUsedAt: "2026-12-23T09:15:00Z",
  }),
  sample("k3", "Accounting", "hm_91ad", {
    scopes: ["billing:read"],
    lastUsedAt: "2026-12-01T06:00:00Z",
    expiresAt: "2027-06-30T00:00:00Z",
  }),
  sample("k4", "Old website", "hm_04d8", {
    createdAt: "2024-05-03T10:00:00Z",
    lastUsedAt: "2025-02-11T13:20:00Z",
  }),
  sample("k5", "Depth chart test", "hm_e6b3", { scopes: ["maps:read", "maps:write"] }),
];

export interface KeyValues {
  name: string;
  scopes: string[];
  lifetime: string;
}

export const parseKey = (data: FormData): KeyValues => ({
  name: readText(data, "name"),
  scopes: readList(data, "scopes"),
  lifetime: readText(data, "lifetime"),
});

export function validateKey(values: KeyValues, keys: readonly ApiKey[]): Errors {
  const errors: Errors = {};
  if (!values.name) errors.name = "Enter a name.";
  else if (keys.some((key) => key.name.toLowerCase() === values.name.toLowerCase()))
    errors.name = "Another key has this name.";
  else if (keys.length >= maxKeys) errors.name = `You have ${maxKeys} keys. Revoke one first.`;
  if (values.scopes.length === 0 || !values.scopes.every((id) => scopes.some(({ value }) => value === id)))
    errors.scopes = "Select at least one permission.";
  if (!lifetimes.some(({ value }) => value === values.lifetime)) errors.lifetime = "Select an expiry.";
  return errors;
}

export async function createKey(values: KeyValues): Promise<{ key: ApiKey; token: string }> {
  const token = `hm_${randomHex(20)}`;
  const now = Date.now();
  const key: ApiKey = {
    id: crypto.randomUUID(),
    name: values.name,
    prefix: token.slice(0, 7),
    hash: await hashToken(token),
    scopes: values.scopes,
    createdAt: new Date(now).toISOString(),
  };
  if (values.lifetime !== "never")
    key.expiresAt = new Date(now + Number(values.lifetime) * 86_400_000).toISOString();
  return { key, token };
}
