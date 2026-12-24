import { expect, it } from "vitest";

import { describeCatalog, validateDescription } from "../scripts/lib/descriptions.mjs";

const text = { en: "Fox", ru: "Лиса", pl: "Lis" };
const entry = { short: text, long: text, nsfw: false, meta: true };
const sticker = (hash: string) => ({ id: hash, files: { original: `a/001.original.${hash}.webp` } });

it("accepts only complete descriptions", () => {
  expect(validateDescription(entry)).toEqual([]);
  expect(validateDescription(undefined)).toHaveLength(1);
  expect(validateDescription({ ...entry, short: { ...text, pl: "" } })).toEqual(["short.pl is missing"]);
  expect(validateDescription({ ...entry, long: { ...text, ru: "Fox" } })).toEqual(["long.ru is not Russian"]);
  expect(validateDescription({ ...entry, short: { ...text, en: "x".repeat(81) } })).toHaveLength(1);
  expect(validateDescription({ ...entry, nsfw: "no" })).toHaveLength(1);
});

it("hides an item without a description and drops an item for review", () => {
  const catalog = {
    version: 1,
    pack: { stickerCount: 3 },
    stickers: [sticker("00000000000a"), sticker("00000000000b"), sticker("00000000000c")],
  };
  const result = describeCatalog(catalog, {
    "00000000000a": entry,
    "00000000000b": { ...entry, review: true },
  });
  expect(result.pack.stickerCount).toBe(2);
  expect(result.stickers).toMatchObject([{ alt: { short: text }, nsfw: false, meta: true }, { nsfw: true }]);
});
