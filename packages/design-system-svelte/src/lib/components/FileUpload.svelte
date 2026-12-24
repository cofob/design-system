<script lang="ts">
  import type { HTMLAttributes, HTMLInputAttributes } from "svelte/elements";
  import type { Action } from "svelte/action";
  import { untrack } from "svelte";
  import {
    defaultFileUploadLabels,
    formatBytes,
    type FileUploadLabels,
    type FileUploadState,
  } from "@cofob/design-system-css";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "onchange">, DensityProps {
    label: string;
    files?: File[];
    defaultFiles?: File[];
    name?: string;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    required?: boolean;
    maxFiles?: number;
    maxSize?: number;
    prompt?: string;
    hint?: string;
    /** Error of the whole field, for example from a server. */
    error?: string;
    /** Shows a small preview of each image. */
    thumbnails?: boolean;
    /** Returns the upload state of a file. The component does not upload. */
    getFileState?: (file: File) => FileUploadState | undefined;
    /** Adds a retry button to each file with an error. */
    onRetry?: (file: File) => void;
    removeLabel?: (file: File) => string;
    labels?: Partial<FileUploadLabels>;
    onFilesChange?: (files: readonly File[]) => void;
    inputProps?: Omit<HTMLInputAttributes, "type" | "name" | "accept" | "multiple">;
  }

  let {
    label,
    defaultFiles = [],
    files = $bindable(defaultFiles),
    name,
    accept,
    multiple = false,
    disabled = false,
    required = false,
    maxFiles,
    maxSize,
    prompt = "Choose files or drag them here",
    hint,
    error: ownError,
    thumbnails = false,
    getFileState,
    onRetry,
    removeLabel = (file) => `Remove ${file.name}`,
    labels: ownLabels,
    onFilesChange,
    inputProps = {},
    density,
    class: className,
    ondragenter,
    ondragover,
    ondragleave,
    ondrop,
    onpaste,
    ...rest
  }: Props = $props();

  const generatedId = $props.id();
  const inputId = $derived(inputProps.id ?? `cf-file-upload-${generatedId}`);
  const errorId = $derived(`${inputId}-error`);
  const limit = $derived(maxFiles ?? (multiple ? Number.POSITIVE_INFINITY : 1));
  let dragging = $state(false);
  let selectionError = $state("");
  const labels = $derived({ ...defaultFileUploadLabels, ...ownLabels });
  const formError = getFormError();
  const fieldError = $derived(ownError || formError(name));
  const error = $derived(selectionError || fieldError);
  let input: HTMLInputElement;
  const initialFiles = untrack(() => files);

  /** Mirrors the visible selection into the native input so forms submit exactly the listed files. */
  function writeInputFiles(selection: readonly File[]) {
    if (typeof DataTransfer === "undefined") {
      input.value = "";
      return;
    }
    const transfer = new DataTransfer();
    for (const file of selection) transfer.items.add(file);
    input.files = transfer.files;
  }

  $effect(() => writeInputFiles(files));
  $effect(() =>
    onFormReset(
      () => input.form,
      () => {
        if (files.length > 0 || initialFiles.length > 0) {
          files = initialFiles;
          onFilesChange?.(files);
        }
        selectionError = "";
        writeInputFiles(files);
      },
    ),
  );

  function accepts(file: File) {
    if (!accept) return true;
    return accept.split(",").some((entry) => {
      const rule = entry.trim().toLocaleLowerCase();
      if (!rule) return false;
      if (rule === "*" || rule === "*/*") return true;
      if (rule.startsWith(".")) return file.name.toLocaleLowerCase().endsWith(rule);
      if (rule.endsWith("/*")) return file.type.toLocaleLowerCase().startsWith(rule.slice(0, -1));
      return file.type.toLocaleLowerCase() === rule;
    });
  }

  function addFiles(incoming: readonly File[]) {
    if (incoming.length === 0) return;
    const accepted = incoming.filter((file) => accepts(file) && (!maxSize || file.size <= maxSize));
    const rejected = incoming.length - accepted.length;
    const requested = multiple ? [...files, ...accepted] : accepted.slice(0, 1);
    if (accepted.length > 0) {
      files = requested.slice(0, limit);
      onFilesChange?.(files);
    }
    selectionError = rejected
      ? labels.rejected(rejected)
      : files.length < requested.length
        ? labels.limit
        : "";
  }

  /** A form sees a drop, a paste, and a removal like a choice in the file dialog. */
  function notifyForm() {
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // The browser cannot decode every image type, so a broken image disappears.
  const thumbnail: Action<HTMLImageElement, File> = (image, file) => {
    let url = URL.createObjectURL(file);
    image.src = url;
    const hide = () => (image.hidden = true);
    image.addEventListener("error", hide);
    return {
      update(next) {
        URL.revokeObjectURL(url);
        url = URL.createObjectURL(next);
        image.hidden = false;
        image.src = url;
      },
      destroy() {
        URL.revokeObjectURL(url);
        image.removeEventListener("error", hide);
      },
    };
  };
</script>

<div
  class={cx("cf-file-upload", className)}
  data-density={density}
  data-disabled={disabled || undefined}
  data-invalid={Boolean(fieldError) || undefined}
  ondragenter={(event) =>
    runComposedEventHandlers(
      event,
      ondragenter,
      () => {
        event.preventDefault();
        if (!disabled) dragging = true;
      },
      true,
    )}
  ondragover={(event) => runComposedEventHandlers(event, ondragover, () => event.preventDefault())}
  ondragleave={(event) =>
    runComposedEventHandlers(
      event,
      ondragleave,
      () => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) dragging = false;
      },
      true,
    )}
  ondrop={(event) =>
    runComposedEventHandlers(
      event,
      ondrop,
      () => {
        event.preventDefault();
        dragging = false;
        if (disabled) return;
        addFiles(Array.from(event.dataTransfer?.files ?? []));
        notifyForm();
      },
      true,
    )}
  onpaste={(event) =>
    runComposedEventHandlers(
      event,
      onpaste,
      () => {
        const pasted = Array.from(event.clipboardData?.files ?? []);
        if (disabled || pasted.length === 0) return;
        event.preventDefault();
        addFiles(pasted);
        notifyForm();
      },
      true,
    )}
  {...rest}
