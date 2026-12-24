import source from "../../../../packages/design-system-css/src/styles/tokens.css?raw";

export interface Token {
  name: string;
  value: string;
  /** The values in the other density steps, if the token follows the density. */
  compact?: string;
  dense?: string;
}

export interface ThemedToken {
  name: string;
  light: string;
  dark: string;
}

function declarations(selector: string): Map<string, string> {
  const start = source.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`tokens.css has no "${selector}" rule`);
  const block = source.slice(start, source.indexOf("\n  }", start));
  return new Map(
    [...block.matchAll(/(--cf-[a-z0-9-]+):\s*([^;]+);/gu)].map(([, name, value]) => [
      name!,
      value!.replaceAll(/\s+/gu, " "),
    ]),
  );
}

const comfortable = declarations('  [data-density="comfortable"]');
const compact = declarations('  [data-density="compact"]');
const dense = declarations('  [data-density="dense"]');
const shared = new Map([...declarations("  :root"), ...comfortable]);
const light = declarations('  :root[data-theme="light"]');
const dark = declarations('  :root[data-theme="dark"]');

/** Lists the theme-independent tokens whose name starts with the prefix, with their default value. */
export function tokensWithPrefix(prefix: string): Token[] {
  return [...shared]
    .filter(([name]) => name.startsWith(prefix))
    .map(([name, value]) => ({
      name,
      value,
      compact: compact.get(name),
      dense: dense.get(name),
    }));
}

/** Lists the `@custom-media` breakpoints. */
export function breakpoints(): Token[] {
  return [...source.matchAll(/@custom-media (--cf-viewport-[a-z]+) \(([^)]+)\);/gu)].map(
    ([, name, value]) => ({
      name: name!,
      value: value!,
    }),
  );
}

/** Lists the semantic color tokens with their value in each theme. */
export function colorTokens(): ThemedToken[] {
  return [...light]
    .filter(([name]) => name.startsWith("--cf-color-"))
    .map(([name, value]) => ({ name, light: value, dark: dark.get(name) ?? value }));
}
