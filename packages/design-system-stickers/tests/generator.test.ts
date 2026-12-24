import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { generatePack, itemPositions, validatePacks, writeIndexes } from "../scripts/lib/generator.mjs";

const tgs = path.resolve(
  import.meta.dirname,
  "../../design-system-assets/tests/fixtures/animated_chris_agaddieaah8nsuk.tgs",
);
const emojiPack = { key: "TintEmoji", slug: "tint-emoji", componentPrefix: "TintEmoji", type: "emoji" };
const stickerPack = { key: "Foxes", slug: "foxes", componentPrefix: "Foxes", type: "sticker" };

let root: string;
let options: { root: string; cacheRoot: string };

function ffmpeg(...args: string[]) {
  const result = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { maxBuffer: 8_000_000 });
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return result.stdout;
}

/** Pixels of the first frame. The native VP9 decoder would ignore the alpha layer. */
const decodeVideo = (file: string) =>
  ffmpeg("-c:v", "libvpx-vp9", "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-");

const alphaAt = (pixels: Buffer, size: number, x: number, y: number) => pixels[(y * size + x) * 4 + 3];

/** Writes a download with one file of each format. */
async function writeSource(pack: typeof emojiPack, type: string, size: number) {
  const directory = path.join(options.cacheRoot, pack.slug);
  await mkdir(directory, { recursive: true });
  const circle = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 4}"/></svg>`,
  );
  const webp = await sharp(circle).webp().toBuffer();
  await writeFile(path.join(directory, "1.webp"), webp);
  await copyFile(tgs, path.join(directory, "2.tgs"));
  const png = path.join(directory, "circle.png");
  await sharp(circle).png().toFile(png);
  ffmpeg(
    ...["-loop", "1", "-t", "0.2", "-r", "30", "-i", png, "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p"],
    ...["-auto-alt-ref", "0", "-metadata:s:v:0", "alpha_mode=1", path.join(directory, "3.webm")],
  );
  const item = (id: string, format: string, needsRepainting: boolean) => ({
    id,
    emoji: "🦊",
    format,
    file: `${id}.${format}`,
    needsRepainting,
    sha256: "",
  });
  const link = type === "emoji" ? "addemoji" : "addstickers";
  await writeFile(
    path.join(directory, "pack.json"),
    JSON.stringify({
      version: 1,
      key: pack.key,
      type,
      system: false,
      title: pack.key,
      sourceUrl: `https://t.me/${link}/${pack.key}`,
      items: [item("1", "webp", true), item("2", "tgs", false), item("3", "webm", false)],
    }),
  );
}

const readJson = async (file: string) =>
  JSON.parse(await readFile(path.join(root, "src/generated", file), "utf8"));

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "cf-stickers-"));
  options = { root, cacheRoot: path.join(root, ".cache/telegram") };
  await mkdir(path.join(root, "src"), { recursive: true });
  await Promise.all([writeSource(emojiPack, "emoji", 100), writeSource(stickerPack, "sticker", 512)]);
  await Promise.all([generatePack(emojiPack, options), generatePack(stickerPack, options)]);
  await writeIndexes([emojiPack, stickerPack], options);
});

afterAll(() => rm(root, { force: true, recursive: true }));

it("lists all packs in the index", async () => {
  const catalogs = [await readJson("catalogs/tint-emoji.json"), await readJson("catalogs/foxes.json")];
  expect(await readJson("index.json")).toEqual({ version: 1, packs: catalogs.map(({ pack }) => pack) });
});

describe("emoji pack", () => {
  it("describes each format and keeps the Telegram identifier", async () => {
    const { pack, stickers } = await readJson("catalogs/tint-emoji.json");
    expect(pack).toMatchObject({
      type: "emoji",
      stickerCount: 3,
      sourceUrl: "https://t.me/addemoji/TintEmoji",
    });
    expect(stickers).toMatchObject([
      { kind: "static", customEmojiId: "1", needsRepainting: true, componentName: "TintEmoji001" },
      { kind: "animated", sourceFormat: "tgs", needsRepainting: false },
      { kind: "animated", sourceFormat: "video", needsRepainting: false },
    ]);
    for (const emoji of stickers) {
      expect(emoji).toMatchObject({ type: "emoji", width: 100, height: 100, emoji: "🦊" });
      expect(emoji).not.toHaveProperty("skeletonSvg");
      const content = await readFile(path.join(root, "assets", emoji.assetPath));
      const hash = createHash("sha256").update(content).digest("hex");
      expect(emoji.sha256).toBe(hash);
      expect(emoji.assetPath).toContain(hash.slice(0, 12));
      const source = path.join(
        options.cacheRoot,
        "tint-emoji",
        path.basename(emoji.files.original).replace(/^00(\d)\.original\.\w+/u, "$1"),
      );
      expect(await readFile(path.join(root, "assets", emoji.files.original))).toEqual(await readFile(source));
    }
  });

  it("keeps transparency in the videos and their first frames", async () => {
    const { stickers } = await readJson("catalogs/tint-emoji.json");
    for (const emoji of stickers.slice(1)) {
      const video = decodeVideo(path.join(root, "assets", emoji.assetPath));
      const frame = await sharp(path.join(root, "assets", emoji.firstFrameAssetPath))
        .raw()
        .toBuffer();
      expect(video).toHaveLength(100 * 100 * 4);
      expect(frame).toHaveLength(100 * 100 * 4);
      for (const pixels of [video, frame]) expect(alphaAt(pixels, 100, 1, 1)).toBeLessThan(16);
    }
    const circle = decodeVideo(path.join(root, "assets", stickers[2].assetPath));
    expect(alphaAt(circle, 100, 50, 50)).toBeGreaterThan(240);
  });
});

