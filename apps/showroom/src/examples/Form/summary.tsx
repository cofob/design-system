import { Button, Checkbox, Form, Select, TextField } from "@cofob/design-system-react";

const errors = {
  nickname: "Enter another nickname. This one is taken.",
  plan: "Select a plan.",
  terms: "Accept the terms.",
};

export function FormSummaryExample() {
  return (
    <Form errors={errors} summary="Correct these fields" onSubmit={(event) => event.preventDefault()}>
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
  );
}
