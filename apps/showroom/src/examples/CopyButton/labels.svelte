<script lang="ts">
  import { CopyButton } from "@cofob/design-system-svelte";
</script>

<CopyButton
  value="hello@example.com"
  copyLabel="Copy email"
  copiedLabel="Email copied"
  copyErrorLabel="Not copied"
  copiedMessage="Email address copied."
  copyErrorMessage="Allow clipboard access and try again."
/>
