import { AppShell, Panel, Splitter, StatusBar } from "@cofob/design-system-react";

export function AppShellFullHeightExample() {
  return (
    <AppShell fullHeight>
      <main>
        <Splitter
          panes={[
            { id: "files", label: "Files", size: 200, content: <Panel title="Files">notes.md</Panel> },
            { id: "text", content: <Panel title="notes.md">Buy a new belt for the printer.</Panel> },
          ]}
        />
      </main>
      <StatusBar>
        <span>1 file</span>
      </StatusBar>
    </AppShell>
  );
}
