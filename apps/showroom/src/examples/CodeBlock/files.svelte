<script lang="ts">
  import { CodeBlock } from "@cofob/design-system-svelte";

  const files = [
    { name: "relay.yaml", code: "server:\n  port: 8080", highlightLines: [2] },
    { name: "compose.yaml", code: 'services:\n  relay:\n    ports: ["8080:8080"]' },
  ];
</script>

<CodeBlock {files} />
