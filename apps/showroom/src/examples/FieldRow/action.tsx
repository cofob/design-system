import { FieldRow, IconButton, TextField } from "@cofob/design-system-react";
import { RotateCcw } from "lucide-react";

export function FieldRowActionExample() {
  return (
    <FieldRow label="Seed" action={<IconButton icon={RotateCcw} label="New seed" variant="ghost" />}>
      <TextField aria-label="Seed" defaultValue="4821" />
    </FieldRow>
  );
}
