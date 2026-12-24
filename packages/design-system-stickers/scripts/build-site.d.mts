export function renderPage(packs: object[]): Promise<string>;
export function renderLlms(catalogs: object[], indexes: Map<string, unknown>): Promise<string>;
export function buildSite(
  output?: string,
  exclude?: string[],
): Promise<{ output: string; catalogs: string[]; indexes: string[] }>;
