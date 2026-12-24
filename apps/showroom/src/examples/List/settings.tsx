import { List, Switch } from "@cofob/design-system-react";

const settings = [
  {
    id: "backups",
    title: "Backups",
    description: "Every night at 02:00.",
    trailing: <Switch name="backups" aria-label="Backups" defaultChecked />,
  },
  {
    id: "previews",
    title: "Preview deployments",
    description: "One for each pull request.",
    trailing: <Switch name="previews" aria-label="Preview deployments" />,
  },
];

export function ListSettingsExample() {
  return <List items={settings} />;
}
