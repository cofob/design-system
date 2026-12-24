<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface StepperItem {
    id: string;
    label: string;
    description?: string;
    href?: string;
    disabled?: boolean;
    state?: "complete" | "current" | "upcoming" | "error";
  }

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    items: readonly StepperItem[];
    currentStep: string;
    label?: string;
    orientation?: "horizontal" | "vertical";
    /** Visually hidden text that announces complete steps, whose check mark is decorative. */
    completeLabel?: string;
    /** Visually hidden text that announces failed steps, whose exclamation mark is decorative. */
    errorLabel?: string;
    onStepChange?: (id: string) => void;
  }

  let {
    items,
    currentStep,
    label = "Progress",
    orientation = "horizontal",
    completeLabel = "Completed",
    errorLabel = "Failed",
    onStepChange,
    density,
    class: className,
    ...rest
  }: Props = $props();
  const currentIndex = $derived(
    Math.max(
      0,
      items.findIndex((item) => item.id === currentStep),
    ),
  );
</script>

{#snippet content(item: StepperItem, state: StepperItem["state"], index: number)}
  {@const stateLabel = state === "complete" ? completeLabel : state === "error" ? errorLabel : ""}
  <span class="cf-stepper__indicator" aria-hidden="true"
    >{state === "complete" ? "✓" : state === "error" ? "!" : index + 1}</span
  >
  <span class="cf-stepper__label">{item.label}</span>
  {#if stateLabel}<span class="cf-visually-hidden">{` ${stateLabel}`}</span>{/if}
  {#if item.description}<span class="cf-stepper__description">{item.description}</span>{/if}
{/snippet}

<nav
  class={cx("cf-stepper", className)}
  data-density={density}
  aria-label={label}
  data-orientation={orientation}
  {...rest}
>
  <ol class="cf-stepper__list">
    {#each items as item, index (item.id)}
      {@const state =
        item.state ?? (index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming")}
      <!-- A failed step can also be the current one. -->
      {@const current =
        state === "current" || (state === "error" && item.id === currentStep) ? "step" : undefined}
      <li class="cf-stepper__item" data-state={state}>
        {#if item.href && !item.disabled}
          <a class="cf-stepper__trigger" href={item.href} aria-current={current}>
            {@render content(item, state, index)}
          </a>
        {:else if item.href}
          <a class="cf-stepper__trigger" role="link" aria-disabled="true" aria-current={current}>
            {@render content(item, state, index)}
          </a>
        {:else if onStepChange}
          <button
            class="cf-stepper__trigger"
            type="button"
            disabled={item.disabled}
            aria-current={current}
            onclick={() => onStepChange?.(item.id)}
          >
            {@render content(item, state, index)}
          </button>
        {:else}
          <div class="cf-stepper__trigger" aria-current={current}>
            {@render content(item, state, index)}
          </div>
        {/if}
      </li>
    {/each}
  </ol>
</nav>
