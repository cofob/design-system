<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import {
    createLineChartCursorController,
    getLineChartDrawing,
    LINE_CHART_DEFAULT_SIZE,
  } from "@cofob/design-system-css";
  import type { LineChartCursorMode, LineChartModel } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, LineChartModel, DensityProps {
    /** Name of the chart. */
    label: string;
    labelHidden?: boolean;
    yLabel?: string;
    /** Position of the cursor. On a time axis, a timestamp. Null means no cursor. */
    cursor?: number | null;
    onCursorChange?: (x: number | null) => void;
    cursorMode?: LineChartCursorMode;
  }

  const id = $props.id();
  let {
    series,
    label,
    labelHidden = false,
    xType,
    formatX,
    formatY,
    xLabel,
    yLabel,
    minY,
    maxY,
    references,
    step,
    showLineLabels,
    cursor = $bindable(null),
    onCursorChange,
    cursorMode = "hover",
    emptyLabel = "No data",
    locale,
    timeZone,
    density,
    class: className,
    ...rest
  }: Props = $props();

  let plot: HTMLElement;
  let size = $state.raw(LINE_CHART_DEFAULT_SIZE);
  const drawing = $derived(
    getLineChartDrawing(
      {
        series,
        xType,
        formatX,
        formatY,
        xLabel,
        minY,
        maxY,
        references,
        step,
        showLineLabels,
        emptyLabel,
        locale,
        timeZone,
      },
      size,
    ),
  );
  const reading = $derived(drawing.read(cursor));
  const empty = $derived(drawing.positions.length === 0);

  $effect(() => {
    const controller = createLineChartCursorController(plot, {
      getPositions: () => drawing.positions,
      getMode: () => cursorMode,
      onCursorChange(x) {
        cursor = x;
        onCursorChange?.(x);
      },
      onResize(next) {
        size = next;
      },
    });
    return () => controller.destroy();
  });
</script>

{#snippet referenceLabels(axis: "x" | "y")}
  {#each drawing.references as reference, index (index)}
    {#if reference.axis === axis}
      <span
        class="cf-line-chart__reference-label"
        data-axis={axis}
        data-align={reference.align}
        data-below={reference.below || undefined}
        style={axis === "x"
          ? `inset-inline-start: ${reference.position}%; --cf-line-chart-row: ${reference.row}`
          : `inset-block-start: ${reference.position}%`}>{reference.label}</span
      >
    {/if}
  {/each}
{/snippet}

<div {...rest} class={cx("cf-line-chart", className)} data-density={density}>
  <div class="cf-line-chart__header">
    <label class={cx("cf-line-chart__label", labelHidden && "cf-visually-hidden")} for={`${id}-input`}
      >{label}</label
    >
    <span class="cf-line-chart__position">{reading.text}</span>
  </div>
  {#if !empty}
    <ul class="cf-line-chart__legend">
      {#each reading.values as value, index (index)}
        <li class="cf-line-chart__item" data-series={value.slot} data-tone={value.tone}>
          <svg class="cf-line-chart__key" viewBox="0 0 24 8" preserveAspectRatio="none" aria-hidden="true"
            ><path class="cf-line-chart__line" d="M1 4H23" /></svg
          >
          <span class="cf-line-chart__name">{value.label}</span>
          <span class="cf-line-chart__value" style:min-inline-size={`${drawing.valueWidths[index]}ch`}
            >{value.text}</span
          >
        </li>
      {/each}
    </ul>
  {/if}
  <div class="cf-line-chart__body">
    {#if yLabel}<div class="cf-line-chart__y-label">{yLabel}</div>{/if}
    {#if drawing.referenceRows > 0}
      <div class="cf-line-chart__references" style:--cf-line-chart-rows={drawing.referenceRows}>
        {@render referenceLabels("x")}
      </div>
    {/if}
    <div class="cf-line-chart__y-axis" aria-hidden="true">
      {#each drawing.yTicks as tick (tick.position)}
        <span class="cf-line-chart__tick" style:inset-block-start={`${tick.position}%`}>{tick.label}</span>
      {/each}
    </div>
    <div bind:this={plot} class="cf-line-chart__plot" data-cursor-mode={cursorMode}>
      <div class="cf-line-chart__layer">
        {#each drawing.yTicks as tick (tick.position)}
          <span class="cf-line-chart__grid" style:inset-block-start={`${tick.position}%`}></span>
        {/each}
        {#each drawing.references as { axis, position, size: length }, index (index)}
          <span
            class="cf-line-chart__reference"
            data-axis={axis}
            data-band={length !== undefined || undefined}
            style:inset-inline-start={axis === "x" ? `${position}%` : undefined}
            style:inset-block-start={axis === "y" ? `${position}%` : undefined}
            style:inline-size={axis === "x" && length !== undefined ? `${length}%` : undefined}
            style:block-size={axis === "y" && length !== undefined ? `${length}%` : undefined}
          ></span>
        {/each}
        <svg
          class="cf-line-chart__drawing"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {#each drawing.lines as line, index (index)}
            <g
              class="cf-line-chart__series"
              data-series={line.slot}
              data-tone={line.tone}
              data-muted={line.muted || undefined}
            >
              {#if line.area}<path class="cf-line-chart__area" d={line.area} />{/if}
              {#if line.line}<path class="cf-line-chart__line" d={line.line} />{/if}
              {#if line.dots}<path class="cf-line-chart__dots" d={line.dots} />{/if}
            </g>
          {/each}
        </svg>
        {#each drawing.lineLabels as name, index (index)}
          <span
            class="cf-line-chart__line-label"
            aria-hidden="true"
            data-muted={name.muted || undefined}
            data-below={name.below || undefined}
            style:inset-inline-start={`${name.x}%`}
            style:inset-block-start={`${name.y}%`}>{name.label}</span
          >
        {/each}
        {@render referenceLabels("y")}
        {#if empty}<span class="cf-line-chart__empty">{emptyLabel}</span>{/if}
      </div>
      {#if !empty}
        <div class="cf-line-chart__layer" aria-hidden="true">
          {#if reading.active}
            <span class="cf-line-chart__cursor" style:inset-inline-start={`${reading.position}%`}></span>
          {/if}
          {#each reading.values as value, index (index)}
            {#if value.position !== null}
              <span
                class="cf-line-chart__marker"
                data-series={value.slot}
                data-tone={value.tone}
                style:inset-inline-start={`${reading.position}%`}
                style:inset-block-start={`${value.position}%`}
              ></span>
            {/if}
          {/each}
        </div>
        <input
          class="cf-line-chart__input"
          id={`${id}-input`}
          type="range"
          min={0}
          max={drawing.positions.length - 1}
          value={reading.index}
          aria-valuetext={reading.valueText}
        />
      {/if}
    </div>
    <div class="cf-line-chart__x-axis" aria-hidden="true">
      {#each drawing.xTicks as tick (tick.position)}
        <span
          class="cf-line-chart__tick"
          data-align={tick.align}
          style:inset-inline-start={`${tick.position}%`}>{tick.label}</span
        >
      {/each}
    </div>
    {#if xLabel}<div class="cf-line-chart__x-label">{xLabel}</div>{/if}
  </div>
</div>
