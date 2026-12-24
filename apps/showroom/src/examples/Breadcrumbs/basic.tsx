import { Breadcrumbs } from "@cofob/design-system-react";

const path = [
  { label: "Home", href: "/" },
  { label: "Guides", href: "/guides/" },
  { label: "Keyboard navigation" },
];

export function BreadcrumbsExample() {
  return <Breadcrumbs items={path} />;
}
