import { MessageComposer } from "@cofob/design-system-react";

export function MessageComposerLabelsExample() {
  return (
    <MessageComposer
      lang="de"
      label="Nachricht"
      placeholder="Nachricht schreiben"
      sendLabel="Senden"
      onSend={() => {}}
    />
  );
}
