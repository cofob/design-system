import { checkPassword } from "$lib/password";
import { createSecret } from "$lib/totp";
import type { Errors } from "./form-data";
import { hashToken, randomHex, verifyPassword } from "./hash";

export interface Session {
  id: string;
  device: string;
  place: string;
  lastActive: string;
  current?: boolean;
}

export interface Security {
  passwordHash: string;
  passwordChangedAt: string;
  sessions: Session[];
  /** Secret of a setup that is not confirmed. */
  pendingSecret?: string;
  twoFactor?: { secret: string; enabledAt: string; recoveryHashes: string[] };
}

/** The sample account has this password, so that a visitor can change it. */
export const samplePassword = "lighthouse-otter-41";

export const defaultSecurity: Security = {
  passwordHash:
    "0123456789abcdef0123456789abcdef:ca0c123196fd3a80a4c32fb5fe7b43432314b765ff30ecae4459a5f8c22eda50",
  passwordChangedAt: "2025-09-02T08:14:00Z",
  sessions: [
    {
      id: "s1",
      device: "Firefox on Linux",
      place: "Stockholm, Sweden",
      lastActive: "2026-12-23T09:40:00Z",
      current: true,
    },
    {
      id: "s2",
      device: "Safari on iPhone",
      place: "Stockholm, Sweden",
      lastActive: "2026-12-23T07:05:00Z",
    },
    { id: "s3", device: "Chrome on Windows", place: "Malmö, Sweden", lastActive: "2026-12-19T16:22:00Z" },
    {
      id: "s4",
      device: "Desktop app on macOS",
      place: "Tallinn, Estonia",
      lastActive: "2026-11-30T11:48:00Z",
    },
    { id: "s5", device: "Firefox on Android", place: "Riga, Latvia", lastActive: "2026-10-08T19:31:00Z" },
  ],
};

export async function validatePassword(
  security: Security,
  name: string,
  current: string,
  next: string,
): Promise<Errors> {
  const errors: Errors = {};
  if (!(await verifyPassword(current, security.passwordHash)))
    errors.currentPassword = "This is not your current password.";
  const broken = checkPassword(next, name).find((rule) => !rule.met);
  if (!next) errors.newPassword = "Enter a new password.";
  else if (broken) errors.newPassword = `Correct this rule: ${broken.label.toLowerCase()}.`;
  else if (next === current) errors.newPassword = "Enter a password that is different from the current one.";
  return errors;
}

export const startTwoFactor = (security: Security) => {
  security.pendingSecret = createSecret();
};

/** The account keeps only the hashes, so the codes are readable one time. */
export async function createRecoveryCodes() {
  const codes = Array.from({ length: 10 }, () => {
    const code = randomHex(5);
    return `${code.slice(0, 5)}-${code.slice(5)}`;
  });
  return { codes, hashes: await Promise.all(codes.map(hashToken)) };
}
