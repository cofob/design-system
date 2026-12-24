"use client";

import { forwardRef, useCallback, useEffect, useId, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { createTableOfContentsController } from "@cofob/design-system-css";
import type { TableOfContentsItemModel } from "@cofob/design-system-css";
import { useControllableState } from "./client-utils.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export type TableOfContentsItem = TableOfContentsItemModel;

export interface TableOfContentsProps extends HTMLAttributes<HTMLElement>, DensityProps {
  items: readonly TableOfContentsItem[];
  label?: ReactNode;
  /** Controlled current section. Null marks none. */
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
}

function itemIds(items: readonly TableOfContentsItem[]): string[] {
  return items.flatMap((item) => [item.id, ...itemIds(item.children ?? [])]);
}

function ItemList({ items, activeId }: { items: readonly TableOfContentsItem[]; activeId: string | null }) {
  return (
    <ol className="cf-table-of-contents__list">
      {items.map((item) => (
        <li className="cf-table-of-contents__item" key={item.id}>
          <a
            className="cf-table-of-contents__link"
            href={`#${encodeURIComponent(item.id)}`}
            aria-current={item.id === activeId ? "location" : undefined}
          >
            {item.label}
          </a>
          {item.children?.length ? <ItemList items={item.children} activeId={activeId} /> : null}
        </li>
      ))}
    </ol>
  );
}

/** Links to page headings and marks the section being read. The links work without JavaScript. */
export const TableOfContents = forwardRef<HTMLElement, TableOfContentsProps>(function TableOfContents(
  {
    items,
    label = "On this page",
    activeId: controlledActiveId,
    defaultActiveId = null,
    onActiveChange,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [activeId, setActiveId] = useControllableState<string | null>({
    value: controlledActiveId,
    defaultValue: defaultActiveId,
    onChange: onActiveChange,
  });
  const rootRef = useRef<HTMLElement | null>(null);
  const setRoot = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const setActiveIdRef = useRef(setActiveId);
  useEffect(() => {
    setActiveIdRef.current = setActiveId;
  });
  const titleId = useId();
  const sectionKey = JSON.stringify(itemIds(items));

  useEffect(() => {
    if (!rootRef.current) return;
    const controller = createTableOfContentsController(rootRef.current, {
      reflectActive: false,
      onActiveChange: (id) => setActiveIdRef.current(id),
    });
    return () => controller.destroy();
  }, [sectionKey]);

  return (
    <nav
      aria-labelledby={props["aria-label"] ? undefined : titleId}
      {...props}
      ref={setRoot}
      className={cx("cf-table-of-contents", className)}
      data-density={density}
      data-cf-table-of-contents
      data-cf-table-of-contents-managed="true"
    >
      <p className="cf-table-of-contents__title" id={titleId}>
        {label}
      </p>
      <ItemList items={items} activeId={activeId} />
    </nav>
  );
});
