import { useState } from "react";
import { MessageComposer, MessageQuote } from "@cofob/design-system-react";

export function MessageComposerReplyExample() {
  const [quoted, setQuoted] = useState(true);
  return (
    <MessageComposer
      label="Answer"
      header={
        quoted ? (
          <MessageQuote author="Ada" onRemove={() => setQuoted(false)}>
            Can you bring the map?
          </MessageQuote>
        ) : null
      }
      onSend={() => setQuoted(false)}
    />
  );
}
