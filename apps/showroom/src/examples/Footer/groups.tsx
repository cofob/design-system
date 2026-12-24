import { Footer } from "@cofob/design-system-react";

const groups = [
  {
    title: "Explore",
    links: [
      { href: "/blog/", label: "Blog" },
      { href: "/rss.xml", label: "RSS feed" },
    ],
  },
  {
    title: "Elsewhere",
    links: [{ href: "https://github.com/cofob", label: "GitHub", external: true }],
  },
];

export function FooterGroupsExample() {
  return (
    <Footer
      brand="Field notes"
      description="Notes about Linux and networks."
      groups={groups}
      legal="© 2026 Field notes"
    />
  );
}
