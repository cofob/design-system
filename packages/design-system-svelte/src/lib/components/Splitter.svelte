<script lang="ts">
  import { onMount } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    createSplitterController,
    getSplitterLayout,
    type SplitterController,
  } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, SplitterPane, SplitterValue } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    panes: readonly SplitterPane[];
    /** Horizontal panes are next to each other. */
    orientation?: "horizontal" | "vertical";
    /** Sizes that a person changed, by the ID of the pane. The other panes have the size of `panes`. */
    value?: SplitterValue;
    defaultValue?: SplitterValue;
    /** Called for each step of a drag. */
    onValueChange?: (value: SplitterValue) => void;
    /** Called when a person has finished a change. */
    onValueCommit?: (value: SplitterValue) => void;
  }

  const baseId = $props.id();

  let {
    panes,
    orientation = "horizontal",
    defaultValue = {},
    value = $bindable(defaultValue),
    onValueChange,
    onValueCommit,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const layout = $derived(getSplitterLayout(panes, value));
  const flexible = $derived(layout.findIndex((pane) => !pane.line));
  const paneId = (id: string) => `cf-splitter-${baseId}-${encodeURIComponent(id)}`;
  const styleText = (style: Record<string, string>) =>
    Object.entries(style)
      .map(([name, size]) => `${name}:${size}`)
      .join(";");

  let root: HTMLDivElement;
  let controller: SplitterController | undefined;

  onMount(() => {
    controller = createSplitterController(root, {
      source: { getPanes: () => panes, getValue: () => value },
      onValueChange: (next) => {
        value = next;
        onValueChange?.(next);
      },
      onValueCommit: (next) => onValueCommit?.(next),
    });
    return () => controller?.destroy();
  });
  // After each change of the sizes, the lines get the values that the browser has.
  $effect(() => {
    if (layout && orientation) controller?.update();
  });
</script>

{#snippet line(index: number)}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="cf-splitter__line"
    role="separator"
    tabindex="0"
    aria-label={panes[index]?.label ?? panes[index]?.id}
    aria-orientation={orientation === "vertical" ? "horizontal" : "vertical"}
    aria-controls={paneId(panes[index]?.id ?? "")}
    {...layout[index]?.line}
  ></div>
{/snippet}

<div
  bind:this={root}
  class={cx("cf-splitter", className)}
  data-density={density}
  data-orientation={orientation}
  data-cf-splitter-managed=""
  {...rest}
>
  {#each panes as pane, index (pane.id)}
    {#if index > flexible}{@render line(index)}{/if}
    <div class="cf-splitter__pane" id={paneId(pane.id)} style={styleText(layout[index]?.style ?? {})}>
      {#if typeof pane.content === "string"}{pane.content}{:else}{@render pane.content?.()}{/if}
    </div>
    {#if index < flexible}{@render line(index)}{/if}
  {/each}
</div>
