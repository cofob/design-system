<script lang="ts">
  import { Button, Checkbox, Form, Select, TextField } from "@cofob/design-system-svelte";

  const errors = {
    nickname: "Enter another nickname. This one is taken.",
    plan: "Select a plan.",
    terms: "Accept the terms.",
  };
</script>

<Form {errors} summary="Correct these fields" onsubmit={(event) => event.preventDefault()}>
  <TextField label="Nickname" name="nickname" defaultValue="mira" />
  <Select
    label="Plan"
    name="plan"
    placeholder="Select a plan"
    options={[
      { value: "free", label: "Free" },
      { value: "team", label: "Team" },
    ]}
  />
  <Checkbox label="I accept the terms" name="terms" />
  <Button type="submit">Join</Button>
</Form>
