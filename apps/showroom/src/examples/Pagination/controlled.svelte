<script lang="ts">
  import { Pagination, Stack, Text } from "@cofob/design-system-svelte";

  let page = $state(1);
</script>

<Stack gap="sm" align="center">
  <Text>Page {page} of 3</Text>
  <Pagination label="Search results" {page} totalPages={3} onPageChange={(next) => (page = next)} />
</Stack>
