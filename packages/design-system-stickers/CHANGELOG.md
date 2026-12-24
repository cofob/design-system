# @cofob/design-system-stickers

## 0.3.0

### Minor Changes

- Support Telegram emoji packs: static, animated, and single-color emoji with the color of the text.

  The media files are now on `https://sticks.cfb.wtf` and not in the package. Components load them from there by default. The list of all packs is `https://sticks.cfb.wtf/catalogs/index.json`. To keep your own copy, run `cf-stickers copy`, which now downloads the files and accepts `--pack`, and set `assetBaseUrl`. The `./assets/*`, `./catalogs/*`, and `./manifests/*` exports are removed. The catalogs are at `https://sticks.cfb.wtf/catalogs/`. Use `resolveStickerAsset` to get a URL.

  The metadata has `files` with the paths of all formats: the original from Telegram, WebP, JPEG, WebM, animated WebP, and SVG.

  Indexes with the props of the components are in `https://sticks.cfb.wtf/design-system/`, and `https://sticks.cfb.wtf/index.html` shows all packs. `https://sticks.cfb.wtf/llms.txt` describes the files. The catalogs have alt texts in English, Russian, and Polish, and the tags `nsfw` and `meta`.

  `PhSilver117` is now `PhSilver116`, and the old `PhSilver116` is removed, because its author removed it from the pack.

  Each pack is one module. Replace `import AnimatedChris001 from "@cofob/design-system-stickers/react/AnimatedChris001"` with `import { AnimatedChris001 } from "@cofob/design-system-stickers/react/animated-chris"`. The same applies to `svelte/*` and `stickers/*`. The names in `./react` and `./svelte` do not change.

### Patch Changes

- 494b1c5: Also publish packages to npm under the `@cofob2` scope.

## 0.2.0

### Minor Changes

- fa162ed: Persist the global animated-sticker preference across page reloads. Support optimized WebP first frames for video-based stickers while retaining trusted inline SVG first frames for vector TGS animations.
