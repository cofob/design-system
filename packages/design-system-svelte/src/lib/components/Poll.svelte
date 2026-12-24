<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLFormAttributes } from "svelte/elements";
  import { getPollResults, pollLabels } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, PollLabels, PollOption } from "../types.js";

  interface Props extends Omit<HTMLFormAttributes, "children">, DensityProps {
    question: string;
    options: readonly PollOption[];
    /** IDs of the options that the person voted for. An empty list shows the fields. */
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: readonly string[]) => void;
    /** Lets the person vote for several options. */
    multiple?: boolean;
    /** Shows the results and takes no votes. */
    closed?: boolean;
    labels?: Partial<PollLabels>;
  }

  const name = $props.id();

  let {
    question,
    options,
    defaultValue = [],
    value = $bindable(defaultValue),
    onValueChange,
    multiple = false,
    closed = false,
    labels,
    density,
    class: className,
    onsubmit,
    ...rest
  }: Props = $props();

  const texts = $derived({ ...pollLabels, ...labels });
  let draft = $state.raw<readonly string[]>(untrack(() => value));
  const voted = $derived(value.length > 0);
  const shown = $derived(voted || closed);
  const checked = $derived(shown ? value : draft);
  const results = $derived(getPollResults(options, value));
  const canVote = $derived(voted || draft.length > 0);

  function submit(event: SubmitEvent & { currentTarget: EventTarget & HTMLFormElement }) {
    onsubmit?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (closed || !canVote) return;
    if (voted) draft = value;
    value = voted ? [] : draft;
    onValueChange?.(value);
  }

  function choose(id: string, isChecked: boolean) {
    if (!multiple) draft = [id];
    else draft = isChecked ? [...draft, id] : draft.filter((entry) => entry !== id);
  }
</script>

<form
  {...rest}
  class={cx("cf-poll", className)}
  data-density={density}
  data-voted={voted || undefined}
  data-closed={closed || undefined}
  data-cf-poll-managed="true"
  onsubmit={submit}
>
  <fieldset class="cf-poll__fieldset">
    <legend class="cf-poll__question">{question}</legend>
    {#each options as { id, label }, index (id)}
      <label class="cf-poll__option" style:--cf-poll-share={`${results.shares[index]}%`}>
        <input
          type={multiple ? "checkbox" : "radio"}
          {name}
          value={id}
          checked={checked.includes(id)}
          disabled={shown}
          onchange={(event) => choose(id, event.currentTarget.checked)}
        />
        <span class="cf-poll__label">{label}</span>
        <span class="cf-poll__share">{shown ? `${results.shares[index]}%` : ""}</span>
      </label>
    {/each}
  </fieldset>
  <div class="cf-poll__footer">
    <span class="cf-poll__status" aria-live="polite"
      >{[texts.votes(results.total), closed ? texts.closed : ""].filter(Boolean).join(" · ")}</span
    >
    {#if !closed}
      <button
        type="submit"
        class="cf-button"
        data-variant={voted ? "ghost" : "secondary"}
        data-size="sm"
        aria-disabled={canVote ? undefined : true}>{voted ? texts.change : texts.vote}</button
      >
    {/if}
  </div>
</form>
