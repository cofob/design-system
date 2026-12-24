<script lang="ts">
  import { Button, EmptyState } from "@cofob/design-system-svelte";
  import { FileText } from "@lucide/svelte";
</script>

<EmptyState title="No posts" description="Posts are private until you publish them.">
  {#snippet icon()}<FileText aria-hidden="true" />{/snippet}
  {#snippet action()}<Button size="sm">Create a post</Button>{/snippet}
</EmptyState>
