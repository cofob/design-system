"use client";

import type { ReactNode } from "react";

/** The border of a field that shows its values as chips before the input. */
export function ChipsControl({
  items,
  labelId,
  removeLabel,
  disabled,
  onRemove,
  focusInput,
  className,
  children,
}: {
  items: readonly { value: string; label: string }[];
  labelId?: string | undefined;
  removeLabel: (label: string) => string;
  disabled: boolean;
  onRemove: (value: string) => void;
  focusInput: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={className}
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        focusInput();
      }}
    >
      {items.length > 0 ? (
        // `list-style: none` removes the list semantics in Safari.
        <ul className="cf-chips__list" role="list" aria-labelledby={labelId}>
          {items.map(({ value, label }) => (
            <li className="cf-chips__item cf-tag" key={value}>
              <span className="cf-tag__label">{label}</span>
              <button
                type="button"
                className="cf-tag__remove"
                aria-label={removeLabel(label)}
                disabled={disabled}
                onClick={(event) => {
                  const chip = event.currentTarget.parentElement;
                  const next = chip?.nextElementSibling ?? chip?.previousElementSibling;
                  if (next) next.querySelector("button")?.focus();
                  else focusInput();
                  onRemove(value);
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {children}
    </div>
  );
}
