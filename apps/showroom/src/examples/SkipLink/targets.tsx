import { SkipLink, Stack, Text } from "@cofob/design-system-react";

export function SkipLinkTargetsExample() {
  return (
    <Stack gap="sm">
      <SkipLink targetId="entry-list">Skip to entries</SkipLink>
      <SkipLink href="#entry-archive">Skip to archive</SkipLink>
      <Text>Press Tab to show the links.</Text>
      <Text id="entry-list" tabIndex={-1}>
        Entries
      </Text>
      <Text id="entry-archive" tabIndex={-1}>
        Archive
      </Text>
    </Stack>
  );
}
