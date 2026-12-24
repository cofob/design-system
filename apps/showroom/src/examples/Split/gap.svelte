<script lang="ts">
  import { Card, Split } from "@cofob/design-system-svelte";
</script>

<Split gap="sm">
  {#snippet side()}<Card>Folders</Card>{/snippet}
  <Card>Messages</Card>
</Split>
