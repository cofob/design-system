/**
 * Builds the projects in examples/ for the showroom, which shows them at /examples/<name>/.
 *
 * Requires built packages. Each project is built in a copy, so its own dist or build directory stays as it is.
 * The result is in dist/examples. The showroom build copies it. Names as arguments build only these projects.
 */
import { spawn } from "node:child_process";
import { cp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build as bundle } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const output = `${root}dist/examples`;
const work = `${root}dist/examples-work`;
const generated = new Set(["node_modules", "dist", "build", ".svelte-kit", ".astro"]);

const projects = {
  "astro-docs": { command: (base) => ["astro", "build", "--base", base], result: "dist" },
  "cofob-dev": { command: () => ["vite", "build"], result: "build" },
  keyboard: { command: (base) => ["vite", "build", "--base", `${base}/`], result: "dist" },
  messenger: { command: (base) => ["vite", "build", "--base", `${base}/`], result: "dist" },
  observatory: { command: () => ["vite", "build"], result: "build" },
  "react-admin": { command: (base) => ["vite", "build", "--base", `${base}/`], result: "dist" },
  "scene-editor": { command: (base) => ["vite", "build", "--base", `${base}/`], result: "dist" },
  "static-status": { command: () => ["node", "build.mjs"], result: "dist" },
  "sveltekit-settings": { command: () => ["vite", "build"], result: buildServerProject },
  workspace: { command: () => ["vite", "build"], result: "build" },
};

