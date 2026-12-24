# @cofob/design-system-stickers

Telegram stickers and emoji as React and Svelte components. The package contains the components and the metadata. The media files are on `https://sticks.cfb.wtf`.

Stickers have 192×192 pixels and emoji have 100×100. Static files are WebP. Animated files are transparent VP9 WebM with a first frame: inline SVG for vector stickers, WebP for the rest.

The packs are third-party material. Show the source link from `asset.sourceUrl` or `THIRD_PARTY_NOTICES.md` next to the stickers.

## Stickers

```tsx
import { AnimatedChris001 } from "@cofob/design-system-stickers/react/animated-chris";
import { PhSilver001 } from "@cofob/design-system-stickers/react/ph-silver";

<AnimatedChris001 alt="Chris reacting with surprise" />;
<AnimatedChris001 alt="Still first frame of Chris" playback="static" />;
<PhSilver001 alt="A silver fox reaction sticker" />;
```

```svelte
<script>
  import { AnimatedChris001 } from "@cofob/design-system-stickers/svelte/animated-chris";
  import { PhSilver001 } from "@cofob/design-system-stickers/svelte/ph-silver";
</script>

<AnimatedChris001 alt="Chris reacting with surprise" />
<AnimatedChris001 alt="Still first frame of Chris" playback="static" />
<PhSilver001 alt="A silver fox reaction sticker" />
```

A sticker needs `alt`, because Telegram gives only an emoji and not a description.

Each pack also has its own module, for example `@cofob/design-system-stickers/react/animated-chris` or `@cofob/design-system-stickers/svelte/animated-chris`. A production build contains only the components that you import. A development server loads the complete module, so import from the pack.

## Emoji

An emoji component has the size of the text around it. `alt` is the Unicode emoji by default. Use `alt=""` for a decorative emoji.

An emoji with one color gets the color of the text, as in Telegram. `repaint={false}` keeps the original color. To change the size, set `--cf-emoji-size`.

Emoji need a version of the React or Svelte package that has `AnimatedEmoji`.

## Metadata

- `@cofob/design-system-stickers` exports `packs` and functions that return media URLs.
- `@cofob/design-system-stickers/stickers/animated-chris` has the metadata of one pack: `animatedChris001Sticker` and so on. A component has the same data in `AnimatedChris001.asset`. Emoji of a Telegram pack have a `customEmojiId`, the identifier in Telegram messages.
- `https://sticks.cfb.wtf/catalogs/index.json` is the list of all packs, and `https://sticks.cfb.wtf/catalogs/animated-chris.json` is the list of one pack.

## Formats

`files` in the metadata has the path of each format:

| Field          | Content                                                                   |
| -------------- | ------------------------------------------------------------------------- |
| `original`     | The file from Telegram: TGS, WebM, or WebP                                |
| `webp`         | The image, or the first frame of an animation                             |
| `jpg`          | The same image on white. Single-color emoji do not have it                |
| `webm`         | The animation, transparent VP9                                            |
| `animatedWebp` | The animation for browsers that do not show transparent VP9, up to 30 fps |
| `svg`          | The first frame of a TGS animation                                        |

`resolveStickerAsset({ assetPath: asset.files.jpg })` returns the URL.

## Indexes for the components

The items of these files on `https://sticks.cfb.wtf` are the props of the components, with absolute URLs. An item with `firstFrameSrc` is an animation.

| File                              | Content                                                                |
| --------------------------------- | ---------------------------------------------------------------------- |
| `design-system/index.json`        | `packs` with title, type, count, still cover, and the URL of the items |
| `design-system/packs/<pack>.json` | `items` of one pack                                                    |
| `design-system/emoji.json`        | `items` of the standard emoji by character, without U+FE0F             |
| `design-system/custom-emoji.json` | `items` of the other emoji by `customEmojiId`                          |

```tsx
const { items } = await (await fetch("https://sticks.cfb.wtf/design-system/emoji.json")).json();
const heart = items["❤"];

<AnimatedEmoji emoji={heart} alt={heart.alt} repaint={heart.repaint} />;
```

Use `AnimatedSticker` for animated stickers and `InlineEmoji` with `image={item}` for static emoji.

## Search

`search/items.json` and `search/emoji.json` are small indexes of all items. [`llms.txt`](https://sticks.cfb.wtf/llms.txt) describes all files of the host and their fields. Its source is `site/llms.txt`.

## Descriptions

`descriptions/<pack>.json` has a short and a long description of each item in English, Russian, and Polish, and the tags `nsfw` and `meta`. The key is the hash of the original file. The files on the host contain this data, and the npm package does not.

An item without a description gets the tag `nsfw` on the host. To describe new items:

1. Run `node scripts/describe.mjs prepare`. It writes numbered sheets of the images to `.cache/describe` and deletes the old ones.
2. Write the answers to `out-NN.json` next to each sheet, and check them with `node scripts/describe.mjs check <unit>`.
3. Run `node scripts/describe.mjs merge`.

An item with `"review": true` is not in the public indexes.

## Host the media yourself

```sh
npx cf-stickers copy --out-dir public/stickers --pack animated-chris
```

The command downloads the files and checks their hashes. Without `--pack` it downloads all packs. Then set `assetBaseUrl="/stickers"` on the components.

## Add packs

[`cf-telegram`](https://github.com/cofob/design-system/tree/main/tools/telegram-import) imports packs into this package.
