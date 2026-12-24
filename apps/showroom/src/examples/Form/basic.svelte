<script lang="ts">
  import { Button, Form, TextField, type FormErrors } from "@cofob/design-system-svelte";

  let errors = $state<FormErrors>();
</script>

<Form
  {errors}
  onsubmit={(event) => {
    event.preventDefault();
    const slug = String(new FormData(event.currentTarget).get("slug"));
    errors = { slug: slug.includes(" ") ? "Remove the spaces." : undefined };
  }}
>
  <TextField label="Project address" name="slug" defaultValue="field notes" required />
  <Button type="submit">Create</Button>
</Form>
