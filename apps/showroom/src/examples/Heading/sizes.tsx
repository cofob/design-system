import { Heading, Stack } from "@cofob/design-system-react";

export function HeadingSizesExample() {
  return (
    <Stack gap="sm">
      <Heading size="sm">Small</Heading>
      <Heading size="md">Medium</Heading>
      <Heading size="lg">Large</Heading>
      <Heading size="xl">Extra large</Heading>
      <Heading size="2xl">2x large</Heading>
    </Stack>
  );
}
