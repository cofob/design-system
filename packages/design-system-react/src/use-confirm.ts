"use client";

import { createConfirm, type ConfirmController, type ConfirmOptions } from "@cofob/design-system-css";
import { useCallback, useEffect, useRef } from "react";

/**
 * Returns a function that asks for a confirmation and resolves with true or false. It adds its own dialog to
 * the end of `<body>`, so there is nothing to render. Unmounting resolves open and waiting calls with false.
 */
export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const controllerRef = useRef<ConfirmController | null>(null);
  useEffect(() => {
    const controller = createConfirm();
    controllerRef.current = controller;
    return () => {
      controllerRef.current = null;
      controller.destroy();
    };
  }, []);
  return useCallback((options) => controllerRef.current?.confirm(options) ?? Promise.resolve(false), []);
}
