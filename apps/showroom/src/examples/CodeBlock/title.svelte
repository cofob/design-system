<script lang="ts">
  import { CodeBlock } from "@cofob/design-system-svelte";

  const code = `import { initDesignSystem } from "@cofob/design-system-css";

initDesignSystem();`;
</script>

<CodeBlock language="typescript" title="src/main.ts" {code} />
