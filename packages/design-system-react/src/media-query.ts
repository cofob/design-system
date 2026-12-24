"use client";

import { useCallback, useSyncExternalStore } from "react";
import { matchesMediaQuery, watchMediaQuery } from "@cofob/design-system-css";

/** Reports whether a media query matches. The server and the first client render use `serverValue`. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback((onChange: () => void) => watchMediaQuery(query, onChange), [query]);
  return useSyncExternalStore(
    subscribe,
    () => matchesMediaQuery(query),
    () => serverValue,
  );
}
