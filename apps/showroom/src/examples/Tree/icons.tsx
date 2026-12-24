import { File, Folder } from "lucide-react";
import { Tree } from "@cofob/design-system-react";

export function TreeIconsExample() {
  return (
    <Tree
      label="Backup"
      defaultExpanded={["documents"]}
      items={[
        {
          id: "documents",
          label: "Documents",
          icon: <Folder />,
          children: [
            { id: "contract", label: "contract.pdf", icon: <File /> },
            { id: "old", label: "old contract.pdf", icon: <File />, muted: true },
            { id: "locked", label: "taxes.pdf", icon: <File />, disabled: true },
          ],
        },
        {
          id: "photos",
          label: "Photos",
          icon: <Folder />,
          children: [{ id: "lake", label: "lake.jpg", icon: <File /> }],
        },
      ]}
    />
  );
}
