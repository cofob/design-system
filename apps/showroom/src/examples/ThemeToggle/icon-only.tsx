import { IconButton, ThemeProvider, useTheme } from "@cofob/design-system-react";
import { Moon, Sun } from "lucide-react";

function ThemeIconButton() {
  const { resolvedTheme, setPreference } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <IconButton
      label={`Switch to ${next} theme`}
      icon={next === "light" ? Sun : Moon}
      onClick={() => setPreference(next)}
    />
  );
}

export function ThemeToggleIconOnlyExample() {
  return (
    <ThemeProvider>
      <ThemeIconButton />
    </ThemeProvider>
  );
}
