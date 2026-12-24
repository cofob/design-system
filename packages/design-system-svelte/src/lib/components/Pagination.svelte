<script lang="ts">
  import { getPagination } from "@cofob/design-system-css";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, PaginationItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
    page?: number;
    totalPages?: number;
    /** Page links that replace the calculated ones. */
    items?: readonly PaginationItem[];
    getHref?: (page: number) => string;
    siblingCount?: number;
    label?: string;
    previousLabel?: string;
    nextLabel?: string;
    /** Word before the number in the accessible name of a page link. */
    pageLabel?: string;
    onPageChange?: (page: number) => void;
  }

  let {
    page = $bindable(1),
    totalPages = 1,
    items,
    getHref,
    siblingCount = 1,
    label = "Pagination",
    previousLabel = "Previous",
    nextLabel = "Next",
    pageLabel = "Page",
    onPageChange,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const pagination = $derived(getPagination({ page, totalPages, items, siblingCount, getHref }));
  const pages = $derived(pagination.items);
  const previous = $derived(pagination.previous);
  const next = $derived(pagination.next);

  function select(target: number, event: MouseEvent) {
    if (target === page) return;
    // Opening a page in another tab must not move this one.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      if (event.currentTarget instanceof HTMLAnchorElement) return;
    }
    // Updating now would rewrite the href of Previous/Next before the browser or router follows it.
    if (event.currentTarget instanceof HTMLAnchorElement) setTimeout(() => (page = target));
    else page = target;
    onPageChange?.(target);
  }
</script>

<nav class={cx("cf-pagination", className)} data-density={density} aria-label={label} {...rest}>
  {#if previous.href}
    <a class="cf-pagination__link" href={previous.href} onclick={(event) => select(previous.page, event)}
      >{previousLabel}</a
    >
  {:else}
    <button
      type="button"
      class="cf-pagination__link"
      disabled={previous.disabled}
      onclick={(event) => select(previous.page, event)}>{previousLabel}</button
    >
  {/if}
  {#each pages as item, index (item.page)}
    {#if index > 0 && item.page - pages[index - 1]!.page > 1}
      <span class="cf-pagination__ellipsis" aria-hidden="true">…</span>
    {/if}
    {#if item.href}
      <a
        class="cf-pagination__link"
        href={item.href}
        aria-current={item.page === page ? "page" : undefined}
        aria-label={item.label ? undefined : `${pageLabel} ${item.page}`}
        onclick={(event) => select(item.page, event)}>{item.label ?? item.page}</a
      >
    {:else}
      <button
        type="button"
        class="cf-pagination__link"
        aria-current={item.page === page ? "page" : undefined}
        aria-label={item.label ? undefined : `${pageLabel} ${item.page}`}
        onclick={(event) => select(item.page, event)}>{item.label ?? item.page}</button
      >
    {/if}
  {/each}
  {#if next.href}
    <a class="cf-pagination__link" href={next.href} onclick={(event) => select(next.page, event)}
      >{nextLabel}</a
    >
  {:else}
    <button
      type="button"
      class="cf-pagination__link"
      disabled={next.disabled}
      onclick={(event) => select(next.page, event)}>{nextLabel}</button
    >
  {/if}
</nav>
