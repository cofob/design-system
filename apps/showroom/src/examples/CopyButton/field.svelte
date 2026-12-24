<script lang="ts">
  import { CopyButton, Inline, TextField } from "@cofob/design-system-svelte";

  const url = "https://example.com/join/k3v9";
</script>

<Inline gap="sm" align="end">
  <TextField label="Invite link" value={url} readonly />
  <CopyButton value={url} containerClass="invite-copy" />
</Inline>
