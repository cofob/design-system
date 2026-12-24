<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { copyText, splitCodeLines } from "@cofob/design-system-css";
  import type { CodeBlockFile } from "@cofob/design-system-css";
  import { accessibleLabel, cx, managedCopy } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "title">, DensityProps {
    code?: string;
    files?: readonly CodeBlockFile[];
    language?: string;
    showLanguage?: boolean;
    /** Text in the place of the language, such as a file name. */
    title?: string;
    lineNumbers?: boolean;
    /** Numbers of the marked lines, from 1. */
    highlightLines?: readonly number[];
    copyable?: boolean;
    copyLabel?: string;
    copiedLabel?: string;
    copyErrorLabel?: string;
    copyResetAfter?: number;
  }

  let {
    code: singleCode = "",
    files = [],
    language,
    showLanguage,
    title,
    lineNumbers = false,
    highlightLines,
    copyable = true,
    copyLabel = "Copy",
    copiedLabel = "Copied",
    copyErrorLabel = "Try again",
    copyResetAfter = 1800,
    density,
    class: className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    ...rest
  }: Props = $props();

  let copyState = $state<"idle" | "copied" | "error">("idle");
  let resetTimer: ReturnType<typeof setTimeout> | undefined;
  const id = $props.id();
  let selectedFile = $state(0);
  const hasFiles = $derived(files.length > 0);
  const selected = $derived(Math.min(selectedFile, files.length - 1));
  const code = $derived(files[selected]?.code ?? singleCode);
  const displaysLanguage = $derived(!hasFiles && !title && Boolean(language) && (showLanguage ?? true));
  const visibleLabel = $derived(
    copyState === "copied" ? copiedLabel : copyState === "error" ? copyErrorLabel : copyLabel,
  );

  async function copyCode() {
    if (resetTimer) clearTimeout(resetTimer);
    try {
      await copyText(code);
      copyState = "copied";
    } catch {
      copyState = "error";
    }
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => (copyState = "idle"), copyResetAfter);
  }

  function moveToFile(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const next = {
      [isRtl ? "ArrowRight" : "ArrowLeft"]: selected - 1,
      [isRtl ? "ArrowLeft" : "ArrowRight"]: selected + 1,
      Home: 0,
      End: files.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectedFile = (next + files.length) % files.length;
    (event.currentTarget.parentElement?.children[selectedFile] as HTMLButtonElement | undefined)?.focus();
  }

  $effect(() => () => {
    if (resetTimer) clearTimeout(resetTimer);
  });
</script>

{#snippet source(text: string, lines: readonly number[] = [])}<code data-cf-copy-source
    >{#if lineNumbers || lines.length}{#each splitCodeLines(text) as line, index (index)}<span
          class="cf-code-block__line"
          data-highlighted={lines.includes(index + 1) || undefined}>{line}</span
        >{/each}{:else}{text}{/if}</code
  >{/snippet}

{#snippet status()}<span class="cf-visually-hidden" aria-live="polite" data-cf-copy-status
    >{copyState === "copied"
      ? "Copied to clipboard."
      : copyState === "error"
        ? "Could not copy to clipboard."
        : ""}</span
  >{/snippet}

<div
  class={cx("cf-code-block", className)}
  data-density={density}
  data-language={language || undefined}
  data-line-numbers={lineNumbers || undefined}
  data-copyable={copyable || undefined}
  data-cf-copy-scope
  {...rest}
>
  {#if hasFiles || title || displaysLanguage || copyable}
    <div class="cf-code-block__toolbar">
      {#if hasFiles}
        <div
          class="cf-code-block__files"
          role="tablist"
          aria-label={ariaLabel ?? (ariaLabelledby ? undefined : "Files")}
          aria-labelledby={ariaLabelledby}
        >
          {#each files as file, index (index)}
            <button
              class="cf-code-block__file"
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel-${index}`}
              aria-selected={index === selected}
              tabindex={index === selected ? 0 : -1}
              onclick={() => (selectedFile = index)}
              onkeydown={moveToFile}>{file.name}</button
            >
          {/each}
        </div>
      {:else if title}<span class="cf-code-block__title">{title}</span>{:else if displaysLanguage}<span
          class="cf-code-block__language">{language}</span
        >{:else}<span></span>{/if}
      {#if copyable}
        <button
          type="button"
          class="cf-code-copy"
          data-cf-copy-button
          use:managedCopy
          data-copied-label={copiedLabel}
          data-copy-error-label={copyErrorLabel}
          data-copy-state={copyState}
          aria-label={copyState === "copied"
            ? accessibleLabel(copiedLabel, "Code copied to clipboard")
            : copyState === "error"
              ? accessibleLabel(copyErrorLabel, "Could not copy code. Try again")
              : accessibleLabel(
                  copyLabel,
                  title && !hasFiles ? `Copy ${title}` : `Copy${language ? ` ${language}` : ""} code`,
                )}
          onclick={copyCode}
        >
          <span data-cf-copy-label>{visibleLabel}</span>
        </button>
      {/if}
    </div>
  {/if}
  {#if hasFiles}
    {#each files as file, index (index)}
      <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role (pre allows any role) -->
      <pre
        class="cf-code-block__pre"
        role="tabpanel"
        id={`${id}-panel-${index}`}
        aria-labelledby={`${id}-tab-${index}`}
        tabindex="0"
        hidden={index !== selected}>{@render source(file.code, file.highlightLines)}</pre>
    {/each}
    {@render status()}
  {:else}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard access for horizontally scrollable code) -->
    <pre
      class="cf-code-block__pre"
      role={ariaLabel || ariaLabelledby ? "region" : "group"}
      aria-label={ariaLabel ??
        (ariaLabelledby ? undefined : (title ?? (language ? `${language} code` : "Code")))}
      aria-labelledby={ariaLabelledby}
      tabindex="0">{@render source(singleCode, highlightLines)}{@render status()}</pre>
  {/if}
</div>
