import {
  Badge,
  Button,
  Checkbox,
  ColorField,
  DescriptionList,
  Disclosure,
  FieldLayout,
  FieldRow,
  IconButton,
  Meter,
  NumberField,
  Panel,
  Select,
  Slider,
  Stack,
  TextField,
} from "@cofob/design-system-react";
import { Diamond } from "lucide-react";
import { useState } from "react";
import { ValueField, type ValueFieldProps } from "../parts/ValueField";
import { findTrack, valueAt } from "../scene/animation";
import { childrenOf, isLocked, kindLabels } from "../scene/tree";
import {
  axes,
  isLight,
  MAX_LIGHTS,
  meshKinds,
  properties,
  type Light,
  type MeshKind,
  type Property,
  type Scene,
  type SceneObject,
} from "../scene/types";
import { DEFAULT_SEGMENTS } from "../scene/create";
import { insertKeys, patchObjects, setTransform } from "../store/actions";
import { edit, finishEdit, LIVE, useEditor } from "../store/store";
import { MaterialFields } from "./MaterialFields";

const propertyLabels: Record<Property, string> = {
  position: "Position",
  rotation: "Rotation",
  scale: "Scale",
};
const propertyFields: Record<Property, Pick<ValueFieldProps, "step" | "unit">> = {
  position: { step: 0.1 },
  rotation: { step: 1, unit: "°" },
  scale: { step: 0.05 },
};

function Transform({ scene, objects }: { scene: Scene; objects: readonly SceneObject[] }) {
  const frame = useEditor((state) => state.frame);
  const active = objects.at(-1)!;
  const disabled = objects.every((object) => isLocked(scene, object));
  const ids = objects.filter((object) => !isLocked(scene, object)).map(({ id }) => id);
  return (
    <Disclosure heading="Transform" defaultOpen>
      <FieldLayout>
        {properties.map((property) => {
          const values = objects.map((object) => valueAt(scene, object, property, frame));
          const value = values.at(-1)!;
          return (
            <FieldRow
              key={property}
              label={propertyLabels[property]}
              action={
                <IconButton
                  size="xs"
                  variant="ghost"
                  icon={Diamond}
                  label={`Insert key for ${propertyLabels[property].toLowerCase()}`}
                  tooltip="left"
                  onClick={() => insertKeys([property])}
                />
              }
            >
              {axes.map((axis, index) => {
                const track = findTrack(scene, active.id, `${property}.${axis}`);
                const name = axis.toUpperCase();
                return (
                  <ValueField
                    key={axis}
                    {...propertyFields[property]}
                    aria-label={`${propertyLabels[property]} ${name}`}
                    leading={<span data-axis={name}>{name}</span>}
                    value={value[index]!}
                    mixed={values.some((entry) => entry[index] !== value[index])}
                    disabled={disabled}
                    keyed={
                      track && (track.keys.some((key) => key.frame === Math.round(frame)) ? "key" : "track")
                    }
                    onChange={(next) => setTransform(ids, property, index, next, LIVE)}
                  />
                );
              })}
            </FieldRow>
          );
        })}
      </FieldLayout>
    </Disclosure>
  );
}

function Shape({ objects }: { objects: readonly SceneObject[] }) {
  const active = objects.at(-1)!;
  const ids = objects.map(({ id }) => id);
  return (
    <Disclosure heading="Shape" defaultOpen>
      <FieldLayout>
        <Select
          label="Type"
          size="sm"
          value={active.kind}
          options={meshKinds.map((kind) => ({ value: kind, label: kindLabels[kind] }))}
          onChange={(event) => {
            const kind = event.target.value as MeshKind;
            const round = kind !== "box" && kind !== "plane";
            patchObjects("Change shape", ids, ({ segments, ...object }) => ({
              ...object,
              kind,
              segments: round ? (segments ?? DEFAULT_SEGMENTS) : undefined,
            }));
          }}
        />
        {active.segments !== undefined && (
          <NumberField
            label="Sides"
            size="sm"
            min={3}
            max={96}
            value={active.segments}
            onValueChange={(segments) => {
              if (segments !== null)
                patchObjects("Change sides", ids, () => ({ segments: Math.round(segments) }), LIVE);
            }}
            onValueCommit={finishEdit}
          />
        )}
      </FieldLayout>
    </Disclosure>
  );
}

function LightFields({ object }: { object: SceneObject }) {
  const light = object.light!;
  const change = (part: Partial<Light>) =>
    patchObjects(
      `Change light ${object.name}`,
      [object.id],
      (current) => ({ light: { ...current.light!, ...part } }),
      LIVE,
    );
  return (
    <Disclosure heading="Light" defaultOpen>
      <FieldLayout>
        <ColorField
          label="Color"
          size="sm"
          value={light.color}
          onValueChange={(color) => color && change({ color })}
          onValueCommit={finishEdit}
        />
        <ValueField
          label="Intensity"
          value={light.intensity}
          min={0}
          max={1000}
          onChange={(intensity) => change({ intensity })}
        />
        {object.kind === "point" && (
          <ValueField
            label="Range"
            value={light.range}
            min={0.1}
            max={1000}
            onChange={(range) => change({ range })}
          />
        )}
      </FieldLayout>
    </Disclosure>
  );
}

