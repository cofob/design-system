import { matchesMediaQuery, watchMediaQuery } from "@cofob/design-system-css";

/**
 * Reports whether a media query matches, in `current`. The server and the first client render use
 * `serverValue`. Call it while a component initializes.
 */
export function useMediaQuery(query: string, serverValue = false): { readonly current: boolean } {
  let current = $state(serverValue);
  $effect(() => {
    current = matchesMediaQuery(query);
    return watchMediaQuery(query, (matches) => (current = matches));
  });
  return {
    get current() {
      return current;
    },
  };
}
