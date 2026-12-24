import { Field } from "@cofob/design-system-react";

export function FieldExample() {
  return (
    <Field label="Release date" htmlFor="release-date">
      <input className="cf-input" id="release-date" name="releaseDate" type="date" />
    </Field>
  );
}
