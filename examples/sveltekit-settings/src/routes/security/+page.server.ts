import { save } from "$lib/server/account";
import { hasErrors, readText } from "$lib/server/form-data";
import { hashPassword } from "$lib/server/hash";
import { samplePassword, validatePassword } from "$lib/server/security";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals }) => {
  const { security } = locals.account.read();
  return {
    passwordChangedAt: security.passwordChangedAt,
    twoFactorSince: security.twoFactor?.enabledAt,
    sessions: security.sessions,
    samplePassword,
    now: Date.now(),
  };
};

export const actions: Actions = {
  password: async (event) => {
    const data = await event.request.formData();
    const { security, profile } = event.locals.account.read();
    // Spaces at the ends are part of a password.
    const next = String(data.get("newPassword") ?? "");
    const errors = await validatePassword(
      security,
      profile.name,
      String(data.get("currentPassword") ?? ""),
      next,
    );
    if (hasErrors(errors)) return fail(400, { errors });

    const passwordHash = await hashPassword(next);
    const signOut = data.has("signOutOthers");
    save(
      event,
      signOut ? "Password changed. Other devices are signed out." : "Password changed.",
      (account) => {
        account.security.passwordHash = passwordHash;
        account.security.passwordChangedAt = new Date().toISOString();
        if (signOut) account.security.sessions = account.security.sessions.filter(({ current }) => current);
      },
    );
  },

  signOut: async (event) => {
    const id = readText(await event.request.formData(), "id");
    save(event, "Device signed out.", ({ security }) => {
      security.sessions = security.sessions.filter((session) => session.current || session.id !== id);
    });
  },

  signOutOthers: (event) =>
    save(event, "Other devices are signed out.", ({ security }) => {
      security.sessions = security.sessions.filter(({ current }) => current);
    }),
};
