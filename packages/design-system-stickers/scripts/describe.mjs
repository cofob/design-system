// Prepares images for people or agents that describe the items, and collects the descriptions.
//
//   node scripts/describe.mjs prepare          write numbered sheets of the items without a description
//   node scripts/describe.mjs check <unit>     check the answers of one unit
//   node scripts/describe.mjs merge            write the checked answers to descriptions/<pack>.json
//
// A unit is a directory in .cache/describe with sheet-NN.jpg, items.txt, and the answers in out-NN.json.
import { spawn } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { descriptionKey, validateDescription } from "./lib/descriptions.mjs";
import { plainEmoji } from "./lib/search-indexes.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const work = path.join(root, ".cache", "describe");
const generated = path.join(root, "src", "generated");
const UNIT_ITEMS = 160;
const PARALLEL = 12;
const LABEL = 26;
// An animation has three frames side by side.
const LAYOUTS = {
  static: { columns: 5, rows: 4, width: 250, height: 250 },
  animated: { columns: 2, rows: 5, width: 630, height: 210 },
};

const readJson = async (file, fallback) => {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (fallback !== undefined && error.code === "ENOENT") return fallback;
    throw error;
  }
};
const descriptionsFile = (slug) => path.join(root, "descriptions", `${slug}.json`);
const number = (value) => String(value).padStart(2, "0");

async function catalogs() {
  const { packs } = await readJson(path.join(generated, "index.json"));
  return Promise.all(packs.map(({ catalogPath }) => readJson(path.join(generated, "catalogs", catalogPath))));
}

async function runAll(items, run) {
  const queue = items.values();
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (const item of queue) await run(item);
    }),
  );
}

// Seven-segment digits, because the system can have no fonts: top, top right, bottom right, bottom, and so on.
const SEGMENTS = ["M2 2h8", "M10 2v8", "M10 10v8", "M2 18h8", "M2 10v8", "M2 2v8", "M2 10h8"];
const DIGITS = ["012345", "12", "01346", "01236", "1256", "02356", "023456", "012", "0123456", "012356"];

function labelImage(label, width) {
  const digits = [...String(label)].map((digit, index) => {
    const path = [...DIGITS[digit]].map((segment) => SEGMENTS[segment]).join("");
    return `<path transform="translate(${6 + index * 17} 3)" d="${path}"/>`;
  });
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${LABEL}"><rect width="100%" height="100%" fill="#111"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round">${digits.join("")}</g></svg>`,
  );
}

let running = 0;
const waiting = [];
/** Limits the number of FFmpeg processes on the computer. */
async function limited(run) {
  if (running >= PARALLEL) await new Promise((resolve) => waiting.push(resolve));
  running += 1;
  try {
    return await run();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

function frames(asset) {
  const { width, height } = LAYOUTS.animated;
  const last = Math.max(0, asset.frameCount - 1);
  const wanted = [0, Math.round(last * 0.35), Math.round(last * 0.7)].map((frame) => `eq(n\\,${frame})`);
  const filter = `select=${wanted.join("+")},scale=${height}:${height},tile=3x1:color=black@0`;
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffmpeg",
      [
        ...[
          "-loglevel",
          "error",
          "-threads",
          "1",
          "-c:v",
          "libvpx-vp9",
          "-i",
          path.join(root, "assets", asset.files.webm),
        ],
        ...["-vf", filter, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-pix_fmt", "rgba", "-"],
      ],
      { stdio: ["ignore", "pipe", "inherit"] },
    );
    const chunks = [];
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(`${asset.id}: FFmpeg code ${code}`));
      else
        resolve(
          sharp(Buffer.concat(chunks))
            .resize(width, height, { fit: "contain", background: "#0000" })
            .png()
            .toBuffer(),
        );
    });
  });
}

function image(asset) {
  if (asset.kind === "animated") return limited(() => frames(asset));
  const { width, height } = LAYOUTS.static;
  return sharp(path.join(root, "assets", asset.files.original))
    .resize(width, height, { fit: "contain", background: "#0000" })
    .png()
    .toBuffer();
}

/** The background is gray, because the images can be white or black. */
async function writeSheet(file, kind, entries) {
  const { columns, width, height } = LAYOUTS[kind];
  const rows = Math.ceil(entries.length / columns);
  const step = [width + 8, height + LABEL + 8];
  const parts = await Promise.all(
    entries.map(async ({ asset, label }, index) => {
      const left = (index % columns) * step[0] + 4;
      const top = Math.floor(index / columns) * step[1] + 4;
      return [
        { input: labelImage(label, width), left, top },
        { input: await image(asset), left, top: top + LABEL },
      ];
    }),
  );
  await sharp({
    create: { width: columns * step[0], height: rows * step[1], channels: 3, background: "#8b9098" },
  })
    .composite(parts.flat())
    .jpeg({ quality: 85 })
    .toFile(file);
}

