import { useState } from "react";
import { Combobox, Stack, Text } from "@cofob/design-system-react";

const languages = [
  { value: "en", label: "English" },
  { value: "et", label: "Estonian" },
  { value: "fi", label: "Finnish" },
];

export function ComboboxControlledExample() {
  const [language, setLanguage] = useState("en");

  return (
    <Stack gap="sm">
      <Combobox label="Language" options={languages} value={language} onValueChange={setLanguage} />
      <Text>Code: {language}</Text>
    </Stack>
  );
}
