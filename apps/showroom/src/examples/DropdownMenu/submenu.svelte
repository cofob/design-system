<script lang="ts">
  import { DropdownMenu } from "@cofob/design-system-svelte";

  const actions = [
    { id: "copy-link", label: "Copy link" },
    {
      id: "export",
      label: "Export",
      submenu: [
        { id: "pdf", label: "PDF" },
        { id: "csv", label: "CSV" },
      ],
    },
    { id: "print", label: "Print" },
  ];
</script>

<DropdownMenu label="Share" items={actions} />
