import { useState } from "react";
import { Switch } from "@cofob/design-system-react";

export function SwitchSavingExample() {
  const [published, setPublished] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save(next: boolean) {
    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setPublished(next);
    setSaving(false);
  }

  return (
    <Switch
      name="published"
      label={saving ? "Saving" : "Published"}
      checked={published}
      disabled={saving}
      onCheckedChange={save}
    />
  );
}
