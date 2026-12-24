<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { createCopyAction } from "@cofob/design-system-css";
  import type { CopyAction, CopyState } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { CodeCopyMode, DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    /** `true` is the same as `"button"`. */
    copyable?: boolean | CodeCopyMode;
    /** Text to copy. Default: the text of the code. */
    copyValue?: string;
    copyLabel?: string;
    copiedLabel?: string;
    copyErrorLabel?: string;
    copyResetAfter?: number;
    onCopyStateChange?: (state: CopyState) => void;
    children?: Snippet;
  }

  const generatedId = $props.id();

  let {
    copyable = false,
    copyValue,
    copyLabel = "Copy",
    copiedLabel = "Copied",
    copyErrorLabel = "Try again",
    copyResetAfter = 1800,
    onCopyStateChange,
    children,
    density,
    class: className,
    id,
    ...rest
  }: Props = $props();

  const mode = $derived(copyable === true ? "button" : copyable);
  const codeId = $derived(id ?? `${generatedId}-code`);
  const labelId = `${generatedId}-label`;
  let code = $state<HTMLElement>();
  let copyState = $state<CopyState>("idle");
  let action: CopyAction | undefined;
  const label = $derived(
    copyState === "copied" ? copiedLabel : copyState === "error" ? copyErrorLabel : copyLabel,
  );

  $effect(() => {
    if (!mode) return;
    const current = createCopyAction({
      copiedDuration: copyResetAfter,
      onStateChange(next) {
        copyState = next;
        onCopyStateChange?.(next);
      },
    });
    action = current;
    return () => {
      current.destroy();
      copyState = "idle";
    };
  });
</script>

{#snippet source()}
  <code
    {...rest}
    bind:this={code}
    id={codeId}
    class={cx("cf-code", className)}
    data-density={density}
    data-cf-copy-source>{@render children?.()}</code
  >
{/snippet}

{#if mode}
  <span class="cf-code-copyable" data-copyable={mode} data-cf-copy-scope
    >{#if mode !== "click"}{@render source()}{/if}<button
      type="button"
      class="cf-code-copyable__button"
      aria-labelledby={`${labelId} ${codeId}`}
      data-copy-state={copyState}
      data-cf-copy-button
      data-cf-copy-managed="true"
      onclick={() => void action?.copy(copyValue ?? code?.textContent ?? "")}
      >{#if mode === "click"}{@render source()}{/if}<span class="cf-copy-button__icon" aria-hidden="true"
      ></span><span class="cf-visually-hidden" id={labelId} data-cf-copy-label>{label}</span></button
    ><span class="cf-visually-hidden" aria-live="polite" data-cf-copy-status
      >{copyState === "idle" ? "" : label}</span
    ></span
  >
{:else}
  <code class={cx("cf-code", className)} data-density={density} {id} {...rest}>{@render children?.()}</code>
{/if}
