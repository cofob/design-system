import { ColorField, Slider } from "@cofob/design-system-react";
import type { Material } from "../scene/types";
import { patchMaterial } from "../store/actions";
import { finishEdit, LIVE } from "../store/store";

const sliders = [
  ["roughness", "Roughness"],
  ["metalness", "Metalness"],
  ["emission", "Emission"],
] as const;

export function MaterialFields({ material }: { material: Material }) {
  return (
    <>
      <ColorField
        label="Color"
        size="sm"
        value={material.color}
        onValueChange={(color) => color && patchMaterial(material.id, { color }, LIVE)}
        onValueCommit={finishEdit}
      />
      {sliders.map(([name, label]) => (
        <Slider
          key={name}
          label={label}
          min={0}
          max={1}
          step={0.01}
          value={material[name]}
          showValue
          formatValue={(value) => value.toFixed(2)}
          onValueChange={(value) => patchMaterial(material.id, { [name]: value }, LIVE)}
          onValueCommit={finishEdit}
        />
      ))}
    </>
  );
}
