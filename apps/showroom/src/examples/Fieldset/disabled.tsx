import { Checkbox, Fieldset, TextField } from "@cofob/design-system-react";

export function FieldsetDisabledExample() {
  return (
    <Fieldset label="Custom domain" description="Your plan has no custom domain." disabled>
      <TextField label="Domain" name="domain" />
      <Checkbox label="Redirect from www" name="redirect" />
    </Fieldset>
  );
}
