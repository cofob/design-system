import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import packList from "../scripts/packs.json" with { type: "json" };
import { componentModule, componentTypes, metadataModule, metadataTypes } from "../scripts/lib/sources.mjs";
import { copyStickers } from "../src/copy.js";
import { packs } from "../src/index.js";
import { createAnimatedEmojiComponent, createStaticEmojiComponent } from "../src/react-emoji-runtime.js";
import { createAnimatedStickerComponent, createStaticStickerComponent } from "../src/react-runtime.js";
import * as svelteRuntime from "../src/svelte/runtime.js";
import type {
  AnimatedEmojiAsset,
  AnimatedStickerAsset,
  EmojiAsset,
  StaticEmojiAsset,
  StaticStickerAsset,
  StickerAsset,
  StickerPack,
} from "../src/types.js";

const packageRoot = path.resolve(import.meta.dirname, "..");
const generated = path.join(packageRoot, "src/generated");
const base = "https://sticks.cfb.wtf";

interface PackCatalog {
  version: 1;
  pack: StickerPack;
  stickers: (StickerAsset | EmojiAsset)[];
}

const catalogs = await Promise.all(
  packs.map(
    async ({ catalogPath }) =>
      JSON.parse(await readFile(path.join(generated, "catalogs", catalogPath), "utf8")) as PackCatalog,
  ),
);
const entries = catalogs.flatMap((catalog) => catalog.stickers);
const item = <Asset>(id: string) => entries.find((entry) => entry.id === id) as Asset;
const animatedChris001Sticker = item<AnimatedStickerAsset>("animated-chris/001");
const phSilver001Sticker = item<StaticStickerAsset>("ph-silver/001");
const vibeFlag001Sticker = item<AnimatedStickerAsset>("vibe-flag/001");

