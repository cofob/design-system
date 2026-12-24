<script lang="ts" generics="Item extends BoardItemModel">
  import { onDestroy, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    boardKeyShortcuts,
    boardLabels,
    createBoardMemory,
    destroyBoard,
    handleBoardEvent,
    updateBoard,
    type BoardColumnModel,
    type BoardContext,
    type BoardDrag,
    type BoardItemModel,
    type BoardLabels,
    type BoardMove,
  } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";
  import Heading from "./Heading.svelte";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    columns: readonly BoardColumnModel<Item>[];
    /** The content of one card. */
    children: Snippet<[Item]>;
    /** Lets a person move the cards by dragging, with the keyboard, and with a menu. Change `columns` in it. */
    onMove?: (move: BoardMove) => void;
    /** Text of a column without cards. */
    empty?: string;
    headingLevel?: 2 | 3 | 4;
    labels?: Partial<BoardLabels>;
  }

  const generatedId = $props.id();

  let {
    columns,
    children,
    onMove,
    empty,
    headingLevel = 2,
    labels,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const memory = createBoardMemory();
  const texts = $derived({ ...boardLabels, ...labels });
  let root: HTMLDivElement;
  let drag = $state.raw<BoardDrag | null>(null);
  let notice = $state("");

  const context = (): BoardContext => ({
    root,
    columns,
    labels: texts,
    drag,
    setDrag: (next) => (drag = next),
    onMove: (move) => onMove?.(move),
    say: (text) => (notice = text),
  });
  $effect(() => {
    // Items that change in place also count.
    for (const { items } of columns) for (const { id } of items) void id;
    updateBoard(context(), memory);
  });
  onDestroy(() => destroyBoard(memory));

  function handle<Type extends Event>(own: ((event: never) => unknown) | null | undefined) {
    return (event: Type) => {
      own?.(event as never);
      if (onMove && !event.defaultPrevented) handleBoardEvent(context(), memory, event);
    };
  }
</script>

<!-- The root handles the events of the cards. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  {...rest}
  bind:this={root}
  class={cx("cf-board", className)}
  data-density={density}
  data-cf-board-managed="true"
  onclick={handle(rest.onclick)}
  onkeydown={handle(rest.onkeydown)}
  ondragstart={handle(rest.ondragstart)}
  ondragover={handle(rest.ondragover)}
  ondragleave={handle(rest.ondragleave)}
  ondragend={handle(rest.ondragend)}
  ondrop={handle(rest.ondrop)}
>
  <div class="cf-board__columns">
    {#each columns as { id, label, items }, index (id)}
      {@const titleId = `cf-board-${generatedId}-${index}`}
      <div
        class="cf-board__column"
        data-value={id}
        data-drop={(drag?.move?.column === id && !drag.edge) || undefined}
      >
        <div class="cf-board__header">
          <Heading level={headingLevel} size="sm" class="cf-board__title" id={titleId}>{label}</Heading>
          <span class="cf-board__count">{items.length}</span>
        </div>
        <!-- svelte-ignore a11y_no_redundant_roles -->
        <ul class="cf-board__list" role="list" aria-labelledby={titleId}>
          {#each items as item (item.id)}
            <li
              class="cf-board__card"
              data-value={item.id}
              data-dragged={drag?.id === item.id || undefined}
              data-drop={drag?.edge?.id === item.id ? drag.edge.side : undefined}
              draggable={onMove ? "true" : undefined}
            >
              <div class="cf-board__content">
                {#if item.href !== undefined}<a class="cf-board__link" href={item.href} draggable="false"
                    >{item.label}</a
                  >{/if}{@render children(item)}
              </div>
              {#if onMove}
                <button
                  type="button"
                  class="cf-board__move"
                  aria-label={texts.move(item.label)}
                  aria-haspopup="menu"
                  aria-keyshortcuts={boardKeyShortcuts}
                ></button>
              {/if}
            </li>
          {/each}
        </ul>
        {#if items.length === 0 && empty}<p class="cf-board__empty">{empty}</p>{/if}
      </div>
    {/each}
  </div>
  <div class="cf-board__menu"></div>
  <span class="cf-visually-hidden" aria-live="polite">{notice}</span>
</div>
