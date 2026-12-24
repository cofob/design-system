import { Smile } from "lucide-react";
import { useState } from "react";
import { IconButton, MessageComposer } from "@cofob/design-system-react";

export function MessageComposerActionsExample() {
  const [draft, setDraft] = useState("");

  return (
    <MessageComposer
      label="Comment"
      value={draft}
      onValueChange={setDraft}
      onSend={() => {}}
      actions={
        <IconButton label="Add a smile" icon={Smile} variant="ghost" onClick={() => setDraft(`${draft}🙂`)} />
      }
    />
  );
}
