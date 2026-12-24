import { ThemeProvider, ThemeToggle } from "@cofob/design-system-react";

export function ThemeProviderStorageKeyExample() {
  return (
    <ThemeProvider storageKey="notes-theme" defaultPreference="dark">
      <ThemeToggle />
    </ThemeProvider>
  );
}
