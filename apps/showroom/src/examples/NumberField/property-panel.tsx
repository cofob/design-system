import { NumberField } from "@cofob/design-system-react";

const position = { X: 1.25, Y: -12.5, Z: 0 };

export function NumberFieldPropertyPanelExample() {
  return (
    <div
      role="group"
      aria-label="Position"
      data-density="dense"
      style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, maxInlineSize: 256 }}
    >
      {Object.entries(position).map(([axis, value]) => (
        <NumberField
          key={axis}
          aria-label={`Position ${axis}`}
          size="sm"
          leading={axis}
          unit="m"
          showStepButtons={false}
          scrub
          calculate
          step={0.1}
          maximumFractionDigits={3}
          defaultValue={value}
        />
      ))}
    </div>
  );
}
