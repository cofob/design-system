import { satteri } from "@astrojs/markdown-satteri";
import { createShikiTransformer } from "@cofob/design-system-markdown";
import { baseLinks, containers, details, fileTabs } from "./directives.mjs";

/** The Markdown syntax of this site. README.md describes it. */
export function docsMarkdown() {
  return {
    name: "docs-markdown",
    hooks: {
      "astro:config:setup"({ config, updateConfig }) {
        updateConfig({
          markdown: {
            processor: satteri({
              features: { directive: true },
              // The order matters: a container moves its content, so its content must be ready.
              mdastPlugins: [baseLinks(config.base), details, ...containers],
              hastPlugins: [fileTabs],
            }),
            // Code tokens use CSS variables. shiki.css gives them the colors of the design system.
            shikiConfig: { theme: "css-variables", transformers: [createShikiTransformer()] },
          },
        });
      },
    },
  };
}
