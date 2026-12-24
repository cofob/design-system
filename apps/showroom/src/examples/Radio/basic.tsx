import { Radio } from "@cofob/design-system-react";

export function RadioExample() {
  return (
    <fieldset className="cf-radio-group">
      <legend className="cf-radio-group__legend">Export format</legend>
      <div className="cf-radio-group__options">
        <Radio name="format" value="csv" label="CSV" defaultChecked />
        <Radio name="format" value="json" label="JSON" description="Keeps nested data." />
      </div>
    </fieldset>
  );
}
