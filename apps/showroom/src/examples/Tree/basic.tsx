import { Tree } from "@cofob/design-system-react";

export function TreeExample() {
  return (
    <Tree
      label="Files"
      defaultExpanded={["src"]}
      defaultValue={["app"]}
      items={[
        {
          id: "src",
          label: "src",
          children: [
            { id: "components", label: "components", children: [{ id: "button", label: "Button.tsx" }] },
            { id: "app", label: "App.tsx" },
          ],
        },
        { id: "public", label: "public", children: [{ id: "logo", label: "logo.svg" }] },
        { id: "package", label: "package.json" },
      ]}
    />
  );
}
