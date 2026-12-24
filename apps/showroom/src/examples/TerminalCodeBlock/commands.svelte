<script lang="ts">
  import { TerminalCodeBlock } from "@cofob/design-system-svelte";

  const entries = [
    { command: "git switch main" },
    { command: "git pull", output: "Already up to date." },
    { command: 'npm run build -- --mode "production"', output: "42 pages built" },
  ];
</script>

<TerminalCodeBlock label="Build the site" {entries} />
