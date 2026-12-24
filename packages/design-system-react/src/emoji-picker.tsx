"use client";

import { createEmojiPickerController } from "@cofob/design-system-css";
import type { EmojiPickerController } from "@cofob/design-system-css";
import { forwardRef, useEffect, useId, useRef } from "react";
import type { HTMLAttributes } from "react";
import { useMergedRef } from "./client-utils.js";
import type { DensityProps, EmojiPickerGroup, EmojiPickerItem } from "./types.js";
import { cx } from "./utils.js";

export interface EmojiPickerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect">, DensityProps {
  groups: readonly EmojiPickerGroup[];
  onSelect?: (item: EmojiPickerItem) => void;
  /** `lg` is for stickers. */
  size?: "md" | "lg";
  /** Name of the search field and its placeholder. */
  searchLabel?: string;
  /** Text for a search without a result. */
  emptyLabel?: string;
}

/** Emoji or stickers in groups with a search. */
export const EmojiPicker = forwardRef<HTMLDivElement, EmojiPickerProps>(function EmojiPicker(
  {
    groups,
    onSelect,
    size = "md",
    searchLabel = "Search",
    emptyLabel = "Nothing found",
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [ref, setRef] = useMergedRef(forwardedRef);
  const controllerRef = useRef<EmojiPickerController | null>(null);
  const id = useId();
  useEffect(() => {
    if (!ref.current) return;
    const controller = createEmojiPickerController(ref.current);
    controllerRef.current = controller;
    return () => controller.destroy();
  }, [ref]);
  useEffect(() => controllerRef.current?.update(), [groups]);
  // The controller owns the hidden state and the tab stop of the items.
  return (
    <div
      {...props}
      ref={setRef}
      className={cx("cf-emoji-picker", className)}
      data-density={density}
      data-size={size}
      data-cf-emoji-picker-managed="true"
    >
      <input
        className="cf-input"
        type="search"
        data-size="sm"
        aria-label={searchLabel}
        placeholder={searchLabel}
        autoComplete="off"
        data-cf-emoji-search
      />
      <div className="cf-emoji-picker__groups">
        {groups.map((group) => (
          <div
            className="cf-emoji-picker__group"
            key={group.id}
            role="group"
            aria-labelledby={`${id}-${group.id}`}
          >
            <div className="cf-emoji-picker__label">
              <span id={`${id}-${group.id}`}>{group.label}</span>
              {group.detail}
            </div>
            <div className="cf-emoji-picker__items">
              {group.items.map((item) => (
                <button
                  type="button"
                  className="cf-emoji-picker__item"
                  key={item.id}
                  aria-label={item.label}
                  title={item.label}
                  data-keywords={item.keywords}
                  onClick={() => onSelect?.(item)}
                >
                  {item.icon}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="cf-emoji-picker__empty" data-cf-emoji-empty hidden>
          {emptyLabel}
        </p>
      </div>
    </div>
  );
});
