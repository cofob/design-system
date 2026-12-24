<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `~~~js
applyTheme("system");
~~~`;
</script>

<Markdown {source} copyable={false} showLanguage={false} />
