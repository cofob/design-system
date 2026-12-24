import { initDesignSystem } from "@cofob/design-system-css";
import type { Scope } from "./scope";
import type { Mount } from "./runner";

const scripts = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const javascriptTypes = new Set([
  "",
  "module",
  "text/javascript",
  "application/javascript",
  "text/ecmascript",
  "application/ecmascript",
]);

/** Reads the attributes as the browser does. Other types, such as JSON, are data and stay in the preview. */
function readScript(attributes: string): { runs: boolean; external: boolean } {
  const template = document.createElement("template");
  template.innerHTML = `<script${attributes}></script>`;
  const script = template.content.querySelector("script")!;
  return {
    runs: javascriptTypes.has(script.type.trim().toLowerCase()),
    external: script.hasAttribute("src"),
  };
}

/** Compiles the scripts of an HTML example. The compiler loads only when there is a script. */
export async function prepare(code: string): Promise<Mount> {
  const markup = code.replaceAll(scripts, (script, attributes: string) =>
    readScript(attributes).runs ? "" : script,
  );
  const sources = [...code.matchAll(scripts)]
    .filter(([, attributes]) => {
      const { runs, external } = readScript(attributes!);
      return runs && !external;
    })
    // The line breaks before the script keep its line numbers.
    .map((match) => {
      const start = match.index + match[0].indexOf(">") + 1;
      return "\n".repeat(code.slice(0, start).split("\n").length - 1) + match[2]!;
    });
  const modules =
    sources.length > 0
      ? await import("./compile").then(({ compileModule }) =>
          Promise.all(sources.map((source) => compileModule(source))),
        )
      : [];
  const startsItself = sources.some((source) => /\binitDesignSystem\s*\(/.test(source));

  const mount: Mount = (root: HTMLElement, scope: Scope) => {
    root.innerHTML = markup;
    if (!startsItself) {
      const controller = initDesignSystem(root);
      scope.add(() => controller.destroy());
    }
    for (const { run } of modules) scope.capture(() => run(scope, scope.track));
  };
  mount.files = modules.map(({ file }) => file);
  return mount;
}
