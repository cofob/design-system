import { Bold, Italic, Underline } from "lucide-react";
import { ToggleGroup } from "@cofob/design-system-react";

export function ToggleGroupToolbarExample() {
  return (
    <ToggleGroup
      label="Text format"
      multiple
      iconOnly
      defaultValue={["bold"]}
      items={[
        { value: "bold", label: "Bold", icon: <Bold /> },
        { value: "italic", label: "Italic", icon: <Italic /> },
        { value: "underline", label: "Underline", icon: <Underline /> },
      ]}
    />
  );
}