/** Name, visibility, and place in the tree. The key resets the draft for another object. */
function General({ scene, object }: { scene: Scene; object: SceneObject }) {
  const [name, setName] = useState(object.name);
  const commit = () => {
    if (name.trim() && name !== object.name)
      patchObjects(`Rename ${name.trim()}`, [object.id], () => ({ name: name.trim() }));
    else setName(object.name);
  };
  return (
    <FieldLayout>
      <TextField
        label="Name"
        size="sm"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
      <FieldRow label="State">
        <Checkbox
          size="sm"
          label="Visible"
          checked={object.visible}
          onChange={(event) =>
            patchObjects(`${event.target.checked ? "Show" : "Hide"} ${object.name}`, [object.id], () => ({
              visible: event.target.checked,
            }))
          }
        />
        <Checkbox
          size="sm"
          label="Locked"
          checked={object.locked}
          onChange={(event) =>
            patchObjects(`${event.target.checked ? "Lock" : "Unlock"} ${object.name}`, [object.id], () => ({
              locked: event.target.checked,
            }))
          }
        />
      </FieldRow>
      {object.kind === "group" && (
        <FieldRow label="Contains">{childrenOf(scene, object.id).length} objects</FieldRow>
      )}
    </FieldLayout>
  );
}

function SceneProperties({ scene }: { scene: Scene }) {
  const lights = scene.objects.filter(({ kind }) => isLight(kind)).length;
  const { ambient } = scene;
  const changeAmbient = (part: Partial<Scene["ambient"]>) =>
    edit(
      "Change ambient light",
      (current) => ({ ...current, ambient: { ...current.ambient, ...part } }),
      LIVE,
    );
  return (
    <>
      <Disclosure heading="Scene" defaultOpen>
        <FieldLayout>
          <TextField
            label="Name"
            size="sm"
            value={scene.name}
            onChange={(event) => {
              const name = event.target.value;
              if (name) edit("Rename scene", (current) => ({ ...current, name }), "scene-name");
            }}
          />
          <NumberField
            label="Frames"
            size="sm"
            min={1}
            max={2000}
            value={scene.length}
            onValueChange={(length) => {
              if (length !== null)
                edit("Change length", (current) => ({ ...current, length: Math.round(length) }), LIVE);
            }}
            onValueCommit={finishEdit}
          />
          <Select
            label="Frames per second"
            size="sm"
            value={String(scene.fps)}
            options={[12, 24, 25, 30, 60].map((fps) => ({ value: String(fps), label: String(fps) }))}
            onChange={(event) => {
              const fps = Number(event.target.value);
              edit("Change speed", (current) => ({ ...current, fps }));
            }}
          />
        </FieldLayout>
      </Disclosure>
      <Disclosure heading="Ambient light" defaultOpen>
        <FieldLayout>
          <ColorField
            label="Color"
            size="sm"
            value={ambient.color}
            onValueChange={(color) => color && changeAmbient({ color })}
            onValueCommit={finishEdit}
          />
          <Slider
            label="Intensity"
            min={0}
            max={2}
            step={0.05}
            value={ambient.intensity}
            showValue
            formatValue={(value) => value.toFixed(2)}
            onValueChange={(intensity) => changeAmbient({ intensity })}
            onValueCommit={finishEdit}
          />
        </FieldLayout>
      </Disclosure>
      <Disclosure heading="Contents" defaultOpen>
        <Stack gap="sm">
          <DescriptionList
            layout="side-by-side"
            align="end"
            items={[
              { term: "Objects", description: scene.objects.length },
              { term: "Materials", description: scene.materials.length },
              { term: "Animated channels", description: scene.tracks.length },
            ]}
          />
          <Meter
            label="Lights"
            value={Math.min(lights, MAX_LIGHTS)}
            max={MAX_LIGHTS}
            high={MAX_LIGHTS - 1}
            optimum={0}
            showValue
            valueLabel={`${lights} of ${MAX_LIGHTS}`}
          />
        </Stack>
      </Disclosure>
    </>
  );
}

export function PropertiesPanel() {
  const scene = useEditor((state) => state.scene);
  const selection = useEditor((state) => state.selection);
  const objects = selection.flatMap((id) => scene.objects.find((object) => object.id === id) ?? []);
  const active = objects.at(-1);
  if (!active)
    return (
      <Panel>
        <SceneProperties scene={scene} />
      </Panel>
    );
  const meshes = objects.filter(({ material }) => material !== undefined);
  return (
    <Panel>
      {objects.length > 1 ? (
        <div className="panel__title">
          {objects.length} objects <Badge size="sm">{active.name} is active</Badge>
        </div>
      ) : (
        <General key={`${active.id}:${active.name}`} scene={scene} object={active} />
      )}
      <Transform scene={scene} objects={objects} />
      {meshes.length === objects.length && <Shape objects={meshes} />}
      {active.light && <LightFields key={active.id} object={active} />}
      {active.material && (
        <Disclosure heading="Material" defaultOpen>
          <FieldLayout>
            <Select
              label="Material"
              size="sm"
              value={active.material}
              options={scene.materials.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={(event) => {
                const material = event.target.value;
                patchObjects(
                  "Change material",
                  meshes.map(({ id }) => id),
                  () => ({ material }),
                );
              }}
            />
            <MaterialFields material={scene.materials.find(({ id }) => id === active.material)!} />
          </FieldLayout>
        </Disclosure>
      )}

      <Button size="sm" variant="secondary" fullWidth onClick={() => insertKeys()}>
        Insert keys for all values
      </Button>
    </Panel>
  );
}
