declare module "virtual:html-example-scripts" {
  import type { Scope } from "./live/scope";

  const scripts: Record<string, () => Promise<{ default: (scope: Scope) => void }>>;
  export default scripts;
}
