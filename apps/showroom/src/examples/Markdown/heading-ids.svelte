<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `### Backups

Link to this section with [#policy-backups](#backups).`;
</script>

<Markdown {source} headingIds idPrefix="policy-" />
