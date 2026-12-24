import { Button, Combobox, Stack } from "@cofob/design-system-react";

const countries = [
  { value: "ee", label: "Estonia" },
  { value: "fi", label: "Finland" },
  { value: "lv", label: "Latvia" },
];

export function ComboboxFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <Combobox label="Country" name="country" hint="Used for the invoice." options={countries} required />
        <Button type="submit">Continue</Button>
      </Stack>
    </form>
  );
}
