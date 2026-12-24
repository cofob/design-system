<script lang="ts">
  import { TagsInput } from "@cofob/design-system-svelte";
</script>

<TagsInput
  containerClass="book-genres"
  lang="de"
  label="Genres"
  max={3}
  defaultValue={["Krimi"]}
  labels={{
    remove: (label) => `${label} entfernen`,
    added: (label) => `${label} hinzugefügt`,
    removed: (label) => `${label} entfernt`,
    duplicate: (label) => `${label} ist schon vorhanden`,
    max: (max) => `Höchstens ${max}.`,
  }}
/>
