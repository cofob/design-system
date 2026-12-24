import { Panel, Splitter, Text } from "@cofob/design-system-react";
import type { SplitterValue } from "@cofob/design-system-react";
import { useState } from "react";

const stored: SplitterValue = { outline: 140 };

export function SplitterSavedExample() {
  const [saved, setSaved] = useState(stored);
  return (
    <>
      <div style={{ blockSize: "10rem" }}>
        <Splitter
          panes={[
            { id: "outline", label: "Outline", size: 200, content: <Panel>Outline</Panel> },
            { id: "page", content: <Panel>Page</Panel> },
          ]}
          defaultValue={stored}
          onValueCommit={setSaved}
        />
      </div>
      <Text>Saved: {JSON.stringify(saved)}</Text>
    </>
  );
}
