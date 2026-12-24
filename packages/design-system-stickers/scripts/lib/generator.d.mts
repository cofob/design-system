export interface PackConfig {
  key: string;
  slug: string;
  componentPrefix: string;
  type: string;
  naming?: string;
}

export function validatePacks<Pack extends PackConfig>(packs: Pack[]): Pack[];
export function itemPositions(pack: PackConfig, items: { emoji: string }[]): string[];
export function generatePack(pack: PackConfig, options: { root: string; cacheRoot: string }): Promise<number>;
export function writeIndexes(packs: PackConfig[], options: { root: string }): Promise<number>;
