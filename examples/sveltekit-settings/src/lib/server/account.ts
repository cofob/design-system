import { env } from "$env/dynamic/private";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { redirect, type RequestEvent } from "@sveltejs/kit";
import { defaultApiKeys, type ApiKey } from "./api-keys";
import { defaultBilling, type Billing } from "./billing";
import type { ExportJob } from "./data-export";
import { defaultNotifications, type Notifications } from "./notifications";
import { defaultProfile, type Profile } from "./profile";
import { defaultSecurity, type Security } from "./security";

export interface Account {
  profile: Profile;
  security: Security;
  notifications: Notifications;
  apiKeys: ApiKey[];
  billing: Billing;
  exportJob?: ExportJob;
  /** ISO time of the deletion that the user requested. */
  deletionAt?: string;
  /** Shown one time on the next page. */
  flash?: { id: string; text: string };
}

export interface AccountStore {
  read(): Account;
  update(change: (account: Account) => void): void;
}

const createAccount = (): Account =>
  structuredClone({
    profile: defaultProfile,
    security: defaultSecurity,
    notifications: defaultNotifications,
    apiKeys: defaultApiKeys,
    billing: defaultBilling,
  });

/** One JSON file for each session. Replace this function with a database. */
export function openAccount(session: string): AccountStore {
  const directory = env.DATA_DIR ?? ".data";
  const file = `${directory}/${session}.json`;

  const read = (): Account => {
    try {
      return JSON.parse(readFileSync(file, "utf8")) as Account;
    } catch (error) {
      if ((error as { code?: string }).code === "ENOENT") return createAccount();
      throw error;
    }
  };

  return {
    read,
    update(change) {
      const account = read();
      change(account);
      mkdirSync(directory, { recursive: true });
      writeFileSync(file, JSON.stringify(account));
    },
  };
}

/** Ends a form action: saves the change and the message, and opens the page again with GET. */
export function save(
  event: RequestEvent,
  message: string,
  change: (account: Account) => void,
  nextPage = event.url.pathname,
): never {
  event.locals.account.update((account) => {
    change(account);
    account.flash = { id: crypto.randomUUID(), text: message };
  });
  redirect(303, nextPage);
}