it("keeps the vector first frame of a sticker inline", async () => {
  const [, vector, video] = (await readJson("catalogs/foxes.json")).stickers;
  expect(vector).toMatchObject({ width: 192, sourceFormat: "tgs" });
  expect(vector.skeletonSvg).toMatch(/^<svg\b/u);
  expect(video.firstFrameAssetPath).toMatch(/^foxes\/003\.first-frame\.[a-f0-9]{12}\.webp$/u);
});

it("writes every format of an item", async () => {
  const [image, vector, video] = (await readJson("catalogs/foxes.json")).stickers;
  expect(Object.keys(image.files)).toEqual(["original", "webp", "jpg"]);
  expect(Object.keys(vector.files)).toEqual(["original", "webm", "animatedWebp", "webp", "jpg", "svg"]);
  expect(Object.keys(video.files)).toEqual(["original", "webm", "animatedWebp", "webp", "jpg"]);
  const metadata = (file: string) => sharp(path.join(root, "assets", file), { animated: true }).metadata();
  expect(await metadata(video.files.animatedWebp)).toMatchObject({
    format: "webp",
    hasAlpha: true,
  });
  expect(await metadata(image.files.jpg)).toMatchObject({ format: "jpeg", width: 192, height: 192 });
  expect(await readFile(path.join(root, "assets", vector.files.svg), "utf8")).toMatch(/^<svg\b/u);
  const { stickers } = await readJson("catalogs/tint-emoji.json");
  expect(stickers[0].files).not.toHaveProperty("jpg");
});

it("keeps the numbers when a file is unavailable", async () => {
  const source = path.join(options.cacheRoot, "foxes", "pack.json");
  const before = await readFile(source, "utf8");
  const manifest = JSON.parse(before);
  delete manifest.items[1].sha256;
  manifest.items[1].unavailable = true;
  await writeFile(source, JSON.stringify(manifest));
  await generatePack(stickerPack, options);
  const { pack, stickers } = await readJson("catalogs/foxes.json");
  expect(pack.stickerCount).toBe(2);
  expect(stickers.map(({ id }: { id: string }) => id)).toEqual(["foxes/001", "foxes/003"]);
  await writeFile(source, before);
  await generatePack(stickerPack, options);
});

it("removes the files of items that a pack no longer has", async () => {
  const source = path.join(options.cacheRoot, "tint-emoji", "pack.json");
  const manifest = JSON.parse(await readFile(source, "utf8"));
  await writeFile(source, JSON.stringify({ ...manifest, items: manifest.items.slice(0, 1) }));
  await generatePack(emojiPack, options);
  await writeIndexes([emojiPack, stickerPack], options);
  expect(await readdir(path.join(root, "assets/tint-emoji"))).toHaveLength(2);
  expect((await readJson("catalogs/tint-emoji.json")).stickers).toHaveLength(1);
  expect((await readdir(path.join(root, "src/generated"))).sort()).toEqual(["catalogs", "index.json"]);
  expect(await readFile(path.join(root, "THIRD_PARTY_NOTICES.md"), "utf8")).toContain("1 emoji\n");
});

it("keeps the current pack when the conversion fails", async () => {
  const before = await readFile(path.join(root, "src/generated/catalogs/foxes.json"), "utf8");
  await writeFile(path.join(options.cacheRoot, "foxes", "2.tgs"), "broken");
  await expect(generatePack(stickerPack, options)).rejects.toThrow("Item 2");
  expect(await readFile(path.join(root, "src/generated/catalogs/foxes.json"), "utf8")).toBe(before);
  expect(await readdir(path.join(root, "assets/foxes"))).toHaveLength(14);
  expect(await readdir(path.join(root, ".cache"))).toEqual(["telegram"]);
});

it("names the standard emoji by code point", () => {
  const items = ["👍", "❤️", "👨‍💻", "❤"].map((emoji) => ({ emoji }));
  expect(itemPositions({ ...emojiPack, naming: "codepoint" }, items)).toEqual([
    "1f44d",
    "2764",
    "1f468_200d_1f4bb",
    "2764_v2",
  ]);
});

it("rejects names that would overwrite other files", () => {
  expect(() => validatePacks([stickerPack, { ...emojiPack, slug: "foxes" }])).toThrow("same slug");
  expect(() => validatePacks([{ ...stickerPack, slug: "../foxes" }])).toThrow("Invalid slug");
  expect(() => validatePacks([{ ...stickerPack, slug: "index" }])).toThrow("reserved");
  expect(() => validatePacks([stickerPack, { ...emojiPack, componentPrefix: "FOXES" }])).toThrow(
    "same componentPrefix",
  );
});
