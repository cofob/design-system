"use client";

import { useEffect, useRef, useState } from "react";
import { watchCharacterCount } from "@cofob/design-system-css";

export interface CharacterCounterProps {
  value: string | number | readonly string[] | undefined;
  defaultValue: string | number | readonly string[] | undefined;
  maxLength: number;
  label: string | undefined;
}

/** Internal part of TextField and Textarea. It follows the control in the same `.cf-field`. */
export function CharacterCounter({ value, defaultValue, maxLength, label }: CharacterCounterProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(() => String(value ?? defaultValue ?? "").length);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const control = rootRef.current
      ?.closest(".cf-field")
      ?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    if (!control) return;
    const watcher = watchCharacterCount(control, {
      ...(label === undefined ? {} : { label }),
      onCountChange: setCount,
      onAnnounce: setAnnouncement,
    });
    return () => {
      watcher.destroy();
    };
  }, [label]);

  return (
    <span ref={rootRef} className="cf-character-counter">
      {/* A controlled value can differ from the typed text. */}
      <span>{`${value === undefined ? count : String(value).length}/${maxLength}`}</span>
      <span className="cf-visually-hidden" aria-live="polite">
        {announcement}
      </span>
    </span>
  );
}
