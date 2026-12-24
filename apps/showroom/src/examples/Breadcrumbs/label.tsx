import { Breadcrumbs } from "@cofob/design-system-react";

const folders = [{ label: "Files", href: "/files/" }, { label: "Photos" }];

export function BreadcrumbsLabelExample() {
  return <Breadcrumbs label="Folder path" items={folders} />;
}
