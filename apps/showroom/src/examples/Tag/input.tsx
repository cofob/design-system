import { useState } from "react";
import type { FormEvent } from "react";
import { Inline, Stack, Tag, TextField } from "@cofob/design-system-react";

export function TagInputExample() {
  const [tags, setTags] = useState(["release"]);
  const [value, setValue] = useState("");

  function add(event: FormEvent) {
    event.preventDefault();
    const tag = value.trim();
    if (tag && !tags.includes(tag)) setTags([...tags, tag]);
    setValue("");
  }

  return (
    <form onSubmit={add}>
      <Stack gap="sm">
        <TextField
          label="Add a tag"
          hint="Press Enter to add it."
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <Inline gap="sm">
          {tags.map((tag) => (
            <Tag
              key={tag}
              tone="accent"
              removable
              removeLabel={`Remove ${tag}`}
              onRemove={() => setTags(tags.filter((item) => item !== tag))}
            >
              {tag}
            </Tag>
          ))}
        </Inline>
      </Stack>
    </form>
  );
}
