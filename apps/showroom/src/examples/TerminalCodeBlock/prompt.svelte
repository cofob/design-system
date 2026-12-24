<script lang="ts">
  import { TerminalCodeBlock } from "@cofob/design-system-svelte";
</script>

<TerminalCodeBlock
  label="PowerShell"
  prompt="PS>"
  entries={[{ command: "node --version", output: "v24.11.0" }]}
/>
