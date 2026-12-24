import { Avatar, DropdownMenu, IconButton, useTheme, type ThemePreference } from "@cofob/design-system-react";
import { currentMemberId } from "../api";
import { href } from "../router";
import { useResource } from "../store/store";

const themes: { id: ThemePreference; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
];

export function UserMenu({ onShowShortcuts }: { onShowShortcuts: () => void }) {
  const { preference, setPreference } = useTheme();
  const member = useResource("members").data?.find(({ id }) => id === currentMemberId);
  const name = member?.name ?? "Account";

  return (
    <DropdownMenu
      aria-label="Account"
      trigger={
        <IconButton label="Account menu" variant="ghost">
          <Avatar name={name} size="sm" />
        </IconButton>
      }
      items={[
        {
          id: "account",
          label: name,
          items: [
            { id: "profile", label: "Account", href: href("/account") },
            { id: "shortcuts", label: "Keyboard shortcuts", shortcut: "?" },
          ],
        },
        {
          id: "theme",
          label: "Theme",
          items: themes.map((theme) => ({
            ...theme,
            type: "radio",
            checked: preference === theme.id,
            keepOpen: true,
          })),
        },
      ]}
      onSelect={({ id }) => {
        if (id === "shortcuts") onShowShortcuts();
        const theme = themes.find((candidate) => candidate.id === id);
        if (theme) setPreference(theme.id);
      }}
    />
  );
}
