import { enhance } from "$app/forms";
import { goto } from "$app/navigation";
import type { ConfirmOptions } from "@cofob/design-system-css";
import { useConfirm } from "@cofob/design-system-svelte";
import { tick } from "svelte";
import { fromAction } from "svelte/attachments";

interface FormOptions {
  /** Asks before the form is sent. Without JavaScript the form is sent at once. */
  confirm?: ConfirmOptions;
  /** Runs after the server accepted the form and the page has the new data. */
  onSaved?: () => void;
}

/** Use it as `<Form {@attach form.attach} pending={form.pending}>`. Call it while the component initializes. */
export function createForm({ confirm, onSaved }: FormOptions = {}) {
  const ask = useConfirm();
  let pending = $state(false);

  const submit: NonNullable<Parameters<typeof enhance>[1]> = async ({ cancel, submitter }) => {
    if (pending) return cancel();
    if (confirm && !(await ask(confirm))) return cancel();
    pending = true;
    return async ({ result, update }) => {
      try {
        if (result.type !== "redirect") {
          // The fields keep the values that the user entered.
          await update({ reset: false });
          return;
        }
        const samePage = new URL(result.location, location.href).pathname === location.pathname;
        await goto(result.location, { invalidateAll: true, noScroll: samePage, keepFocus: samePage });
        onSaved?.();
      } finally {
        pending = false;
        await tick();
        // A disabled button loses the focus, and the submit button is disabled while the form is pending.
        if (document.activeElement === document.body) submitter?.focus();
      }
    };
  };

  return {
    attach: fromAction(enhance, () => submit),
    get pending() {
      return pending;
    },
  };
}
