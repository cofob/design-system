import { save } from "$lib/server/account";
import { exportParts, getExportStatus, validateExport } from "$lib/server/data-export";
import { hasErrors, readText } from "$lib/server/form-data";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

const GRACE_DAYS = 14;

export const load: PageServerLoad = ({ locals }) => {
  const { exportJob } = locals.account.read();
  return { exportParts, job: exportJob && getExportStatus(exportJob), graceDays: GRACE_DAYS };
};

export const actions: Actions = {
  export: async (event) => {
    const { parts, errors } = validateExport(await event.request.formData());
    if (hasErrors(errors)) return fail(400, { form: "export", errors });
    save(event, "Export started.", (account) => {
      account.exportJob = { id: crypto.randomUUID(), startedAt: new Date().toISOString(), parts };
    });
  },

  removeExport: (event) => save(event, "Export deleted.", (account) => delete account.exportJob),

  deleteAccount: async (event) => {
    const email = readText(await event.request.formData(), "email");
    const { profile } = event.locals.account.read();
    if (email.toLowerCase() !== profile.email)
      return fail(400, { form: "delete", errors: { email: `Enter ${profile.email} to confirm.` } });
    save(event, "The account is marked for deletion.", (account) => {
      account.deletionAt = new Date(Date.now() + GRACE_DAYS * 86_400_000).toISOString();
    });
  },

  keepAccount: (event) => save(event, "The account stays.", (account) => delete account.deletionAt),
};
