import { Poll } from "@cofob/design-system-react";

export function PollClosedExample() {
  return (
    <Poll
      question="Which color for the door?"
      closed
      options={[
        { id: "green", label: "Green", votes: 9 },
        { id: "blue", label: "Blue", votes: 3 },
      ]}
    />
  );
}
