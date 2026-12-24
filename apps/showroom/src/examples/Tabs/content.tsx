import { Badge, Link, Tabs, Text } from "@cofob/design-system-react";

const releases = [
  {
    id: "stable",
    label: "Stable",
    content: (
      <Text>
        Version 2.4 <Badge tone="success">Supported</Badge>
      </Text>
    ),
  },
  {
    id: "beta",
    label: "Beta",
    content: <Link href="/releases/beta/">Read the beta notes</Link>,
  },
];

export function TabsContentExample() {
  return <Tabs label="Releases" items={releases} />;
}
