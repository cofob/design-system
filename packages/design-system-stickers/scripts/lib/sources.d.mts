interface Item {
  id: string;
  componentName: string;
  kind: "static" | "animated";
  type?: "emoji";
}

interface Catalog {
  pack: { slug: string };
  stickers: Item[];
}

export function catalogFile(pack: object, assets: Item[]): string;
export function metadataModule(assets: Item[]): string;
export function componentModule(
  slug: string,
  assets: Item[],
  runtime: (type: "emoji" | undefined) => string,
): string;
export function metadataTypes(catalogs: Catalog[], name: string): string;
export function componentTypes(catalogs: Catalog[], name: string, framework: string): string;
export function rootIndex(packs: object[]): string;
export function thirdPartyNotices(packs: object[]): string;
