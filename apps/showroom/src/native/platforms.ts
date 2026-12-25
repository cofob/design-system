import android from "../data/native/android.json" with { type: "json" };
import differences from "../data/native/examples.json" with { type: "json" };
import gpui from "../data/native/gpui.json" with { type: "json" };
import ios from "../data/native/ios.json" with { type: "json" };
import macos from "../data/native/macos.json" with { type: "json" };
import windows from "../data/native/windows.json" with { type: "json" };
import { readApi, type Owner } from "./api.ts";
import { galleries, type NativeExample, type NativePage, type NativeTab } from "./examples.ts";

export interface NativeState {
  state: "done" | "planned" | "none";
  /** A name in the package. */
  api?: string;
  /** A part of the platform that the theme covers. */
  system?: string;
  styles?: string[];
  note?: string;
  reason?: string;
}

interface Platform {
  title: string;
  states: Record<string, NativeState>;
}

export const platforms = {
  windows: { title: "Windows", states: windows },
  macos: { title: "macOS", states: macos },
  ios: { title: "iOS", states: ios },
  android: { title: "Android", states: android },
  gpui: { title: "gpui", states: gpui },
} as Record<"windows" | "macos" | "ios" | "android" | "gpui", Platform>;

export const nativeTabs: { id: NativeTab; label: string; platforms: Platform[] }[] = [
  { id: "swift", label: "Swift", platforms: [platforms.macos, platforms.ios] },
  { id: "kotlin", label: "Kotlin", platforms: [platforms.android] },
  { id: "csharp", label: "C#", platforms: [platforms.windows] },
  { id: "rust", label: "Rust", platforms: [platforms.gpui] },
];

/** The state of a component in the platforms of a tab, with the notes. The texts have code between backticks. */
export function readState(component: string, tab: NativeTab): string[] {
  const lines = new Map<string, { titles: string[]; text: string; note: string | undefined }>();
  for (const { title, states } of nativeTabs.find(({ id }) => id === tab)!.platforms) {
    const { state, api, system, note, reason } = states[component]!;
    const names = [api, system].filter(Boolean).map((name) => `\`${name}\``);
    const text = { done: names.join(" for "), planned: "planned", none: `not available. ${reason}` }[state];
    const key = `${text} ${note ?? ""}`;
    lines.set(key, { text, note, titles: [...(lines.get(key)?.titles ?? []), title] });
  }
  return [...lines.values()]
    .flatMap(({ titles, text, note }) => [`${titles.join(" and ")}: ${text}`, ...(note ? [note] : [])])
    .map((text) => text.replace(/\.?$/, "."));
}

/** The names of the components that a gallery page is for. */
export const componentsOf = (tab: NativeTab, page: string): string[] =>
  (differences.pages as Partial<Record<NativeTab, Record<string, string[]>>>)[tab]?.[page] ?? [page];

/** The name of the gallery page of a component. */
export const pageOf = (tab: NativeTab, component: string): string =>
  Object.entries((differences.pages as Partial<Record<NativeTab, Record<string, string[]>>>)[tab] ?? {}).find(
    ([, components]) => components.includes(component),
  )?.[0] ?? component;

/** The gallery pages of the components that are done, by the name of the component. */
export function readPages(tab: NativeTab, files: ReadonlyMap<string, string>): Map<string, NativePage> {
  const { platforms } = nativeTabs.find(({ id }) => id === tab)!;
  return new Map(
    [...galleries[tab].read(files)].flatMap(([name, page]) =>
      componentsOf(tab, name)
        .filter((component) => platforms.some(({ states }) => states[component]?.state === "done"))
        .map((component) => [component, page] as const),
    ),
  );
}

/** The public declarations of the components that are done, by the name of the component. */
export function readApis(
  tab: NativeTab,
  files: ReadonlyMap<string, string>,
  pages: ReadonlyMap<string, NativePage>,
): Map<string, string> {
  const { platforms } = nativeTabs.find(({ id }) => id === tab)!;
  const owners = new Map<string, Owner>();
  for (const { states } of platforms)
    for (const [component, { state, api, system }] of Object.entries(states)) {
      if (state !== "done") continue;
      const owner = owners.get(component) ?? {
        api: [],
        system: [],
        examples: (pages.get(component)?.examples ?? [])
          .flatMap(({ code }) => code.map((part) => part.code))
          .join("\n"),
      };
      owners.set(component, {
        ...owner,
        api: [...new Set([...owner.api, ...(api ? [api] : [])])],
        system: [...owner.system, ...(system?.split(", ") ?? [])],
      });
    }
  return readApi(tab, files, owners);
}

/** Puts the examples with a title of the web page first, in the order of the web page. */
export function sortExamples(examples: readonly NativeExample[], titles: readonly string[]): NativeExample[] {
  const position = ({ title }: NativeExample) =>
    titles.includes(title) ? titles.indexOf(title) : titles.length;
  return examples.toSorted((left, right) => position(left) - position(right));
}
