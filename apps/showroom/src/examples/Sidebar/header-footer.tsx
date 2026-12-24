import { Link, Sidebar } from "@cofob/design-system-react";

const groups = [
  {
    id: "content",
    links: [
      { href: "/admin/posts/", label: "Posts", current: true },
      { href: "/admin/comments/", label: "Comments" },
    ],
  },
];

export function SidebarHeaderFooterExample() {
  return (
    <Sidebar
      label="Admin"
      groups={groups}
      header={<strong>Field notes</strong>}
      footer={<Link href="/logout/">Log out</Link>}
    />
  );
}
