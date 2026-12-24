<script lang="ts">
  import {
    defaultCalendarLabels,
    getCalendarMonth,
    getCalendarStart,
    getCalendarTabStop,
    moveCalendarDay,
  } from "@cofob/design-system-css";
  import type { CalendarLabels } from "@cofob/design-system-css";
  import { tick, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Selected day, such as `2026-07-14`. */
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: (value: string) => void;
    /** Month on the screen, such as `2026-07`. */
    month?: string;
    defaultMonth?: string;
    onMonthChange?: (month: string) => void;
    /** First day that can be selected. */
    min?: string;
    /** Last day that can be selected. */
    max?: string;
    /** Returns true for a day that cannot be selected. */
    isDateDisabled?: (date: string) => boolean;
    /** Day to mark as today. */
    today?: string;
    /** Content of a day, below its number. */
    renderDay?: Snippet<[string]>;
    /** Locale of the names of the months and days. */
    locale?: string;
    /** 1 is Monday, and 7 is Sunday. */
    firstDayOfWeek?: number;
    labels?: Partial<CalendarLabels>;
  }

  const titleId = $props.id();

  let {
    defaultValue = null,
    value = $bindable(defaultValue),
    onValueChange,
    min,
    max,
    today,
    defaultMonth,
    month = $bindable(defaultMonth ?? getCalendarStart({ value, today, min, max })),
    onMonthChange,
    isDateDisabled,
    renderDay,
    locale = "en",
    firstDayOfWeek = 1,
    labels,
    density,
    class: className,
    ...rest
  }: Props = $props();

  let grid: HTMLTableElement;
  let focused = $state<string | null>(null);
  const texts = $derived({ ...defaultCalendarLabels, ...labels });
  const view = $derived(getCalendarMonth(month, { locale, firstDayOfWeek, min, max }));
  const tabStop = $derived(getCalendarTabStop(month, [focused, value, today], { min, max }));

  function setMonth(next: string | null) {
    if (!next || next === month) return;
    month = next;
    onMonthChange?.(next);
  }

  function select(date: string) {
    if (value === date) return;
    value = date;
    onValueChange?.(date);
  }

  async function moveTo(event: KeyboardEvent & { currentTarget: HTMLElement }, date: string) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const next = moveCalendarDay(date, event, { firstDayOfWeek, min, max, rtl });
    if (!next) return;
    event.preventDefault();
    focused = next;
    setMonth(next.slice(0, 7));
    // The day can be in another month, so it takes the focus after the render.
    await tick();
    grid.querySelector<HTMLElement>("[data-date][tabindex='0']")?.focus();
  }
</script>

<div class={cx("cf-calendar", className)} data-density={density} {...rest}>
  <div class="cf-calendar__header">
    <div class="cf-calendar__title" id={titleId} aria-live="polite">{view.title}</div>
    {@render arrow("previous", texts.previousMonth)}
    {@render arrow("next", texts.nextMonth)}
  </div>
  <table bind:this={grid} class="cf-calendar__grid" role="grid" aria-labelledby={titleId}>
    <thead>
      <tr>
        {#each view.weekdays as { short, long } (long)}<th scope="col" abbr={long}>{short}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each view.weeks as week, index (index)}
        <tr>
          {#each week as day, dayIndex (dayIndex)}
            <td>
              {#if day}
                {@const { date, number, label, outside } = day}
                {@const disabled = outside || (isDateDisabled?.(date) ?? false)}
                <button
                  type="button"
                  class="cf-calendar__day"
                  data-date={date}
                  tabindex={date === tabStop ? 0 : -1}
                  aria-pressed={date === value}
                  aria-current={date === today ? "date" : undefined}
                  aria-disabled={disabled || undefined}
                  onclick={() => {
                    focused = date;
                    if (!disabled) select(date);
                  }}
                  onkeydown={(event) => moveTo(event, date)}
                >
                  <span class="cf-visually-hidden">{label}</span>
                  <span class="cf-calendar__number" aria-hidden="true">{number}</span>
                  {#if renderDay}<span class="cf-calendar__content">{@render renderDay(date)}</span>{/if}
                </button>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

{#snippet arrow(direction: "previous" | "next", label: string)}
  <button
    type="button"
    class={`cf-icon-button cf-calendar__${direction}`}
    data-variant="ghost"
    data-size="sm"
    aria-label={label}
    title={label}
    aria-disabled={view[direction] === null}
    onclick={() => setMonth(view[direction])}
  ></button>
{/snippet}
