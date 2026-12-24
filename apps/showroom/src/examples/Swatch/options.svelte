<script lang="ts">
  import { Radio, RadioGroup, Swatch } from "@cofob/design-system-svelte";

  const themes = [
    { value: "paper", name: "Paper", colors: ["#fafafa", "#d4d4d8", "#c2410c"] },
    { value: "night", name: "Night", colors: ["#18181b", "#3f3f46", "#38bdf8"] },
    { value: "forest", name: "Forest", colors: ["#dcfce7", "#166534", "#facc15"] },
  ];
</script>

<RadioGroup label="Keycaps" name="keycaps">
  {#each themes as { value, name, colors } (value)}
    <Radio name="keycaps" {value} defaultChecked={value === "paper"}>
      <Swatch {colors}>{name}</Swatch>
    </Radio>
  {/each}
</RadioGroup>
