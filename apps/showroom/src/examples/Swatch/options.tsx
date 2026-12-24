import { RadioGroup, Swatch } from "@cofob/design-system-react";

const themes = [
  { value: "paper", name: "Paper", colors: ["#fafafa", "#d4d4d8", "#c2410c"] },
  { value: "night", name: "Night", colors: ["#18181b", "#3f3f46", "#38bdf8"] },
  { value: "forest", name: "Forest", colors: ["#dcfce7", "#166534", "#facc15"] },
];

export function SwatchOptionsExample() {
  return (
    <RadioGroup
      label="Keycaps"
      name="keycaps"
      defaultValue="paper"
      options={themes.map(({ value, name, colors }) => ({
        value,
        label: <Swatch colors={colors}>{name}</Swatch>,
      }))}
    />
  );
}
