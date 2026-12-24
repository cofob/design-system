import { Panel, TextField } from "@cofob/design-system-react";

export function PanelInputExample() {
  return (
    <div style={{ blockSize: "12rem" }}>
      <Panel
        title="Console"
        headingLevel={3}
        footer={<TextField aria-label="Command" placeholder="Command" size="sm" />}
      >
        <div role="log" aria-label="Console output">
          <p>Server started on port 4321.</p>
          <p>GET /index.html 200</p>
          <p>GET /styles.css 200</p>
          <p>GET /photo.webp 404</p>
        </div>
      </Panel>
    </div>
  );
}
