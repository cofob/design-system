import { Combobox } from "@cofob/design-system-react";

const tags = [
  { value: "design", label: "Design" },
  { value: "typography", label: "Typography" },
];

export function ComboboxInputExample() {
  return (
    <Combobox
      label="Tag"
      options={tags}
      defaultInputValue="ty"
      inputProps={{ id: "tag-search", maxLength: 20, spellCheck: false }}
    />
  );
}
