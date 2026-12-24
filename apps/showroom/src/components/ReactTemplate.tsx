import type { ComponentType } from "react";
import { ThemeProvider, ToastProvider, ToastViewport } from "@cofob/design-system-react";

const modules = import.meta.glob<Record<string, ComponentType>>("../templates/*.tsx", { eager: true });

/** Renders one page from src/templates. Astro cannot hydrate a component that it selects at build time. */
export default function ReactTemplate({ template }: { template: string }) {
  const Page = Object.values(modules[`../templates/${template}.tsx`] ?? {})[0];
  if (!Page) throw new Error(`src/templates/${template}.tsx has no exported component`);
  return (
    <ThemeProvider>
      <ToastProvider>
        <Page />
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  );
}
