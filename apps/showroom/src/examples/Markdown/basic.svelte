<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `Install the package, then import the **styles** once.

Read the [setup guide](#setup) for \`npm\` and _pnpm_.`;
</script>

<Markdown {source} />
