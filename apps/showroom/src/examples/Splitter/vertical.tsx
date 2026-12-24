import { Panel, Splitter } from "@cofob/design-system-react";

export function SplitterVerticalExample() {
  return (
    <div style={{ blockSize: "14rem" }}>
      <Splitter
        orientation="vertical"
        panes={[
          { id: "query", label: "Query", size: "50%", content: <Panel>Query</Panel> },
          { id: "result", content: <Panel>Result</Panel> },
        ]}
      />
    </div>
  );
}
