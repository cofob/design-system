import { existsSync } from "node:fs";
import { cp, readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";

const projects = new URL("../../../dist/examples/", import.meta.url);
const types = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".json": "application/json",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

/** Serves the built projects of examples/ at /examples/<name>/. `scripts/build-example-site.mjs` builds them. */
export default function exampleProjects() {
  return {
    name: "example-projects",
    hooks: {
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(async (request, response, next) => {
          const path = new URL(request.url, "http://localhost").pathname;
          if (!/^\/examples\/[^/]+\//.test(path)) return next();
          const file = path.slice("/examples/".length) + (path.endsWith("/") ? "index.html" : "");
          const body = await readFile(new URL(`./${file}`, projects)).catch(() => undefined);
          if (!body) return next();
          response.setHeader("content-type", types[extname(file)] ?? "application/octet-stream");
          response.end(body);
        });
      },
      "astro:build:done": async ({ dir, logger }) => {
        if (!existsSync(projects))
          return logger.warn("The example projects are missing. Run `npm run build:example-site` first.");
        await cp(projects, fileURLToPath(new URL("examples/", dir)), { recursive: true });
      },
    },
  };
}
