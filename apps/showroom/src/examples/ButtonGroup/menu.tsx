import { Button, ButtonGroup, DropdownMenu } from "@cofob/design-system-react";

const actions = [
  { id: "schedule", label: "Schedule" },
  { id: "discard", label: "Discard", destructive: true },
];

export function ButtonGroupMenuExample() {
  return (
    <ButtonGroup label="Publish actions" attached>
      <Button variant="secondary">Publish</Button>
      <DropdownMenu trigger="More" items={actions} />
    </ButtonGroup>
  );
}
