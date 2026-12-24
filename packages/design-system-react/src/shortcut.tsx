"use client";

import { useSyncExternalStore } from "react";
import { formatShortcut, getShortcutKeys, isApplePlatform } from "@cofob/design-system-css";
import { KeyCombination } from "./key-combination.js";

const subscribe = () => () => undefined;

/** The server and the first client render have the keys of other platforms. */
const useApplePlatform = () => useSyncExternalStore(subscribe, isApplePlatform, () => false);

/** Text of a shortcut such as `mod+d` for the platform of the visitor. */
export function ShortcutText({ shortcut }: { shortcut: string }) {
  return formatShortcut(shortcut, useApplePlatform());
}

/** The keys of a shortcut for `Kbd`. */
export function ShortcutKeys({
  shortcut,
  ...props
}: {
  shortcut: string;
  separator: string;
  label: string | undefined;
}) {
  return <KeyCombination keys={getShortcutKeys(shortcut, useApplePlatform())} {...props} />;
}
