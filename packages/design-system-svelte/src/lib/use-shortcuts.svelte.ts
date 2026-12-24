import { createShortcuts, type ShortcutMap, type ShortcutsOptions } from "@cofob/design-system-css";

/**
 * Runs actions for keys on the complete page while the component is mounted, such as
 * `{ "mod+s": save, "?": openHelp, "g o": openOverview }`. Call it during component initialization. Pass functions
 * if the shortcuts or the options change.
 */
export function useShortcuts(
  shortcuts: ShortcutMap | (() => ShortcutMap),
  options: ShortcutsOptions | (() => ShortcutsOptions) = {},
): void {
  $effect(() => {
    const controller = createShortcuts(
      typeof shortcuts === "function" ? shortcuts() : shortcuts,
      typeof options === "function" ? options() : options,
    );
    return () => controller.destroy();
  });
}
