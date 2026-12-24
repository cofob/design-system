<script lang="ts">
  import { Avatar, Inline } from "@cofob/design-system-svelte";
  import { workspace } from "$lib/store.svelte";

  let { ids }: { ids: string[] } = $props();
</script>

<Inline gap="xs">
  {#each ids as id (id)}<Avatar
      name={workspace.person(id).name}
      size="sm"
      title={workspace.person(id).name}
    />{/each}
</Inline>
