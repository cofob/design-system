<script lang="ts">
  import { Inline, Stack, Tag, TextField } from "@cofob/design-system-svelte";

  let tags = $state(["release"]);
  let value = $state("");

  function add(event: SubmitEvent) {
    event.preventDefault();
    const tag = value.trim();
    if (tag && !tags.includes(tag)) tags.push(tag);
    value = "";
  }
</script>

<form onsubmit={add}>
  <Stack gap="sm">
    <TextField label="Add a tag" description="Press Enter to add it." bind:value />
    <Inline gap="sm">
      {#each tags as tag (tag)}
        <Tag
          tone="accent"
          removable
          removeLabel={`Remove ${tag}`}
          onRemove={() => (tags = tags.filter((item) => item !== tag))}
        >
          {tag}
        </Tag>
      {/each}
    </Inline>
  </Stack>
</form>
