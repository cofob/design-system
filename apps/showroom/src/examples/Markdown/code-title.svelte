<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `~~~js title="theme.js" {2}
const theme = "dark";
applyTheme(theme);
~~~`;
</script>

<Markdown {source} />
