import { countries, getTotal } from "$lib/server/billing";
import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals, params }) => {
  const { billing, profile } = locals.account.read();
  const invoice = billing.invoices.find(({ id }) => id === params.id);
  if (!invoice) error(404, "There is no invoice with this number.");
  const country = countries.find(({ value }) => value === billing.address.country)?.label ?? "";
  return {
    invoice,
    total: getTotal(invoice),
    address: { ...billing.address, country },
    email: profile.email,
  };
};
