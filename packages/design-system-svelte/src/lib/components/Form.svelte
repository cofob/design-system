<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLFormAttributes } from "svelte/elements";
  import { focusFormField, onFormFieldChange } from "@cofob/design-system-css";
  import { setFormError } from "../form-context.js";
  import { cx } from "../internal.js";
  import type { DensityProps, FormErrors } from "../types.js";

  interface Props extends Omit<HTMLFormAttributes, "children">, DensityProps {
    /** Messages by field name. Pass a new object for each failed submit. */
    errors?: FormErrors;
    /** Title of the error summary. Without it, the form has no summary. */
    summary?: string;
    /** Blocks another submit. */
    pending?: boolean;
    children?: Snippet;
  }

  let {
    errors,
    summary,
    pending = false,
    children,
    density,
    class: className,
    onsubmit,
    ...rest
  }: Props = $props();

  let form: HTMLFormElement;
  let submitted = false;
  let dismissed = $state.raw<{ errors: FormErrors | undefined; names: readonly string[] }>({
    errors: undefined,
    names: [],
  });
  const visible = $derived.by(() => {
    const names = dismissed.errors === errors ? dismissed.names : [];
    return new Map(
      Object.entries(errors ?? {}).filter(
        (entry): entry is [string, string] => Boolean(entry[1]) && !names.includes(entry[0]),
      ),
    );
  });
  setFormError((name) => (name ? visible.get(name) : undefined));

  function dismiss(names: Iterable<string>) {
    const next = [...names].filter((name) => visible.has(name));
    if (next.length === 0) return;
    dismissed = { errors, names: [...(dismissed.errors === errors ? dismissed.names : []), ...next] };
  }

  $effect(() => onFormFieldChange(form, (name) => dismiss([name])));
  $effect(() => {
    const names = Object.entries(errors ?? {}).flatMap(([name, message]) => (message ? [name] : []));
    if (!submitted || names.length === 0) return;
    submitted = false;
    focusFormField(form, names);
  });
  $effect(() => {
    const handleReset = (event: Event) => {
      if (event.target === form && !event.defaultPrevented) dismiss(visible.keys());
    };
    form.addEventListener("reset", handleReset);
    return () => form.removeEventListener("reset", handleReset);
  });
</script>

<form
  bind:this={form}
  class={cx("cf-form", className)}
  data-density={density}
  data-pending={pending || undefined}
  aria-busy={pending || undefined}
  {...rest}
  onsubmit={(event) => {
    if (pending) {
      event.preventDefault();
      return;
    }
    submitted = true;
    onsubmit?.(event);
  }}
>
  {#if summary && visible.size > 0}
    <div class="cf-alert" data-tone="danger">
      <div class="cf-alert__content">
        <p class="cf-alert__title">{summary}</p>
        <ul class="cf-form__errors">
          {#each visible as [name, message] (name)}
            <li>
              <a
                href={`#${name}`}
                onclick={(event) => {
                  if (focusFormField(form, name)) event.preventDefault();
                }}>{message}</a
              >
            </li>
          {/each}
        </ul>
      </div>
    </div>
  {/if}
  {@render children?.()}
</form>
