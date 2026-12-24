import { createExportFile, getExportStatus } from "$lib/server/data-export";
import { error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ locals }) => {
  const account = locals.account.read();
  const job = account.exportJob;
  if (!job || !getExportStatus(job).ready) error(404, "There is no finished export.");
  return new Response(createExportFile(account, job), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="account-${job.startedAt.slice(0, 10)}.json"`,
    },
  });
};
