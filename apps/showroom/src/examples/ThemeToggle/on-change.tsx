import { useState } from "react";
import { Inline, Text, ThemeProvider, ThemeToggle } from "@cofob/design-system-react";
import type { ThemePreference } from "@cofob/design-system-react";

export function ThemeToggleOnChangeExample() {
  const [choice, setChoice] = useState<ThemePreference>();

  return (
    <ThemeProvider onPreferenceChange={setChoice}>
      <Inline>
        <ThemeToggle />
        <Text as="span">Last choice: {choice ?? "none"}</Text>
      </Inline>
    </ThemeProvider>
  );
}
