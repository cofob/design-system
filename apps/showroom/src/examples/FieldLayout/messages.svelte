<script lang="ts">
  import { Checkbox, Combobox, FieldLayout, Textarea, TextField } from "@cofob/design-system-svelte";
</script>

<FieldLayout>
  <TextField label="Address" description="Part of the URL." value="guide" />
  <TextField label="Email" error="Enter an email address." value="ada@" />
  <Combobox
    label="Language"
    hint="The language of the text."
    options={[
      { value: "de", label: "German" },
      { value: "en", label: "English" },
    ]}
  />
  <Textarea label="Summary" description="For search results." maxlength={160} showCount />
  <Checkbox label="I read the rules" error="Read the rules first." />
</FieldLayout>
