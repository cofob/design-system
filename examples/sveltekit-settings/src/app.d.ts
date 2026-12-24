import type { AccountStore } from "$lib/server/account";

declare global {
  namespace App {
    interface Locals {
      account: AccountStore;
    }
  }
}
