"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type MutableRefObject,
  type Ref,
} from "react";

import {
  createAsciinemaPlayerController,
  resolveAsciinemaPlayerLabels,
  type AsciinemaPlayerLabels,
  type Options,
  type Player,
  type Source,
} from "../index.js";
import { cx } from "../internal.js";
import type { DensityProps } from "@cofob/design-system-css";

function setRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as MutableRefObject<T | null>).current = value;
}

function isEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (typeof left !== "object" || typeof right !== "object" || !left || !right) return false;
  const prototype: unknown = Object.getPrototypeOf(left);
  if (prototype !== Object.getPrototypeOf(right)) return false;
  if (prototype !== Object.prototype && prototype !== Array.prototype) return false;
  const leftEntries = Object.entries(left);
  return (
    leftEntries.length === Object.keys(right).length &&
    leftEntries.every(
      ([key, value]) => key in right && isEqual(value, (right as Record<string, unknown>)[key]),
    )
  );
}

/** Keeps the previous reference for equal inline objects, so a parent render cannot restart playback. */
function useStableValue<T>(value: T): T {
  const [stable, setStable] = useState(value);
  if (isEqual(stable, value)) return stable;
  setStable(() => value);
  return value;
}

export interface AsciinemaPlayerProps extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
  source: Source;
  options?: Options;
  label?: string;
  fallbackHref?: string;
  labels?: Partial<AsciinemaPlayerLabels>;
  onPlayerReady?: (player: Player) => void;
  onPlayerLoadError?: (error: unknown) => void;
}

/** SSR-safe design-system shell that mounts asciinema-player after hydration. */
export const AsciinemaPlayer = forwardRef<HTMLElement, AsciinemaPlayerProps>(function AsciinemaPlayer(
  {
    source: sourceProp,
    options: optionsProp,
    label = "Terminal recording",
    fallbackHref,
    labels,
    onPlayerReady,
    onPlayerLoadError,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const source = useStableValue(sourceProp);
  const options = useStableValue(optionsProp);
  const rootRef = useRef<HTMLElement | null>(null);
  const readyCallbackRef = useRef(onPlayerReady);
  const errorCallbackRef = useRef(onPlayerLoadError);
  useEffect(() => {
    readyCallbackRef.current = onPlayerReady;
    errorCallbackRef.current = onPlayerLoadError;
  });

  const setRoot = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      setRef(forwardedRef, node);
    },
    [forwardedRef],
  );

  const loadingTitle = labels?.loadingTitle;
  const errorTitle = labels?.errorTitle;
  const fallbackLink = labels?.fallbackLink;
  const resolvedLabels = useMemo(
    () =>
      resolveAsciinemaPlayerLabels({
        ...(loadingTitle === undefined ? {} : { loadingTitle }),
        ...(errorTitle === undefined ? {} : { errorTitle }),
        ...(fallbackLink === undefined ? {} : { fallbackLink }),
      }),
    [loadingTitle, errorTitle, fallbackLink],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const controller = createAsciinemaPlayerController(root, {
      source,
      ...(options ? { options } : {}),
      ...(fallbackHref ? { fallbackHref } : {}),
      labels: resolvedLabels,
      onPlayerReady: (player) => readyCallbackRef.current?.(player),
      onPlayerLoadError: (error) => errorCallbackRef.current?.(error),
    });
    return () => controller.destroy();
  }, [source, options, fallbackHref, resolvedLabels]);

  return (
    <figure
      {...props}
      ref={setRoot}
      className={cx("cf-asciinema-player", className)}
      data-density={density}
      aria-label={label}
      aria-busy="true"
      data-cf-asciinema-player
      data-state="loading"
    >
      <div className="cf-stack" data-gap="sm" data-align="stretch" data-cf-asciinema-player-shell>
        <div
          className="cf-card cf-asciinema-player__stage"
          data-variant="default"
          data-padding="none"
          hidden
          data-cf-asciinema-player-stage
        >
          <div data-cf-asciinema-player-mount />
        </div>
        <div
          className="cf-alert cf-asciinema-player__fallback"
          data-tone="info"
          role="status"
          data-cf-asciinema-player-fallback
        >
          <div className="cf-alert__content">
            <div className="cf-alert__title" data-cf-asciinema-player-fallback-title>
              {resolvedLabels.loadingTitle}
            </div>
            <div className="cf-alert__description">
              {fallbackHref ? (
                <a className="cf-link" href={fallbackHref} data-cf-asciinema-player-fallback-link>
                  {resolvedLabels.fallbackLink}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
});
