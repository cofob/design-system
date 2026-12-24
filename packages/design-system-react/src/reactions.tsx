"use client";

import { createReactionsController } from "@cofob/design-system-css";
import { forwardRef, useEffect } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { useMergedRef } from "./client-utils.js";
import type { DensityProps, Reaction } from "./types.js";
import { cx } from "./utils.js";

export interface ReactionsProps
  extends Omit<HTMLAttributes<HTMLUListElement>, "children" | "onToggle">, DensityProps {
  items: readonly Reaction[];
  /** Runs when the person adds or removes a reaction. Without it, the reactions are text. */
  onToggle?: (id: string) => void;
  /** Accessible name of the list. */
  label?: string;
  /** Content after the reactions, such as a button that opens an EmojiPicker. */
  children?: ReactNode;
}

/** Emoji with the number of people who chose them. */
export const Reactions = forwardRef<HTMLUListElement, ReactionsProps>(function Reactions(
  { items, onToggle, label = "Reactions", children, density, className, ...props },
  forwardedRef,
) {
  const [ref, setRef] = useMergedRef(forwardedRef);
  useEffect(() => {
    if (!ref.current) return;
    const controller = createReactionsController(ref.current, { managed: true });
    return () => controller.destroy();
  }, [ref]);
  return (
    <ul
      {...props}
      ref={setRef}
      role="list"
      aria-label={label}
      className={cx("cf-reactions", className)}
      data-density={density}
      data-cf-reactions-managed="true"
    >
      {items.map(({ id, label: name, icon, count, selected = false, title }) => {
        const content = (
          <>
            <span className="cf-reactions__icon" aria-hidden="true">
              {icon}
            </span>
            <span className="cf-visually-hidden">{name}</span>{" "}
            <span className="cf-reactions__count">{count}</span>
          </>
        );
        return (
          <li key={id}>
            {onToggle ? (
              <button
                type="button"
                className="cf-reactions__item"
                aria-pressed={selected}
                title={title}
                onClick={() => onToggle(id)}
              >
                {content}
              </button>
            ) : (
              <span className="cf-reactions__item" data-selected={selected || undefined} title={title}>
                {content}
              </span>
            )}
          </li>
        );
      })}
      {children ? <li>{children}</li> : null}
    </ul>
  );
});
