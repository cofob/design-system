import {
  Button,
  EmptyState,
  getContextMenuPosition,
  Panel,
  SearchField,
  Tree,
  type TreeItem,
  type TreeMove,
} from "@cofob/design-system-react";
import { Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import type { OpenMenu } from "../Dock";
import { useMemo, useState } from "react";
import { KindIcon } from "../parts/kindIcons";
import { childrenOf, findObject, moveObjects } from "../scene/tree";
import type { Scene, SceneObject } from "../scene/types";
import { patchObjects, select, setLocked, setVisible } from "../store/actions";
import { edit, getState, setState, useEditor } from "../store/store";
import { frameObjects } from "../viewport/controller";

/** Groups with more children start closed, so a large scene is readable. */
const OPEN_LIMIT = 8;

const isOpenAtStart = (scene: Scene, object: SceneObject) =>
  object.parent === null && childrenOf(scene, object.id).length <= OPEN_LIMIT;

const actionsOf = ({ id, name, locked, visible }: SceneObject) => [
  {
    id: "lock",
    label: `${locked ? "Unlock" : "Lock"} ${name}`,
    icon: locked ? <Lock /> : <LockOpen />,
    active: locked,
    onSelect: () => setLocked([id], !locked),
  },
  {
    id: "visible",
    label: `${visible ? "Hide" : "Show"} ${name}`,
    icon: visible ? <Eye /> : <EyeOff />,
    active: !visible,
    onSelect: () => setVisible([id], !visible),
  },
];

function move({ ids, target, place }: TreeMove): void {
  const { frame, scene } = getState();
  const { parent } = findObject(scene, target)!;
  const siblings = childrenOf(scene, parent);
  const next = siblings[siblings.findIndex(({ id }) => id === target) + 1]?.id ?? null;
  edit("Move in tree", (current) =>
    place === "inside"
      ? moveObjects(current, ids, target, null, frame)
      : moveObjects(current, ids, parent, place === "before" ? target : next, frame),
  );
}

export function ScenePanel({ onOpenMenu }: { onOpenMenu: OpenMenu }) {
  const scene = useEditor((state) => state.scene);
  const selection = useEditor((state) => state.selection);
  const [query, setQuery] = useState("");
  /** Groups that a person opened or closed. */
  const [changed, setChanged] = useState<ReadonlyMap<string, boolean>>(new Map());

  const { items, expanded } = useMemo(() => {
    const text = query.trim().toLowerCase();
    const open: string[] = [];
    const visit = (parent: string | null, hidden: boolean): TreeItem[] =>
      childrenOf(scene, parent).flatMap((object) => {
        const muted = hidden || !object.visible;
        const children = visit(object.id, muted);
        if (text && children.length === 0 && !object.name.toLowerCase().includes(text)) return [];
        if (children.length > 0 && (text || (changed.get(object.id) ?? isOpenAtStart(scene, object))))
          open.push(object.id);
        return [
          {
            id: object.id,
            label: object.name,
            icon: <KindIcon kind={object.kind} />,
            muted,
            actions: actionsOf(object),
            ...(children.length > 0 && { children }),
          },
        ];
      });
    return { items: visit(null, false), expanded: open };
  }, [scene, query, changed]);

  function changeExpanded(next: readonly string[]) {
    // During a search, all groups are open.
    if (query.trim()) return;
    const ids = [
      ...next.filter((id) => !expanded.includes(id)).map((id) => [id, true] as const),
      ...expanded.filter((id) => !next.includes(id)).map((id) => [id, false] as const),
    ];
    setChanged((current) => new Map([...current, ...ids]));
  }

  return (
    <Panel
      padding="none"
      toolbar={
        <>
          <SearchField
            size="sm"
            aria-label="Search objects"
            placeholder="Search objects"
            value={query}
            onValueChange={setQuery}
          />
        </>
      }
    >
      {items.length > 0 ? (
        <Tree
          label="Objects"
          multiple
          typeahead={false}
          items={items}
          value={selection}
          onValueChange={(ids) => select(ids)}
          expanded={expanded}
          onExpandedChange={changeExpanded}
          onRename={(id, name) => patchObjects(`Rename ${name}`, [id], () => ({ name }))}
          onOpen={(id) => frameObjects([id])}
          onMove={move}
          onItemContextMenu={(_, event) => {
            event.preventDefault();
            onOpenMenu(getContextMenuPosition(event.nativeEvent));
          }}
        />
      ) : query ? (
        <EmptyState title="No objects found" />
      ) : (
        <EmptyState
          title="No objects"
          action={
            <Button size="sm" variant="secondary" onClick={() => setState({ dialog: "examples" })}>
              Open example
            </Button>
          }
        />
      )}
    </Panel>
  );
}
