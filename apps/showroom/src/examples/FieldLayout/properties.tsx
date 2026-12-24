import {
  Checkbox,
  FieldLayout,
  FieldRow,
  NumberField,
  Panel,
  Select,
  Slider,
} from "@cofob/design-system-react";

export function FieldLayoutPropertiesExample() {
  return (
    <div style={{ inlineSize: "20rem", maxInlineSize: "100%" }}>
      <Panel title="Text box" density="dense">
        <FieldLayout>
          <FieldRow label="Size">
            <NumberField aria-label="Width" defaultValue={320} size="sm" />
            <NumberField aria-label="Height" defaultValue={80} size="sm" />
          </FieldRow>
          <Select label="Align" size="sm" options={[{ value: "start", label: "Start" }]} />
          <Slider label="Opacity" defaultValue={80} />
          <Slider label="Shadow" defaultValue={5} />
          <FieldRow label="State">
            <Checkbox label="Visible" size="sm" defaultChecked />
            <Checkbox label="Locked" size="sm" />
          </FieldRow>
        </FieldLayout>
      </Panel>
    </div>
  );
}
