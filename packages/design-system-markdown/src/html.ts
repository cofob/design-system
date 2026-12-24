import { buildMarkdown, rootAttributes } from "./build.js";
import { codeBlockView } from "./code-block.js";
import type { MarkdownHtmlComponents, MarkdownHtmlOptions, MarkdownSource } from "./types.js";
import { element, serializeStyle, voidTags, type View, type ViewComponent } from "./view.js";

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes a value for HTML text and quoted attributes. It does not check URL protocols. */
export function escapeHtml(value: string): string {
  return value.replaceAll(/[&<>"']/gu, (character) => entities[character] ?? character);
}

/** Runs the custom component of a node. Returns undefined if the node has the default rendering. */
export function renderCustom(
  view: ViewComponent,
  components: MarkdownHtmlComponents | undefined,
): string | undefined {
  const component = components?.[view.name] as ((props: object) => string) | undefined;
  if (!component) return undefined;
  return component({ ...view.props, children: serialize(view.children, components) });
}

export function serialize(views: readonly View[], components: MarkdownHtmlComponents | undefined): string {
  return views.map((view) => serializeOne(view, components)).join("");
}

function serializeOne(view: View, components: MarkdownHtmlComponents | undefined): string {
  if (typeof view === "string") return escapeHtml(view);
  if (view.type === "component") {
    return renderCustom(view, components) ?? serializeOne(view.view, components);
  }
  if (view.type === "code") return serializeOne(codeBlockView(view.model), components);
  const attributes = Object.entries(view.attributes).map(
    ([name, value]) => ` ${name}="${escapeHtml(value)}"`,
  );
  if (view.style) attributes.push(` style="${escapeHtml(serializeStyle(view.style))}"`);
  const start = `<${view.tag}${attributes.join("")}>`;
  if (voidTags.has(view.tag)) return start;
  return `${start}${serialize(view.children, components)}</${view.tag}>`;
}

/** Renders Markdown to an HTML string. `initDesignSystem()` starts the copy buttons. */
export function renderMarkdown(source: MarkdownSource, options: MarkdownHtmlOptions = {}): string {
  const root = element(
    options.inline ? "span" : "div",
    rootAttributes(options),
    buildMarkdown(source, options),
  );
  return serializeOne(root, options.components);
}
