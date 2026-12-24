<script lang="ts">
  import { Stack, Text, Tree } from "@cofob/design-system-svelte";

  let value = $state<readonly string[]>(["invoices", "travel"]);
</script>

<Stack gap="sm">
  <Tree
    label="Folders"
    multiple
    {value}
    onValueChange={(next) => (value = next)}
    defaultExpanded={["inbox"]}
    items={[
      {
        id: "inbox",
        label: "Inbox",
        children: [
          { id: "invoices", label: "Invoices" },
          { id: "travel", label: "Travel" },
        ],
      },
      { id: "drafts", label: "Drafts" },
      { id: "sent", label: "Sent" },
    ]}
  />
  <Text>Selected: {value.join(", ") || "none"}</Text>
</Stack>
