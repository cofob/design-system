<script lang="ts">
  import { CodeBlock } from "@cofob/design-system-svelte";

  const code = `server:
  port: 8080
  host: 127.0.0.1
log:
  level: info`;
</script>

<CodeBlock language="yaml" {code} highlightLines={[2, 5]} />
