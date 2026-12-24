import { Panel, Splitter } from "@cofob/design-system-react";

export function SplitterLimitsExample() {
  return (
    <div style={{ blockSize: "10rem" }}>
      <Splitter
        panes={[
          { id: "folders", label: "Folders", size: 160, min: 100, max: 240, content: <Panel>Folders</Panel> },
          { id: "messages", min: 120, content: <Panel>Messages</Panel> },
          {
            id: "message",
            label: "Message",
            size: "40%",
            min: "20%",
            max: "60%",
            content: <Panel>Message</Panel>,
          },
        ]}
      />
    </div>
  );
}
