// @vitest-environment node

import { readFile } from "node:fs/promises";
import postcss, { type Rule } from "postcss";
import { describe, expect, it } from "vitest";

const styles = new URL("../src/styles/", import.meta.url);
const files = ["tokens.css", "base.css", "components.css"] as const;
const [tokenStyles, baseStyles, componentStyles] = await Promise.all(
  files.map(async (file) => postcss.parse(await readFile(new URL(file, styles), "utf8"))),
);

function tokens(selector: string): Record<string, string> {
  const result: Record<string, string> = {};
  tokenStyles!.walkRules((rule: Rule) => {
    if (!rule.selectors.includes(selector)) return;
    rule.each((node) => {
      if (node.type === "decl" && node.prop.startsWith("--cf-")) result[node.prop] = node.value;
    });
  });
  return result;
}

describe("design tokens", () => {
  it("uses the same dark values with and without JavaScript", () => {
    expect(tokens(":root:not([data-theme])")).toEqual(tokens(':root[data-theme="dark"]'));
  });

  it("gives every themed light token a dark value", () => {
    const light = Object.keys(tokens(':root[data-theme="light"]'));
    const dark = tokens(':root[data-theme="dark"]');
    expect(light.filter((name) => !(name in dark))).toEqual([]);
  });

  it("defines every token that the stylesheets use without a fallback", () => {
    const defined = new Set<string>();
    const used = new Map<string, string>();
    for (const [index, root] of [tokenStyles!, baseStyles!, componentStyles!].entries()) {
      root.walkDecls((declaration) => {
        if (declaration.prop.startsWith("--")) defined.add(declaration.prop);
        for (const [, name] of declaration.value.matchAll(/var\(\s*(--cf-[a-z0-9-]+)\s*\)/gu)) {
          used.set(name!, `${files[index]}: ${declaration.prop}`);
        }
      });
    }
    expect([...used].filter(([name]) => !defined.has(name))).toEqual([]);
  });
});
