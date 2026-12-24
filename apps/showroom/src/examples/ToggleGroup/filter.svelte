<script lang="ts">
  import { Stack, Text, ToggleGroup } from "@cofob/design-system-svelte";

  const issues = [
    { title: "Login fails", tag: "bug" },
    { title: "Dark theme", tag: "feature" },
    { title: "Install guide", tag: "docs" },
  ];

  let tags = $state<readonly string[]>(["bug", "docs"]);
  const shown = $derived(issues.filter((issue) => tags.length === 0 || tags.includes(issue.tag)));
</script>

<Stack gap="sm">
  <ToggleGroup
    label="Tags"
    multiple
    value={tags}
    onValueChange={(next) => (tags = next)}
    items={[
      { value: "bug", label: "Bugs" },
      { value: "feature", label: "Features" },
      { value: "docs", label: "Docs" },
    ]}
  />
  <Text>{shown.map((issue) => issue.title).join(", ")}</Text>
</Stack>
