import { clearToasts } from "@cofob/design-system-svelte";
import { decode } from "@jridgewell/sourcemap-codec";
import { flushSync, mount, unmount, type Component } from "svelte";
import { compile } from "svelte/compiler";
import { compileModule } from "./compile";
import type { Mount } from "./runner";

let count = 0;

/** A component that shows `page`, for example inside providers. */
export type SveltePage = Component<{ page: Component }>;

export async function prepare(code: string, wrapper?: unknown): Promise<Mount> {
  const styleId = `live-style-${++count}`;
  const { js } = compile(code, {
    css: "injected",
    cssHash: () => styleId,
    dev: false,
    filename: "Example.svelte",
    generate: "client",
  });
  const lines = decode(js.map.mappings as string);
  const { file, run } = await compileModule(js.code);

  const show: Mount = (root, scope) => {
    // The toasts of Svelte are outside the components, so they do not end with the old example.
    clearToasts();
    const Example = run(scope).default as Component;
    const host = document.createElement("div");
    host.className = "astro-live-host";
    root.append(host);
    scope.add(() => document.getElementById(styleId)?.remove());
    const instance = wrapper
      ? mount(wrapper as SveltePage, { target: host, props: { page: Example } })
      : mount(Example, { target: host });
    scope.add(() => void unmount(instance));
    flushSync();
  };
  show.files = [file];
  show.sourceLine = (line, column) => {
    const segments = (lines[line - 1] ?? []).filter((segment) => segment.length > 1);
    const segment = segments.findLast(([start]) => start < column) ?? segments[0];
    return segment?.[2] === undefined ? undefined : segment[2] + 1;
  };
  return show;
}
