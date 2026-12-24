/** Media queries of `--cf-viewport-sm`, `--cf-viewport-md`, and `--cf-viewport-lg` in tokens.css. */
export const VIEWPORT_QUERIES = {
  sm: "(width >= 40rem)",
  md: "(width >= 48rem)",
  lg: "(width >= 64rem)",
} as const;

interface MediaQueryWatcher {
  media: MediaQueryList;
  callbacks: Set<(matches: boolean) => void>;
  handleChange: () => void;
}

const watchers = new Map<string, MediaQueryWatcher>();

/** The current result of a media query. False without a browser. */
export function matchesMediaQuery(query: string): boolean {
  const media =
    watchers.get(query)?.media ?? (typeof window === "undefined" ? undefined : window.matchMedia?.(query));
  return media?.matches ?? false;
}

/** Reports changes of a media query. All callbacks of one query share one listener. */
export function watchMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
  let watcher = watchers.get(query);
  if (!watcher) {
    const media = window.matchMedia(query);
    const callbacks = new Set<(matches: boolean) => void>();
    const handleChange = () => {
      for (const callback of [...callbacks]) callback(media.matches);
    };
    media.addEventListener("change", handleChange);
    watcher = { media, callbacks, handleChange };
    watchers.set(query, watcher);
  }
  const { media, callbacks, handleChange } = watcher;
  // A separate function lets the same callback watch twice.
  const callback = (matches: boolean) => onChange(matches);
  callbacks.add(callback);
  return () => {
    if (!callbacks.delete(callback) || callbacks.size > 0) return;
    media.removeEventListener("change", handleChange);
    watchers.delete(query);
  };
}
