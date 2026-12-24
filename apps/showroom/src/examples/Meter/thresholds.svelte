<script lang="ts">
  import { Meter, Stack } from "@cofob/design-system-svelte";

  const disks = [
    { name: "Backups", used: 120 },
    { name: "Media", used: 390 },
    { name: "Database", used: 470 },
  ];
</script>

<Stack
  >{#each disks as disk (disk.name)}<Meter
      label={disk.name}
      value={disk.used}
      max={500}
      low={350}
      high={450}
      optimum={0}
      valueLabel={`${disk.used} of 500 GB`}
    />{/each}</Stack
>
