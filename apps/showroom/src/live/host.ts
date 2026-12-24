import { initDesignSystem } from "@cofob/design-system-css";
import scripts from "virtual:html-example-scripts";
import { createScope } from "./scope";
import type { LiveFramework, LiveHost } from "./types";

export interface LiveHostOptions {
  framework: LiveFramework;
  /** Element whose content is the preview. */
  root: HTMLElement;
  /** Key of the script of the server-rendered HTML example in `virtual:html-example-scripts`. */
  script?: string | undefined;
  /** Set to false when the script starts the controllers. */
  init?: boolean;
  /** Loads a component that gets the example as its `page` prop, for example to add providers. */
  loadWrapper?: () => Promise<unknown>;
}

/** Starts the server-rendered preview and loads the rest only when the visitor uses the code. */
export function createLiveHost(options: LiveHostOptions): LiveHost & { resume(): void } {
  const { framework, root, script, init = true, loadWrapper } = options;
  const scope = createScope();
  let waiting: (() => void) | undefined;
  let runner: Promise<LiveHost> | undefined;

  if (framework === "native") {
    if (init) {
      const controller = initDesignSystem(root);
      scope.add(() => controller.destroy());
    }
    let ended = false;
    scope.add(() => (ended = true));
    void Promise.resolve(scripts[script ?? ""]?.()).then((module) => {
      const start = () => {
        if (ended) return;
        if (module) scope.capture(() => module.default(scope));
        // The tests wait for this.
        root.dataset.ready = "";
      };
      // The scripts search the document, so they wait while their view is not in it.
      if (root.isConnected) start();
      else waiting = start;
    });
  }

  const load = () =>
    (runner ??= import("./runner").then(({ createRunner }) =>
      createRunner(
        framework,
        root,
        () => {
          for (const island of islands) island.dispatchEvent(new CustomEvent("astro:unmount"));
          scope.destroy();
        },
        loadWrapper,
      ),
    ));
  const islands = [...root.querySelectorAll("astro-island")];

  return {
    preload: async (code) => (await load()).preload(code),
    run: async (code, onError) => (await load()).run(code, onError),
    resume() {
      waiting?.();
      waiting = undefined;
    },
  };
}
