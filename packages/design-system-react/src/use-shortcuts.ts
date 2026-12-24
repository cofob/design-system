"use client";

import { createShortcuts } from "@cofob/design-system-css";
import type { ShortcutMap, ShortcutsController, ShortcutsOptions } from "@cofob/design-system-css";
import { useEffect, useRef } from "react";

/**
 * Runs actions for keys on the complete page while the component is mounted, such as
 * `{ "mod+s": save, "?": openHelp, "g o": openOverview }`.
 */
export function useShortcuts(shortcuts: ShortcutMap, { singleKeys }: ShortcutsOptions = {}): void {
  const controllerRef = useRef<ShortcutsController | null>(null);
  useEffect(() => {
    const controller = createShortcuts({});
    controllerRef.current = controller;
    return () => controller.destroy();
  }, []);
  // After each render, so that an action always has the newest state.
  useEffect(() => controllerRef.current?.update(shortcuts, { singleKeys }));
}
