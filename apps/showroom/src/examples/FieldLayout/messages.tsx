import { Checkbox, Combobox, FieldLayout, Textarea, TextField } from "@cofob/design-system-react";

export function FieldLayoutMessagesExample() {
  return (
    <FieldLayout>
      <TextField label="Address" hint="Part of the URL." defaultValue="guide" />
      <TextField label="Email" error="Enter an email address." defaultValue="ada@" />
      <Combobox
        label="Language"
        hint="The language of the text."
        options={[
          { value: "de", label: "German" },
          { value: "en", label: "English" },
        ]}
      />
      <Textarea label="Summary" hint="For search results." maxLength={160} showCount />
      <Checkbox label="I read the rules" error="Read the rules first." />
    </FieldLayout>
  );
}
