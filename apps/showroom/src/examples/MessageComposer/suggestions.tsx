import { AtSign } from "lucide-react";
import { useRef } from "react";
import { insertText } from "@cofob/design-system-css";
import { IconButton, MessageComposer } from "@cofob/design-system-react";

const people = [
  { id: "ada", label: "Ada Green", description: "Design", text: "@Ada" },
  { id: "bo", label: "Bo Lind", description: "Support", text: "@Bo" },
  { id: "mira", label: "Mira Rao", description: "Development", text: "@Mira" },
];

export function MessageComposerSuggestionsExample() {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  return (
    <MessageComposer
      placeholder="Write @ to name a person"
      inputRef={inputRef}
      suggestions={[
        {
          sign: "@",
          label: "People",
          search: (query) =>
            people.filter(({ label }) => label.toLowerCase().startsWith(query.toLowerCase())),
        },
      ]}
      resultsLabel={(count) => `People: ${count}`}
      actions={
        <IconButton
          label="Name a person"
          icon={AtSign}
          variant="ghost"
          onClick={() => inputRef.current && insertText(inputRef.current, "@")}
        />
      }
    />
  );
}
