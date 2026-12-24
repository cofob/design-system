import { parseCodeMeta } from "@cofob/design-system-markdown";
import { visit } from "unist-util-visit";

/**
 * Gives level 2 and 3 headings an ID, and adds them to the metadata of the post for the table of contents.
 * A table gets the text of the heading before it as its label.
 */
function headings() {
  return (tree, file) => {
    const items = [];
    visit(tree, ["heading", "table"], (node) => {
      if (node.type === "table") {
        node.data = { ...node.data, hProperties: { label: items.at(-1)?.label ?? "Table" } };
        return;
      }
      if (node.depth !== 2 && node.depth !== 3) return;
      const label = text(node);
      const slug = label
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{N}]+/gu, "-")
        .replaceAll(/^-|-$/g, "");
      const id = items.some((item) => item.id === slug) ? `${slug}-${items.length}` : slug;
      node.data = { ...node.data, hProperties: { id } };
      items.push({ id, label, level: node.depth });
    });
    file.data.fm = { ...file.data.fm, headings: items };
  };
}

const text = (node) => node.value ?? node.children?.map(text).join("") ?? "";

/** A Markdown code block becomes a CodeBlock. The layout exports it. */
function highlighter(code, language, meta) {
  const props = { code, language, ...parseCodeMeta(meta) };
  return `<Components.CodeBlock {...${JSON.stringify(props).replaceAll("<", "\\u003c")}} />`;
}

export const mdsvexOptions = {
  extensions: [".md"],
  layout: { _: new URL("src/lib/PostContent.svelte", import.meta.url).pathname },
  layoutPropForwarding: "runes",
  remarkPlugins: [headings],
  highlight: { highlighter },
};
