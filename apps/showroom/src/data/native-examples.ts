import type { NativePage, NativeTab } from "../native/examples.ts";
import { readPages } from "../native/platforms.ts";

const sources: Record<NativeTab, Record<string, string>> = {
  swift: import.meta.glob("../../../../packages/design-system-apple/Gallery/Pages/**/*.swift", {
    eager: true,
    import: "default",
    query: "?raw",
  }),
  kotlin: import.meta.glob(
    "../../../../packages/design-system-android/gallery/src/main/kotlin/dev/cofob/design/gallery/pages/**/*.kt",
    { eager: true, import: "default", query: "?raw" },
  ),
  csharp: import.meta.glob("../../../../packages/design-system-windows/gallery/Pages/**/*.{xaml,cs}", {
    eager: true,
    import: "default",
    query: "?raw",
  }),
  rust: import.meta.glob("../../../../packages/design-system-gpui/gallery/src/pages/**/*.rs", {
    eager: true,
    import: "default",
    query: "?raw",
  }),
};

const pages = Object.fromEntries(
  Object.entries(sources).map(([tab, files]) => [
    tab,
    readPages(
      tab as NativeTab,
      new Map(Object.entries(files).map(([path, text]) => [path.replace(/^(\.\.\/)+/, ""), text])),
    ),
  ]),
) as Record<NativeTab, Map<string, NativePage>>;

export const getNativePage = (tab: NativeTab, component: string) => pages[tab].get(component);
