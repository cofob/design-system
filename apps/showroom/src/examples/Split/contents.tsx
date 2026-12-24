import { Prose, Split, TableOfContents } from "@cofob/design-system-react";

const items = [
  { id: "backup-schedule", label: "Schedule" },
  { id: "backup-storage", label: "Storage" },
  { id: "backup-restore", label: "Restore" },
];

export function SplitContentsExample() {
  return (
    <div
      role="region"
      aria-label="Backups"
      tabIndex={0}
      style={{ inlineSize: "100%", blockSize: "16rem", overflowY: "auto" }}
    >
      <Split sticky sideWidth="10rem" side={<TableOfContents items={items} />}>
        <Prose>
          <h2 id="backup-schedule">Schedule</h2>
          <p>The first backup runs at night. It copies all files, so it takes about an hour.</p>
          <p>Later backups copy only the changed files. They take a few minutes.</p>
          <h2 id="backup-storage">Storage</h2>
          <p>Each backup goes to a second disk and to a server in another city.</p>
          <p>The server keeps the backups of the last 90 days.</p>
          <h2 id="backup-restore">Restore</h2>
          <p>Select a day and a folder. The files go to a new folder next to the original.</p>
          <p>Test this once a month.</p>
        </Prose>
      </Split>
    </div>
  );
}
