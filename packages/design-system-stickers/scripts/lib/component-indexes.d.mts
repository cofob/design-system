export interface ComponentItem {
  id: string;
  alt: string;
  src: string;
  firstFrameSrc?: string;
  width: number;
  height: number;
  repaint?: true;
}

export function componentItem(asset: object, baseUrl: string): ComponentItem;
export function componentIndexes(catalogs: object[], baseUrl: string): Map<string, unknown>;
