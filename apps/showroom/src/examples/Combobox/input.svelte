<script lang="ts">
  import { Combobox } from "@cofob/design-system-svelte";

  const tags = [
    { value: "design", label: "Design" },
    { value: "typography", label: "Typography" },
  ];
</script>

<Combobox
  label="Tag"
  options={tags}
  defaultInputValue="ty"
  inputProps={{ id: "tag-search", maxlength: 20, spellcheck: false }}
/>
