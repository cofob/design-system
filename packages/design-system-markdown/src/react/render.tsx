import { createElement, type CSSProperties, type ReactElement, type Ref } from "react";

import type { ViewElement } from "../view.js";

const reactNames: Record<string, string> = { class: "className", tabindex: "tabIndex" };

export function reactAttributes(attributes: Readonly<Record<string, string>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attributes).map(([name, value]) => [
      reactNames[name] ?? name,
      name === "tabindex" ? Number(value) : value,
    ]),
  );
}

export function reactStyle(style: ViewElement["style"]): CSSProperties | undefined {
  if (!style) return undefined;
  return Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      name.startsWith("--")
        ? name
        : name.replaceAll(/-([a-z])/gu, (_match, letter: string) => letter.toUpperCase()),
      value,
    ]),
  );
}

interface ElementViewProps {
  view: ViewElement;
  rootRef?: Ref<HTMLElement>;
  onCopy: () => void;
}

/** Renders an element that contains only elements and text, such as a code block. */
export function ElementView({ view, rootRef, onCopy }: ElementViewProps): ReactElement {
  return createElement(
    view.tag,
    {
      ...reactAttributes(view.attributes),
      style: reactStyle(view.style),
      ref: rootRef,
      onClick: view.copy ? onCopy : undefined,
    },
    ...view.children.map((child, index) => {
      if (typeof child === "string") return child;
      return child.type === "element" ? <ElementView view={child} onCopy={onCopy} key={index} /> : null;
    }),
  );
}
