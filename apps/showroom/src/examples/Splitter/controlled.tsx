import { Button, Panel, Splitter } from "@cofob/design-system-react";
import type { SplitterValue } from "@cofob/design-system-react";
import { useState } from "react";

export function SplitterControlledExample() {
  const [sizes, setSizes] = useState<SplitterValue>({});
  return (
    <>
      <div style={{ blockSize: "10rem" }}>
        <Splitter
          panes={[
            { id: "chats", label: "Chats", size: 160, content: <Panel>Chats</Panel> },
            { id: "chat", content: <Panel>Chat</Panel> },
            { id: "profile", label: "Profile", size: 160, content: <Panel>Profile</Panel> },
          ]}
          value={sizes}
          onValueChange={setSizes}
        />
      </div>
      <Button variant="secondary" onClick={() => setSizes({})}>
        Reset sizes
      </Button>
    </>
  );
}
