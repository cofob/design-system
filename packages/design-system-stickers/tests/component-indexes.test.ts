import { expect, it } from "vitest";

import { componentIndexes } from "../scripts/lib/component-indexes.mjs";

const base = "https://sticks.example";
const size = { width: 100, height: 100 };
const pack = (slug: string, type: string) => ({
  slug,
  type,
  title: slug,
  sourceUrl: `https://t.me/${slug}`,
  key: slug,
});
const image = (id: string, emoji: string, rest = {}) => ({
  id,
  emoji,
  kind: "static",
  assetPath: `${id}.webp`,
  files: { original: `${id}.original.webp`, webp: `${id}.webp` },
  ...size,
  ...rest,
});
const animation = (id: string, emoji: string, rest = {}) => ({
  ...image(id, emoji),
  kind: "animated",
  assetPath: `${id}.webm`,
  files: { original: `${id}.tgs`, webp: `${id}.first-frame.webp`, webm: `${id}.webm` },
  ...rest,
});

const files = componentIndexes(
  [
    { pack: pack("foxes", "sticker"), stickers: [image("foxes/001", "🦊"), animation("foxes/002", "🦊")] },
    {
      pack: pack("tint", "emoji"),
      stickers: [image("tint/001", "🦊", { customEmojiId: "7", needsRepainting: true })],
    },
    {
      pack: pack("telegram-emoji", "emoji"),
      stickers: [animation("telegram-emoji/2764", "❤️"), animation("telegram-emoji/2764_v2", "❤")],
    },
  ],
  base,
);

it("gives each component its props", () => {
  expect(files.get("design-system/packs/foxes.json")).toEqual({
    version: 1,
    pack: { slug: "foxes", title: "foxes", type: "sticker", sourceUrl: "https://t.me/foxes" },
    items: [
      { id: "foxes/001", alt: "🦊", src: `${base}/foxes/001.webp`, ...size },
      {
        id: "foxes/002",
        alt: "🦊",
        src: `${base}/foxes/002.webm`,
        firstFrameSrc: `${base}/foxes/002.first-frame.webp`,
        ...size,
      },
    ],
  });
});

it("lists the packs with a still cover", () => {
  expect(files.get("design-system/index.json")).toMatchObject({
    packs: [
      { slug: "foxes", count: 2, animated: 1, nsfw: 0, meta: 0, cover: `${base}/foxes/001.webp` },
      { slug: "tint", repaint: true, items: `${base}/design-system/packs/tint.json` },
      { cover: `${base}/telegram-emoji/2764.first-frame.webp` },
    ],
  });
});

it("finds emoji by character and by Telegram identifier", () => {
  expect(files.get("design-system/emoji.json")).toMatchObject({
    items: { "❤": { id: "telegram-emoji/2764" } },
  });
  expect(files.get("design-system/custom-emoji.json")).toEqual({
    version: 1,
    items: { "7": { id: "tint/001", alt: "🦊", src: `${base}/tint/001.webp`, ...size, repaint: true } },
  });
});

it("has the descriptions and tags, and a cover without tags", () => {
  const short = { en: "Fox", ru: "Лиса", pl: "Lis" };
  const stickers = [
    image("tagged/001", "🦊", { nsfw: true, meta: true }),
    image("tagged/002", "🦊", { nsfw: false, meta: true }),
    image("tagged/003", "🦊", { alt: { short, long: short }, nsfw: false, meta: false }),
  ];
  const tagged = componentIndexes([{ pack: pack("tagged", "sticker"), stickers }], base);
  expect(tagged.get("design-system/index.json")).toMatchObject({
    packs: [{ count: 3, nsfw: 1, meta: 2, nsfwAndMeta: 1, cover: `${base}/tagged/003.webp` }],
  });
  const { items } = tagged.get("design-system/packs/tagged.json") as { items: object[] };
  expect(items[0]).toMatchObject({ nsfw: true, meta: true });
  expect(items[1]).not.toHaveProperty("nsfw");
  expect(items[2]).toMatchObject({ description: short });
});
