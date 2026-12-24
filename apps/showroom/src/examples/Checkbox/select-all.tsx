import { useState } from "react";
import { Checkbox, Stack } from "@cofob/design-system-react";

export function CheckboxSelectAllExample() {
  const [inbox, setInbox] = useState(true);
  const [projects, setProjects] = useState(false);

  return (
    <Stack gap="sm">
      <Checkbox
        label="All folders"
        checked={inbox && projects}
        indeterminate={inbox !== projects}
        onChange={(event) => {
          setInbox(event.target.checked);
          setProjects(event.target.checked);
        }}
      />
      <Checkbox
        name="folder"
        value="Inbox"
        label="Inbox"
        checked={inbox}
        onChange={(event) => setInbox(event.target.checked)}
      />
      <Checkbox
        name="folder"
        value="Projects"
        label="Projects"
        checked={projects}
        onChange={(event) => setProjects(event.target.checked)}
      />
    </Stack>
  );
}
