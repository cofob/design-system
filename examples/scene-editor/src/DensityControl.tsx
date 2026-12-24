import { SegmentedControl } from "@cofob/design-system-react";
import { densities, setDensity, useDensity, type DensityName } from "./store/density";

/** Changes the density of the complete editor. The Density menu has the same choice. */
export function DensityControl() {
  const density = useDensity();
  return (
    <SegmentedControl
      size="sm"
      label="Density"
      labelHidden
      options={densities.map((value) => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }))}
      value={density}
      onValueChange={(value) => setDensity(value as DensityName)}
    />
  );
}
