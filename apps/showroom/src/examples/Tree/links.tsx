import { Tree } from "@cofob/design-system-react";

export function TreeLinksExample() {
  return (
    <nav aria-label="Documentation">
      <Tree
        label="Pages"
        defaultValue={["installation"]}
        items={[
          { id: "introduction", label: "Introduction", href: "#introduction" },
          {
            id: "guides",
            label: "Guides",
            children: [
              { id: "installation", label: "Installation", href: "#installation" },
              { id: "themes", label: "Themes", href: "#themes" },
            ],
          },
          {
            id: "reference",
            label: "Reference",
            href: "#reference",
            children: [{ id: "tokens", label: "Tokens", href: "#tokens" }],
          },
        ]}
      />
    </nav>
  );
}
