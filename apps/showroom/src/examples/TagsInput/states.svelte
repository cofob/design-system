<script lang="ts">
  import { Stack, TagsInput } from "@cofob/design-system-svelte";
</script>

<Stack>
  <TagsInput label="Keywords" error="Add at least one keyword." />
  <TagsInput label="Languages" defaultValue={["English", "Estonian"]} disabled />
</Stack>
