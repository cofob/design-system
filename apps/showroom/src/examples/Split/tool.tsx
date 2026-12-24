import {
  DropdownMenu,
  Fieldset,
  Grid,
  Inline,
  NumberField,
  SegmentedControl,
  Select,
  Split,
  Stack,
  StatusIndicator,
  Switch,
  Table,
  Text,
  ToggleGroup,
} from "@cofob/design-system-react";
import { Move, RotateCw, Scaling } from "lucide-react";

const objects = [
  { name: "Cube", type: "Mesh", vertices: "8" },
  { name: "Floor", type: "Mesh", vertices: "4" },
  { name: "Key light", type: "Light", vertices: "—" },
  { name: "Camera", type: "Camera", vertices: "—" },
];

export function SplitToolExample() {
  return (
    <Stack density="dense" gap="sm">
      <Inline gap="sm">
        <DropdownMenu
          trigger="File"
          items={[
            { id: "save", label: "Save", shortcut: "mod+s" },
            { id: "export", label: "Export" },
          ]}
        />
        <ToggleGroup
          label="Tool"
          iconOnly
          defaultValue={["move"]}
          items={[
            { value: "move", label: "Move", icon: <Move /> },
            { value: "rotate", label: "Rotate", icon: <RotateCw /> },
            { value: "scale", label: "Scale", icon: <Scaling /> },
          ]}
        />
        <SegmentedControl
          label="Shading"
          labelHidden
          defaultValue="solid"
          options={[
            { value: "wire", label: "Wire" },
            { value: "solid", label: "Solid" },
          ]}
        />
      </Inline>
      <Split
        sidePosition="end"
        sideWidth="15rem"
        gap="sm"
        side={
          <Fieldset label="Cube">
            <Grid columns={2} minColumnWidth="6rem" gap="sm">
              <NumberField label="X" defaultValue={0} />
              <NumberField label="Y" defaultValue={24} />
            </Grid>
            <Select
              label="Material"
              defaultValue="steel"
              options={[
                { value: "steel", label: "Steel" },
                { value: "glass", label: "Glass" },
              ]}
            />
            <Switch label="Visible" defaultChecked />
          </Fieldset>
        }
      >
        <Table label="Objects" minWidth="16rem" headerTone="muted">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Type</th>
              <th scope="col" data-numeric>
                Vertices
              </th>
            </tr>
          </thead>
          <tbody>
            {objects.map((object) => (
              <tr key={object.name}>
                <th scope="row">{object.name}</th>
                <td>{object.type}</td>
                <td data-numeric>{object.vertices}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Split>
      <Inline gap="sm" justify="between">
        <StatusIndicator tone="success">Saved</StatusIndicator>
        <Text tone="muted">4 objects</Text>
      </Inline>
    </Stack>
  );
}
