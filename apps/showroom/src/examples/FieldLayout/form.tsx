import { Button, FieldLayout, Fieldset, Form, TextField } from "@cofob/design-system-react";

export function FieldLayoutFormExample() {
  return (
    <Form onSubmit={(event) => event.preventDefault()}>
      <FieldLayout>
        <TextField label="Company" name="company" required />
        <Fieldset label="Invoice address">
          <TextField label="Street" name="street" />
          <TextField label="City" name="city" />
        </Fieldset>
        <Button type="submit">Save</Button>
      </FieldLayout>
    </Form>
  );
}
