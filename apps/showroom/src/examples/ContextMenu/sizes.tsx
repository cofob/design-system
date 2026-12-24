import { Button, ContextMenu, Inline } from "@cofob/design-system-react";

const views = [
  { id: "list", label: "List" },
  { id: "board", label: "Board" },
];

export function ContextMenuSizesExample() {
  return (
    <Inline gap="sm">
      <ContextMenu label="Small" items={views} size="sm">
        <Button variant="secondary">Small</Button>
      </ContextMenu>
      <ContextMenu label="Medium" items={views} size="md">
        <Button variant="secondary">Medium</Button>
      </ContextMenu>
      <ContextMenu label="Large" items={views} size="lg">
        <Button variant="secondary">Large</Button>
      </ContextMenu>
    </Inline>
  );
}
