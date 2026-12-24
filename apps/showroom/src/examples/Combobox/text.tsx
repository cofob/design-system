import { useState } from "react";
import { Combobox, Stack, Text } from "@cofob/design-system-react";

const fonts = [
  { value: "inter", label: "Inter" },
  { value: "manrope", label: "Manrope" },
];

export function ComboboxTextExample() {
  const [text, setText] = useState("man");

  return (
    <Stack gap="sm">
      <Combobox label="Font" options={fonts} inputValue={text} onInputValueChange={setText} />
      <Text>Text: {text}</Text>
    </Stack>
  );
}
