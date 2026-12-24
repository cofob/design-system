"use client";

import { forwardRef, useEffect, useReducer } from "react";
import type { DetailsHTMLAttributes, ReactNode } from "react";
import { useControllableState, useMergedRef } from "./client-utils.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface DisclosureProps
  extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "open">, DensityProps {
  heading: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Animates the change of the height. */
  animate?: boolean;
}

/** One collapsible part. The browser opens it when its search or a link finds something inside. */
export const Disclosure = forwardRef<HTMLDetailsElement, DisclosureProps>(function Disclosure(
  {
    heading,
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    animate = true,
    onToggle,
    density,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [detailsRef, setDetails] = useMergedRef(forwardedRef);
  const [toggleCount, countToggle] = useReducer((count: number) => count + 1, 0);

  // The reader can open the element before React runs.
  useEffect(() => {
    if (detailsRef.current && detailsRef.current.open !== open) {
      setOpen(detailsRef.current.open);
      countToggle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the state before hydration is unknown
  }, []);

  // toggleCount reruns this when the browser toggles the element but a controlled parent keeps its state.
  useEffect(() => {
    if (toggleCount > 0 && detailsRef.current) detailsRef.current.open = open;
  }, [detailsRef, open, toggleCount]);

  return (
    <details
      {...props}
      ref={setDetails}
      className={cx("cf-disclosure", className)}
      data-density={density}
      data-animate={animate ? undefined : "false"}
      open={open}
      onToggle={(event) => {
        onToggle?.(event);
        // React also reports the toggle of details elements inside the content.
        if (event.target !== event.currentTarget || event.currentTarget.open === open) return;
        setOpen(event.currentTarget.open);
        countToggle();
      }}
    >
      <summary
        className="cf-disclosure__trigger"
        onClick={(event) => {
          if (event.defaultPrevented) return;
          event.preventDefault();
          setOpen(!open);
        }}
      >
        {heading}
        <span className="cf-disclosure__icon" aria-hidden="true" />
      </summary>
      <div className="cf-disclosure__content">{children}</div>
    </details>
  );
});
