import { createConfirm, type ConfirmOptions } from "@cofob/design-system-css";
import { onDestroy } from "svelte";

/**
 * Returns a function that asks for a confirmation and resolves with true or false. Call it while a component
 * initializes. It adds its own dialog to the end of `<body>`, so there is nothing to render. Unmounting the
 * component resolves open and waiting calls with false.
 */
export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const controller = createConfirm();
  onDestroy(() => controller.destroy());
  return (options) => controller.confirm(options);
}
