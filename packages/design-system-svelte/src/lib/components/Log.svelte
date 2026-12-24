<script lang="ts">
  import { createLogController, createLogFormatter, splitHighlight } from "@cofob/design-system-css";
  import type { LogLine } from "@cofob/design-system-css";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Accessible name of the log. */
    label: string;
    lines: readonly LogLine[];
    /** Marks this text in the lines. */
    query?: string;
    /** Lets screen readers read new lines. Use it if only a few lines arrive, such as the output of a command. */
    announce?: boolean;
    /** Locale of the times. */
    locale?: string;
    /** IANA time zone of the times. */
    timeZone?: string;
  }

  let {
    label,
    lines,
    query,
    announce = false,
    locale,
    timeZone,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const format = $derived(createLogFormatter({ locale, timeZone }));
</script>

<!-- The keyboard scrolls it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  class={cx("cf-log", className)}
  data-density={density}
  role="log"
  aria-label={label}
  aria-live={announce ? "polite" : "off"}
  tabindex="0"
  {...rest}
  use:createLogController
>
  <ol class="cf-log__lines">
    {#each lines as line (line.id)}
      {@const { time, dateTime, tone } = format(line)}
      <li class="cf-log__line" data-tone={tone}>
        {#if time}<time class="cf-log__time" datetime={dateTime}>{time}</time>{" "}{/if}{#if line.level}<span
            class="cf-log__level">{line.level}</span
          >{" "}{/if}<span class="cf-log__text"
          >{#each splitHighlight(line.text, query) as part}{#if part.match}<mark>{part.value}</mark
              >{:else}{part.value}{/if}{/each}</span
        >
      </li>
    {/each}
  </ol>
</div>
