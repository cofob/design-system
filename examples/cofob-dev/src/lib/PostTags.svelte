<script lang="ts">
  import { Tag } from "@cofob/design-system-svelte";
  import { tagHref } from "./posts";

  let { tags }: { tags: readonly string[] } = $props();
</script>

{#each tags as tag (tag)}
  <a class="cf-link" data-underline="none" href={tagHref(tag)}><Tag>{tag}</Tag></a>
{/each}