>
  <label class="cf-file-upload__label" for={inputId}>{label}</label>
  <label class="cf-file-upload__dropzone" data-dragging={dragging || undefined} for={inputId}>
    <input
      {...inputProps}
      bind:this={input}
      id={inputId}
      class={cx("cf-file-upload__input", inputProps.class)}
      type="file"
      {name}
      {accept}
      {multiple}
      {disabled}
      required={required && files.length === 0}
      aria-invalid={fieldError ? "true" : inputProps["aria-invalid"]}
      aria-describedby={[inputProps["aria-describedby"], error ? errorId : undefined]
        .filter(Boolean)
        .join(" ") || undefined}
      onchange={(event) => {
        inputProps.onchange?.(event);
        if (!event.defaultPrevented) addFiles(Array.from(event.currentTarget.files ?? []));
        // Drop rejected files; accepted ones are written back by the effect above.
        writeInputFiles(files);
      }}
    />
    <span class="cf-file-upload__prompt">{prompt}</span>
    {#if hint}<span class="cf-file-upload__hint">{hint}</span>{/if}
  </label>
  {#if error}<div class="cf-field__error" id={errorId} role="alert">{error}</div>{/if}
  {#if files.length}
    <ul class="cf-file-upload__files" aria-label={labels.files}>
      {#each files as file, index (`${file.name}-${file.lastModified}-${index}`)}
        {@const state = getFileState?.(file)}
        {@const itemId = `${inputId}-file-${index}`}
        <li class="cf-file-upload__file" data-invalid={Boolean(state?.error) || undefined}>
          {#if thumbnails && file.type.startsWith("image/")}
            <img class="cf-file-upload__thumbnail" alt="" use:thumbnail={file} />
          {/if}
          <span class="cf-file-upload__details">
            <span id={itemId}>{file.name}</span>
            <span class="cf-file-upload__file-meta"> {formatBytes(file.size)}</span>
            {#if state?.error}
              <span class="cf-file-upload__error" role="alert">{state.error}</span>
            {:else if state?.progress !== undefined && state.progress < 100}
              <progress class="cf-progress__track" max="100" value={state.progress} aria-labelledby={itemId}
              ></progress>
            {:else if state?.progress !== undefined}
              <span class="cf-file-upload__file-meta">{labels.uploaded}</span>
            {/if}
          </span>
          {#if state?.error && onRetry}
            <button
              class="cf-file-upload__retry"
              type="button"
              id={`${itemId}-retry`}
              aria-labelledby={`${itemId}-retry ${itemId}`}
              {disabled}
              onclick={() => {
                input.focus();
                onRetry(file);
              }}>{labels.retry}</button
            >
          {/if}
          <button
            class="cf-file-upload__remove"
            type="button"
            aria-label={removeLabel(file)}
            {disabled}
            onclick={() => {
              files = files.filter((_, fileIndex) => fileIndex !== index);
              onFilesChange?.(files);
              selectionError = "";
              notifyForm();
              // The pressed button is about to disappear; keep the keyboard position in the field.
              input.focus();
            }}>{labels.remove}</button
          >
        </li>
      {/each}
    </ul>
  {/if}
</div>
