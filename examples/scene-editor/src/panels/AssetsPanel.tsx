import { EmptyState, Panel, SearchField } from "@cofob/design-system-react";
import { Package } from "lucide-react";
import { useState } from "react";
import { KindIcon } from "../parts/kindIcons";
import { prefabs } from "../scene/prefabs";
import { kindLabels } from "../scene/tree";
import { lightKinds, meshKinds, type ObjectKind, type Vec3 } from "../scene/types";
import { addObject, addPrefab } from "../store/actions";

export const ASSET_TYPE = "application/x-scene-asset";

/** Adds a shape, a light, or a prepared group. The names of the prepared groups are their IDs. */
export function addAsset(id: string, position?: Vec3): void {
  const prefab = prefabs.find((entry) => entry.id === id);
  if (prefab) return addPrefab(prefab, position);
  const kind = id as ObjectKind;
  const raised =
    position && kind !== "plane" ? ([position[0], position[1] + 0.5, position[2]] as const) : position;
  addObject(kind, raised);
}

const sections = [
  {
    title: "Shapes and lights",
    assets: [...meshKinds, ...lightKinds].map((kind) => ({
      id: kind as string,
      name: kindLabels[kind],
      detail: "",
      icon: <KindIcon kind={kind} />,
    })),
  },
  {
    title: "Groups",
    assets: prefabs.map(({ id, name, parts }) => ({
      id,
      name,
      detail: `${parts.length} parts`,
      icon: <Package />,
    })),
  },
];

export function AssetsPanel() {
  const [query, setQuery] = useState("");
  const found = sections
    .map(({ title, assets }) => ({
      title,
      assets: assets.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase())),
    }))
    .filter(({ assets }) => assets.length > 0);
  return (
    <Panel
      toolbar={
        <>
          <SearchField
            size="sm"
            aria-label="Search assets"
            placeholder="Search assets"
            value={query}
            onValueChange={setQuery}
          />
        </>
      }
    >
      <div className="assets">
        {found.length === 0 && <EmptyState title="No assets found" />}
        {found.map(({ title, assets }) => (
          <section key={title} aria-label={title}>
            <h2 className="panel__title">{title}</h2>
            <div className="asset-grid">
              {assets.map(({ id, name, detail, icon }) => (
                <button
                  key={id}
                  type="button"
                  className="asset"
                  title={`Add ${name.toLowerCase()}, or drag it into the view`}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(ASSET_TYPE, id);
                    event.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => addAsset(id)}
                >
                  <span aria-hidden="true">{icon}</span>
                  <span>{name}</span>
                  {detail && <small>{detail}</small>}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Panel>
  );
}
