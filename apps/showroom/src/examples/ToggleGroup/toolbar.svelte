<script lang="ts">
  import { Bold, Italic, Underline } from "@lucide/svelte";
  import { ToggleGroup } from "@cofob/design-system-svelte";
</script>

{#snippet bold()}<Bold />{/snippet}
{#snippet italic()}<Italic />{/snippet}
{#snippet underline()}<Underline />{/snippet}

<ToggleGroup
  label="Text format"
  multiple
  iconOnly
  defaultValue={["bold"]}
  items={[
    { value: "bold", label: "Bold", icon: bold },
    { value: "italic", label: "Italic", icon: italic },
    { value: "underline", label: "Underline", icon: underline },
  ]}
/>
