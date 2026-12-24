<script lang="ts">
  import type { Snippet } from "svelte";
  import { uniqueKeys } from "./internal.js";

  interface Props {
    items: readonly { value: string; label: string }[];
    labelId?: string | undefined;
    removeLabel: (label: string) => string;
    disabled: boolean;
    onRemove: (value: string) => void;
    focusInput: () => void;
    class: string;
    children: Snippet;
  }

  let {
    items,
    labelId,
    removeLabel,
    disabled,
    onRemove,
    focusInput,
    class: className,
    children,
  }: Props = $props();

  const keys = $derived(uniqueKeys(items.map((item) => item.value)));

  function remove(event: MouseEvent & { currentTarget: HTMLButtonElement }, value: string) {
    const chip = event.currentTarget.parentElement;
    const next = chip?.nextElementSibling ?? chip?.previousElementSibling;
    if (next) next.querySelector("button")?.focus();
    else focusInput();
    onRemove(value);
  }
</script>

<!-- The border of a field that shows its values as chips before the input. -->
<!-- svelte-ignore a11y_no_static_element_interactions (the input inside has the same function) -->
<div
  class={className}
  onmousedown={(event) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    focusInput();
  }}
>
  {#if items.length}
    <!-- `list-style: none` removes the list semantics in Safari. -->
    <!-- svelte-ignore a11y_no_redundant_roles -->
    <ul class="cf-chips__list" role="list" aria-labelledby={labelId}>
      {#each items as { value, label }, index (keys[index])}
        <li class="cf-chips__item cf-tag">
          <span class="cf-tag__label">{label}</span><button
            type="button"
            class="cf-tag__remove"
            aria-label={removeLabel(label)}
            {disabled}
            onclick={(event) => remove(event, value)}>×</button
          >
        </li>
      {/each}
    </ul>
  {/if}
  {@render children()}
</div>
