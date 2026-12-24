<script lang="ts">
  import { Code, Text } from "@cofob/design-system-svelte";

  let copied = $state(0);
</script>

<Text
  >Use the image <Code
    copyable
    copyLabel="Copy the image name"
    copiedLabel="Image name copied"
    copyErrorLabel="Copy it by hand"
    copyResetAfter={4000}
    onCopyStateChange={(state) => {
      if (state === "copied") copied += 1;
    }}>relay:2.4.0</Code
  >.</Text
>
<Text tone="muted">Copied: {copied}</Text>
