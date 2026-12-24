import { addListener, createCleanup } from "./internal/dom.js";
import type { Controller } from "./types.js";

export interface PollingOptions<Value> {
  /** Time between the end of one call and the start of the next, in milliseconds. */
  interval: number;
  /** Set to false to start without calls. The default is true. */
  enabled?: boolean;
  onStart?: () => void;
  onData?: (value: Value) => void;
  onError?: (error: unknown) => void;
}

export interface PollingController extends Controller {
  /**
   * Aborts the call that runs, and calls again at once. Resolves when that call ends, also after an error. Does
   * nothing while polling is off.
   */
  refresh(): Promise<void>;
  setInterval(interval: number): void;
  /** Set to false to abort the call that runs and to stop. Set to true to call at once and to go on. */
  setEnabled(enabled: boolean): void;
}

/** Each error in a row doubles the wait, up to this time or the interval if it is longer. */
const MAX_BACKOFF_MS = 60_000;

/**
 * Calls an async function at an interval. The first call starts at once. There are no calls while the page is
 * hidden. Does nothing on the server.
 */
export function createPolling<Value>(
  task: (signal: AbortSignal) => Promise<Value>,
  options: PollingOptions<Value>,
): PollingController {
  const page = typeof document === "undefined" ? null : document;
  const cleanup = createCleanup();
  let interval = options.interval;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current: AbortController | null = null;
  let endedAt = -Infinity;
  let errors = 0;
  let enabled = options.enabled ?? true;
  let destroyed = page === null;

  const schedule = () => {
    clearTimeout(timer);
    if (destroyed || !enabled || current || page?.hidden) return;
    const wait = Math.min(interval * 2 ** errors, Math.max(interval, MAX_BACKOFF_MS));
    timer = setTimeout(() => void run(), Math.max(0, endedAt + wait - Date.now()));
  };

  const stop = () => {
    clearTimeout(timer);
    current?.abort();
    current = null;
  };

  const run = async (): Promise<void> => {
    if (destroyed || !enabled) return;
    clearTimeout(timer);
    current?.abort();
    const call = new AbortController();
    current = call;
    /** Whether this call is still the newest one. If so, ends it and plans the next one. */
    const end = (nextErrors: number) => {
      if (current !== call) return false;
      current = null;
      errors = nextErrors;
      endedAt = Date.now();
      schedule();
      return true;
    };
    options.onStart?.();
    let value: Value;
    try {
      value = await task(call.signal);
    } catch (error) {
      if (end(errors + 1)) options.onError?.(error);
      return;
    }
    if (end(0)) options.onData?.(value);
  };

  if (page) cleanup.add(addListener(page, "visibilitychange", schedule));
  schedule();

  return {
    refresh: run,
    setInterval(next) {
      interval = next;
      schedule();
    },
    setEnabled(next) {
      if (next === enabled) return;
      enabled = next;
      if (!enabled) stop();
      else {
        endedAt = -Infinity;
        errors = 0;
        schedule();
      }
    },
    destroy() {
      destroyed = true;
      cleanup.destroy();
      stop();
    },
  };
}
