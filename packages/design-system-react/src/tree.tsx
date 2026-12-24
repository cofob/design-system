"use client";

import { forwardRef, memo, useEffect, useMemo, useRef, useState } from "react";
import type { HTMLAttributes, MouseEvent, SyntheticEvent } from "react";
import {
  createTreeMemory,
  expandTreeParents,
  getRowTabStop,
  getTreeRows,
  handleTreeEvent,
  hasTreeLinks,
  updateTree,
} from "@cofob/design-system-css";
import type { TreeContext, TreeMemory, TreeMove, TreePlace } from "@cofob/design-system-css";
import { useControllableState, useMergedRef } from "./client-utils.js";
import type { DensityProps, TreeItem } from "./types.js";
import { cx } from "./utils.js";

export interface TreeProps
  extends Omit<HTMLAttributes<HTMLUListElement>, "children" | "defaultValue" | "onChange">, DensityProps {
  /** Accessible name of the tree. */
  label: string;
  items: readonly TreeItem[];
  /** IDs of the selected items. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: readonly string[]) => void;
  /** Lets the user select several items. */
  multiple?: boolean;
  /** IDs of the open items. */
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: readonly string[]) => void;
  /** Runs after Enter or a double click. Without it, both open and close the item. */
  onOpen?: (id: string) => void;
  /** Lets the user change the names with F2 or a double click. */
  onRename?: (id: string, label: string) => void;
  /** ID of the item whose name is edited, or null. */
  renaming?: string | null;
  onRenamingChange?: (id: string | null) => void;
  /** Accessible name of the input for a new name. */
  renameLabel?: string;
  /** Lets the user move items with the pointer or the keyboard. */
  onMove?: (move: TreeMove) => void;
  /** Returns false for a place that is not allowed. */
  canMove?: (move: TreeMove) => boolean;
  /** Runs after a right click or the menu key. The item is selected already. */
  onItemContextMenu?: (id: string, event: MouseEvent) => void;
  /** Set to false to keep the letter keys for shortcuts of the page. */
  typeahead?: boolean;
}

const none: readonly string[] = [];

interface RowProps {
  item: TreeItem;
  level: number;
  position: number;
  size: number;
  expanded: boolean | undefined;
  selected: boolean;
  /** The tree shows the current page and not a selection. */
  links: boolean;
  tabStop: boolean;
  /** Tab reaches the buttons of the row that has the focus. */
  inside: boolean;
  movable: boolean;
  drop: TreePlace | undefined;
  /** Accessible name of the input, if the name is edited. */
  renameLabel: string | undefined;
}

const TreeItemRow = memo(function TreeItemRow({
  item: { id, label, icon, actions = [], disabled = false, muted, href },
  level,
  position,
  size,
  expanded,
  selected,
  links,
  tabStop,
  inside,
  movable,
  drop,
  renameLabel,
}: RowProps) {
  return (
    <div
      className="cf-tree__row"
      role="treeitem"
      data-value={id}
      data-muted={muted || undefined}
      data-drop={drop}
      // The buttons are not a part of the name.
      aria-label={actions.length > 0 || renameLabel ? label : undefined}
      aria-level={level}
      aria-posinset={position}
      aria-setsize={size}
      aria-expanded={expanded}
      aria-selected={links ? undefined : selected}
      aria-current={href !== undefined && selected ? "page" : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={tabStop ? 0 : -1}
      draggable={(movable && !disabled && !renameLabel) || undefined}
    >
      {expanded === undefined ? null : <span className="cf-tree__toggle" aria-hidden="true" />}
      {icon ? (
        <span className="cf-tree__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {renameLabel ? (
        <input className="cf-tree__input" aria-label={renameLabel} defaultValue={label} />
      ) : href === undefined || disabled ? (
        <span className="cf-tree__label">{label}</span>
      ) : (
        <a className="cf-tree__label" href={href} tabIndex={-1}>
          {label}
        </a>
      )}
      {actions.length > 0 ? (
        <span className="cf-tree__actions">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className="cf-tree__action"
              data-active={action.active || undefined}
              aria-label={action.label}
              title={action.label}
              tabIndex={inside ? 0 : -1}
              onClick={action.onSelect}
            >
              {action.icon}
            </button>
          ))}
        </span>
      ) : null}
    </div>
  );
});

