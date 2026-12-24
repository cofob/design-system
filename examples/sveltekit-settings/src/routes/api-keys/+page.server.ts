import { save } from "$lib/server/account";
import { createKey, lifetimes, maxKeys, parseKey, scopes, validateKey } from "$lib/server/api-keys";
import { hasErrors, readText } from "$lib/server/form-data";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals }) => ({
  keys: locals.account.read().apiKeys.map(({ hash: _, ...key }) => key),
  scopes,
  lifetimes,
  maxKeys,
  now: Date.now(),
});

export const actions: Actions = {
  /** Returns the key without a redirect, because this answer is the only place that has it. */
  create: async ({ locals, request }) => {
    const values = parseKey(await request.formData());
    const errors = validateKey(values, locals.account.read().apiKeys);
    if (hasErrors(errors)) return fail(400, { values, errors });

    const { key, token } = await createKey(values);
    locals.account.update(({ apiKeys }) => apiKeys.unshift(key));
    return { created: { id: key.id, name: key.name, token } };
  },

  revoke: async (event) => {
    const id = readText(await event.request.formData(), "id");
    const key = event.locals.account.read().apiKeys.find((entry) => entry.id === id);
    save(event, key ? `Key ${key.name} revoked.` : "This key was revoked before.", (account) => {
      account.apiKeys = account.apiKeys.filter((entry) => entry.id !== id);
    });
  },
};
