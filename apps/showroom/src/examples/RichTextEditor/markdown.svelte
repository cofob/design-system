<script lang="ts">
  import { CodeBlock, Stack } from "@cofob/design-system-svelte";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  let value = $state(`## Release plan

- [x] Write the **notes**
- [ ] Publish the package

See the [guide](https://example.com/guide).`);
</script>

<Stack>
  <RichTextEditor id="plan" name="plan" label="Plan" bind:value />
  <CodeBlock language="markdown" copyable={false} code={value} />
</Stack>
