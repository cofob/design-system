import { Badge, Switch } from "@cofob/design-system-react";

export function SwitchBadgeExample() {
  return (
    <Switch name="editor">
      New editor <Badge size="sm">Beta</Badge>
    </Switch>
  );
}
