import { Pagination } from "@cofob/design-system-react";

const years = [
  { page: 1, label: "2026", href: "/blog/2026/" },
  { page: 2, label: "2025", href: "/blog/2025/" },
  { page: 3, label: "2024", href: "/blog/2024/" },
];

export function PaginationLabelsExample() {
  return <Pagination label="Years" page={1} items={years} />;
}
