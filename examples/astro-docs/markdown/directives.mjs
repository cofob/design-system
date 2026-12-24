import { readFileSync } from "node:fs";
import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/react";
import { Badge, Figure, Kbd, TerminalCodeBlock } from "@cofob/design-system-react/static";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/** A component without children from Markdown. `initDesignSystem()` starts its buttons. */
const html = (component, props) => ({
  type: "html",
  value: renderToStaticMarkup(createElement(component, props)),
});

/** A Markdown node that becomes the HTML element `tagName`. */
const block = (tagName, properties, children) => ({
  type: "containerDirective",
  name: tagName,
  data: { hName: tagName, hProperties: properties },
  children,
});
const text = (value) => ({ type: "text", value });

const isLabel = (node) => Boolean(node.data?.directiveLabel);
const labelOf = (node) => node.children.find(isLabel)?.children ?? [];
const contentOf = (node) => node.children.filter((child) => !isLabel(child));

/** Links start with `/`. This adds the path of the site on its server. */
export const baseLinks = (base) => ({
  name: "docs-base-links",
  link(node, context) {
    if (node.url.startsWith("/")) context.setProperty(node, "url", base.replace(/\/$/, "") + node.url);
  },
});

/** ```console: lines with `$ ` are commands, and the lines after them are their output. */
function terminal(source) {
  const entries = [];
  for (const line of source.split("\n")) {
    if (line.startsWith("$ ")) entries.push({ command: line.slice(2), output: [] });
    else if (entries.at(-1)?.command.endsWith("\\")) entries.at(-1).command += `\n${line}`;
    else entries.at(-1)?.output.push(line);
  }
  return html(TerminalCodeBlock, {
    copyLabel: "Copy",
    entries: entries.map(({ command, output }) => ({
      command,
      ...(output.length > 0 ? { output: output.join("\n") } : {}),
    })),
  });
}

function figure(name, caption) {
  const svg = readFileSync(new URL(`../src/diagrams/${name}.svg`, import.meta.url), "utf8");
  return html(Figure, {
    className: "docs-diagram",
    caption,
    children: createElement("div", {
      className: "docs-diagram__image",
      role: "region",
      "aria-label": caption,
      tabIndex: 0,
      dangerouslySetInnerHTML: { __html: svg },
    }),
  });
}

const recording = (file, label) => html(AsciinemaPlayer, { source: file, label, "data-recording": file });

/** Directives without block content, and terminal code. */
export const details = {
  name: "docs-details",
  code(node) {
    return node.lang === "console" ? terminal(node.value) : undefined;
  },
  leafDirective(node, context) {
    const label = context.textContent(node);
    if (node.name === "diagram") return figure(node.attributes.name, label);
    if (node.name === "recording") return recording(node.attributes.file, label);
    if (node.name === "since") {
      const { version } = node.attributes;
      const badge = createElement(Badge, { size: "sm", "data-since": version }, `Added in ${version}`);
      return html("p", { children: badge });
    }
    throw new Error(`Unknown directive ::${node.name}`);
  },
  textDirective(node, context) {
    if (node.name === "kbd") return html(Kbd, { keys: context.textContent(node).split("+") });
    // `localhost:port` is not a directive.
    return { type: "text", value: `:${node.name}` };
  },
};

const alertTones = { note: "info", tip: "success", warning: "warning", danger: "danger" };

const alerts = {
  name: "docs-alerts",
  containerDirective(node) {
    const tone = alertTones[node.name];
    if (!tone) return;
    const label = labelOf(node);
    return block("div", { className: ["cf-alert"], "data-tone": tone, role: "note" }, [
      block("div", { className: ["cf-alert__content"] }, [
        ...(label.length > 0 ? [block("div", { className: ["cf-alert__title"] }, label)] : []),
        block("div", { className: ["cf-alert__description"] }, contentOf(node)),
      ]),
    ]);
  },
};

