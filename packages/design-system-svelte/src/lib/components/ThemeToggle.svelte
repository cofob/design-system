<script lang="ts">
  import { getContext, untrack } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import { resolvedTheme, THEME_CONTEXT, type ThemeContext } from "../theme-context.js";
  import type { DensityProps, ThemePreference } from "../types.js";

  interface Props extends HTMLButtonAttributes, DensityProps {
    preference?: ThemePreference;
    cycle?: readonly ThemePreference[];
    labels?: Partial<Record<ThemePreference, string>>;
    showLabel?: boolean;
    onPreferenceChange?: (preference: ThemePreference) => void;
  }

  let {
    preference = $bindable<ThemePreference>(),
    cycle = ["system", "light", "dark"],
    labels: customLabels,
    showLabel = true,
    onPreferenceChange,
    density,
    class: className,
    onclick,
    ...rest
  }: Props = $props();

  const context = getContext<ThemeContext | undefined>(THEME_CONTEXT);
  const labels = $derived({
    system: "System theme",
    light: "Light theme",
    dark: "Dark theme",
    ...customLabels,
  });
  // A toggle without its own preference keeps following the provider, also after it was used.
  const followsContext = context !== undefined && untrack(() => preference === undefined);
  const current = $derived(
    (followsContext ? context?.preference : preference) ?? context?.preference ?? "system",
  );
  const nextPreference = $derived.by(() => {
    const index = cycle.indexOf(current);
    // A preference outside the cycle must still lead to a visible change.
    const next =
      index < 0
        ? cycle.find((option) => option !== resolvedTheme(current))
        : cycle[(index + 1) % cycle.length];
    return next ?? cycle[0] ?? "system";
  });

  function cycleTheme(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event);
    if (event.defaultPrevented) return;
    const next: ThemePreference = nextPreference;
    preference = next;
    context?.setPreference(next);
    onPreferenceChange?.(next);
  }
</script>

<button
  type="button"
  class={cx("cf-theme-toggle", className)}
  data-density={density}
  data-preference={current}
  aria-label={`${labels[current]}. Switch to ${labels[nextPreference]}.`}
  title={labels[current]}
  onclick={cycleTheme}
  {...rest}
>
  <span class="cf-theme-toggle__icon" aria-hidden="true" data-cf-theme-icon></span>
  {#if showLabel}
    <span
      class="cf-theme-toggle__label"
      aria-hidden="true"
      data-cf-theme-label
      data-label-system={labels.system}
      data-label-light={labels.light}
      data-label-dark={labels.dark}
    ></span>
  {/if}
</button>
