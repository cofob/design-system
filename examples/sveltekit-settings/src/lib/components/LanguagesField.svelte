<script lang="ts">
  import { enhanced } from "$lib/enhanced.svelte";
  import { TagsInput, TextField } from "@cofob/design-system-svelte";

  let { value, max }: { value: readonly string[]; max: number } = $props();
</script>

{#if enhanced.current}
  <TagsInput
    label="Languages"
    name="languages"
    {value}
    {max}
    hint={`Up to ${max}. Press Enter after each language.`}
  />
{:else}
  <TextField
    label="Languages"
    name="languages"
    value={value.join(", ")}
    description={`Up to ${max}, with commas between them.`}
  />
{/if}
