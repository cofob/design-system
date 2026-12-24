<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `# Not a table

| a | b |
| - | - |

~~Not removed~~ and www.example.com is not a link.

- [x] Not a task[^1]

![Smiling fox](https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp)`;
  const features = {
    tables: false,
    taskLists: false,
    strikethrough: false,
    autolinks: false,
    footnotes: false,
    images: false,
  };
</script>

<Markdown {source} {features} headingOffset={2} />
