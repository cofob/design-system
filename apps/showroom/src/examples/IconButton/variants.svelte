<script lang="ts">
  import { IconButton, Inline } from "@cofob/design-system-svelte";
  import { Pencil, Plus, Share2, Trash2 } from "@lucide/svelte";
</script>

<Inline gap="sm">
  <IconButton label="Add" variant="primary"><Plus aria-hidden="true" /></IconButton>
  <IconButton label="Edit"><Pencil aria-hidden="true" /></IconButton>
  <IconButton label="Share" variant="ghost"><Share2 aria-hidden="true" /></IconButton>
  <IconButton label="Delete" variant="danger"><Trash2 aria-hidden="true" /></IconButton>
</Inline>
