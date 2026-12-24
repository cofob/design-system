import { readdir, readFile } from "node:fs/promises";

const LIST = "virtual:html-example-scripts";
const SCRIPT = "virtual:html-example-script/";
const root = new URL("../src/", import.meta.url);
const directories = ["examples", "templates"];
// Without this suffix, Astro compiles the module as an HTML page.
const SUFFIX = ".js";
const importStatement = /^\s*import\s[\s\S]*?;$/gm;
const importedNames = /^\s*import\s*\{([^}]*)\}/gm;
const moduleScript = /<script type="module">([\s\S]*?)<\/script>/;

/**
 * Bundles the module scripts of the HTML examples and templates, so that the page can run them.
 * `virtual:html-example-scripts` maps each file, such as `examples/Button/basic` or `templates/list`, to a
 * function that loads its module. The default export of that module runs the script. It takes a scope from
 * src/live/scope.ts, which ends what the script starts.
 */
export default function htmlExampleScripts() {
  return {
    name: "html-example-scripts",
    resolveId(id) {
      return id === LIST || id.startsWith(SCRIPT) ? `\0${id}` : undefined;
    },
    async load(id) {
      if (id === `\0${LIST}`) {
        const lists = await Promise.all(
          directories.map(async (directory) => {
            const names = await readdir(new URL(`${directory}/`, root), { recursive: true });
            return names.filter((name) => name.endsWith(".html")).map((name) => `${directory}/${name}`);
          }),
        );
        const files = lists.flat();
        const entries = [];
        for (const file of files.sort()) {
          if (!moduleScript.test(await readFile(new URL(file, root), "utf8"))) continue;
          const key = JSON.stringify(file.slice(0, -".html".length));
          entries.push(`${key}: () => import(${JSON.stringify(SCRIPT + file + SUFFIX)})`);
        }
        return `export default { ${entries.join(", ")} };`;
      }
      if (id.startsWith(`\0${SCRIPT}`)) {
        const file = new URL(id.slice(SCRIPT.length + 1, -SUFFIX.length), root);
        this.addWatchFile(file.pathname);
        const script = (await readFile(file, "utf8")).match(moduleScript)?.[1] ?? "";
        const imports = script.match(importStatement)?.join("\n") ?? "";
        const names = [...imports.matchAll(importedNames)].flatMap(([, list]) =>
          list.split(",").flatMap((name) => name.trim().match(/\w+$/) ?? []),
        );
        const tracked = names
          .map((name) => `const ${name} = scope.track("${name}", imported.${name});`)
          .join(" ");
        return `${imports}
const imported = { ${names.join(", ")} };
export default (scope) => {
  const { setTimeout, setInterval, requestAnimationFrame } = scope.timers;
  ${tracked}
  {${script.replace(importStatement, "")}
  }
};`;
      }
      return undefined;
    },
  };
}
