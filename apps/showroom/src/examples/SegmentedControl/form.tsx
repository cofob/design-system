import { Button, SegmentedControl, Stack, TextField } from "@cofob/design-system-react";

const cycles = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

export function SegmentedControlFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <TextField label="Team name" name="team" />
        <SegmentedControl label="Billing" name="billing" options={cycles} defaultValue="year" fullWidth />
        <Button type="submit">Continue</Button>
      </Stack>
    </form>
  );
}
