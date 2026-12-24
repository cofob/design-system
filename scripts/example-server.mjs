// A Vite server that renders the examples of the showroom on the server.
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { createServer } from "vite";

const showroom = new URL("../apps/showroom/", import.meta.url);

/** Loads one module for each icon. The package entry loads more than a thousand Svelte components. */
const directIconImports = {
  name: "direct-icon-imports",
  enforce: "pre",
  transform(code, id) {
    if (!id.includes("/src/examples/")) return undefined;
    return code.replaceAll(/import \{([^}]+)\} from "@lucide\/svelte";/g, (_statement, names) =>
      names
        .split(",")
        .map((name) => name.trim())
        .map((name) => {
          const icon = name.replaceAll(/(?<=[a-z])(?=[A-Z0-9])/g, "-").toLowerCase();
          return `import ${name} from "@lucide/svelte/icons/${icon}";`;
        })
        .join(" "),
    );
  },
};

/** The plugins see the source of an example before the compilers. */
export function createExampleServer(plugins = []) {
  return createServer({
    appType: "custom",
    configFile: false,
    logLevel: "error",
    optimizeDeps: { noDiscovery: true },
    plugins: [...plugins, directIconImports, svelte({ configFile: false })],
    root: fileURLToPath(showroom),
    server: { hmr: false, middlewareMode: true, watch: null, ws: false },
    // Node cannot load .svelte or .css files, so Vite processes the packages that contain them.
    ssr: { noExternal: [/^@cofob\//, "@lucide/svelte"] },
  });
}
