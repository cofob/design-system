import { getExportStatus } from "$lib/server/data-export";
import { error, json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ locals }) => {
  const { exportJob } = locals.account.read();
  if (!exportJob) error(404, "There is no export.");
  return json(getExportStatus(exportJob));
};
