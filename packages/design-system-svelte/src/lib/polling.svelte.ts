import { createPolling, type PollingController } from "@cofob/design-system-css";
import { untrack } from "svelte";

export interface UsePollingOptions {
  /** Time between the end of one call and the start of the next, in milliseconds. */
  interval: number;
  /** Set to false to stop. The last data stays. */
  enabled?: boolean;
}

export interface UsePollingResult<Value> {
  /** The last result. An error does not remove it. */
  readonly data: Value | undefined;
  /** The error of the last call, or undefined after a success. */
  readonly error: unknown;
  /** True before the first result and during each call. */
  readonly loading: boolean;
  /** Calls at once. Aborts a call that runs. */
  refresh: () => Promise<void>;
}

/**
 * Calls an async function at an interval while the component is mounted and the page is visible. Call it during
 * component initialization. Pass a function as the options if they change. Do not destructure the result.
 */
export function usePolling<Value>(
  task: (signal: AbortSignal) => Promise<Value>,
  options: UsePollingOptions | (() => UsePollingOptions),
): UsePollingResult<Value> {
  const read = () => (typeof options === "function" ? options() : options);
  const interval = $derived(read().interval);
  const enabled = $derived(read().enabled ?? true);
  let data = $state.raw<Value>();
  let error = $state.raw<unknown>();
  let loading = $state(true);
  let polling: PollingController | null = null;

  $effect(() => {
    if (!enabled) return;
    const current = createPolling(task, {
      interval: untrack(() => interval),
      onStart: () => (loading = true),
      onData: (value) => {
        data = value;
        error = undefined;
        loading = false;
      },
      onError: (reason) => {
        error = reason;
        loading = false;
      },
    });
    polling = current;
    return () => {
      polling = null;
      current.destroy();
    };
  });
  $effect(() => polling?.setInterval(interval));

  return {
    get data() {
      return data;
    },
    get error() {
      return error;
    },
    get loading() {
      return enabled && loading;
    },
    refresh: () => polling?.refresh() ?? Promise.resolve(),
  };
}
