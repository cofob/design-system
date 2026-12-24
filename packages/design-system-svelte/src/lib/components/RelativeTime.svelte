<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLTimeAttributes } from "svelte/elements";
  import { formatDateTime, formatRelativeTime, watchRelativeTime } from "@cofob/design-system-css";
  import type { DateInput } from "@cofob/design-system-css";
  import { cx } from "../internal.js";

  interface Props extends Omit<HTMLTimeAttributes, "children" | "datetime"> {
    /** A `Date`, a timestamp in milliseconds, or an ISO string with a time zone. */
    value: DateInput;
    /** Current time for the first render. Without it, the first render shows the exact date. */
    now?: DateInput;
    locale?: string;
    /** Time zone of the exact date. */
    timeZone?: string;
  }

  let {
    value,
    now: initialNow,
    locale = "en",
    timeZone = "UTC",
    class: className,
    ...rest
  }: Props = $props();
  let now = $state.raw(untrack(() => initialNow));
  const time = $derived(new Date(value).getTime());
  const exact = $derived(formatDateTime(time, { locale, timeZone }));

  $effect(() => watchRelativeTime(time, (current) => (now = current)));
</script>

<time
  class={cx("cf-relative-time", className)}
  datetime={exact ? new Date(time).toISOString() : undefined}
  title={exact || undefined}
  {...rest}>{now === undefined ? exact : formatRelativeTime(time, { locale, now })}</time
>
