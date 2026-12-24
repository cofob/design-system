import { FieldLayout, NumberField, Select, Switch, TextField } from "@cofob/design-system-react";

export function FieldLayoutBasicExample() {
  return (
    <FieldLayout>
      <TextField label="Name" defaultValue="Kitchen" />
      <Select
        label="Room type"
        options={[
          { value: "living", label: "Living" },
          { value: "storage", label: "Storage" },
        ]}
      />
      <NumberField label="Windows" defaultValue={2} min={0} />
      <Switch label="Heating" defaultChecked />
    </FieldLayout>
  );
}
