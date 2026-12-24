"use client";

import { forwardRef, useEffect, useReducer, useRef } from "react";
import type { HTMLAttributes } from "react";
import { createLightboxController } from "@cofob/design-system-css";
import type { LightboxController } from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface LightboxProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  /** Open image, counted from 0. Null means closed. */
  index?: number | null;
  onIndexChange?: (index: number | null) => void;
  label?: string;
  closeLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
}

/** Opens the images behind the links in its content. Without JavaScript the links open the full images. */
export const Lightbox = forwardRef<HTMLDivElement, LightboxProps>(function Lightbox(
  {
    index,
    onIndexChange,
    label = "Image viewer",
    closeLabel = "Close",
    previousLabel = "Previous image",
    nextLabel = "Next image",
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const controllerRef = useRef<LightboxController | null>(null);
  const [changeCount, countChange] = useReducer((count: number) => count + 1, 0);
  const changeRef = useRef(onIndexChange);
  useEffect(() => {
    changeRef.current = onIndexChange;
  });

  useEffect(() => {
    if (!rootRef.current) return;
    const controller = createLightboxController(rootRef.current, {
      onIndexChange(next) {
        changeRef.current?.(next);
        countChange();
      },
    });
    controllerRef.current = controller;
    return () => controller.destroy();
  }, [rootRef]);

  // changeCount reruns this when the user changes the image but a controlled parent keeps its state.
  useEffect(() => {
    if (index !== undefined) controllerRef.current?.setIndex(index);
  }, [index, changeCount]);

  return (
    <div
      {...props}
      ref={setRoot}
      className={cx("cf-lightbox", className)}
      data-density={density}
      data-cf-lightbox
      data-cf-lightbox-managed="true"
      data-label={label}
      data-close-label={closeLabel}
      data-previous-label={previousLabel}
      data-next-label={nextLabel}
    />
  );
});