describe("published catalogs", () => {
  it("contains every configured pack", async () => {
    expect(packs.map(({ slug }) => slug)).toEqual(packList.map(({ slug }) => slug));
    expect((await readdir(path.join(generated, "catalogs"))).sort()).toEqual(
      packs.map(({ catalogPath }) => catalogPath).sort(),
    );
    expect(JSON.parse(await readFile(path.join(generated, "index.json"), "utf8"))).toEqual({
      version: 1,
      packs,
    });
    for (const [index, { version, pack, stickers }] of catalogs.entries()) {
      expect(version).toBe(1);
      expect(pack).toEqual(packs[index]);
      expect(stickers).toHaveLength(pack.stickerCount);
      expect(stickers.every((sticker) => sticker.pack === pack.key)).toBe(true);
      expect(pack.sourceUrl).toMatch(/^https:\/\/t\.me\/add(?:stickers|emoji)\/\w+$/u);
    }
    expect(new Set(entries.map((sticker) => sticker.id)).size).toBe(entries.length);
    expect(new Set(entries.map((sticker) => sticker.componentName.toLowerCase())).size).toBe(entries.length);
  });

  it("keeps a safe inline first frame, or the path of a WebP first frame", () => {
    for (const asset of entries) {
      expect(asset.assetPath).toContain(`.${asset.sha256.slice(0, 12)}.`);
      const formats = ["original", "webp"];
      if (!("needsRepainting" in asset && asset.needsRepainting)) formats.push("jpg");
      if (asset.kind === "animated") formats.push("webm", "animatedWebp");
      if (asset.kind === "animated" && asset.sourceFormat === "tgs") formats.push("svg");
      expect(Object.keys(asset.files).sort()).toEqual(formats.sort());
      expect(Object.values(asset.files)).toContain(asset.assetPath);
      if (asset.kind === "static") continue;
      if ("skeletonSvg" in asset) {
        expect(asset.skeletonSvg).toMatch(/^<svg\b/u);
        expect(asset.skeletonSvg).not.toMatch(
          /<(?:script|foreignObject|image|audio|video|iframe|object|embed|a)\b/iu,
        );
        expect(asset.skeletonSvg).not.toMatch(/\son\w+=|(?:javascript:|data:)|url\((?!['"]?#)/iu);
        expect(asset.skeletonSvg).not.toMatch(/href="(?!#)/iu);
      } else {
        expect(asset.firstFrameAssetPath).toMatch(/\.first-frame\.[a-f0-9]{12}\.webp$/u);
      }
    }
  });

  it("generates one constant, one component, and one type for every asset", () => {
    const names = entries.map(({ componentName }) => componentName);
    const exports = (source: string) =>
      [...source.matchAll(/^ *export const (\w+)/gmu)].map((match) => match[1]);
    const modules = catalogs.map(({ pack, stickers }) =>
      componentModule(pack.slug, stickers, () => "runtime"),
    );
    expect(exports(modules.join(""))).toEqual(names);
    for (const framework of ["react", "svelte"])
      expect(exports(componentTypes(catalogs, "stickers", framework))).toEqual(names);
    expect(exports(metadataTypes(catalogs, "stickers"))).toEqual(
      exports(catalogs.map(({ stickers }) => metadataModule(stickers)).join("")),
    );
  });
});

describe("cf-stickers copy", () => {
  it("downloads one pack, checks the hashes, and keeps complete files", async () => {
    const outputDir = await mkdtemp(path.join(tmpdir(), "cf-stickers-copy-"));
    const requests: string[] = [];
    // The hash in the file name cannot match this content.
    const request = async (url: string | URL | Request) => {
      requests.push(String(url));
      return new Response("other content");
    };
    const readPack = async (slug: string) => catalogs.find(({ pack }) => pack.slug === slug)!.stickers;
    try {
      await expect(copyStickers({ outputDir, packs: ["missing"], request, readPack })).rejects.toThrow(
        "Unknown packs",
      );
      await expect(copyStickers({ outputDir, packs: ["vibe-flag"], request, readPack })).rejects.toThrow(
        "does not match its hash",
      );
      expect(requests.every((url) => url.startsWith(`${base}/vibe-flag/`))).toBe(true);
      // The error stops the other downloads: the pack has 96 files with some attempts for each.
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(new Set(requests).size).toBeLessThan(96);
      expect(await readdir(outputDir)).toEqual([]);
    } finally {
      await rm(outputDir, { force: true, recursive: true });
    }
  });
});

describe("generated framework wrappers", () => {
  it("renders React static and SVG-only animated stickers with required alt text", () => {
    const StaticSticker = createStaticStickerComponent(phSilver001Sticker);
    const AnimatedSticker = createAnimatedStickerComponent(animatedChris001Sticker);
    const staticHtml = renderToStaticMarkup(createElement(StaticSticker, { alt: "Silver fox reaction" }));
    const animatedHtml = renderToStaticMarkup(
      createElement(AnimatedSticker, { alt: "Chris reaction", playback: "static" }),
    );
    expect(staticHtml).toContain(`src="${base}/ph-silver/`);
    expect(staticHtml).toContain('alt="Silver fox reaction"');
    expect(animatedHtml).toContain("cf-animated-sticker__skeleton");
    expect(animatedHtml).toContain("<svg");
    expect(animatedHtml).not.toContain("<video");

    const VideoSticker = createAnimatedStickerComponent(vibeFlag001Sticker);
    const videoFirstFrameHtml = renderToStaticMarkup(
      createElement(VideoSticker, { alt: "Vibe flag", playback: "static" }),
    );
    expect(videoFirstFrameHtml).toContain("first-frame");
    expect(videoFirstFrameHtml).toContain("<img");
    expect(videoFirstFrameHtml).not.toContain("<svg");
    expect(videoFirstFrameHtml).not.toContain("<video");
  });

  it("renders equivalent Svelte wrappers during SSR", () => {
    const staticHtml = render(svelteRuntime.createStaticStickerComponent(phSilver001Sticker), {
      props: { alt: "Silver fox reaction" },
    }).body;
    const animatedHtml = render(svelteRuntime.createAnimatedStickerComponent(animatedChris001Sticker), {
      props: { alt: "Chris reaction", playback: "static" },
    }).body;
    expect(staticHtml).toContain(`src="${base}/ph-silver/`);
    expect(staticHtml).toContain('alt="Silver fox reaction"');
    expect(animatedHtml).toContain("cf-animated-sticker__skeleton");
    expect(animatedHtml).toContain("<svg");
    expect(animatedHtml).not.toContain("<video");

    const videoFirstFrameHtml = render(svelteRuntime.createAnimatedStickerComponent(vibeFlag001Sticker), {
      props: { alt: "Vibe flag", playback: "static" },
    }).body;
    expect(videoFirstFrameHtml).toContain("first-frame");
    expect(videoFirstFrameHtml).toContain("<img");
    expect(videoFirstFrameHtml).not.toContain("<svg");
    expect(videoFirstFrameHtml).not.toContain("<video");
  });
});

describe("emoji wrappers", () => {
  const common = {
    type: "emoji" as const,
    index: 1,
    componentName: "TintEmoji001",
    emoji: "🦊",
    pack: "TintEmoji",
    packTitle: "Tint",
    sourceUrl: "https://t.me/addemoji/TintEmoji",
    customEmojiId: "1",
    needsRepainting: true,
    width: 100 as const,
    height: 100 as const,
    files: { original: "tint-emoji/original.webp", webp: "tint-emoji/001.webp" },
    sha256: "",
  };
  const staticEmoji: StaticEmojiAsset = {
    ...common,
    id: "tint-emoji/001",
    kind: "static",
    mediaType: "image/webp",
    assetPath: "tint-emoji/001.webp",
  };
  const animatedEmoji: AnimatedEmojiAsset = {
    ...common,
    id: "tint-emoji/002",
    kind: "animated",
    mediaType: "video/webm",
    sourceFormat: "tgs",
    assetPath: "tint-emoji/002.webm",
    firstFrameAssetPath: "tint-emoji/002.first-frame.webp",
    fps: 60,
    frameCount: 60,
    duration: 1,
  };
  const react = (props: Record<string, unknown>) => [
    renderToStaticMarkup(createElement(createStaticEmojiComponent(staticEmoji), props)),
    renderToStaticMarkup(createElement(createAnimatedEmojiComponent(animatedEmoji), props)),
  ];
  const svelte = (props: Record<string, unknown>) => [
    render(svelteRuntime.createStaticEmojiComponent(staticEmoji), { props }).body,
    render(svelteRuntime.createAnimatedEmojiComponent(animatedEmoji), { props }).body,
  ];

  for (const [adapter, renderEmoji] of Object.entries({ react, svelte })) {
    it(`uses the Unicode emoji, the media host, and the text color in ${adapter}`, () => {
      const [image, video] = renderEmoji({});
      expect(image).toContain('alt="🦊"');
      expect(image).toContain(`src="${base}/tint-emoji/001.webp"`);
      expect(video).toContain('aria-label="🦊"');
      expect(video).toContain(`src="${base}/tint-emoji/002.first-frame.webp"`);
      expect(video).toContain(`data-cf-animated-sticker-src="${base}/tint-emoji/002.webm"`);
      for (const html of [image, video]) expect(html).toContain('data-repaint="true"');
    });

    it(`accepts another host, name, and color in ${adapter}`, () => {
      const html = renderEmoji({ alt: "fox", assetBaseUrl: "/emoji/", repaint: false });
      for (const value of html) {
        expect(value).toContain('"fox"');
        expect(value).toContain('src="/emoji/tint-emoji/');
        expect(value).not.toContain("data-repaint");
      }
    });
  }
});
