import { Heading, Stack } from "@cofob/design-system-react";

export function HeadingLevelsExample() {
  return (
    <Stack gap="sm">
      <Heading level={1}>Level 1</Heading>
      <Heading level={2}>Level 2</Heading>
      <Heading level={3}>Level 3</Heading>
      <Heading level={4}>Level 4</Heading>
      <Heading level={5}>Level 5</Heading>
      <Heading level={6}>Level 6</Heading>
    </Stack>
  );
}
