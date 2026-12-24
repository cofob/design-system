<script lang="ts">
  import { escapeHtml, type MarkdownOptions } from "../src/index.js";
  import { Markdown } from "../src/svelte/index.js";

  let {
    source,
    custom = false,
    ...options
  }: { source: string; custom?: boolean } & MarkdownOptions = $props();

  let count = $state(0);
</script>

{#snippet link({ href, children }: { href: string; children: import("svelte").Snippet })}
  <button type="button" data-href={escapeHtml(href)} onclick={() => (count += 1)}
    >{@render children()} {count}</button
  >
{/snippet}

{#snippet code({ code, language }: { code: string; language: string | undefined })}
  <output data-language={language}>{code}</output>
{/snippet}

{#snippet text({ value }: { value: string })}{value.replace("@me", "@you")}{/snippet}

<Markdown
  {source}
  {...options}
  components={custom ? { link, code, text } : undefined}
  class="mine"
  style="color: red"
  lang="de"
/>
