import { Inline, Text, ThemeProvider, ThemeToggle } from "@cofob/design-system-react";

export function ThemeProviderExample() {
  return (
    <ThemeProvider defaultPreference="system">
      <Inline gap="md" justify="between">
        <Text as="span">Appearance</Text>
        <ThemeToggle />
      </Inline>
    </ThemeProvider>
  );
}
