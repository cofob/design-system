"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type {
  ForwardedRef,
  HTMLAttributes,
  ReactElement,
  ReactNode,
  RefAttributes,
  SyntheticEvent,
} from "react";
import {
  boardKeyShortcuts,
  boardLabels,
  createBoardMemory,
  destroyBoard,
  handleBoardEvent,
  updateBoard,
} from "@cofob/design-system-css";
import type {
  BoardColumnModel,
  BoardContext,
  BoardDrag,
  BoardItemModel,
  BoardLabels,
  BoardMove,
} from "@cofob/design-system-css";
import { useMergedRef } from "./client-utils.js";
import { Heading } from "./static.js";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface BoardProps<Item extends BoardItemModel>
  extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  columns: readonly BoardColumnModel<Item>[];
  /** The content of one card. */
  children: (item: Item) => ReactNode;
  /** Lets a person move the cards by dragging, with the keyboard, and with a menu. Change `columns` in it. */
  onMove?: (move: BoardMove) => void;
  /** Text of a column without cards. */
  empty?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<BoardLabels>;
}

function BoardInner<Item extends BoardItemModel>(
  {
    columns,
    children,
    onMove,
    empty,
    headingLevel = 2,
    labels,
    density,
    className,
    ...props
  }: BoardProps<Item>,
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const [memory] = useState(createBoardMemory);
  const statusRef = useRef<HTMLSpanElement>(null);
  const [drag, setDrag] = useState<BoardDrag | null>(null);
  const generatedId = useId();
  const texts = { ...boardLabels, ...labels };

  const context = (): BoardContext => ({
    root: rootRef.current!,
    columns,
    labels: texts,
    drag,
    setDrag,
    onMove: (move) => onMove?.(move),
    // React renders no text here, so it does not overwrite it.
    say: (text) => {
      if (statusRef.current) statusRef.current.textContent = text;
    },
  });
  useEffect(() => updateBoard(context(), memory));
  useEffect(() => () => destroyBoard(memory), [memory]);
  const handle = <Event extends SyntheticEvent>(own: ((event: Event) => void) | undefined) => {
    return (event: Event) => {
      own?.(event);
      if (onMove && !event.defaultPrevented) handleBoardEvent(context(), memory, event.nativeEvent);
    };
  };

  return (
    <div
      {...props}
      ref={setRoot}
      className={cx("cf-board", className)}
      data-density={density}
      data-cf-board-managed="true"
      onClick={handle(props.onClick)}
      onKeyDown={handle(props.onKeyDown)}
      onDragStart={handle(props.onDragStart)}
      onDragOver={handle(props.onDragOver)}
      onDragLeave={handle(props.onDragLeave)}
      onDragEnd={handle(props.onDragEnd)}
      onDrop={handle(props.onDrop)}
    >
      <div className="cf-board__columns">
        {columns.map(({ id, label, items }, index) => (
          <div
            key={id}
            className="cf-board__column"
            data-value={id}
            data-drop={(drag?.move?.column === id && !drag.edge) || undefined}
          >
            <div className="cf-board__header">
              <Heading
                level={headingLevel}
                size="sm"
                className="cf-board__title"
                id={`${generatedId}-${index}`}
              >
                {label}
              </Heading>
              <span className="cf-board__count">{items.length}</span>
            </div>
            <ul className="cf-board__list" role="list" aria-labelledby={`${generatedId}-${index}`}>
              {items.map((item) => (
                <li
                  key={item.id}
                  className="cf-board__card"
                  data-value={item.id}
                  data-dragged={drag?.id === item.id || undefined}
                  data-drop={drag?.edge?.id === item.id ? drag.edge.side : undefined}
                  draggable={onMove ? true : undefined}
                >
                  <div className="cf-board__content">
                    {item.href === undefined ? null : (
                      <a className="cf-board__link" href={item.href} draggable={false}>
                        {item.label}
                      </a>
                    )}
                    {children(item)}
                  </div>
                  {onMove ? (
                    <button
                      type="button"
                      className="cf-board__move"
                      aria-label={texts.move(item.label)}
                      aria-haspopup="menu"
                      aria-keyshortcuts={boardKeyShortcuts}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
            {items.length === 0 && empty ? <p className="cf-board__empty">{empty}</p> : null}
          </div>
        ))}
      </div>
      <div className="cf-board__menu" />
      <span ref={statusRef} className="cf-visually-hidden" aria-live="polite" />
    </div>
  );
}

/** Columns with cards that a person moves. */
export const Board = forwardRef(BoardInner) as <Item extends BoardItemModel>(
  props: BoardProps<Item> & RefAttributes<HTMLDivElement>,
) => ReactElement;
