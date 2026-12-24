import { Badge, Button, List } from "@cofob/design-system-react";
import { Laptop, Smartphone } from "lucide-react";

const sessions = [
  {
    id: "laptop",
    title: "Firefox on Linux",
    description: "Berlin, now",
    leading: <Laptop />,
    trailing: <Badge tone="success">This device</Badge>,
  },
  {
    id: "phone",
    title: "Safari on iPhone",
    description: "Berlin, 2 hours ago",
    leading: <Smartphone />,
    trailing: (
      <Button variant="secondary" size="sm" aria-label="Sign out Safari on iPhone">
        Sign out
      </Button>
    ),
  },
];

export function ListSessionsExample() {
  return <List variant="bordered" items={sessions} />;
}
