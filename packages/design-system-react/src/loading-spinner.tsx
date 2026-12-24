"use client";

import { useCallback, useRef } from "react";
import { createLoadingButtonController } from "@cofob/design-system-css";
import type { Controller } from "@cofob/design-system-css";

/** Internal part of Button and IconButton. It blocks the clicks on the button around it. */
export function LoadingSpinner() {
  const controllerRef = useRef<Controller | null>(null);
  const connect = useCallback((spinner: HTMLSpanElement | null) => {
    controllerRef.current?.destroy();
    const button = spinner?.closest("button");
    controllerRef.current = button ? createLoadingButtonController(button) : null;
  }, []);
  return <span className="cf-button__spinner" aria-hidden="true" ref={connect} />;
}
