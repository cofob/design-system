import { Stack, TagsInput } from "@cofob/design-system-react";

export function TagsInputStatesExample() {
  return (
    <Stack>
      <TagsInput label="Keywords" error="Add at least one keyword." />
      <TagsInput label="Languages" defaultValue={["English", "Estonian"]} disabled />
    </Stack>
  );
}
