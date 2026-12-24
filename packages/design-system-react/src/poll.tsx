"use client";

import { getPollResults, pollLabels } from "@cofob/design-system-css";
import { forwardRef, useId, useState } from "react";
import type { CSSProperties, FormHTMLAttributes } from "react";
import { useControllableState } from "./client-utils.js";
import type { DensityProps, PollLabels, PollOption } from "./types.js";
import { cx } from "./utils.js";

export interface PollProps
  extends Omit<FormHTMLAttributes<HTMLFormElement>, "children" | "defaultValue">, DensityProps {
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

const none: readonly string[] = [];

/** A question with answers. It shows the votes after the person has answered. */
export const Poll = forwardRef<HTMLFormElement, PollProps>(function Poll(
  {
    question,
    options,
    value: controlledValue,
    defaultValue = none,
    onValueChange,
    multiple = false,
    closed = false,
    labels,
    density,
    className,
    onSubmit,
    ...props
  },
  ref,
) {
  const texts = { ...pollLabels, ...labels };
  const name = useId();
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [draft, setDraft] = useState<readonly string[]>(value);
  const voted = value.length > 0;
  const shown = voted || closed;
  const checked = shown ? value : draft;
  const { total, shares } = getPollResults(options, value);
  const canVote = voted || draft.length > 0;
  return (
    <form
      {...props}
      ref={ref}
      className={cx("cf-poll", className)}
      data-density={density}
      data-voted={voted || undefined}
      data-closed={closed || undefined}
      data-cf-poll-managed="true"
      onSubmit={(event) => {
        onSubmit?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (closed || !canVote) return;
        if (voted) setDraft(value);
        setValue(voted ? none : draft);
      }}
    >
      <fieldset className="cf-poll__fieldset">
        <legend className="cf-poll__question">{question}</legend>
        {options.map(({ id, label }, index) => (
          <label
            className="cf-poll__option"
            key={id}
            style={{ "--cf-poll-share": `${shares[index]}%` } as CSSProperties}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={id}
              checked={checked.includes(id)}
              disabled={shown}
              onChange={(event) => {
                if (!multiple) setDraft([id]);
                else if (event.currentTarget.checked) setDraft([...draft, id]);
                else setDraft(draft.filter((entry) => entry !== id));
              }}
            />
            <span className="cf-poll__label">{label}</span>{" "}
            <span className="cf-poll__share">{shown ? `${shares[index]}%` : ""}</span>
          </label>
        ))}
      </fieldset>
      <div className="cf-poll__footer">
        <span className="cf-poll__status" aria-live="polite">
          {[texts.votes(total), closed ? texts.closed : ""].filter(Boolean).join(" · ")}
        </span>
        {closed ? null : (
          <button
            type="submit"
            className="cf-button"
            data-variant={voted ? "ghost" : "secondary"}
            data-size="sm"
            aria-disabled={canVote ? undefined : true}
          >
            {voted ? texts.change : texts.vote}
          </button>
        )}
      </div>
    </form>
  );
});
