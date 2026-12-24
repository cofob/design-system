import { Panel, Splitter } from "@cofob/design-system-react";

export function SplitterBasicExample() {
  return (
    <div style={{ blockSize: "10rem" }}>
      <Splitter
        panes={[
          { id: "notes", label: "Notes", size: 200, content: <Panel>Notes</Panel> },
          { id: "text", content: <Panel>Text of the note</Panel> },
        ]}
      />
    </div>
  );
}