/** An ordered list becomes a Timeline with numbers. The first paragraph of an item is its title. */
const steps = {
  name: "docs-steps",
  containerDirective(node) {
    if (node.name !== "steps") return;
    const items = node.children.find(({ type }) => type === "list").children;
    return block(
      "ol",
      { className: ["cf-timeline"] },
      items.map(({ children: [title, ...body] }, index) =>
        block("li", { className: ["cf-timeline__item"] }, [
          block("span", { className: ["cf-timeline__marker"], "aria-hidden": "true" }, [
            text(String(index + 1)),
          ]),
          block("div", { className: ["cf-timeline__content"] }, [
            block("div", { className: ["cf-timeline__title"] }, title.children),
            ...(body.length > 0 ? [block("div", { className: ["cf-timeline__body"] }, body)] : []),
          ]),
        ]),
      ),
    );
  },
};

const tabs = () => {
  let count = 0;
  return {
    name: "docs-tabs",
    containerDirective(node, context) {
      if (node.name !== "tabs") return;
      const id = `tabs-${++count}`;
      const items = node.children.map((tab) => ({ label: context.textContent(tab.children[0]), node: tab }));
      return block(
        "div",
        { className: ["cf-tabs"], "data-cf-tabs": "", "data-sync-key": node.attributes.sync },
        [
          block(
            "div",
            { className: ["cf-tabs__list"], role: "tablist", "aria-label": node.attributes.label },
            items.map(({ label }, index) =>
              block(
                "button",
                {
                  className: ["cf-tabs__tab"],
                  type: "button",
                  role: "tab",
                  id: `${id}-tab-${index}`,
                  "aria-selected": String(index === 0),
                  "aria-controls": `${id}-${index}`,
                  "data-value": label,
                },
                [text(label)],
              ),
            ),
          ),
          ...items.map(({ node: tab }, index) =>
            block(
              "div",
              {
                className: ["cf-tabs__panel"],
                role: "tabpanel",
                id: `${id}-${index}`,
                "aria-labelledby": `${id}-tab-${index}`,
                tabindex: "0",
                hidden: index > 0,
              },
              contentOf(tab),
            ),
          ),
        ],
      );
    },
  };
};

const files = {
  name: "docs-files",
  containerDirective(node) {
    if (node.name === "files") return block("docs-files", {}, contentOf(node));
  },
};

export const containers = [alerts, steps, tabs, files];

/** Joins the code blocks in `:::files` into one CodeBlock with a tab for each file. */
export const fileTabs = () => {
  let count = 0;
  const make = (tagName, properties, children) => ({ type: "element", tagName, properties, children });
  const find = (node, test) =>
    node.children
      ?.map((child) => (child.type === "element" && test(child) ? child : find(child, test)))
      .find(Boolean);
  return {
    name: "docs-file-tabs",
    element: {
      filter: ["docs-files"],
      visit(node) {
        const id = `files-${++count}`;
        const files = node.children
          .filter(({ type }) => type === "element")
          .map((file) => {
            const part = (name) => find(file, ({ tagName }) => tagName === name);
            const pre = part("pre");
            const [code, status] = pre.children;
            return { pre, code, status, copy: part("button") };
          });
        const [{ copy, status }] = files;
        const tabs = files.map(({ pre }, index) =>
          make(
            "button",
            {
              class: "cf-code-block__file",
              type: "button",
              role: "tab",
              id: `${id}-tab-${index}`,
              "aria-selected": String(index === 0),
              "aria-controls": `${id}-${index}`,
              tabindex: index === 0 ? "0" : "-1",
            },
            [text(pre.properties["aria-label"] ?? pre.properties.ariaLabel)],
          ),
        );
        const panels = files.map(({ code }, index) =>
          make(
            "pre",
            {
              class: "cf-code-block__pre",
              role: "tabpanel",
              id: `${id}-${index}`,
              "aria-labelledby": `${id}-tab-${index}`,
              tabindex: "0",
              hidden: index > 0 ? true : undefined,
            },
            [code],
          ),
        );
        return make(
          "div",
          { class: "cf-code-block", "data-copyable": "true", "data-cf-tabs": "", "data-cf-copy-scope": "" },
          [
            make("div", { class: "cf-code-block__toolbar" }, [
              make("div", { class: "cf-code-block__files", role: "tablist", "aria-label": "Files" }, tabs),
              make(
                "button",
                { ...copy.properties, ariaLabel: undefined, "aria-label": "Copy file" },
                copy.children,
              ),
            ]),
            ...panels,
            status,
          ],
        );
      },
    },
  };
};
