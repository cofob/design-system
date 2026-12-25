// @vitest-environment node

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
// @ts-expect-error The package has no types.
import postcssImport from "postcss-import";
import { expect, it } from "vitest";

const index = fileURLToPath(new URL("../../design-system-css/src/styles/index.css", import.meta.url));
const styles = fileURLToPath(new URL("../src/styles.css", import.meta.url));

/** The cascade layers in the order in which the browser first sees them. */
async function layers(...files: string[]) {
  const names = new Set<string>();
  for (const from of files) {
    const { root } = await postcss([postcssImport()]).process(await readFile(from, "utf8"), { from });
    root.walkAtRules("layer", ({ params }) => {
      for (const name of params.split(",")) names.add(name.trim());
    });
  }
  return [...names];
}

it("keeps the order of the layers if it loads before index.css", async () => {
  expect(await layers(styles, index)).toEqual(await layers(index));
});
