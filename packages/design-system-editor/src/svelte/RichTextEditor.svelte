<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import type { Size } from "@cofob/design-system-css";
  import type { DensityProps } from "@cofob/design-system-css";

  import {
    createRichTextEditorController,
    resolveRichTextEditorLabels,
    resolveRichTextEditorToolbar,
    type RichTextEditorController,
    type RichTextEditorIcon,
    type RichTextEditorLabels,
    type RichTextEditorOptions,
    type RichTextEditorToolbar,
    type RichTextFormat,
    type RichTextHeadingLevel,
    type RichTextImageUpload,
  } from "../index.js";
  import { cx, structureOf, withLatestCallbacks } from "../internal.js";
  import { fillLabel } from "../labels.js";
  import { chevronIcon } from "../toolbar.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "placeholder">, DensityProps {
    /** Markdown. */
    value?: string;
    /** Initial Markdown if the component keeps its own state. A form reset returns to the first value. */
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    /** ID of the text field. */
    id?: string;
    /** Name of the form field. The form submits the Markdown. */
    name?: string;
    required?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    placeholder?: string;
    /** Maximum length of the Markdown. It shows a counter. */
    maxlength?: number;
    minHeight?: string;
    maxHeight?: string;
    formats?: readonly RichTextFormat[];
    headingLevels?: readonly RichTextHeadingLevel[];
    linkProtocols?: readonly string[];
    toolbar?: RichTextEditorToolbar | false;
    labels?: Partial<RichTextEditorLabels>;
    pasteMarkdown?: boolean;
    onImageUpload?: RichTextImageUpload;
    /** The controller. It is undefined until the editor is on the page. */
    editor?: RichTextEditorController | undefined;
    /** Called with the controller when the editor is on the page. */
    onReady?: (editor: RichTextEditorController) => void;
  }

  const generatedId = $props.id();

  let {
    defaultValue = "",
    value = $bindable(defaultValue),
    onValueChange,
    label,
    description,
    error,
    size = "md",
    id,
    name,
    required = false,
    disabled = false,
    readonly = false,
    placeholder,
    maxlength,
    minHeight,
    maxHeight,
    formats,
    headingLevels,
    linkProtocols,
    toolbar,
    labels,
    pasteMarkdown = true,
    onImageUpload,
    editor = $bindable(),
    onReady,
    density,
    class: className,
    style,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  let root: HTMLDivElement;
  let active = $state.raw<RichTextEditorController>();
  const initialValue = untrack(() => value);

  const controlId = $derived(id ?? `cf-rich-text-editor-${generatedId}`);
  const descriptionId = $derived(`${controlId}-description`);
  const errorId = $derived(`${controlId}-error`);

  const options = $derived<RichTextEditorOptions>({
    pasteMarkdown,
    ...(formats ? { formats } : {}),
    ...(headingLevels ? { headingLevels } : {}),
    ...(linkProtocols ? { linkProtocols } : {}),
    ...(toolbar === undefined ? {} : { toolbar }),
    ...(labels ? { labels } : {}),
    ...(onImageUpload ? { onImageUpload } : {}),
  });
  // A string changes only with its content, so equal inline objects keep the editor.
  const structure = $derived(structureOf(options));
  const texts = $derived(resolveRichTextEditorLabels(labels));
  const groups = $derived(resolveRichTextEditorToolbar(options));
  const rootStyle = $derived(
    [
      minHeight && `--cf-rich-text-editor-min-height:${minHeight}`,
      maxHeight && `--cf-rich-text-editor-max-height:${maxHeight}`,
      style,
    ]
      .filter(Boolean)
      .join(";") || undefined,
  );

  $effect(() => {
    void structure;
    return untrack(() => {
      const controller = createRichTextEditorController(root, {
        ...withLatestCallbacks(options, () => options),
        onValueChange: (next) => {
          value = next;
          onValueChange?.(next);
          // A parent with a function binding can keep its value.
          if (value !== next) controller.setValue(value);
        },
      });
      controller.setValue(value);
      active = controller;
      editor = controller;
      onReady?.(controller);
      return () => {
        active = undefined;
        editor = undefined;
        controller.destroy();
      };
    });
  });

  $effect(() => {
    const next = value;
    active?.setValue(next);
  });

  // The state of custom buttons can depend on the parent.
  $effect(() => {
    if (toolbar) active?.refresh();
  });
</script>

{#snippet drawing(icon: RichTextEditorIcon)}
  <span class="cf-icon" aria-hidden="true">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {#each icon as [element, attributes], index (index)}
        <svelte:element this={element} {...attributes} />
      {/each}
    </svg>
  </span>
{/snippet}

<div
  {...rest}
  bind:this={root}
  class={cx("cf-field", "cf-rich-text-editor", className)}
  data-density={density}
  style={rootStyle}
  data-size={size}
  data-invalid={Boolean(error) || undefined}
  data-cf-rich-text-editor
>
  {#if label}
    <label class="cf-field__label" id={`${controlId}-label`} for={controlId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >
  {/if}
  <div class="cf-rich-text-editor__control">
    {#key structure}
      {#if groups.length > 0}
        <div
          class="cf-rich-text-editor__toolbar"
          role="toolbar"
          aria-label={texts.toolbar}
          data-cf-rich-text-editor-toolbar
        >
          {#each groups as group, index (index)}
            <div class="cf-rich-text-editor__group">
              {#each group as item (item.id)}
                <button
                  type="button"
                  class={item.text === undefined ? "cf-icon-button" : "cf-button"}
                  data-variant="ghost"
                  data-size="sm"
                  data-cf-rich-text-editor-item={item.id}
                  aria-label={item.label}
                  aria-pressed={item.kind === "toggle" ? "false" : undefined}
                  aria-haspopup={item.kind === "menu" ? "menu" : undefined}
                  title={item.label}
                  disabled
                >
                  {#if item.icon}{@render drawing(item.icon)}{/if}
                  {#if item.text !== undefined}<span>{item.text}</span>{/if}
                  {#if item.kind === "menu"}{@render drawing(chevronIcon)}{/if}
                </button>
              {/each}
            </div>
          {/each}
        </div>
      {/if}
    {/key}
    <textarea
      class="cf-rich-text-editor__source"
      id={controlId}
      {name}
      value={initialValue}
      defaultValue={initialValue}
      {required}
      {disabled}
      {readonly}
      {placeholder}
      {maxlength}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
        .filter(Boolean)
        .join(" ") || undefined}
      data-cf-rich-text-editor-source></textarea>
  </div>
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{:else if description}<span
      id={descriptionId}
      class="cf-field__description">{description}</span
    >{/if}
  {#if maxlength !== undefined}<span
      class="cf-rich-text-editor__counter"
      id={`${controlId}-counter`}
      data-cf-rich-text-editor-counter
      >{fillLabel(texts.counter, { count: initialValue.length, max: maxlength })}</span
    >{/if}
</div>
