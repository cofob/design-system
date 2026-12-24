"use client";

import { Fragment, forwardRef, useEffect, useId, useRef } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { createSplitterController, getSplitterLayout } from "@cofob/design-system-css";
import type { SplitterController, SplitterPaneModel, SplitterValue } from "@cofob/design-system-css";
import { useControllableState, useMergedRef } from "./client-utils.js";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface SplitterPane extends SplitterPaneModel {
  content: ReactNode;
}

export interface SplitterProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue">, DensityProps {
  panes: readonly SplitterPane[];
  /** Horizontal panes are next to each other. */
  orientation?: "horizontal" | "vertical";
  /** Sizes that a person changed, by the ID of the pane. The other panes have the size of `panes`. */
  value?: SplitterValue;
  defaultValue?: SplitterValue;
  /** Called for each step of a drag. */
  onValueChange?: (value: SplitterValue) => void;
  /** Called when a person has finished a change. */
  onValueCommit?: (value: SplitterValue) => void;
}

const noSizes: SplitterValue = {};

/** Areas with lines between them that change their sizes. */
export const Splitter = forwardRef<HTMLDivElement, SplitterProps>(function Splitter(
  {
    panes,
    orientation = "horizontal",
    value: controlledValue,
    defaultValue = noSizes,
    onValueChange,
    onValueCommit,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const baseId = useId();
  const paneId = (id: string) => `${baseId}-${encodeURIComponent(id)}`;
  const latest = useRef({ panes, value, setValue, onValueCommit });
  const controllerRef = useRef<SplitterController>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const controller = createSplitterController(root, {
      source: { getPanes: () => latest.current.panes, getValue: () => latest.current.value },
      onValueChange: (next) => latest.current.setValue(next),
      onValueCommit: (next) => latest.current.onValueCommit?.(next),
    });
    controllerRef.current = controller;
    return () => {
      controllerRef.current = null;
      controller.destroy();
    };
  }, [rootRef]);
  useEffect(() => {
    latest.current = { panes, value, setValue, onValueCommit };
    controllerRef.current?.update();
  });

  const layout = getSplitterLayout(panes, value);
  const line = (index: number) => {
    const { id, label } = panes[index]!;
    return (
      <div
        className="cf-splitter__line"
        role="separator"
        tabIndex={0}
        aria-label={label ?? id}
        aria-orientation={orientation === "vertical" ? "horizontal" : "vertical"}
        aria-controls={paneId(id)}
        {...layout[index]!.line}
      />
    );
  };
  const flexible = layout.findIndex((pane) => !pane.line);
  return (
    <div
      ref={setRoot}
      className={cx("cf-splitter", className)}
      data-density={density}
      data-orientation={orientation}
      data-cf-splitter-managed=""
      {...props}
    >
      {panes.map(({ id, content }, index) => (
        <Fragment key={id}>
          {index > flexible ? line(index) : null}
          <div className="cf-splitter__pane" id={paneId(id)} style={layout[index]!.style as CSSProperties}>
            {content}
          </div>
          {index < flexible ? line(index) : null}
        </Fragment>
      ))}
    </div>
  );
});
