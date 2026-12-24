import { Panel, Splitter } from "@cofob/design-system-react";

const tools = (
  <Splitter
    orientation="vertical"
    panes={[
      {
        id: "layers",
        label: "Layers",
        size: "50%",
        content: <Panel title="Layers">Background, Logo</Panel>,
      },
      { id: "colors", content: <Panel title="Colors">Blue, Gray</Panel> },
    ]}
  />
);

export function SplitterNestedExample() {
  return (
    <div style={{ blockSize: "18rem" }}>
      <Splitter
        panes={[
          { id: "drawing", content: <Panel>Drawing</Panel> },
          { id: "tools", label: "Tools", size: 200, content: tools },
        ]}
      />
    </div>
  );
}
