<script lang="ts">
  import { DropdownMenu, Inline } from "@cofob/design-system-svelte";

  const formats = [
    { id: "pdf", label: "PDF" },
    { id: "csv", label: "CSV" },
  ];
</script>

<Inline gap="sm">
  <DropdownMenu label="Top" items={formats} placement="top" />
  <DropdownMenu label="Right" items={formats} placement="right" />
  <DropdownMenu label="Bottom" items={formats} placement="bottom" />
  <DropdownMenu label="Left" items={formats} placement="left" />
</Inline>
