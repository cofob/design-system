import { libraries } from "../native/api.ts";
import type { NativePage, NativeTab } from "../native/examples.ts";
import { readApis, readPages } from "../native/platforms.ts";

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

const packages: Record<NativeTab, Record<string, string>> = {
  swift: import.meta.glob("../../../../packages/design-system-apple/Sources/**/*.swift", {
    eager: true,
    import: "default",
    query: "?raw",
  }),
  kotlin: import.meta.glob("../../../../packages/design-system-android/*/src/main/kotlin/**/*.kt", {
    eager: true,
    import: "default",
    query: "?raw",
  }),
  csharp: import.meta.glob(
    "../../../../packages/design-system-windows/src/Cofob.DesignSystem.WinUI/**/*.{xaml,cs}",
    { eager: true, import: "default", query: "?raw" },
  ),
  rust: import.meta.glob("../../../../packages/design-system-gpui/src/**/*.rs", {
    eager: true,
    import: "default",
    query: "?raw",
  }),
};

/** The files by their path in the repository. */
const byPath = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([path, text]) => [path.replace(/^(\.\.\/)+/, ""), text]));

const tabs = (Object.keys(sources) as NativeTab[]).map((tab) => {
  const pages = readPages(tab, byPath(sources[tab]));
  const files = new Map([...byPath(packages[tab])].filter(([path]) => !libraries[tab].ignored.test(path)));
  return [tab, { pages, api: readApis(tab, files, pages) }] as const;
});
const native = Object.fromEntries(tabs) as Record<NativeTab, (typeof tabs)[number][1]>;

export const getNativePage = (tab: NativeTab, component: string): NativePage | undefined =>
  native[tab].pages.get(component);

/** The public declarations of a component. Empty if it is only a control of the platform. */
export const getNativeApi = (tab: NativeTab, component: string): string =>
  native[tab].api.get(component) ?? "";
