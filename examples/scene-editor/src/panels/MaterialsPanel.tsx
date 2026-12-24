import {
  Button,
  FieldLayout,
  IconButton,
  Listbox,
  Panel,
  Splitter,
  TextField,
} from "@cofob/design-system-react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { addMaterial, assignMaterial, patchMaterial, removeMaterial } from "../store/actions";
import { setSizes, useLayout } from "../store/layout";
import { setState, useEditor } from "../store/store";
import { MaterialFields } from "./MaterialFields";

export function MaterialsPanel() {
  const scene = useEditor((state) => state.scene);
  const selection = useEditor((state) => state.selection);
  const selected = useEditor((state) => state.material);
  const { sizes } = useLayout();
  const { materials } = scene;
  const material = materials.find(({ id }) => id === selected)!;
  const users = (id: string) => scene.objects.filter((object) => object.material === id).length;
  const canAssign = scene.objects.some(
    (object) => selection.includes(object.id) && object.material && object.material !== selected,
  );

  return (
    <Panel
      padding="none"
      scrollable={false}
      toolbar={
        <Button size="sm" variant="secondary" disabled={!canAssign} onClick={() => assignMaterial(selected)}>
          Assign to selection
        </Button>
      }
      actions={
        <>
          <IconButton
            size="sm"
            variant="ghost"
            label="Add material"
            icon={Plus}
            onClick={() => addMaterial()}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label="Duplicate material"
            icon={Copy}
            onClick={() => addMaterial(material)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label="Delete material"
            icon={Trash2}
            disabled={materials.length === 1}
            onClick={() => removeMaterial(selected)}
          />
        </>
      }
    >
      <Splitter
        orientation="vertical"
        value={sizes}
        onValueChange={setSizes}
        panes={[
          {
            id: "material-list",
            label: "Height of material list",
            size: "50%",
            min: "20%",
            content: (
              <Listbox
                label="Materials"
                typeahead={false}
                items={materials.map(({ id, name, color, roughness, metalness }) => ({
                  id,
                  label: name,
                  leading: (
                    <span
                      className="material-swatch"
                      data-metal={metalness > 0.5 || undefined}
                      style={{ "--color": color, "--shine": 1 - roughness } as React.CSSProperties}
                    />
                  ),
                  trailing: users(id),
                }))}
                value={[selected]}
                onValueChange={([id]) => id && setState({ material: id })}
                onOpen={assignMaterial}
              />
            ),
          },
          {
            id: "material-fields",
            min: "20%",
            content: (
              <Panel>
                <FieldLayout>
                  <TextField
                    label="Name"
                    size="sm"
                    value={material.name}
                    onChange={(event) => {
                      const name = event.target.value;
                      if (name) patchMaterial(material.id, { name }, `material-name:${material.id}`);
                    }}
                  />
                  <MaterialFields material={material} />
                </FieldLayout>
              </Panel>
            ),
          },
        ]}
      />
    </Panel>
  );
}
