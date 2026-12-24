import { ThemeProvider, ThemeToggle } from "@cofob/design-system-react";

export function ThemeToggleCycleExample() {
  return (
    <ThemeProvider>
      <ThemeToggle cycle={["light", "dark"]} />
    </ThemeProvider>
  );
}
