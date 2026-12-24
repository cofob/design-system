"use client";

import { useCallback, useEffect, useRef } from "react";
import { createChatThreadController } from "@cofob/design-system-css";
import type { ChatThreadControllerOptions, Controller } from "@cofob/design-system-css";

export interface ChatScrollProps {
  label: string;
  endLabel: string;
  onLoadOlder: (() => void) | undefined;
  onLoadNewer: (() => void) | undefined;
  onJumpToEnd: (() => void) | undefined;
}

/** Last item of a scrollable ChatThread. It manages the scroll position of the list around it. */
export function ChatScroll({ label, endLabel, ...callbacks }: ChatScrollProps) {
  const controllerRef = useRef<Controller | null>(null);
  const callbacksRef = useRef(callbacks);
  useEffect(() => {
    callbacksRef.current = callbacks;
  });
  // A ref runs before the first paint, so the thread does not show its start first.
  const connect = useCallback((item: HTMLLIElement | null) => {
    controllerRef.current?.destroy();
    const thread = item?.parentElement;
    const run = (name: keyof ChatThreadControllerOptions) => () => callbacksRef.current[name]?.();
    controllerRef.current = thread
      ? createChatThreadController(thread, {
          onLoadOlder: run("onLoadOlder"),
          onLoadNewer: run("onLoadNewer"),
          onJumpToEnd: run("onJumpToEnd"),
        })
      : null;
  }, []);
  // The controller owns the content of the live region, the number, and the hidden state of the buttons.
  return (
    <li className="cf-chat__new" ref={connect}>
      <span className="cf-visually-hidden" aria-live="polite" data-cf-chat-status />
      <button
        type="button"
        className="cf-button"
        data-variant="secondary"
        data-size="sm"
        data-cf-chat-new
        hidden
      >
        {label} <span className="cf-badge" data-tone="accent" data-cf-chat-new-count />
      </button>
      {callbacks.onJumpToEnd ? (
        <button
          type="button"
          className="cf-icon-button"
          aria-label={endLabel}
          title={endLabel}
          data-cf-chat-end
          hidden
        >
          <span className="cf-chat__end-icon" aria-hidden="true" />
        </button>
      ) : null}
    </li>
  );
}
