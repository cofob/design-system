import { TagsInput } from "@cofob/design-system-react";

export function TagsInputMaxExample() {
  return <TagsInput label="Hashtags" hint="Up to 3." max={3} defaultValue={["travel", "food"]} />;
}
