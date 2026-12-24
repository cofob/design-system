<script lang="ts">
  import { splitHighlight } from "@cofob/design-system-css";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";

  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
    text: string;
    query?: string;
    caseSensitive?: boolean;
  }

  let { text, query, caseSensitive = false, class: className, ...rest }: Props = $props();
</script>

<span class={cx("cf-highlight", className)} {...rest}
  >{#each splitHighlight(text, query, { caseSensitive }) as part}{#if part.match}<mark>{part.value}</mark
      >{:else}{part.value}{/if}{/each}</span
>
