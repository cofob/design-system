<script lang="ts">
  import { TerminalCodeBlock } from "@cofob/design-system-svelte";
</script>

<TerminalCodeBlock
  label="Build log"
  copyable={false}
  entries={[{ command: "npm run build", output: "42 pages built" }]}
/>
