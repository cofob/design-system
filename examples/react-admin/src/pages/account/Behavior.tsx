import { CheckboxGroup, Stack, Switch } from "@cofob/design-system-react";
import { updateSettings, useSettings } from "../../store/store";
import type { NotificationKind } from "../../types";

const options: { value: NotificationKind; label: string; description: string }[] = [
  { value: "deployments", label: "Deployments", description: "A version is live or failed" },
  { value: "backups", label: "Backups", description: "Backups and restores are complete" },
  { value: "incidents", label: "Incidents", description: "A service does not answer" },
];

export function Behavior() {
  const { notifications, singleKeyShortcuts } = useSettings();
  return (
    <Stack>
      <CheckboxGroup
        label="Show notifications about"
        name="notifications"
        options={options}
        value={notifications}
        onValueChange={(value) => updateSettings({ notifications: value as NotificationKind[] })}
      />
      <Switch
        label="Shortcuts with single keys"
        description="Such as G then S for the services. Press ? for the list."
        checked={singleKeyShortcuts}
        onCheckedChange={(value) => updateSettings({ singleKeyShortcuts: value })}
      />
    </Stack>
  );
}
