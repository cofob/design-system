// Descriptions of the items, in descriptions/<pack>.json. The key is the hash of the original file, so a
// description stays with its image when the author changes the order of the pack.
import { readFile } from "node:fs/promises";
import path from "node:path";

export const LANGUAGES = ["en", "ru", "pl"];
export const LIMITS = { short: 80, long: 320 };

export const descriptionKey = ({ files }) => files.original.match(/\.original\.([a-f0-9]{12})\.\w+$/u)[1];

export function validateDescription(value) {
  if (!value || typeof value !== "object") return ["there is no answer"];
  const errors = [];
  for (const [field, limit] of Object.entries(LIMITS)) {
    for (const language of LANGUAGES) {
      const text = value[field]?.[language];
      if (typeof text !== "string" || !text.trim()) errors.push(`${field}.${language} is missing`);
      else if (text.length > limit)
        errors.push(`${field}.${language} has ${text.length} characters, the limit is ${limit}`);
      else if (language === "ru" && !/\p{Script=Cyrillic}/u.test(text))
        errors.push(`${field}.ru is not Russian`);
    }
  }
  for (const field of ["nsfw", "meta"])
    if (typeof value[field] !== "boolean") errors.push(`${field} must be true or false`);
  if (value.review !== undefined && value.review !== true) errors.push("review can only be true");
  const known = ["short", "long", "nsfw", "meta", "review"];
  for (const field of Object.keys(value))
    if (!known.includes(field)) errors.push(`${field} is not a known field`);
  return errors;
}

export async function readDescriptions(root, slug) {
  try {
    return JSON.parse(await readFile(path.join(root, "descriptions", `${slug}.json`), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

/**
 * Adds the alt texts and the tags to the items of the catalogs. An item without a description has the tag nsfw,
 * because nobody has looked at it. Items with the mark review are not in the result.
 */
export function describeCatalog({ version, pack, stickers }, descriptions) {
  const described = stickers.flatMap((asset) => {
    const entry = descriptions[descriptionKey(asset)];
    if (!entry) return [{ ...asset, nsfw: true, meta: false }];
    if (entry.review) return [];
    const { short, long, nsfw, meta } = entry;
    return [{ ...asset, alt: { short, long }, nsfw, meta }];
  });
  return { version, pack: { ...pack, stickerCount: described.length }, stickers: described };
}
