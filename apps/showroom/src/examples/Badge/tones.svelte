<script lang="ts">
  import { Badge, Inline } from "@cofob/design-system-svelte";
</script>

<Inline gap="sm">
  <Badge tone="neutral">Draft</Badge>
  <Badge tone="accent">New</Badge>
  <Badge tone="info">Scheduled</Badge>
  <Badge tone="success">Published</Badge>
  <Badge tone="warning">Outdated</Badge>
  <Badge tone="danger">Build failed</Badge>
</Inline>
