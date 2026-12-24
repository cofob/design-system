<script lang="ts">
  import { SearchField, Stack, Text } from "@cofob/design-system-svelte";

  let query = $state("");
</script>

<Stack gap="sm">
  <SearchField label="Search documents" name="documents" onSearch={(value) => (query = value)} />
  <Text>{query ? `Results for ${query}` : "Press Enter to search."}</Text>
</Stack>
