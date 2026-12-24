<script lang="ts">
  import { RadioGroup } from "@cofob/design-system-svelte";

  const visibility = [
    { value: "public", label: "Public", description: "Anyone can read it." },
    { value: "team", label: "Team", description: "Only members can read it." },
    { value: "private", label: "Private", disabled: true },
  ];
</script>

<RadioGroup
  name="visibility"
  label="Visibility"
  description="You can change this later."
  defaultValue="team"
  options={visibility}
/>
