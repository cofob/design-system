import type { ComponentType } from "react";

const modules = import.meta.glob<Record<string, ComponentType>>("../examples/*/*.tsx", { eager: true });

/** Renders one file from src/examples. Astro cannot hydrate a component that it selects at build time. */
export default function ReactExample({ example }: { example: string }) {
  const Example = Object.values(modules[`../examples/${example}.tsx`] ?? {})[0];
  if (!Example) throw new Error(`src/examples/${example}.tsx has no exported component`);
  return <Example />;
}
