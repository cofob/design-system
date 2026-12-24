import { useSyncExternalStore } from "react";

let today: Date | undefined;

/** The date of the visit. It is undefined in the HTML file, because the file is older than the visit. */
export function useToday() {
  return useSyncExternalStore(
    () => () => undefined,
    () => (today ??= new Date()),
    () => undefined,
  );
}
