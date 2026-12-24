import { Textarea } from "@cofob/design-system-react";

export function TextareaCounterExample() {
  return (
    <Textarea label="Summary" name="summary" maxLength={160} showCount countLabel="Summary characters left" />
  );
}
