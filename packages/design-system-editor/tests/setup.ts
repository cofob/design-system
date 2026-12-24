import "@testing-library/jest-dom/vitest";

if (typeof Range !== "undefined") {
  // jsdom has no layout and no clipboard events, which ProseMirror needs.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  globalThis.ClipboardEvent ??= class extends Event {} as unknown as typeof ClipboardEvent;
}
