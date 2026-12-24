import { getPeriod, getPlan, getPrice } from "$lib/pricing";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals }) => {
  const { profile, security, notifications, apiKeys, billing } = locals.account.read();
  const now = Date.now();
  const nextExpiry = apiKeys
    .flatMap((key) => (key.expiresAt && Date.parse(key.expiresAt) > now ? [key.expiresAt] : []))
    .sort()[0];
  return {
    photo: profile.photo,
    passwordChangedAt: security.passwordChangedAt,
    twoFactor: Boolean(security.twoFactor),
    sessions: security.sessions.length,
    digest: notifications.digest,
    keys: apiKeys.length,
    nextExpiry,
    plan: getPlan(billing.subscription.plan)?.name ?? "",
    price: getPrice(billing.subscription),
    nextPayment: getPeriod(billing.subscription, now).end.toISOString(),
  };
};
