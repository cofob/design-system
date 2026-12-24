import { buildMarkdown, rootAttributes } from "./build.js";
import { createChildren, type Children } from "./dom.js";
import type { MarkdownHtmlOptions, MarkdownSource } from "./types.js";

export interface MarkdownControllerOptions extends MarkdownHtmlOptions {
  source?: MarkdownSource | undefined;
}

export interface MarkdownController {
  /** Shows a new source. Elements that did not change stay on the page. */
  setSource(source: MarkdownSource): void;
  /** Changes options. Options that are not in the call keep their values. */
  update(options: MarkdownControllerOptions): void;
  /** Removes the content and restores the element. */
  destroy(): void;
}

let instances = 0;

/** Renders Markdown into an element. The previous content of the element returns after `destroy()`. */
export function createMarkdownController(
  element: HTMLElement,
  initialOptions: MarkdownControllerOptions = {},
): MarkdownController {
  instances += 1;
  const instanceId = `md${instances}-`;
  const previousContent = [...element.childNodes];
  const previousAttributes = new Map(
    ["class", "data-size", "data-inline"].map((name) => [name, element.getAttribute(name)]),
  );
  let options = initialOptions;
  let destroyed = false;
  let children: Children | undefined;

  const restoreAttributes = () => {
    for (const [name, value] of previousAttributes) {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
  };
  const render = () => {
    const { class: classes = "", ...attributes } = rootAttributes(options);
    for (const name of ["data-size", "data-inline"]) {
      const value = attributes[name];
      if (value === undefined) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
    element.classList.toggle("cf-prose", !options.inline);
    element.classList.add(...classes.split(" "));
    children?.update(buildMarkdown(options.source ?? "", options, instanceId));
  };
  const start = () => {
    children?.destroy();
    children = createChildren(element, { document: element.ownerDocument, components: options.components });
    render();
  };

  element.replaceChildren();
  start();

  return {
    setSource(source) {
      if (destroyed || source === options.source) return;
      options = { ...options, source };
      render();
    },
    update(next) {
      if (destroyed) return;
      const { components } = options;
      options = { ...options, ...next };
      if (options.components === components) render();
      else start();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      children?.destroy();
      element.replaceChildren(...previousContent);
      restoreAttributes();
    },
  };
}
