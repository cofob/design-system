import { Field } from "@cofob/design-system-react";

export function FieldHintExample() {
  return (
    <Field
      label="Start time"
      htmlFor="start-time"
      hint="In your time zone."
      hintId="start-time-hint"
      required
    >
      <input
        className="cf-input"
        id="start-time"
        name="startTime"
        type="time"
        aria-describedby="start-time-hint"
        required
      />
    </Field>
  );
}
