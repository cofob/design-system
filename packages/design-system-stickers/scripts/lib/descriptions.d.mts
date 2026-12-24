export const LANGUAGES: string[];
export const LIMITS: Record<string, number>;
export function descriptionKey(asset: { files: { original: string } }): string;
export function validateDescription(value: unknown): string[];
export function readDescriptions(root: string, slug: string): Promise<Record<string, object>>;
export function describeCatalog<T extends { pack: object; stickers: object[] }>(
  catalog: T,
  descriptions: Record<string, object>,
): T;
