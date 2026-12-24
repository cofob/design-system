import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Tree } from "@cofob/design-system-react";

export function TreeActionsExample() {
  const [hidden, setHidden] = useState<readonly string[]>(["wheels"]);
  const layer = (id: string, label: string) => {
    const isHidden = hidden.includes(id);
    return {
      id,
      label,
      muted: isHidden,
      actions: [
        {
          id: "visibility",
          label: `${isHidden ? "Show" : "Hide"} ${label}`,
          icon: isHidden ? <EyeOff /> : <Eye />,
          active: isHidden,
          onSelect: () => setHidden(isHidden ? hidden.filter((entry) => entry !== id) : [...hidden, id]),
        },
      ],
    };
  };

  return (
    <Tree
      label="Layers"
      defaultExpanded={["car"]}
      items={[{ ...layer("car", "Car"), children: [layer("body", "Body"), layer("wheels", "Wheels")] }]}
    />
  );
}
