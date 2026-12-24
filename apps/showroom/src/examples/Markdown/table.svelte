<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `| Service | Status     | Latency |
| :------ | :--------- | ------: |
| API     | Healthy    |   42 ms |
| Search  | \`degraded\` |  310 ms |`;
</script>

<Markdown {source} />
