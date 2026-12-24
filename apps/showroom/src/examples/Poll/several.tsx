import { Poll } from "@cofob/design-system-react";

export function PollSeveralExample() {
  return (
    <Poll
      question="What do you bring?"
      multiple
      defaultValue={["bread", "fruit"]}
      options={[
        { id: "bread", label: "Bread", votes: 1 },
        { id: "fruit", label: "Fruit", votes: 3 },
        { id: "tea", label: "Tea" },
      ]}
    />
  );
}
