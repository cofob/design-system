import { getPeriod, getPlan, getPrice } from "$lib/pricing";
import { save } from "$lib/server/account";
import { countries, getTotal, parseAddress, validateAddress } from "$lib/server/billing";
import { hasErrors } from "$lib/server/form-data";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

const PAGE_SIZE = 6;

export const load: PageServerLoad = ({ locals, url }) => {
  const { subscription, balance, usage, address, invoices } = locals.account.read().billing;
  const totalPages = Math.ceil(invoices.length / PAGE_SIZE);
  const page = Math.min(totalPages, Math.max(1, Math.floor(Number(url.searchParams.get("page"))) || 1));
  return {
    subscription,
    balance,
    usage,
    address,
    plan: getPlan(subscription.plan)!,
    price: getPrice(subscription),
    periodEnd: getPeriod(subscription, Date.now()).end.toISOString(),
    invoices: invoices
      .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      .map((invoice) => ({ ...invoice, total: getTotal(invoice) })),
    page,
    totalPages,
    countries: countries.map(({ value, label }) => ({ value, label })),
  };
};

export const actions: Actions = {
  address: async (event) => {
    const values = parseAddress(await event.request.formData());
    const errors = validateAddress(values);
    if (hasErrors(errors)) return fail(400, { values, errors });
    save(event, "Address saved. New and old invoices show it.", ({ billing }) => (billing.address = values));
  },
};
