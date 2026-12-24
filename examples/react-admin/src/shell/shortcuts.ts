import { useShortcuts } from "@cofob/design-system-react";
import { navigate } from "../router";
import { useSettings } from "../store/store";

const pages = [
  { shortcut: "g o", label: "Overview", path: "/" },
  { shortcut: "g s", label: "Services", path: "/services" },
  { shortcut: "g b", label: "Backups", path: "/backups" },
  { shortcut: "g m", label: "Members", path: "/members" },
  { shortcut: "g a", label: "Account", path: "/account" },
];

export const shortcutGroups = [
  {
    title: "General",
    shortcuts: [
      { shortcut: "mod+k", label: "Open the command palette" },
      { shortcut: "?", label: "Show the keyboard shortcuts" },
      { shortcut: "/", label: "Go to the search field of the page" },
    ],
  },
  { title: "Pages", shortcuts: pages },
];

/** Shortcuts with a single key. The account page can turn them off. */
export function useSingleKeyShortcuts(onHelp: () => void) {
  const { singleKeyShortcuts } = useSettings();
  useShortcuts(
    {
      "?": onHelp,
      "/": () => {
        const search = document.querySelector<HTMLElement>('main input[type="search"]');
        search?.focus();
        return search !== null;
      },
      ...Object.fromEntries(pages.map(({ shortcut, path }) => [shortcut, () => navigate(path)])),
    },
    { singleKeys: singleKeyShortcuts },
  );
}
