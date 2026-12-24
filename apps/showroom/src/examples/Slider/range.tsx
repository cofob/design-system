import { Slider } from "@cofob/design-system-react";

export function SliderRangeExample() {
  return (
    <Slider
      label="Image quality"
      name="quality"
      defaultValue={80}
      min={10}
      max={100}
      step={10}
      formatValue={(value) => `${value}%`}
      hint="A lower quality makes smaller files."
    />
  );
}
