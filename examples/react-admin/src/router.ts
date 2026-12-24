import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

/**
 * The page and its filters are in the hash, such as `#/services?status=failed`. A static server needs no rules
 * for the pages, and the links work under each base path.
 */
const read = () => (location.hash.startsWith("#/") ? location.hash.slice(1) : "/");

let current = read();
/** Position in the history, saved with each entry. It tells how far a blocked move must go back. */
let position: number = history.state?.position ?? 0;
let guard: (() => Promise<boolean>) | undefined;
let returning = false;
const listeners = new Set<() => void>();

function commit() {
  current = read();
  for (const listener of listeners) listener();
}

async function handleHashChange() {
  // Other hashes are anchors in the page.
  if (location.hash && !location.hash.startsWith("#/")) return;
  if (returning) {
    returning = false;
    return;
  }
  const target: number | undefined = history.state?.position;
  const distance = target === undefined ? 1 : target - position;
  if (guard) {
    const next = location.hash;
    returning = true;
    history.go(-distance);
    if (!(await guard())) return;
    guard = undefined;
    if (target === undefined) location.hash = next;
    else history.go(distance);
    return;
  }
  position += distance;
  history.replaceState({ position }, "");
  commit();
}

history.replaceState({ position }, "");
addEventListener("hashchange", () => void handleHashChange());

export const href = (path: string) => `#${path}`;

export function navigate(path: string) {
  location.hash = path;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const useLocation = () => useSyncExternalStore(subscribe, () => current);

/** An address from outside can have a "%" that is not a code. */
function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Parts of the path, such as `["services", "auth", "logs"]`. */
export function useSegments(): string[] {
  const path = useLocation().split("?")[0]!;
  return useMemo(() => path.split("/").filter(Boolean).map(decode), [path]);
}

type Query = Readonly<Record<string, string | undefined>>;

/** Reads and changes the values after `?`. A change replaces the history entry. Undefined removes a value. */
export function useQuery(): [query: Query, setQuery: (changes: Query) => void] {
  const search = useLocation().split("?")[1] ?? "";
  const query = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]);
  const setQuery = useCallback((changes: Query) => {
    const [path, before] = current.split("?");
    const params = new URLSearchParams(before);
    for (const [name, value] of Object.entries(changes)) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    const next = params.toString();
    history.replaceState({ position }, "", `#${path}${next && `?${next}`}`);
    commit();
  }, []);
  return [query, setQuery];
}

/** While `active` is true, `confirm` decides if the user can leave the page. */
export function useNavigationGuard(active: boolean, confirm: () => Promise<boolean>) {
  useEffect(() => {
    if (!active) return;
    guard = confirm;
    const handleUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", handleUnload);
    return () => {
      guard = undefined;
      removeEventListener("beforeunload", handleUnload);
    };
  }, [active, confirm]);
}