async function prepare() {
  const names = new Map(
    createRequire(import.meta.url)("emojibase-data/en/data.json").map(({ emoji, label }) => [
      plainEmoji(emoji),
      label,
    ]),
  );
  await rm(work, { force: true, recursive: true });
  const units = [];
  const sheets = [];
  for (const { pack, stickers } of await catalogs()) {
    const known = await readJson(descriptionsFile(pack.slug), {});
    const missing = stickers.filter((asset) => !known[descriptionKey(asset)]);
    const parts = Math.ceil(missing.length / UNIT_ITEMS);
    const size = Math.ceil(missing.length / parts);
    for (let part = 0; part < parts; part += 1) {
      const unit = parts === 1 ? pack.slug : `${pack.slug}.${part + 1}`;
      const entries = missing
        .slice(part * size, (part + 1) * size)
        .toSorted((left, right) => left.kind.localeCompare(right.kind))
        .map((asset, index) => ({ asset, label: index + 1 }));
      const unitSheets = [];
      for (const kind of ["animated", "static"]) {
        const { columns, rows } = LAYOUTS[kind];
        const group = entries.filter(({ asset }) => asset.kind === kind);
        for (let start = 0; start < group.length; start += columns * rows) {
          const sheet = {
            unit,
            kind,
            name: number(unitSheets.length + 1),
            entries: group.slice(start, start + columns * rows),
          };
          unitSheets.push(sheet);
          sheets.push(sheet);
        }
      }
      const directory = path.join(work, unit);
      await mkdir(directory, { recursive: true });
      const lines = unitSheets.flatMap(({ name, entries: group }) => [
        `# sheet-${name}.jpg`,
        ...group.map(({ asset, label }) =>
          `${label} ${asset.emoji} ${names.get(plainEmoji(asset.emoji)) ?? ""}`.trim(),
        ),
      ]);
      await writeFile(path.join(directory, "items.txt"), `${lines.join("\n")}\n`);
      await writeFile(
        path.join(directory, "unit.json"),
        JSON.stringify({
          slug: pack.slug,
          sheets: unitSheets.map(({ name, entries: group }) => ({
            name,
            items: group.map(({ asset, label }) => ({ label, id: asset.id, key: descriptionKey(asset) })),
          })),
        }),
      );
      units.push({
        unit,
        title: pack.title,
        type: pack.type,
        items: entries.length,
        sheets: unitSheets.length,
      });
    }
  }
  await runAll(sheets, ({ unit, name, kind, entries }) =>
    writeSheet(path.join(work, unit, `sheet-${name}.jpg`), kind, entries),
  );
  await writeFile(path.join(work, "units.json"), JSON.stringify(units));
  process.stdout.write(`${units.length} units, ${sheets.length} sheets in ${work}.\n`);
}

/** Returns the answers by item key, and the problems of the unit. */
async function readUnit(unit) {
  const directory = path.join(work, path.basename(unit));
  const { slug, sheets } = await readJson(path.join(directory, "unit.json"));
  const problems = [];
  const answers = {};
  for (const { name, items } of sheets) {
    let out;
    try {
      out = await readJson(path.join(directory, `out-${name}.json`));
    } catch (error) {
      problems.push(`out-${name}.json: ${error.code === "ENOENT" ? "the file is missing" : error.message}`);
      continue;
    }
    for (const { label, key } of items) {
      const errors = validateDescription(out[label]);
      problems.push(...errors.map((error) => `out-${name}.json, item ${label}: ${error}`));
      if (errors.length === 0) answers[key] = out[label];
    }
    const labels = new Set(items.map(({ label }) => String(label)));
    for (const label of Object.keys(out)) {
      if (!labels.has(label)) problems.push(`out-${name}.json: item ${label} is not on this sheet`);
    }
  }
  return { slug, answers, problems };
}

async function check(unit) {
  const { answers, problems } = await readUnit(unit);
  if (problems.length > 0) {
    throw new Error(`${problems.length} problems:\n${problems.slice(0, 40).join("\n")}`);
  }
  process.stdout.write(`OK ${Object.keys(answers).length}\n`);
}

async function merge() {
  const found = new Map();
  for (const { unit } of await readJson(path.join(work, "units.json"))) {
    const { slug, answers } = await readUnit(unit);
    found.set(slug, { ...found.get(slug), ...answers });
  }
  await mkdir(path.join(root, "descriptions"), { recursive: true });
  let missing = 0;
  let total = 0;
  for (const { pack, stickers } of await catalogs()) {
    const known = { ...(await readJson(descriptionsFile(pack.slug), {})), ...found.get(pack.slug) };
    const entries = stickers.map((asset) => [descriptionKey(asset), known[descriptionKey(asset)]]);
    total += entries.length;
    missing += entries.filter(([, value]) => !value).length;
    const lines = [...new Map(entries.filter(([, value]) => value))].map(
      ([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`,
    );
    if (lines.length > 0) await writeFile(descriptionsFile(pack.slug), `{\n${lines.join(",\n")}\n}\n`);
  }
  process.stdout.write(`${total - missing} of ${total} items have a description.\n`);
}

const [command, unit] = process.argv.slice(2);
const commands = { prepare, check: () => check(unit), merge };
try {
  if (!commands[command] || (command === "check" && !unit))
    throw new Error("Use prepare, check <unit>, or merge.");
  await commands[command]();
} catch (error) {
  process.stderr.write(`describe: ${error.message}\n`);
  process.exitCode = 1;
}
