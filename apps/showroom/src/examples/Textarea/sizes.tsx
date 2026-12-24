import { Stack, Textarea } from "@cofob/design-system-react";

export function TextareaSizesExample() {
  return (
    <Stack>
      <Textarea size="sm" label="Small" name="small" rows={2} />
      <Textarea size="md" label="Medium" name="medium" rows={2} />
      <Textarea size="lg" label="Large" name="large" rows={2} />
    </Stack>
  );
}
