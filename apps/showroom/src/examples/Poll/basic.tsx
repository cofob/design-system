import { Poll } from "@cofob/design-system-react";

export function PollBasicExample() {
  return (
    <Poll
      question="When do we meet?"
      options={[
        { id: "saturday", label: "Saturday", votes: 4 },
        { id: "sunday", label: "Sunday", votes: 2 },
      ]}
    />
  );
}
