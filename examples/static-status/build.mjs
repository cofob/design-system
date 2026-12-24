// Writes the pages from data/*.json to dist/ and copies the scripts and the design system. Nothing is compiled.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { getThemeScript } from "@cofob/design-system-css";
import { createFeed } from "./feed.mjs";
import { adminPage, historyPage, servicePage, startPage } from "./pages.mjs";
import { getServices } from "./site/js/model.js";

const designSystem = new URL(".", import.meta.resolve("@cofob/design-system-css"));

process.chdir(import.meta.dirname);
const readData = async (name) => JSON.parse(await readFile(`data/${name}.json`, "utf8"));
const write = async (path, content) => {
  await mkdir(dirname(`dist/${path}`), { recursive: true });
  await writeFile(`dist/${path}`, String(content));
};

/** The sample data ends on a fixed day. This moves all dates, so the sample ends now. Real data does not need it. */
function moveDates(value, offset) {
  if (Array.isArray(value)) return value.map((item) => moveDates(item, offset));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      /At$|^at$/.test(key) && item
        ? new Date(Date.parse(item) + offset).toISOString()
        : moveDates(item, offset),
    ]),
  );
}

const sample = {
  ...(await readData("services")),
  incidents: await readData("incidents"),
  maintenance: await readData("maintenance"),
};
const MINUTE = 60_000;
const now = Math.floor(Date.now() / MINUTE) * MINUTE;
const status = moveDates(sample, now - Date.parse(sample.updatedAt));
const view = { status, now, timeZone: "UTC" };

await rm("dist", { recursive: true, force: true });
await cp("site", "dist", { recursive: true });
await cp(designSystem, "dist/design-system", { recursive: true });
await write("theme.js", getThemeScript());
await write("status.json", JSON.stringify(status));
await write("feed.xml", createFeed(status, process.env.SITE_URL ?? "https://status.example.com/"));
await write("index.html", startPage({ ...view, root: "./" }));
await write("history/index.html", historyPage({ ...view, root: "../" }));
await write("admin/index.html", adminPage({ ...view, root: "../" }));
for (const service of getServices(status))
  await write(`services/${service.id}/index.html`, servicePage({ ...view, service, root: "../../" }));
