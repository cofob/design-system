<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { DensityProps } from "@cofob/design-system-css";

  import { buildMarkdown, rootAttributes } from "../build.js";
  import { cx } from "../internal.js";
  import type { MarkdownOptions, MarkdownSource } from "../types.js";
  import { serializeStyle, voidTags, type View } from "../view.js";
  import MarkdownCodeBlock from "./MarkdownCodeBlock.svelte";
  import type { MarkdownComponents } from "./types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, MarkdownOptions, DensityProps {
    source: MarkdownSource;
    components?: MarkdownComponents | undefined;
  }

  let {
    source,
    size = "narrow",
    density,
    inline = false,
    breaks = false,
    features,
    html = "escape",
    components,
    headingOffset = 0,
    headingIds = false,
    headingLinks = false,
    idPrefix,
    linkProtocols,
    transformLinkUrl,
    externalLinks = "same-tab",
    linkRel,
    imageProtocols,
    transformImageUrl,
    imageLoading = "lazy",
    copyable = true,
    showLanguage = true,
    highlight,
    labels,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const attributes = $derived(rootAttributes({ size, inline }));
  const views = $derived(
    buildMarkdown(
      source,
      {
        inline,
        breaks,
        features,
        html,
        headingOffset,
        headingIds,
        headingLinks,
        idPrefix,
        linkProtocols,
        transformLinkUrl,
        externalLinks,
        linkRel,
        imageProtocols,
        transformImageUrl,
        imageLoading,
        copyable,
        showLanguage,
        highlight,
        labels,
      },
      `${uid}-`,
    ),
  );

  type NodeSnippet = Snippet<[object]>;
  const customSnippet = (view: Extract<View, { type: "component" }>) =>
    components?.[view.name] as NodeSnippet | undefined;
</script>

{#snippet renderAll(items: readonly View[])}
  {#each items as item, index (index)}{@render render(item)}{/each}
{/snippet}

{#snippet render(item: View)}
  {#if typeof item === "string"}{item}{:else if item.type === "code"}<MarkdownCodeBlock
      model={item.model}
    />{:else if item.type === "component"}
    {@const custom = customSnippet(item)}
    {#snippet children()}{@render renderAll(item.children)}{/snippet}
    {#if custom}{@render custom({ ...item.props, children })}{:else}{@render render(item.view)}{/if}
  {:else if voidTags.has(item.tag)}<svelte:element
      this={item.tag}
      {...item.attributes}
    />{:else}<svelte:element
      this={item.tag}
      {...item.attributes}
      style={item.style ? serializeStyle(item.style) : undefined}
      >{@render renderAll(item.children)}</svelte:element
    >{/if}
{/snippet}

<svelte:element
  this={inline ? "span" : "div"}
  {...attributes}
  data-density={density}
  {...rest}
  class={cx(attributes.class, className)}>{@render renderAll(views)}</svelte:element
>
