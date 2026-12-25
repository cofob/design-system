// Reads tokens.css and resolves it to plain values for the native packages.
import { readFile } from "node:fs/promises";
import postcss from "postcss";

const REM = 16;
const source = new URL("../../packages/design-system-css/src/styles/tokens.css", import.meta.url);
const additions = new URL("./native.json", import.meta.url);

export const densities = ["comfortable", "compact", "dense"];

/** Reads the rules outside of media queries, or the ones inside of `media`. */
function declarations(root, selector, media = "screen") {
  const result = new Map();
  root.walkRules((rule) => {
    const query =
      rule.parent.type === "atrule" && rule.parent.name === "media" ? rule.parent.params : "screen";
    if (query !== media) return;
    if (!rule.selectors.includes(selector)) return;
    rule.each((node) => {
      if (node.type === "decl" && node.prop.startsWith("--cf-")) {
        result.set(node.prop.slice("--cf-".length), node.value.replaceAll(/\s+/gu, " "));
      }
    });
  });
  if (result.size === 0) throw new Error(`tokens.css has no "${selector}" rule`);
  return result;
}

function resolve(tokens, name, seen = []) {
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Unknown token: ${name}`);
  if (seen.includes(name)) throw new Error(`Circular token: ${name}`);
  return value.replaceAll(/var\(--cf-([a-z0-9-]+)\)/gu, (_, target) =>
    resolve(tokens, target, [...seen, name]),
  );
}

/** Returns [red, green, blue, alpha], each from 0 to 255. */
export function parseColor(value) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(value)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
    return [0, 2, 4].map((index) => Number.parseInt(full.slice(index, index + 2), 16)).concat(255);
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)$/u.exec(value);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Math.round(Number(rgb[4]) * 2.55)];
  throw new Error(`Unsupported color: ${value}`);
}

const round = (value) => Number(value.toFixed(4));

function length(value) {
  const match = /^(-?[\d.]+)(rem|px)?$/u.exec(value);
  if (!match) throw new Error(`Unsupported length: ${value}`);
  return round(Number(match[1]) * (match[2] === "rem" ? REM : 1));
}

/** A clamp() becomes its bounds: small for narrow windows, large for wide ones. */
function fontSize(value) {
  const clamp = /^clamp\(([^,]+),.+,([^,]+)\)$/u.exec(value);
  return clamp
    ? { small: length(clamp[1].trim()), large: length(clamp[2].trim()) }
    : { small: length(value), large: length(value) };
}

function shadows(value) {
  return value.split(/,(?![^(]*\))/u).map((layer) => {
    const match = /^(\S+) (\S+) (\S+) (rgb\(.+\))$/u.exec(layer.trim());
    if (!match) throw new Error(`Unsupported shadow: ${layer}`);
    const [x, y, blur] = match.slice(1, 4).map(length);
    return { x, y, blur, color: parseColor(match[4]) };
  });
}

export async function loadTokens() {
  const root = postcss.parse(await readFile(source, "utf8"));
  const { colors: extraColors, highContrast } = JSON.parse(await readFile(additions, "utf8"));
  const base = declarations(root, ":root");
  const light = new Map([...base, ...declarations(root, ':root[data-theme="light"]')]);
  const dark = new Map([...light, ...declarations(root, ':root[data-theme="dark"]')]);
  const isColor = (name) => /^(color|syntax|terminal)-/u.test(name);

  const themes = { light: {}, dark: {}, highContrastLight: {}, highContrastDark: {} };
  for (const [theme, tokens] of [
    ["light", light],
    ["dark", dark],
  ]) {
    const values = themes[theme];
    for (const name of tokens.keys()) {
      if (isColor(name)) values[name.replace(/^color-/u, "")] = parseColor(resolve(tokens, name));
    }
    for (const [name, value] of Object.entries(extraColors)) values[name] = parseColor(value[theme]);

    // The aliases of the syntax and terminal colors follow the replaced values.
    const contrast = new Map(tokens);
    for (const [name, target] of Object.entries(highContrast)) {
      contrast.set(`color-${name}`, tokens.get(`color-${target}`));
    }
    const contrastValues = themes[theme === "light" ? "highContrastLight" : "highContrastDark"];
    for (const name of Object.keys(values)) {
      const key = contrast.has(`color-${name}`) ? `color-${name}` : name;
      contrastValues[name] = contrast.has(key) ? parseColor(resolve(contrast, key)) : values[name];
    }
  }

  const density = {};
  for (const step of densities) {
    const tokens = new Map([...light, ...declarations(root, `[data-density="${step}"]`)]);
    const group = (prefix, parse) =>
      Object.fromEntries(
        [...tokens.keys()]
          .filter((name) => name.startsWith(prefix))
          .map((name) => [name.slice(prefix.length), parse(resolve(tokens, name))]),
      );
    density[step] = {
      fontSize: group("font-size-", fontSize),
      lineHeight: group("line-height-", Number),
      space: group("space-", length),
      radius: group("radius-", length),
      control: group("control-", length),
      row: group("row-", length),
      size: group("size-", length),
      table: {
        "font-size": fontSize(resolve(tokens, "table-font-size")).small,
        "cell-padding-block": length(resolve(tokens, "table-cell-padding-block")),
        "cell-padding-inline": length(resolve(tokens, "table-cell-padding-inline")),
      },
      focus: group("focus-", length),
      targetSize: length(resolve(tokens, "target-size")),
      // No limit in comfortable.
      iconMaxSize: tokens.get("icon-max-size") === "100%" ? null : length(resolve(tokens, "icon-max-size")),
      scale: Number(resolve(tokens, "density-scale")),
    };
  }

  // On a touch screen, dense has these control and row heights.
  const denseTouch = Object.fromEntries(
    [...declarations(root, '[data-density="dense"]', "(pointer: coarse)")].map(([name, value]) => [
      name,
      length(value),
    ]),
  );

  const constant = (prefix, parse) =>
    Object.fromEntries(
      [...base.keys()]
        .filter((name) => name.startsWith(prefix))
        .map((name) => [name.slice(prefix.length), parse(resolve(light, name))]),
    );
  const shadowNames = [...base.keys()].filter((name) => name.startsWith("shadow-"));
  return {
    themes,
    density,
    denseTouch,
    fontWeight: constant("font-weight-", Number),
    letterSpacing: constant("letter-spacing-", (value) => Number(value.replace(/em$/u, ""))),
    duration: constant("duration-", (value) => Number(value.replace(/ms$/u, ""))),
    ease: constant("ease-", (value) => value.match(/-?[\d.]+/gu).map(Number)),
    content: constant("content-", length),
    shadow: Object.fromEntries(
      shadowNames.map((name) => [
        name.slice("shadow-".length),
        { light: shadows(resolve(light, name)), dark: shadows(resolve(dark, name)) },
      ]),
    ),
  };
}
