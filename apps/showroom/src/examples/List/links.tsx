import { Badge, List } from "@cofob/design-system-react";
import { Folder } from "lucide-react";

const repositories = [
  {
    id: "infra",
    title: "infra",
    description: "Servers and DNS",
    href: "/repositories/infra/",
    leading: <Folder />,
    trailing: <Badge>Private</Badge>,
  },
  {
    id: "website",
    title: "website",
    description: "Blog and photos",
    href: "/repositories/website/",
    leading: <Folder />,
    trailing: <Badge>Public</Badge>,
  },
];

export function ListLinksExample() {
  return <List variant="bordered" items={repositories} />;
}
