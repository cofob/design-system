import { useState } from "react";
import { Stack, Text, ToggleGroup } from "@cofob/design-system-react";

const issues = [
  { title: "Login fails", tag: "bug" },
  { title: "Dark theme", tag: "feature" },
  { title: "Install guide", tag: "docs" },
];

export function ToggleGroupFilterExample() {
  const [tags, setTags] = useState<readonly string[]>(["bug", "docs"]);
  const shown = issues.filter((issue) => tags.length === 0 || tags.includes(issue.tag));

  return (
    <Stack gap="sm">
      <ToggleGroup
        label="Tags"
        multiple
        value={tags}
        onValueChange={setTags}
        items={[
          { value: "bug", label: "Bugs" },
          { value: "feature", label: "Features" },
          { value: "docs", label: "Docs" },
        ]}
      />
      <Text>{shown.map((issue) => issue.title).join(", ")}</Text>
    </Stack>
  );
}
