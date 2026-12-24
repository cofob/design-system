import { Button, Inline, Stack, TagsInput } from "@cofob/design-system-react";

export function TagsInputFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <TagsInput
          label="Skills"
          name="skills"
          hint="Separate the skills with commas."
          defaultValue={["TypeScript"]}
          required
        />
        <Inline>
          <Button type="submit">Save</Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </Inline>
      </Stack>
    </form>
  );
}
