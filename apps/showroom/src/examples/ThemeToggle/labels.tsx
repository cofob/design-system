import { ThemeProvider, ThemeToggle } from "@cofob/design-system-react";

export function ThemeToggleLabelsExample() {
  return (
    <ThemeProvider>
      <ThemeToggle labels={{ system: "System", light: "Light", dark: "Dark" }} />
    </ThemeProvider>
  );
}
