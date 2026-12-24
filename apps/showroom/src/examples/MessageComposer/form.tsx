import { MessageComposer } from "@cofob/design-system-react";

export function MessageComposerFormExample() {
  return <MessageComposer label="Question" name="question" action="/questions/" method="get" />;
}
