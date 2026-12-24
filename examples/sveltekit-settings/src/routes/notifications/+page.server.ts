import { save } from "$lib/server/account";
import { hasErrors } from "$lib/server/form-data";
import {
  channels,
  digests,
  events,
  parseNotifications,
  validateNotifications,
} from "$lib/server/notifications";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals }) => {
  const { notifications, profile } = locals.account.read();
  return { notifications, timeZone: profile.timeZone, channels, digests, events };
};

export const actions: Actions = {
  default: async (event) => {
    const previous = event.locals.account.read().notifications;
    const values = parseNotifications(await event.request.formData(), previous);
    const errors = validateNotifications(values);
    if (hasErrors(errors)) return fail(400, { values, errors });

    save(event, "Notifications saved.", (account) => (account.notifications = values));
  },
};
