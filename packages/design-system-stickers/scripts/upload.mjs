// Uploads the media, the indexes, and the catalog page of the generated packs to the R2 bucket.
//
//   node scripts/upload.mjs            upload the files that the bucket does not have
//   node scripts/upload.mjs --exclude pack/001    leave an item out of the public files
//   node scripts/upload.mjs --check    fail when a file of the catalogs is not public
//
// The upload needs rclone with a remote named r2, see docs/OPERATIONS.md.
// File names contain a content hash, so a file never changes and old files stay for old package versions.
import { spawnSync } from "node:child_process";
import { access, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { buildSite } from "./build-site.mjs";

const BUCKET = "sticks";
const BASE_URL = "https://sticks.cfb.wtf";
const PARALLEL_REQUESTS = 64;
const IMMUTABLE = "public, max-age=31536000, immutable";
const TYPES = {
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".tgs": "application/x-tgsticker",
  ".webm": "video/webm",
  ".webp": "image/webp",
};

const root = fileURLToPath(new URL("../", import.meta.url));
const assetsRoot = path.join(root, "assets");
const CATALOG_CACHE = "public, max-age=300";

/** The media of the public catalogs. Items with the mark review are not in them, so nothing uploads their files. */
export async function mediaPaths(directory) {
  const paths = [];
  for (const file of await readdir(directory)) {
    if (file === "index.json") continue;
    const { stickers } = JSON.parse(await readFile(path.join(directory, file), "utf8"));
    for (const { files } of stickers) paths.push(...Object.values(files));
  }
  return paths;
}

/** Paths that the public host does not have. */
export async function missingPaths(paths, request = fetch) {
  const missing = [];
  const queue = paths.values();
  await Promise.all(
    Array.from({ length: PARALLEL_REQUESTS }, async () => {
      for (const assetPath of queue) {
        const response = await request(`${BASE_URL}/${assetPath}`, { method: "HEAD" });
        if (response.status === 404) missing.push(assetPath);
        else if (!response.ok) throw new Error(`${BASE_URL}/${assetPath}: status ${response.status}`);
      }
    }),
  );
  return missing.sort();
}

function rclone(args, options) {
  const { status, error, stdout } = spawnSync("rclone", args, {
    encoding: "utf8",
    maxBuffer: 1024 ** 3,
    stdio: ["ignore", "pipe", "inherit"],
    ...options,
  });
  if (error || status !== 0) throw error ?? new Error(`rclone stopped with code ${status}.`);
  return stdout;
}

/** Uploads files below the directory to the same paths in the bucket. */
async function put(directory, paths, contentType, cacheControl) {
  if (paths.length === 0) return;
  const work = await mkdtemp(path.join(tmpdir(), "cf-stickers-"));
  try {
    const list = path.join(work, "files.txt");
    await writeFile(list, paths.join("\n"));
    rclone(
      [
        ...["copy", directory, `r2:${BUCKET}`, "--files-from-raw", list, "--no-traverse", "--ignore-times"],
        ...["--transfers", String(PARALLEL_REQUESTS), "--checkers", String(PARALLEL_REQUESTS)],
        ...[
          "--s3-no-check-bucket",
          "--s3-no-head",
          "--stats",
          "15s",
          "--stats-one-line",
          "--log-level",
          "NOTICE",
        ],
        ...["--stats-log-level", "NOTICE"],
        ...["--header-upload", `Content-Type: ${contentType}`],
        ...["--header-upload", `Cache-Control: ${cacheControl}`],
      ],
      { stdio: "inherit" },
    );
  } finally {
    await rm(work, { force: true, recursive: true });
  }
}

async function main() {
  const { values } = parseArgs({
    options: { check: { type: "boolean" }, exclude: { type: "string", multiple: true } },
  });
  const { output, catalogs, indexes } = await buildSite(undefined, values.exclude);
  const paths = await mediaPaths(path.join(output, "catalogs"));
  if (values.check) {
    const missing = await missingPaths(paths);
    if (missing.length > 0) throw new Error(`${missing.length} files are missing:\n${missing.join("\n")}`);
    process.stdout.write(`${BASE_URL} has all ${paths.length} files.\n`);
    return;
  }

  const uploaded = new Set(
    rclone(["lsf", `r2:${BUCKET}`, "--recursive", "--files-only", "--fast-list"]).split("\n"),
  );
  const files = paths.filter((file) => !uploaded.has(file));
  for (const file of files) {
    await access(path.join(assetsRoot, file)).catch(() => {
      throw new Error(`${file} does not exist here and is not in the bucket. Import its pack again.`);
    });
  }
  for (const [extension, type] of Object.entries(TYPES)) {
    await put(
      assetsRoot,
      files.filter((file) => file.endsWith(extension)),
      type,
      IMMUTABLE,
    );
  }
  // Last, so that a public catalog never names a file that is not there yet.
  await put(output, catalogs, "application/json", CATALOG_CACHE);
  // After the catalogs, for the same reason. The page is the last file.
  await put(output, indexes, "application/json", CATALOG_CACHE);
  await put(output, ["llms.txt"], "text/plain; charset=utf-8", CATALOG_CACHE);
  await put(output, ["index.html"], "text/html; charset=utf-8", CATALOG_CACHE);
  process.stdout.write(`Uploaded ${files.length} media files and ${catalogs.length} catalogs.\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    process.stderr.write(`upload: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
