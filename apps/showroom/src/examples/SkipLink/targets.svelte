<script lang="ts">
  import { SkipLink, Stack, Text } from "@cofob/design-system-svelte";
</script>

<Stack gap="sm">
  <SkipLink href="#entry-list">Skip to entries</SkipLink>
  <SkipLink href="#entry-archive">Skip to archive</SkipLink>
  <Text>Press Tab to show the links.</Text>
  <Text id="entry-list" tabindex={-1}>Entries</Text>
  <Text id="entry-archive" tabindex={-1}>Archive</Text>
</Stack>
