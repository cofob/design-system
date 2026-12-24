"use client";

import { createPolling, type PollingController } from "@cofob/design-system-css";
import { useCallback, useEffect, useRef, useState } from "react";

export interface UsePollingOptions {
  /** Time between the end of one call and the start of the next, in milliseconds. */
  interval: number;
  /** Set to false to stop. The last data stays. */
  enabled?: boolean;
}

export interface UsePollingResult<Value> {
  /** The last result. An error does not remove it. */
  data: Value | undefined;
  /** The error of the last call, or undefined after a success. */
  error: unknown;
  /** True before the first result and during each call. */
  loading: boolean;
  /** Calls at once. Aborts a call that runs. */
  refresh: () => Promise<void>;
}

/** Calls an async function at an interval while the component is mounted and the page is visible. */
export function usePolling<Value>(
  task: (signal: AbortSignal) => Promise<Value>,
  { interval, enabled = true }: UsePollingOptions,
): UsePollingResult<Value> {
  const [state, setState] = useState<{ data: Value | undefined; error: unknown; loading: boolean }>({
    data: undefined,
    error: undefined,
    loading: true,
  });
  const pollingRef = useRef<PollingController | null>(null);
  const taskRef = useRef(task);
  const intervalRef = useRef(interval);

  // Before the effect that starts the calls, so that a call always uses the newest function.
  useEffect(() => {
    taskRef.current = task;
  });
  useEffect(() => {
    intervalRef.current = interval;
    pollingRef.current?.setInterval(interval);
  }, [interval]);
  useEffect(() => {
    if (!enabled) return;
    const polling = createPolling((signal) => taskRef.current(signal), {
      interval: intervalRef.current,
      onStart: () => setState((current) => ({ ...current, loading: true })),
      onData: (data) => setState({ data, error: undefined, loading: false }),
      onError: (error) => setState((current) => ({ ...current, error, loading: false })),
    });
    pollingRef.current = polling;
    return () => {
      pollingRef.current = null;
      polling.destroy();
    };
  }, [enabled]);

  const refresh = useCallback(() => pollingRef.current?.refresh() ?? Promise.resolve(), []);
  return { ...state, loading: enabled && state.loading, refresh };
}
