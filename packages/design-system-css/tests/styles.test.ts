import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = ["tokens.css", "base.css", "components.css"]
  .map((file) => readFileSync(`src/styles/${file}`, "utf8"))
  .join("\n")
  .replaceAll(/\/\*[\s\S]*?\*\//g, "");

describe("shared styles", () => {
  it("never names pseudo-elements of two engines in one selector list", () => {
    const selectors = styles.match(/[^{};]+(?=\{)/g) ?? [];
    const mixed = selectors.filter(
      (selector) =>
        /::-moz-(?:progress|range)/.test(selector) && /::-webkit-(?:progress|slider)/.test(selector),
    );
    expect(mixed).toEqual([]);
  });

  it("defines every custom property that is read without a fallback", () => {
    const defined = new Set(Array.from(styles.matchAll(/(--cf-[\w-]+)\s*:/g), (match) => match[1]));
    const read = Array.from(styles.matchAll(/var\((--cf-[\w-]+)\s*\)/g), (match) => match[1]);
    expect([...new Set(read.filter((name) => !defined.has(name)))]).toEqual([]);
  });

  it("gives the dark fallback without JavaScript the same tokens as the explicit dark theme", () => {
    const tokens = (block: string | undefined) =>
      Array.from((block ?? "").matchAll(/(--cf-[\w-]+):\s*([^;]+);/g), (match) => `${match[1]}: ${match[2]}`);
    const explicit = tokens(/:root\[data-theme="dark"\] \{([^}]*)\}/.exec(styles)?.[1]);
    const fallback = tokens(/:root:not\(\[data-theme\]\) \{([^}]*)\}/.exec(styles)?.[1]);
    expect(explicit.length).toBeGreaterThan(40);
    expect(fallback).toEqual(explicit);
  });
});