function run([command, ...args], cwd, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        ...env,
        ASTRO_TELEMETRY_DISABLED: "1",
        PATH: `${root}node_modules/.bin:${process.env.PATH}`,
      },
    });
    let log = "";
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (log += chunk));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${basename(cwd)}:\n${log}`))));
  });
}

/**
 * The showroom has only static files. Here the server of a SvelteKit project runs in the page: a script gives it
 * the requests for data, form actions, and endpoints. Each page is also a file, so its address opens directly.
 * The files that the server writes are in sessionStorage. If there are any, or if the address has a query, the
 * server in the page renders the page again.
 */
async function buildServerProject(directory, target, base) {
  const server = `${directory}/.svelte-kit/output/server`;
  await cp(`${directory}/.svelte-kit/output/client`, target, { recursive: true });

  const { Server } = await import(pathToFileURL(`${server}/index.js`));
  const { manifest } = await import(pathToFileURL(`${server}/manifest.js`));
  const endpoints = manifest._.routes.filter((route) => route.endpoint && !route.page);
  const head = `<head><script>(${connectServer})(${JSON.stringify(`${base}/`)},[${endpoints.map(({ pattern }) => pattern)}])</script>`;

  const instance = new Server(manifest);
  await instance.init({ env: {} });
  const origin = "http://localhost";
  const queue = [`${origin}${base}/`];
  for (const address of queue) {
    const url = new URL(address);
    const response = await instance.respond(new Request(url), { getClientAddress: () => "127.0.0.1" });
    if (!response.ok) throw new Error(`${basename(directory)}: ${url.pathname} returned ${response.status}`);
    const html = await response.text();
    for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"#]+)/g)) {
      const link = new URL(href.replaceAll("&amp;", "&"), url);
      const path = `/${link.pathname.slice(base.length + 1)}`;
      if (link.origin !== origin || !link.pathname.startsWith(`${base}/`)) continue;
      if (endpoints.some(({ pattern }) => pattern.test(path)) || queue.includes(link.href)) continue;
      queue.push(link.href);
    }
    if (url.search) continue;
    const folder = `${target}${url.pathname.slice(base.length)}`;
    await mkdir(folder, { recursive: true });
    await writeFile(
      `${folder}/index.html`,
      html.replace("<head>", () => head),
    );
  }

  await bundle({
    stdin: {
      contents: `
        import { Server } from "./index.js";
        import { manifest } from "./manifest.js";
        const server = new Server(manifest);
        const ready = server.init({ env: {} });
        export async function respond(request) {
          await ready;
          // Scripts cannot set these headers on a request.
          const headers = new Headers(request.headers);
          headers.set("origin", location.origin);
          headers.set("cookie", "session=00000000-0000-4000-8000-000000000000");
          const withHeaders = new Proxy(request, {
            get(target, name) {
              if (name === "headers") return headers;
              const value = Reflect.get(target, name, target);
              return typeof value === "function" ? value.bind(target) : value;
            },
          });
          return server.respond(withHeaders, { getClientAddress: () => "127.0.0.1" });
        }`,
      resolveDir: server,
    },
    bundle: true,
    minify: true,
    format: "esm",
    // Not "browser": the packages must resolve to their server code.
    platform: "neutral",
    mainFields: ["module", "main"],
    external: ["node:*"],
    plugins: [
      {
        name: "browser-files",
        setup({ onResolve, onLoad }) {
          onResolve({ filter: /^node:(fs|async_hooks)$/ }, ({ path }) => ({
            path,
            namespace: "browser-files",
          }));
          // SvelteKit and Svelte work without this module if the import fails.
          onLoad({ filter: /async_hooks/, namespace: "browser-files" }, () => ({
            contents: "throw new Error('There is no node:async_hooks in the browser.')",
          }));
          onLoad({ filter: /fs/, namespace: "browser-files" }, () => ({
            contents: `
              const key = (path) => ${JSON.stringify(`${base}/`)} + path;
              export const mkdirSync = () => {};
              export const writeFileSync = (path, text) => sessionStorage.setItem(key(path), text);
              export function readFileSync(path) {
                const text = sessionStorage.getItem(key(path));
                if (text === null) throw Object.assign(new Error("No file " + path), { code: "ENOENT" });
                return text;
              }`,
          }));
        },
      },
    ],
    outfile: `${target}/server.js`,
  });

  /** Runs in the page before all other scripts, because SvelteKit reads window.fetch when it starts. */
  function connectServer(base, endpoints) {
    const respond = async (request) => (await import(`${base}server.js`)).respond(request);
    const isEndpoint = (url) =>
      url.origin === location.origin &&
      url.pathname.startsWith(base) &&
      endpoints.some((pattern) => pattern.test(url.pathname.slice(base.length - 1)));

    document.addEventListener("click", async (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link || !isEndpoint(link)) return;
      event.preventDefault();
      const response = await respond(new Request(link.href));
      const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1];
      const address = URL.createObjectURL(await response.blob());
      const download = Object.assign(document.createElement("a"), { href: address, download: name ?? "" });
      download.click();
      setTimeout(() => URL.revokeObjectURL(address), 60_000);
    });

    const load = window.fetch;
    window.fetch = (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      const isAction = request.method === "POST" && url.pathname.startsWith(base);
      const isData = url.pathname.startsWith(base) && url.pathname.endsWith("__data.json");
      return url.origin === location.origin && (isAction || isData || isEndpoint(url))
        ? respond(request)
        : load(request);
    };

    const hasFiles = Object.keys(sessionStorage).some((key) => key.startsWith(base));
    if (!hasFiles && !location.search) return;
    // The rest of the file becomes text, so the scripts of the old page do not run. No tag closes <plaintext>.
    document.write("<plaintext hidden>");
    void respond(new Request(location.href)).then(async (response) => {
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const styles = [...page.querySelectorAll("link[rel=stylesheet]")].map(
        (link) => new Promise((resolve) => (link.onload = link.onerror = resolve)),
      );
      document.documentElement.lang = page.documentElement.lang;
      document.head.replaceChildren(...page.head.childNodes);
      await Promise.all(styles);
      document.body.replaceWith(page.body);
      // Scripts from DOMParser do not run. Copies of them do.
      for (const script of [...document.scripts]) {
        const copy = document.createElement("script");
        for (const { name, value } of script.attributes) copy.setAttribute(name, value);
        copy.textContent = script.textContent;
        script.replaceWith(copy);
      }
    });
  }
}

async function buildProject(name, { command, result }) {
  const source = `${root}examples/${name}`;
  const directory = `${work}/${name}`;
  const target = `${output}/${name}`;
  const base = `/examples/${name}`;
  await cp(source, directory, {
    recursive: true,
    filter: (path) => !generated.has(basename(path)),
  });
  if (existsSync(`${source}/node_modules`))
    await symlink(`${source}/node_modules`, `${directory}/node_modules`);
  await run(command(base), directory, { BASE_PATH: base });
  if (typeof result === "function") await result(directory, target, base);
  else await cp(`${directory}/${result}`, target, { recursive: true });
}

const { workspaces } = JSON.parse(await readFile(`${root}package.json`, "utf8"));
const selected = process.argv.slice(2);
const names = workspaces
  .flatMap((path) => /^examples\/(.+)$/.exec(path)?.[1] ?? [])
  .filter((name) => existsSync(`${root}examples/${name}`))
  .filter((name) => selected.length === 0 || selected.includes(name));
const unknown = names.filter((name) => !projects[name]);
if (unknown.length > 0) throw new Error(`Add ${unknown.join(", ")} to scripts/build-example-site.mjs.`);

await mkdir(output, { recursive: true });
for (const directory of [output, work])
  for (const name of names) await rm(`${directory}/${name}`, { recursive: true, force: true });
await Promise.all(names.map((name) => buildProject(name, projects[name])));
for (const name of names) await rm(`${work}/${name}`, { recursive: true, force: true });
console.log(`Built ${names.join(", ")} in dist/examples.`);
