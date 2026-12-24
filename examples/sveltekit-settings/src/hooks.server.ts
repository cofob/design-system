import { base } from "$app/paths";
import { openAccount } from "$lib/server/account";
import type { Handle } from "@sveltejs/kit";

// The session is a file name, so a value from the visitor must have this exact form.
const sessionPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** There is no sign-in here. Each browser gets its own copy of the sample account. */
export const handle: Handle = ({ event, resolve }) => {
  let session = event.cookies.get("session") ?? "";
  if (!sessionPattern.test(session)) {
    session = crypto.randomUUID();
    event.cookies.set("session", session, { path: base || "/", maxAge: 60 * 60 * 24 * 30 });
  }
  event.locals.account = openAccount(session);
  return resolve(event);
};
