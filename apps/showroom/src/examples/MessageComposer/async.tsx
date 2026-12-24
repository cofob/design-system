import { useRef, useState } from "react";
import { MessageComposer } from "@cofob/design-system-react";

export function MessageComposerAsyncExample() {
  const [error, setError] = useState("");
  const attempts = useRef(0);

  return (
    <MessageComposer
      label="Reply"
      defaultValue="I will be late."
      error={error}
      onSend={async () => {
        setError("");
        await new Promise((resolve) => setTimeout(resolve, 1000));
        attempts.current += 1;
        if (attempts.current > 1) return true;
        setError("The message was not sent. Send it again.");
        return false;
      }}
    />
  );
}
