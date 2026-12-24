import { useState } from "react";
import { Button, Inline, ThemeProvider, ThemeToggle } from "@cofob/design-system-react";
import type { ThemePreference } from "@cofob/design-system-react";

export function ThemeProviderControlledExample() {
  const [preference, setPreference] = useState<ThemePreference>("system");

  return (
    <ThemeProvider preference={preference} onPreferenceChange={setPreference}>
      <Inline gap="sm">
        <ThemeToggle />
        <Button variant="secondary" onClick={() => setPreference("system")}>
          Reset theme
        </Button>
      </Inline>
    </ThemeProvider>
  );
}
