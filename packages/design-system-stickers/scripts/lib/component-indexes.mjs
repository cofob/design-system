// Indexes whose items are the props of the design system components, with absolute URLs.

/** The `sticker` of AnimatedSticker, the `emoji` of AnimatedEmoji, or the `image` of InlineEmoji. */
export function componentItem(asset, baseUrl) {
  const url = (file) => `${baseUrl}/${file}`;
  return {
    id: asset.id,
    alt: asset.emoji,
    src: url(asset.assetPath),
    ...(asset.kind === "animated" && { firstFrameSrc: url(asset.files.webp) }),
    width: asset.width,
    height: asset.height,
    ...(asset.needsRepainting && { repaint: true }),
    ...(asset.nsfw && { nsfw: true }),
    ...(asset.meta && { meta: true }),
  };
}

/** Returns the content of each index by its path in the bucket. The packs keep the order of the list. */
export function componentIndexes(catalogs, baseUrl) {
  const files = new Map();
  const packs = [];
  const emoji = {};
  const customEmoji = {};
  for (const { pack, stickers } of catalogs) {
    const items = stickers.map((asset) => componentItem(asset, baseUrl));
    // The cover is an image that all visitors can see, if the pack has one.
    const cover =
      stickers.find(({ nsfw, meta }) => !nsfw && !meta) ?? stickers.find(({ nsfw }) => !nsfw) ?? stickers[0];
    const { slug, title, type, sourceUrl } = pack;
    const itemsPath = `design-system/packs/${slug}.json`;
    files.set(itemsPath, {
      version: 1,
      pack: { slug, title, type, sourceUrl },
      items: items.map((item, index) => ({
        ...item,
        ...(stickers[index].alt && { description: stickers[index].alt.short }),
      })),
    });
    packs.push({
      slug,
      title,
      type,
      count: items.length,
      animated: stickers.filter(({ kind }) => kind === "animated").length,
      nsfw: stickers.filter(({ nsfw }) => nsfw).length,
      meta: stickers.filter(({ meta }) => meta).length,
      nsfwAndMeta: stickers.filter(({ nsfw, meta }) => nsfw && meta).length,
      cover: `${baseUrl}/${cover.files.webp}`,
      ...(cover.needsRepainting && { repaint: true }),
      items: `${baseUrl}/${itemsPath}`,
    });
    for (const [index, asset] of stickers.entries()) {
      if (asset.customEmojiId) customEmoji[asset.customEmojiId] = items[index];
      // The standard set is the only one without identifiers. Its first variant of an emoji is the default.
      else if (type === "emoji") emoji[asset.emoji.replaceAll("\ufe0f", "")] ??= items[index];
    }
  }
  files.set("design-system/emoji.json", { version: 1, items: emoji });
  files.set("design-system/custom-emoji.json", { version: 1, items: customEmoji });
  files.set("design-system/index.json", { version: 1, packs });
  return files;
}
