import {
  createElement,
  forwardRef,
  Fragment,
  useId,
  useMemo,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

import type { DensityProps } from "@cofob/design-system-css";

import { buildMarkdown, rootAttributes } from "../build.js";
import { cx } from "../internal.js";
import type {
  MarkdownLeafName,
  MarkdownNodeName,
  MarkdownNodeProps,
  MarkdownOptions,
  MarkdownSource,
} from "../types.js";
import { voidTags, type View } from "../view.js";
import { MarkdownCodeBlock } from "./markdown-code-block.js";
import { reactAttributes, reactStyle } from "./render.js";

/** Components that replace the rendering of a node. Define them outside of the render function. */
export type MarkdownComponents = {
  [Name in MarkdownNodeName]?:
    | ComponentType<
        MarkdownNodeProps[Name] & (Name extends MarkdownLeafName ? unknown : { children?: ReactNode })
      >
    | undefined;
};

export interface MarkdownProps
  extends Omit<HTMLAttributes<HTMLElement>, "children">, MarkdownOptions, DensityProps {
  source: MarkdownSource;
  components?: MarkdownComponents | undefined;
}

function renderViews(views: readonly View[], components: MarkdownComponents | undefined): ReactNode[] {
  return views.map((view, index) => renderView(view, components, index));
}

function renderView(view: View, components: MarkdownComponents | undefined, key: number): ReactNode {
  if (typeof view === "string") return view;
  if (view.type === "code") return <MarkdownCodeBlock model={view.model} key={key} />;
  if (view.type === "component") {
    const Component = components?.[view.name] as ComponentType<object> | undefined;
    if (!Component) return renderView(view.view, components, key);
    return createElement(Component, { ...view.props, key }, ...renderViews(view.children, components));
  }
  const props = { ...reactAttributes(view.attributes), style: reactStyle(view.style), key };
  return voidTags.has(view.tag)
    ? createElement(view.tag, props)
    : createElement(view.tag, props, ...renderViews(view.children, components));
}

/** Renders Markdown as React elements. It also works in a server component. */
export const Markdown = forwardRef<HTMLElement, MarkdownProps>(function Markdown(
  {
    source,
    size = "narrow",
    density,
    inline = false,
    breaks = false,
    features,
    html = "escape",
    components,
    headingOffset = 0,
    headingIds = false,
    headingLinks = false,
    idPrefix,
    linkProtocols,
    transformLinkUrl,
    externalLinks = "same-tab",
    linkRel,
    imageProtocols,
    transformImageUrl,
    imageLoading = "lazy",
    copyable = true,
    showLanguage = true,
    highlight,
    labels,
    className,
    ...props
  },
  ref,
) {
  const instanceId = `${useId()}-`;
  const views = useMemo(
    () =>
      buildMarkdown(
        source,
        {
          inline,
          breaks,
          features,
          html,
          headingOffset,
          headingIds,
          headingLinks,
          idPrefix,
          linkProtocols,
          transformLinkUrl,
          externalLinks,
          linkRel,
          imageProtocols,
          transformImageUrl,
          imageLoading,
          copyable,
          showLanguage,
          highlight,
          labels,
        },
        instanceId,
      ),
    [
      source,
      inline,
      breaks,
      features,
      html,
      headingOffset,
      headingIds,
      headingLinks,
      idPrefix,
      linkProtocols,
      transformLinkUrl,
      externalLinks,
      linkRel,
      imageProtocols,
      transformImageUrl,
      imageLoading,
      copyable,
      showLanguage,
      highlight,
      labels,
      instanceId,
    ],
  );
  const { class: rootClass, ...attributes } = rootAttributes({ size, inline });
  const Root = inline ? "span" : "div";
  return (
    <Root
      {...attributes}
      data-density={density}
      {...props}
      ref={ref as Ref<HTMLDivElement & HTMLSpanElement>}
      className={cx(rootClass, className)}
    >
      {createElement(Fragment, null, ...renderViews(views, components))}
    </Root>
  );
});
