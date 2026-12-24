import { createElement, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { compileModule } from "./compile";
import type { Mount } from "./runner";

/** A component that shows `page`, for example inside providers. */
export type ReactPage = ComponentType<{ page: ComponentType }>;

const isComponent = (value: unknown): value is ComponentType =>
  typeof value === "function" || (typeof value === "object" && value !== null && "$$typeof" in value);

export async function prepare(code: string, wrapper?: unknown): Promise<Mount> {
  const { file, run } = await compileModule(code, ["typescript", "jsx"]);

  const show: Mount = (root, scope, onError) => {
    const exports = run(scope);
    const Example = [exports.default, ...Object.values(exports)].find(isComponent);
    if (!Example) throw new Error("The code exports no component");

    const host = document.createElement("div");
    host.className = "astro-live-host";
    root.append(host);
    let mounting = true;
    let failure: { error: unknown } | undefined;
    let rendered = 0;
    const render = () => {
      rendered = performance.now();
      const props = { key: rendered };
      reactRoot.render(
        wrapper
          ? createElement(wrapper as ReactPage, { ...props, page: Example })
          : createElement(Example, props),
      );
    };
    const reactRoot = createRoot(host, {
      onUncaughtError(error) {
        if (mounting) {
          failure ??= { error };
          return;
        }
        onError(error);
        // React removes the content after an error. Show it again, but not in a loop.
        if (performance.now() - rendered > 1000) queueMicrotask(render);
      },
    });
    scope.add(() => reactRoot.unmount());
    flushSync(render);
    mounting = false;
    if (failure) throw failure.error;
  };
  show.files = [file];
  return show;
}
