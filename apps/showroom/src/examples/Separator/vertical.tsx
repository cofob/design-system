import { Button, Inline, Separator } from "@cofob/design-system-react";

export function SeparatorVerticalExample() {
  return (
    <Inline>
      <Button variant="ghost">Undo</Button>
      <Separator orientation="vertical" />
      <Button variant="ghost">Publish</Button>
    </Inline>
  );
}
