<script lang="ts">
  import { CopyButton, Inline } from "@cofob/design-system-svelte";
</script>

<Inline gap="sm">
  <CopyButton value="small" copyLabel="Small" size="sm" />
  <CopyButton value="medium" copyLabel="Medium" size="md" />
  <CopyButton value="large" copyLabel="Large" size="lg" />
</Inline>
