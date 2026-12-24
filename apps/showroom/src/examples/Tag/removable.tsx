import { useState } from "react";
import { Inline, Tag } from "@cofob/design-system-react";

export function TagRemovableExample() {
  const [topics, setTopics] = useState(["layout", "color", "motion"]);

  return (
    <Inline gap="sm">
      {topics.map((topic) => (
        <Tag
          key={topic}
          removable
          removeLabel={`Remove ${topic}`}
          onRemove={() => setTopics(topics.filter((item) => item !== topic))}
        >
          {topic}
        </Tag>
      ))}
    </Inline>
  );
}
