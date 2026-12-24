import { save } from "$lib/server/account";
import { changePlan, parseChoice, validateChoice } from "$lib/server/billing";
import { hasErrors } from "$lib/server/form-data";
import { resolve } from "$app/paths";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals, url }) => {
  const { billing } = locals.account.read();
  return {
    subscription: billing.subscription,
    balance: billing.balance,
    // Without JavaScript the preview is a GET request with the choice in the address.
    choice: parseChoice(url.searchParams, billing.subscription),
    now: Date.now(),
  };
};

export const actions: Actions = {
  default: async (event) => {
    const { billing } = event.locals.account.read();
    const values = parseChoice(await event.request.formData(), billing.subscription);
    const errors = validateChoice(values, billing);
    if (hasErrors(errors)) return fail(400, { values, errors });
    save(
      event,
      "Plan changed. The invoice is in the list.",
      (account) => changePlan(account.billing, values),
      resolve("/billing/"),
    );
  },
};
