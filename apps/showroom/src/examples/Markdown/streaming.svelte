<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";
  import { Button, Stack } from "@cofob/design-system-svelte";

  const answer = `### Answer

The build has **two** steps:

1. Compile the packages.
2. Build the site.

~~~bash
npm run build
npm run build:site
~~~`;

  let length = $state(answer.length);

  $effect(() => {
    if (length >= answer.length) return;
    const timer = setTimeout(() => (length += 3), 30);
    return () => clearTimeout(timer);
  });
</script>

<Stack gap="md" align="start">
  <Button size="sm" onclick={() => (length = 0)}>Stream</Button>
  <Markdown source={answer.slice(0, length)} />
</Stack>
