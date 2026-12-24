import { createCopyAction } from "@cofob/design-system-css";

import { codeBlockView, type CodeBlockModel, type CopyState } from "./code-block.js";
import { renderCustom } from "./html.js";
import type { MarkdownHtmlComponents } from "./types.js";
import { serializeStyle, type View, type ViewElement } from "./view.js";

type Resolved =
  | { type: "text"; value: string }
  | { type: "html"; value: string }
  | { type: "code"; model: CodeBlockModel }
  | ViewElement;

/** A rendered view and its DOM nodes. */
interface Mounted {
  nodes: readonly Node[];
  /** Updates the nodes. Returns false if the view needs new ones. */
  patch(view: Resolved): boolean;
  destroy(): void;
}

interface Scope {
  document: Document;
  components: MarkdownHtmlComponents | undefined;
  /** Set inside a code block. */
  onCopy?: () => void;
}

function resolve(view: View, scope: Scope): Resolved {
  if (typeof view === "string") return { type: "text", value: view };
  if (view.type !== "component") return view;
  const html = renderCustom(view, scope.components);
  return html === undefined ? resolve(view.view, scope) : { type: "html", value: html };
}

function mountText(value: string, { document }: Scope): Mounted {
  const node = document.createTextNode(value);
  return {
    nodes: [node],
    patch(view) {
      if (view.type !== "text") return false;
      if (node.data !== view.value) node.data = view.value;
      return true;
    },
    destroy() {},
  };
}

function mountHtml(value: string, { document }: Scope): Mounted {
  const template = document.createElement("template");
  template.innerHTML = value;
  return {
    nodes: [...template.content.childNodes],
    patch: (view) => view.type === "html" && view.value === value,
    destroy() {},
  };
}

function mountElement(initial: ViewElement, scope: Scope): Mounted {
  const { onCopy } = scope;
  const node = scope.document.createElement(initial.tag);
  const children = createChildren(node, scope);
  let attributes: Record<string, string> = {};
  const apply = (view: ViewElement) => {
    const next: Record<string, string> = { ...view.attributes };
    if (view.style) next.style = serializeStyle(view.style);
    for (const name of Object.keys(attributes)) if (!(name in next)) node.removeAttribute(name);
    for (const [name, value] of Object.entries(next)) {
      if (attributes[name] !== value) node.setAttribute(name, value);
    }
    attributes = next;
    children.update(view.children);
  };
  if (initial.copy && onCopy) {
    // A page-wide copy controller must not copy a second time.
    node.setAttribute("data-cf-copy-managed", "true");
    node.addEventListener("click", onCopy);
  }
  apply(initial);
  return {
    nodes: [node],
    patch(view) {
      if (view.type !== "element" || view.tag !== initial.tag || view.copy !== initial.copy) return false;
      apply(view);
      return true;
    },
    destroy: () => children.destroy(),
  };
}

function mountCode(initial: CodeBlockModel, scope: Scope): Mounted {
  let model = initial;
  let state: CopyState = "idle";
  const action = createCopyAction({
    onStateChange(next) {
      state = next;
      block.patch(codeBlockView(model, state));
    },
  });
  const block = mountElement(codeBlockView(model, state), {
    ...scope,
    onCopy: () => void action.copy(model.code),
  });
  return {
    nodes: block.nodes,
    patch(view) {
      if (view.type !== "code") return false;
      model = view.model;
      return block.patch(codeBlockView(model, state));
    },
    destroy() {
      action.destroy();
      block.destroy();
    },
  };
}

function mount(view: Resolved, scope: Scope): Mounted {
  if (view.type === "text") return mountText(view.value, scope);
  if (view.type === "html") return mountHtml(view.value, scope);
  return view.type === "code" ? mountCode(view.model, scope) : mountElement(view, scope);
}

export interface Children {
  update(views: readonly View[]): void;
  destroy(): void;
}

/** Renders views into an element. An update matches them by position and keeps the nodes that still fit. */
export function createChildren(parent: Element, scope: Scope): Children {
  const mounted: Mounted[] = [];
  const remove = (item: Mounted) => {
    item.destroy();
    for (const node of item.nodes) node.parentNode?.removeChild(node);
  };
  return {
    update(views) {
      for (const [index, view] of views.entries()) {
        const next = resolve(view, scope);
        const current = mounted[index];
        if (current?.patch(next)) continue;
        const created = mount(next, scope);
        // Custom HTML can be empty, so the position can come from a later sibling.
        const before = mounted.slice(index).find((item) => item.nodes.length > 0)?.nodes[0] ?? null;
        for (const node of created.nodes) parent.insertBefore(node, before);
        if (current) remove(current);
        mounted[index] = created;
      }
      for (const item of mounted.splice(views.length)) remove(item);
    },
    destroy() {
      for (const item of mounted.splice(0)) remove(item);
    },
  };
}
