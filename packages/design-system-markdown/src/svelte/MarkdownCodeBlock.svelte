<script lang="ts">
  import { createCopyAction } from "@cofob/design-system-css";

  import { codeBlockView, type CodeBlockModel, type CopyState } from "../code-block.js";
  import { serializeStyle, type View } from "../view.js";

  let { model }: { model: CodeBlockModel } = $props();

  let copyState = $state<CopyState>("idle");
  const action = createCopyAction({ onStateChange: (next) => (copyState = next) });
  const view = $derived(codeBlockView(model, copyState));

  $effect(() => () => action.destroy());

  /** Set after hydration only, so that initDesignSystem() can still serve markup that never hydrates. */
  function managed(node: HTMLElement) {
    node.setAttribute("data-cf-copy-managed", "true");
  }
</script>

{#snippet render(item: View)}
  {#if typeof item === "string"}{item}{:else if item.type === "element"}
    {#if item.copy}
      <button {...item.attributes} use:managed onclick={() => action.copy(model.code)}
        >{#each item.children as child, index (index)}{@render render(child)}{/each}</button
      >
    {:else}
      <svelte:element
        this={item.tag}
        {...item.attributes}
        style={item.style ? serializeStyle(item.style) : undefined}
        >{#each item.children as child, index (index)}{@render render(child)}{/each}</svelte:element
      >
    {/if}
  {/if}
{/snippet}

{@render render(view)}
