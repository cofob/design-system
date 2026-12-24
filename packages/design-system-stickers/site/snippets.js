// The code of one item for the copy buttons.
const PACKAGE = "@cofob2/design-system-stickers";

/** Escapes an attribute value for HTML, JSX, and Svelte. In Svelte, a brace starts an expression. */
const attribute = (value) =>
  value.replace(/[&"<>{}]/gu, (character) => `&#${character.codePointAt(0)};`).replace(/\s+/gu, " ");

/** Works without the design system. An animated WebP is transparent in all browsers, and VP9 is not in Safari. */
function html({ files, kind, type, width, height, needsRepainting }, alt, url) {
  const animated = kind === "animated";
  const emoji = type === "emoji";
  const place = "width: 1.25em; height: 1.25em; vertical-align: -0.25em";
  // The shadow of the image has the text color, and the image itself is outside the box.
  const repaint =
    "display: block; width: 100%; height: 100%; transform: translateX(-1.25em); filter: drop-shadow(1.25em 0 0 currentcolor)";
  const style = needsRepainting ? repaint : emoji ? place : "";
  const image = `<img src="${url(files[animated ? "animatedWebp" : "webp"])}" alt="${attribute(alt)}" width="${width}" height="${height}"${style && ` style="${style}"`}>`;
  const media = animated
    ? `<picture><source srcset="${url(files.webp)}" media="(prefers-reduced-motion: reduce)">${image}</picture>`
    : image;
  return needsRepainting
    ? `<span style="display: inline-block; overflow: hidden; ${place}">${media}</span>`
    : media;
}

/** Returns the code by its label. `url` makes the address of a file in the bucket. */
export function snippets(asset, slug, url) {
  const { componentName, emoji, type } = asset;
  const alt = asset.alt?.short.en || emoji;
  // An emoji component has the Unicode emoji as its alternative text.
  const component =
    type === "emoji" ? `<${componentName} />` : `<${componentName} alt="${attribute(alt)}" />`;
  const load = (framework) => `import { ${componentName} } from "${PACKAGE}/${framework}/${slug}";`;
  return {
    HTML: html(asset, type === "emoji" ? emoji : alt, url),
    React: `${load("react")}\n\n${component}`,
    Svelte: `<script>\n  ${load("svelte")}\n</script>\n\n${component}`,
  };
}
