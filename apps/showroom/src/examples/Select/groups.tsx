import { Select } from "@cofob/design-system-react";

export function SelectGroupsExample() {
  return (
    <Select label="Font" name="font">
      <optgroup label="Sans serif">
        <option value="manrope">Manrope</option>
        <option value="inter">Inter</option>
      </optgroup>
      <optgroup label="Monospace">
        <option value="plex-mono">IBM Plex Mono</option>
      </optgroup>
    </Select>
  );
}
