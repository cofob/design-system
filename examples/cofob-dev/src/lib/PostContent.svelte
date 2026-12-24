<!-- The layout of mdsvex. Its exports replace elements that come from Markdown. -->
<script module lang="ts">
  export { CodeBlock } from "@cofob/design-system-svelte";
  export { default as table } from "./MarkdownTable.svelte";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

{@render children()}
