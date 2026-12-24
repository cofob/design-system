import type { Controller } from "./types.js";

export type OptionsLoadState = "idle" | "loading" | "loaded" | "error";

export interface OptionsLoaderOptions<Option> {
  load: (query: string, signal: AbortSignal) => Promise<readonly Option[]>;
  onChange: (state: OptionsLoadState, options: readonly Option[]) => void;
}

export interface OptionsLoader extends Controller {
  /** Loads the options for a text after a short pause. Empty text returns to the idle state. */
  search(query: string): void;
}

const debounce = 250;

/** Loads options while the user types. A new text aborts the older request, and its late answer is dropped. */
export function createOptionsLoader<Option>({ load, onChange }: OptionsLoaderOptions<Option>): OptionsLoader {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request: AbortController | undefined;
  const cancel = () => {
    clearTimeout(timer);
    request?.abort();
  };

  return {
    search(text) {
      cancel();
      const query = text.trim();
      if (!query) {
        onChange("idle", []);
        return;
      }
      onChange("loading", []);
      timer = setTimeout(async () => {
        const current = new AbortController();
        request = current;
        try {
          const options = await load(query, current.signal);
          if (!current.signal.aborted) onChange("loaded", options);
        } catch {
          if (!current.signal.aborted) onChange("error", []);
        }
      }, debounce);
    },
    destroy: cancel,
  };
}
