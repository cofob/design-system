<script lang="ts">
  import { Inline, Tag } from "@cofob/design-system-svelte";

  let topics = $state(["layout", "color", "motion"]);
</script>

<Inline gap="sm">
  {#each topics as topic (topic)}
    <Tag
      removable
      removeLabel={`Remove ${topic}`}
      onRemove={() => (topics = topics.filter((item) => item !== topic))}
    >
      {topic}
    </Tag>
  {/each}
</Inline>
