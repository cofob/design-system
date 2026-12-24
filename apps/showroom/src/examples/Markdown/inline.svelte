<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `Fix the **crash** in \`parse()\` with empty lists`;
</script>

<Markdown {source} inline />
