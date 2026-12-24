<script lang="ts">
  import { IconButton, Inline } from "@cofob/design-system-svelte";
  import { Check, X } from "@lucide/svelte";
</script>

<Inline gap="sm">
  <IconButton label="Approve" tone="success"><Check aria-hidden="true" /></IconButton>
  <IconButton label="Reject" tone="danger"><X aria-hidden="true" /></IconButton>
</Inline>
