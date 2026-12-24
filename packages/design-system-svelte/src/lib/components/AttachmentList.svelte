<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { attachmentLabels, formatBytes, getFileExtension } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { Attachment, AttachmentLabels, DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLUListElement>, "children">, DensityProps {
    items: readonly Attachment[];
    /** Accessible name of the list. */
    label?: string;
    /** Adds a remove button to each file. */
    onRemove?: (id: string) => void;
    /** Adds a retry button to each file with an error. */
    onRetry?: (id: string) => void;
    labels?: Partial<AttachmentLabels>;
  }

  let {
    items,
    label = "Attachments",
    onRemove,
    onRetry,
    labels,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const texts = $derived({ ...attachmentLabels, ...labels });
</script>

<!-- Safari drops the list semantics of a list without markers. -->
<!-- svelte-ignore a11y_no_redundant_roles -->
<ul
  role="list"
  aria-label={label}
  class={cx("cf-attachment-list", className)}
  data-density={density}
  {...rest}
>
  {#each items as { id, name, size, thumbnail, href, progress, error } (id)}
    <li class="cf-attachment-list__item" data-invalid={error ? true : undefined}>
      {#if thumbnail}
        <img class="cf-attachment-list__thumbnail" src={thumbnail} alt="" />
      {:else}
        <span class="cf-attachment-list__icon" aria-hidden="true">{getFileExtension(name)}</span>
      {/if}
      <span class="cf-attachment-list__content">
        {#if href === undefined}
          <span class="cf-attachment-list__name" title={name}>{name}</span>
        {:else}
          <a class="cf-attachment-list__name" {href} download={name} title={name}>{name}</a>
        {/if}
        {#if error}
          <span class="cf-attachment-list__error" role="alert">{error}</span>
        {:else if progress !== undefined && progress < 100}
          <progress class="cf-progress__track" max="100" value={progress} aria-label={name}></progress>
        {:else if size !== undefined}
          <span class="cf-attachment-list__size">{formatBytes(size)}</span>
        {/if}
      </span>
      {#if error && onRetry}
        <button
          type="button"
          class="cf-icon-button"
          data-variant="ghost"
          data-size="sm"
          aria-label={texts.retry(name)}
          title={texts.retry(name)}
          onclick={() => onRetry(id)}
        >
          <span class="cf-attachment-list__retry-icon" aria-hidden="true"></span>
        </button>
      {/if}
      {#if onRemove}
        <button
          type="button"
          class="cf-icon-button"
          data-variant="ghost"
          data-size="sm"
          aria-label={texts.remove(name)}
          title={texts.remove(name)}
          onclick={() => onRemove(id)}
        >
          <span class="cf-message-quote__remove-icon" aria-hidden="true"></span>
        </button>
      {/if}
    </li>
  {/each}
</ul>
