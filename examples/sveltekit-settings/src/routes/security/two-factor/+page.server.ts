import { save } from "$lib/server/account";
import { readText } from "$lib/server/form-data";
import { createRecoveryCodes, startTwoFactor } from "$lib/server/security";
import { createCode, getSetupAddress, verifyCode } from "$lib/totp";
import { fail, redirect } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, url }) => {
  const { security, profile } = locals.account.read();
  const { pendingSecret, twoFactor } = security;
  return {
    enabledAt: twoFactor?.enabledAt,
    codesLeft: twoFactor?.recoveryHashes.length ?? 0,
    setup: pendingSecret
      ? {
          secret: pendingSecret,
          address: getSetupAddress(pendingSecret, profile.email),
          sampleCode: await createCode(pendingSecret),
          step: url.searchParams.get("step") === "confirm" ? "confirm" : "scan",
        }
      : undefined,
  };
};

export const actions: Actions = {
  start: ({ locals, url }) => {
    locals.account.update(({ security }) => startTwoFactor(security));
    redirect(303, url.pathname);
  },

  cancel: ({ locals, url }) => {
    locals.account.update(({ security }) => delete security.pendingSecret);
    redirect(303, url.pathname);
  },

  /** Returns the recovery codes without a redirect, because this answer is the only place that has them. */
  confirm: async ({ locals, request }) => {
    const code = readText(await request.formData(), "code");
    const secret = locals.account.read().security.pendingSecret;
    if (!secret || !(await verifyCode(secret, code)))
      return fail(400, { errors: { code: "The code is not correct. Enter the newest code from the app." } });

    const { codes, hashes } = await createRecoveryCodes();
    locals.account.update(({ security }) => {
      security.twoFactor = { secret, enabledAt: new Date().toISOString(), recoveryHashes: hashes };
      delete security.pendingSecret;
    });
    return { codes, setupDone: true };
  },

  newCodes: async ({ locals }) => {
    const { codes, hashes } = await createRecoveryCodes();
    locals.account.update(({ security }) => {
      if (security.twoFactor) security.twoFactor.recoveryHashes = hashes;
    });
    return { codes };
  },

  turnOff: (event) =>
    save(event, "Two-factor authentication is off.", ({ security }) => delete security.twoFactor),
};