/** Nested items that open and close, with selection, new names in place, and moving. */
export const Tree = forwardRef<HTMLUListElement, TreeProps>(function Tree(
  {
    label,
    items,
    value: controlledValue,
    defaultValue = none,
    onValueChange,
    multiple = false,
    expanded: controlledExpanded,
    defaultExpanded = none,
    onExpandedChange,
    onOpen,
    onRename,
    renaming: controlledRenaming,
    onRenamingChange,
    renameLabel = "New name",
    onMove,
    canMove,
    onItemContextMenu,
    typeahead = true,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const memoryRef = useRef<TreeMemory>(null);
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [initialExpanded] = useState(() => expandTreeParents(items, value, defaultExpanded));
  const [expanded, setExpanded] = useControllableState<readonly string[]>({
    value: controlledExpanded,
    defaultValue: initialExpanded,
    onChange: onExpandedChange,
  });
  const [renaming, setRenaming] = useControllableState<string | null>({
    value: controlledRenaming,
    defaultValue: null,
    onChange: onRenamingChange,
  });
  const [focused, setFocused] = useState<string | null>(null);
  const [inside, setInside] = useState(false);
  const [drop, setDrop] = useState<TreeMove | null>(null);

  const open = useMemo(() => new Set(expanded), [expanded]);
  const selected = useMemo(() => new Set(value), [value]);
  const rows = useMemo(() => getTreeRows(items, open), [items, open]);
  const links = useMemo(() => hasTreeLinks(items), [items]);
  const tabStop = getRowTabStop(rows, focused, value)?.id;

  const run = (action: (context: TreeContext, memory: TreeMemory) => void, event?: SyntheticEvent) => {
    memoryRef.current ??= createTreeMemory();
    if (!rootRef.current) return;
    action(
      {
        root: rootRef.current,
        items: items,
        rows,
        value,
        multiple,
        typeahead,
        expanded: open,
        renaming,
        drop,
        setValue,
        setExpanded,
        setFocused,
        setInside,
        setRenaming,
        setDrop,
        onOpen,
        onRename,
        onMove,
        canMove,
        onItemContextMenu: (id) => onItemContextMenu?.(id, event as MouseEvent),
      },
      memoryRef.current,
    );
  };
  useEffect(() => run(updateTree));
  const handle = <Event extends SyntheticEvent>(own: ((event: Event) => void) | undefined) => {
    return (event: Event) => {
      own?.(event);
      if (!event.defaultPrevented)
        run((context, memory) => handleTreeEvent(context, memory, event.nativeEvent), event);
    };
  };

  const renderItems = (siblings: readonly TreeItem[], level: number) =>
    siblings.map((item, index) => {
      const { id, children = none } = item;
      const isOpen = children.length > 0 ? open.has(id) : undefined;
      return (
        <li className="cf-tree__item" role="none" key={id}>
          <TreeItemRow
            item={item}
            level={level}
            position={index + 1}
            size={siblings.length}
            expanded={isOpen}
            selected={selected.has(id)}
            links={links}
            tabStop={id === tabStop}
            inside={inside && id === tabStop}
            movable={onMove !== undefined}
            drop={drop?.target === id ? drop.place : undefined}
            renameLabel={renaming === id ? renameLabel : undefined}
          />
          {isOpen ? (
            <ul className="cf-tree__group" role="group">
              {renderItems(item.children!, level + 1)}
            </ul>
          ) : null}
        </li>
      );
    });

  return (
    <ul
      {...props}
      ref={setRoot}
      role="tree"
      className={cx("cf-tree", className)}
      data-density={density}
      data-cf-tree-managed="true"
      aria-label={label}
      aria-multiselectable={multiple || undefined}
      onClick={handle(props.onClick)}
      onDoubleClick={handle(props.onDoubleClick)}
      onKeyDown={handle(props.onKeyDown)}
      onContextMenu={handle(props.onContextMenu)}
      onFocus={handle(props.onFocus)}
      onBlur={handle(props.onBlur)}
      onDragStart={handle(props.onDragStart)}
      onDragOver={handle(props.onDragOver)}
      onDragLeave={handle(props.onDragLeave)}
      onDragEnd={handle(props.onDragEnd)}
      onDrop={handle(props.onDrop)}
    >
      {renderItems(items, 1)}
    </ul>
  );
});
